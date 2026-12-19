
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class ListeningTestRepository : IListeningTestRepository
{
    public readonly AppDbContext _context;

    public ListeningTestRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<List<ListeningTest>> GetAllAsync()
    {
        return await _context.ListeningTests
            .AsNoTracking()
            .OrderByDescending(e => e.CreatedAt)
            .Include(e => e.ListeningExercises)
            .ThenInclude(a => a.ListeningQuestions)
            // Cần số đáp án đúng để đếm câu: câu chọn 2 đáp án tính là 2 câu.
            .ThenInclude(q => q.ListeningQuestionOptions)
            .Include(e => e.ListeningExercises)
            .ThenInclude(e => e.Topic)
            .AsSplitQuery()
            .ToListAsync();
    }

    public async Task<ListeningTest?> GetByIdAsync(int id)
    {
        return await _context.ListeningTests
            .AsNoTracking()
            .Include(e => e.ListeningExercises)
            .ThenInclude(a => a.ListeningQuestions)
            .ThenInclude(q => q.ListeningQuestionOptions)
            .Include(e => e.ListeningExercises)
            .ThenInclude(e => e.Topic)
            .FirstOrDefaultAsync(r => r.Id == id);
    }

    public async Task<ListeningTest> AddAsync(ListeningTest listeningTest)
    {
        await _context.ListeningTests.AddAsync(listeningTest);
        await _context.SaveChangesAsync();
        return listeningTest;
    }

    public async Task<ListeningTest> UpdateAsync(int id, ListeningTest listeningTest)
    {
        var test = await _context.ListeningTests.FindAsync(id);

        if (test == null)
        {
            return null;
        }

        test.Title = listeningTest.Title;
        test.Level = listeningTest.Level;
        test.ImageUrl = listeningTest.ImageUrl;

        _context.ListeningTests.Update(test);
        await _context.SaveChangesAsync();

        return test;
    }

    public async Task<bool> SetStatusAsync(int id, bool isActive)
    {
        var test = await _context.ListeningTests.FindAsync(id);
        if (test == null) return false;

        test.IsActive = isActive;
        // created_at trong MySQL có ON UPDATE CURRENT_TIMESTAMP: ghi lại mọi cột để ngày tạo không bị đổi.
        _context.ListeningTests.Update(test);
        await _context.SaveChangesAsync();
        return true;
    }

    // Người học đã nộp bài vẫn mở được đề đã ẩn để xem lại kết quả.
    public Task<bool> CanLearnerViewAsync(int testId, int userId) =>
        _context.ListeningTests.AnyAsync(t => t.Id == testId &&
            (t.IsActive || _context.UserListeningAttempts.Any(a => a.TestId == t.Id && a.UserId == userId)));

    public Task<bool> CanLearnerViewExerciseAsync(int exerciseId, int userId) =>
        _context.ListeningTests.AnyAsync(t => t.ListeningExercises.Any(e => e.Id == exerciseId) &&
            (t.IsActive || _context.UserListeningAttempts.Any(a => a.TestId == t.Id && a.UserId == userId)));

    public async Task<ListeningTest> DeleteAsync(int id)
    {
        var test = await _context.ListeningTests
            .Include(t => t.ListeningExercises)
            .ThenInclude(e => e.ListeningQuestions)
            .FirstOrDefaultAsync(t => t.Id == id);

        if (test == null)
        {
            return null;
        }

        _context.SoftDelete(test.ListeningExercises.SelectMany(e => e.ListeningQuestions));
        _context.SoftDelete(test.ListeningExercises);
        _context.SoftDelete(test);
        await _context.SaveChangesAsync();

        return test;
    }
}
