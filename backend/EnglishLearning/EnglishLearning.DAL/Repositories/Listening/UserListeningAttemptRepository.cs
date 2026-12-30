
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class UserListeningAttemptRepository : IUserListeningAttemptRepository
{
    private readonly AppDbContext _context;

    public UserListeningAttemptRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<UserListeningAttempt>> GetAllAsync()
    {
        return await _context.UserListeningAttempts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .OrderBy(a => a.CompletedAt)
            .Include(a => a.User)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.ListeningQuestionOptions)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.FillinBlanksAnswers)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.Exercise)
            .ToListAsync();
    }

    public async Task<UserListeningAttempt?> GetByIdAsync(int id)
    {
        return await _context.UserListeningAttempts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(a => a.User)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.ListeningQuestionOptions)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.FillinBlanksAnswers)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.Exercise)
            .FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task<List<ListeningQuestion>> GetQuestionsAsync(int testId)
    {
        return await _context.ListeningQuestions
            .AsNoTracking()
            .Where(q => q.Exercise.ListeningTestId == testId)
            .OrderBy(q => q.ExerciseId).ThenBy(q => q.QuestionNumber)
            .Include(q => q.ListeningQuestionOptions)
            .Include(q => q.FillinBlanksAnswers)
            .ToListAsync();
    }

    // Gồm cả đề đã xóa để bài nộp cũ vẫn hiện đúng tên đề.
    public async Task<Dictionary<int, ListeningTest>> GetTestsAsync(IReadOnlyCollection<int> testIds)
    {
        return await _context.ListeningTests
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(t => testIds.Contains(t.Id))
            .ToDictionaryAsync(t => t.Id);
    }

    private IQueryable<UserListeningAttempt> InProgress(int userId, int testId, string? mode) =>
        _context.UserListeningAttempts.Where(a =>
            a.UserId == userId && a.TestId == testId && a.Mode == mode && a.Status == "IN_PROGRESS");

    public async Task<UserListeningAttempt?> GetInProgressAttemptAsync(int userId, int testId, string mode)
    {
        return await InProgress(userId, testId, mode)
            .AsNoTracking()
            .Include(a => a.UserListeningAnswers)
            .SingleOrDefaultAsync();
    }

    public async Task SaveInProgressAttemptAsync(UserListeningAttempt attempt)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();

        // Khóa unique giữ đúng một bài dở, kể cả khi mở hai tab. Gán lại started_at vì cột này tự đổi khi cập nhật.
        await _context.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO `user_listening_attempts`
                (`user_id`, `listeningtest_id`, `mode`, `Status`, `progress`,
                 `Score`, `total_questions`, `correct_answers_num`, `started_at`, `completed_at`)
            VALUES
                ({attempt.UserId}, {attempt.TestId}, {attempt.Mode}, 'IN_PROGRESS', {attempt.Progress},
                 0, 0, 0, UTC_TIMESTAMP(), NULL)
            ON DUPLICATE KEY UPDATE
                `progress` = VALUES(`progress`),
                `started_at` = `started_at`;
            """);

        var saved = await InProgress(attempt.UserId, attempt.TestId, attempt.Mode)
            .AsNoTracking()
            .Select(a => new { a.Id })
            .SingleAsync();
        var questionIds = await _context.ListeningQuestions
            .Where(q => q.Exercise.ListeningTestId == attempt.TestId)
            .Select(q => q.Id)
            .ToListAsync();
        var answers = attempt.UserListeningAnswers
            .Where(a => questionIds.Contains(a.QuestionId))
            .ToDictionary(a => a.QuestionId, a => a.UserAnswer);

        var existing = await _context.UserListeningAnswers.Where(a => a.AttemptId == saved.Id).ToListAsync();
        foreach (var row in existing)
        {
            if (answers.Remove(row.QuestionId, out var answer)) row.UserAnswer = answer;
            else _context.UserListeningAnswers.Remove(row);
        }
        _context.UserListeningAnswers.AddRange(answers.Select(a => new UserListeningAnswer
        {
            AttemptId = saved.Id, QuestionId = a.Key, UserAnswer = a.Value
        }));

        await _context.SaveChangesAsync();
        await transaction.CommitAsync();
    }

    public async Task DeleteInProgressAttemptAsync(int userId, int testId, string mode)
    {
        await InProgress(userId, testId, mode).ExecuteDeleteAsync();
    }

    public async Task<UserListeningAttempt> AddAsync(UserListeningAttempt attempt)
    {
        var draft = attempt.Mode == null
            ? null
            : await InProgress(attempt.UserId, attempt.TestId, attempt.Mode)
                .Include(a => a.UserListeningAnswers)
                .SingleOrDefaultAsync();

        if (draft == null)
        {
            _context.UserListeningAttempts.Add(attempt);
            await _context.SaveChangesAsync();
            return attempt;
        }

        draft.Status = "SUBMITTED";
        draft.Progress = null;
        draft.Score = attempt.Score;
        draft.TotalQuestions = attempt.TotalQuestions;
        draft.CorrectAnswersNum = attempt.CorrectAnswersNum;
        draft.StartedAt = attempt.StartedAt;
        draft.CompletedAt = attempt.CompletedAt;
        // Luôn ghi started_at, nếu không cột này tự đổi thành giờ cập nhật.
        _context.Entry(draft).Property(a => a.StartedAt).IsModified = true;
        _context.UserListeningAnswers.RemoveRange(draft.UserListeningAnswers);
        foreach (var answer in attempt.UserListeningAnswers) answer.AttemptId = draft.Id;
        _context.UserListeningAnswers.AddRange(attempt.UserListeningAnswers);
        await _context.SaveChangesAsync();
        return draft;
    }

    public async Task<UserListeningAttempt> DeleteAsync(int id)
    {
        var result = await _context.UserListeningAttempts.FindAsync(id);

        if (result == null)
        {
            return null;
        }

        _context.UserListeningAttempts.Remove(result);
        await _context.SaveChangesAsync();

        return result;
    }

    public async Task<List<UserListeningAttempt>> GetByUserID(int userId)
    {
        return await _context.UserListeningAttempts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(a => a.UserId == userId && a.Status == "SUBMITTED")
            .OrderBy(a => a.CompletedAt)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.ListeningQuestionOptions)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.FillinBlanksAnswers)
            .Include(a => a.UserListeningAnswers)
                .ThenInclude(a => a.Question)
                .ThenInclude(a => a.Exercise)
            .ToListAsync();
    }
}
