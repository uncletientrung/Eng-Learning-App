using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class ReadingTestRepository:IReadingTestRepository
{
    public readonly AppDbContext _context;
    public ReadingTestRepository(AppDbContext context)
    {
        _context = context;
    }
    public async Task<List<ReadingTest>> GetAllAsync()
    {
        return await _context.ReadingTests
            .AsNoTracking()
            .OrderByDescending(e=>e.CreatedAt)
            .Include(t => t.ReadingExercises)
            .ThenInclude(e => e.Topic)
            .Include(t => t.ReadingExercises)
            .ThenInclude(e => e.ReadingQuestions)
            // Cần số đáp án đúng để đếm câu: câu chọn 2 đáp án tính là 2 câu.
            .ThenInclude(q => q.ReadingQuestionOptions)
            .AsSplitQuery()
            .ToListAsync(); 
    }

    public async Task<ReadingTest?> GetByIdAsync(int id)
    {
        return await _context.ReadingTests
            .AsNoTracking()
            .Include(e => e.ReadingExercises.OrderBy(r=>r.Passage))
            .ThenInclude(a => a.ReadingQuestions)
            .ThenInclude(q => q.ReadingQuestionOptions)
            .FirstOrDefaultAsync(r => r.Id == id);;
    }


    public async Task<ReadingTest> AddAsync(ReadingTest readingTest)
    {
        await _context.ReadingTests.AddAsync(readingTest);
        await _context.SaveChangesAsync();
        return readingTest;
    }

    public async Task<ReadingTest> UpdateAsync(int id,ReadingTest readingTest)
    {
      var test =  await _context.ReadingTests.FindAsync(id);
      if (test == null)
      {
          return null;
      }
      test.Title = readingTest.Title;
      test.Level = readingTest.Level;
      test.ImageUrl=readingTest.ImageUrl;
      _context.ReadingTests.Update(test);
      await  _context.SaveChangesAsync();
      return test;
    }

    public async Task<bool> SetStatusAsync(int id, bool isActive)
    {
        var test = await _context.ReadingTests.FindAsync(id);
        if (test == null) return false;

        test.IsActive = isActive;
        // created_at trong MySQL có ON UPDATE CURRENT_TIMESTAMP: ghi lại mọi cột để ngày tạo không bị đổi.
        _context.ReadingTests.Update(test);
        await _context.SaveChangesAsync();
        return true;
    }

    // Người học đã nộp bài vẫn mở được đề đã ẩn để xem lại kết quả.
    public Task<bool> CanLearnerViewAsync(int testId, int userId) =>
        _context.ReadingTests.AnyAsync(t => t.Id == testId &&
            (t.IsActive || _context.UserReadingAttempts.Any(a => a.TestId == t.Id && a.UserId == userId)));

    public Task<bool> CanLearnerViewExerciseAsync(int exerciseId, int userId) =>
        _context.ReadingTests.AnyAsync(t => t.ReadingExercises.Any(e => e.Id == exerciseId) &&
            (t.IsActive || _context.UserReadingAttempts.Any(a => a.TestId == t.Id && a.UserId == userId)));

    public async Task<ReadingTest> DeleteAsync(int id)
    {
        var test = await _context.ReadingTests
            .Include(t => t.ReadingExercises)
            .ThenInclude(e => e.ReadingQuestions)
            .FirstOrDefaultAsync(t => t.Id == id);
        if (test == null)
        {
            return null;
        }
        _context.SoftDelete(test.ReadingExercises.SelectMany(e => e.ReadingQuestions));
        _context.SoftDelete(test.ReadingExercises);
        _context.SoftDelete(test);
        await _context.SaveChangesAsync();
        return test;
    }
}
