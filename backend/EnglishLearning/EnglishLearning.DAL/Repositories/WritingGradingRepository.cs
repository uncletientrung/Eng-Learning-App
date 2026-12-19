 using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class WritingGradingRepository : IWritingGradingRepository
{
    private readonly AppDbContext _context;

    public WritingGradingRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task SaveAsync(
        UserWritingAttempt attempt,
        List<UserWritingCriterionScore> scores,
        CancellationToken cancellationToken = default)
    {
        // Kiểm tra khóa ngoại trước khi lưu.
        var userExists = await _context.Users
            .AnyAsync(u => u.Id == attempt.UserId, cancellationToken);

        if (!userExists)
            throw new InvalidOperationException(
                "Không tìm thấy người dùng.");

        var exerciseExists = await _context.WritingExercises.AnyAsync(e => e.Id == attempt.ExerciseId, cancellationToken);

        if (!exerciseExists)
            throw new InvalidOperationException(
                "Không tìm thấy bài Writing.");

        await using var transaction = await _context.Database.BeginTransactionAsync(cancellationToken);

        try
        {
            var inProgressAttempt = await _context.UserWritingAttempts
                .SingleOrDefaultAsync(
                    item => item.UserId == attempt.UserId &&
                        item.ExerciseId == attempt.ExerciseId &&
                        item.Status == "IN_PROGRESS",
                    cancellationToken);

            if (inProgressAttempt == null)
            {
                _context.UserWritingAttempts.Add(attempt);
            }
            else
            {
                inProgressAttempt.Status = "SUBMITTED";
                inProgressAttempt.UserResponse = attempt.UserResponse;
                inProgressAttempt.OverallScore = attempt.OverallScore;
                inProgressAttempt.LlmRawResponse = attempt.LlmRawResponse;
                inProgressAttempt.CompletedAt = attempt.CompletedAt;
                attempt.Id = inProgressAttempt.Id;
                attempt.StartedAt = inProgressAttempt.StartedAt;
            }

            await _context.SaveChangesAsync(cancellationToken);

            foreach (var score in scores)
            {
                score.AttemptId = attempt.Id;
            }

            await _context.UserWritingCriterionScores.AddRangeAsync(scores, cancellationToken);

            await _context.SaveChangesAsync(cancellationToken);

            await transaction.CommitAsync(cancellationToken);
        }
        catch
        {
            await transaction.RollbackAsync(cancellationToken);
            throw;
        }
    }

    public Task<List<UserWritingAttempt>> GetHistoryByUserIdAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        return _context.UserWritingAttempts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(attempt =>
                attempt.UserId == userId &&
                attempt.Status == "SUBMITTED")
            .OrderByDescending(attempt => attempt.CompletedAt)
            .ThenByDescending(attempt => attempt.Id)
            .Select(attempt => new UserWritingAttempt
            {
                Id = attempt.Id,
                ExerciseId = attempt.ExerciseId,
                Exercise = new WritingExercise
                {
                    Id = attempt.Exercise.Id,
                    TopicId = attempt.Exercise.TopicId,
                    Title = attempt.Exercise.Title,
                    ImageUrl = attempt.Exercise.ImageUrl,
                    QuestionText = attempt.Exercise.QuestionText,
                    Topic = new Topic
                    {
                        Name = attempt.Exercise.Topic.Name
                    }
                },
                OverallScore = attempt.OverallScore,
                CompletedAt = attempt.CompletedAt,
            })
            .ToListAsync(cancellationToken);
    }

    public Task<UserWritingAttempt?> GetHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        return _context.UserWritingAttempts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(attempt => attempt.Exercise)
                .ThenInclude(exercise => exercise.Topic)
            .Include(attempt => attempt.CriterionScores)
            .SingleOrDefaultAsync(
                attempt => attempt.UserId == userId &&
                    attempt.Id == attemptId &&
                    attempt.Status == "SUBMITTED",
                cancellationToken);
    }

    public Task<List<int>> GetUnattemptedExerciseIdsAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        return _context.WritingExercises
            .AsNoTracking()
            .Where(exercise => !_context.UserWritingAttempts.Any(
                attempt => attempt.UserId == userId &&
                    attempt.ExerciseId == exercise.Id &&
                    attempt.Status == "SUBMITTED"))
            .Select(exercise => exercise.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<bool> DeleteHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        var attempt = await _context.UserWritingAttempts
            .SingleOrDefaultAsync(
                item => item.UserId == userId &&
                    item.Id == attemptId &&
                    item.Status == "SUBMITTED",
                cancellationToken);

        if (attempt == null)
            return false;

        _context.UserWritingAttempts.Remove(attempt);
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public Task<UserWritingAttempt?> GetInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default)
    {
        return _context.UserWritingAttempts
            .AsNoTracking()
            .SingleOrDefaultAsync(
                attempt => attempt.UserId == userId &&
                    attempt.ExerciseId == exerciseId &&
                    attempt.Status == "IN_PROGRESS",
                cancellationToken);
    }

    public async Task SaveInProgressAttemptAsync(
        UserWritingAttempt attempt,
        CancellationToken cancellationToken = default)
    {
        await _context.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO `user_writing_attempts`
                (`user_id`, `exercise_id`, `Status`, `user_response`,
                 `overall_score`, `llm_raw_response`, `started_at`, `completed_at`)
            VALUES
                ({attempt.UserId}, {attempt.ExerciseId}, 'IN_PROGRESS',
                 {attempt.UserResponse}, NULL, NULL, UTC_TIMESTAMP(), NULL)
            ON DUPLICATE KEY UPDATE
                `user_response` = VALUES(`user_response`);
            """, cancellationToken);
    }

    public async Task<bool> DeleteInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default)
    {
        return await _context.UserWritingAttempts
            .Where(
                item => item.UserId == userId &&
                    item.ExerciseId == exerciseId &&
                    item.Status == "IN_PROGRESS")
            .ExecuteDeleteAsync(cancellationToken) > 0;
    }

    public Task<int> DeleteLegacyAbandonedAttemptsAsync(
        CancellationToken cancellationToken = default)
    {
        return _context.UserWritingAttempts
            .Where(attempt => attempt.Status == "ABANDONED")
            .ExecuteDeleteAsync(cancellationToken);
    }
}