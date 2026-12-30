using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class UserReadingAttemptRepository :IUserReadingAttemptRepository
{
    private readonly AppDbContext _context;
    public UserReadingAttemptRepository(AppDbContext context)
    {
        _context = context;
    }

  public async Task<List<UserReadingAttempt>> GetAllAsync()
    {
        return await _context.UserReadingAttempts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .OrderBy(a => a.CompletedAt)
            .Include(a => a.User)
            .Include(a => a.UserReadingAnswers)
            .ThenInclude(a => a.Question).ThenInclude(a => a.ReadingQuestionOptions)
            .Include(a => a.UserReadingAnswers)
            .ThenInclude(a => a.Question).ThenInclude(a => a.FillinBlanksAnswers)
            .ToListAsync();
    }

   public async Task<UserReadingAttempt?> GetByIdAsync(int id)
    {
        return await _context.UserReadingAttempts
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Include(a => a.User)
            .Include(a => a.UserReadingAnswers)
            .ThenInclude(a => a.Question).ThenInclude(a => a.ReadingQuestionOptions)
            .Include(a => a.UserReadingAnswers)
            .ThenInclude(a => a.Question).ThenInclude(a => a.FillinBlanksAnswers)
            .FirstOrDefaultAsync(a => a.Id == id);
    }

    public async Task<List<ReadingQuestion>> GetQuestionsAsync(int testId)
    {
        return await _context.ReadingQuestions
            .AsNoTracking()
            .Where(q => q.Exercise.ReadingTestId == testId)
            .OrderBy(q => q.ExerciseId).ThenBy(q => q.QuestionNumber)
            .Include(q => q.ReadingQuestionOptions)
            .Include(q => q.FillinBlanksAnswers)
            .ToListAsync();
    }

    // Gồm cả đề đã xóa để bài nộp cũ vẫn hiện đúng tên đề.
    public async Task<Dictionary<int, ReadingTest>> GetTestsAsync(IReadOnlyCollection<int> testIds)
    {
        return await _context.ReadingTests
            .IgnoreQueryFilters()
            .AsNoTracking()
            .Where(t => testIds.Contains(t.Id))
            .ToDictionaryAsync(t => t.Id);
    }

    public async Task<Dictionary<int, (string Number, string Title)>> GetPassagesAsync(IReadOnlyCollection<int> testIds)
    {
        return await _context.ReadingExercises
            .IgnoreQueryFilters()
            .Where(e => testIds.Contains(e.ReadingTestId))
            .Select(e => new { e.Id, e.Passage, e.Title })
            .ToDictionaryAsync(e => e.Id, e => (e.Passage, e.Title));
    }

    private IQueryable<UserReadingAttempt> InProgress(int userId, int testId, string? mode) =>
        _context.UserReadingAttempts.Where(a =>
            a.UserId == userId && a.TestId == testId && a.Mode == mode && a.Status == "IN_PROGRESS");

    public async Task<UserReadingAttempt?> GetInProgressAttemptAsync(int userId, int testId, string mode)
    {
        return await InProgress(userId, testId, mode)
            .AsNoTracking()
            .Include(a => a.UserReadingAnswers)
            .SingleOrDefaultAsync();
    }

    public async Task SaveInProgressAttemptAsync(UserReadingAttempt attempt)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync();

        // Khóa unique giữ đúng một bài dở, kể cả khi mở hai tab. Gán lại started_at vì cột này tự đổi khi cập nhật.
        await _context.Database.ExecuteSqlInterpolatedAsync($"""
            INSERT INTO `user_reading_attempts`
                (`user_id`, `readingtest_id`, `mode`, `Status`, `progress`,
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
        var questionIds = await _context.ReadingQuestions
            .Where(q => q.Exercise.ReadingTestId == attempt.TestId)
            .Select(q => q.Id)
            .ToListAsync();
        var answers = attempt.UserReadingAnswers
            .Where(a => questionIds.Contains(a.QuestionId))
            .ToDictionary(a => a.QuestionId, a => a.UserAnswer);

        var existing = await _context.UserReadingAnswers.Where(a => a.AttemptId == saved.Id).ToListAsync();
        foreach (var row in existing)
        {
            if (answers.Remove(row.QuestionId, out var answer)) row.UserAnswer = answer;
            else _context.UserReadingAnswers.Remove(row);
        }
        _context.UserReadingAnswers.AddRange(answers.Select(a => new UserReadingAnswer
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

    public async Task<UserReadingAttempt> AddAsync(UserReadingAttempt attempt)
    {
        var draft = attempt.Mode == null
            ? null
            : await InProgress(attempt.UserId, attempt.TestId, attempt.Mode)
                .Include(a => a.UserReadingAnswers)
                .SingleOrDefaultAsync();

        if (draft == null)
        {
            _context.UserReadingAttempts.Add(attempt);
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
        _context.UserReadingAnswers.RemoveRange(draft.UserReadingAnswers);
        foreach (var answer in attempt.UserReadingAnswers) answer.AttemptId = draft.Id;
        _context.UserReadingAnswers.AddRange(attempt.UserReadingAnswers);
        await _context.SaveChangesAsync();
        return draft;
    }

    public async Task<UserReadingAttempt> DeleteAsync(int id)
   {
       var result = await _context.UserReadingAttempts.FindAsync(id);
       if (result == null)
       {
           return null;
       }
        _context.UserReadingAttempts.Remove(result);
        await _context.SaveChangesAsync();
        return result;
   }

   public async Task<List<UserReadingAttempt>> GetByUserID(int userId)
   {
       return await _context.UserReadingAttempts
           .IgnoreQueryFilters()
           .AsNoTracking()
           .Where(a => a.UserId == userId && a.Status == "SUBMITTED")
           .OrderBy(a => a.CompletedAt)
           .Include(a => a.UserReadingAnswers)
           .ThenInclude(a => a.Question).ThenInclude(a => a.ReadingQuestionOptions)
           .Include(a => a.UserReadingAnswers)
           .ThenInclude(a => a.Question).ThenInclude(a => a.FillinBlanksAnswers)
           .ToListAsync();
   }
    
}