using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public class ReadingExerciseRepository: IReadingExerciseRepository
{
    public readonly AppDbContext _context;

    public ReadingExerciseRepository(AppDbContext context)
    {
        _context = context;
    }

   public Task<List<ReadingExercise>> GetAllAsync(int id)
    {
        return _context.ReadingExercises
            .AsNoTracking()
            .Where(a => a.ReadingTestId ==id )
            .OrderBy(a => a.Passage)
            .Include(a => a.Topic)
            .Include(a => a.ReadingQuestions)
            .ThenInclude(a => a.ReadingQuestionOptions)
            .ToListAsync();
    }

   public Task<ReadingExercise?> GetByIdAsync( int exerciseId)
   {
       return _context.ReadingExercises
           .AsNoTracking()
           .Include(a => a.Topic)
           .Include(a => a.ReadingQuestions)
           .ThenInclude(a => a.ReadingQuestionOptions)
           .FirstOrDefaultAsync(e => e.Id == exerciseId);
   }

   public Task<bool> PassageExistsAsync(int testId, string passage)
   {
       return _context.ReadingExercises.AnyAsync(e => e.ReadingTestId == testId && e.Passage == passage);
   }

   public async Task<ReadingExercise> AddAsync(ReadingExercise readingExercise)
   {
       await _context.ReadingExercises.AddAsync(readingExercise);
       await _context.SaveChangesAsync();
       return readingExercise;
   }

   public async Task<ReadingExercise> UpdateAsync(int id, ReadingExercise readingExercise)
   {
       var result = await _context.ReadingExercises.FindAsync(id);
       if (result == null)
       {
           return null;
       }
       
           result.Title=readingExercise.Title;
           result.TopicId=readingExercise.TopicId;
           result.Passage=readingExercise.Passage;
           // Form sửa Passage không có ô ảnh: không gửi ảnh thì giữ ảnh cũ.
           if (!string.IsNullOrWhiteSpace(readingExercise.ImageUrl))
               result.ImageUrl = readingExercise.ImageUrl;
           result.Content = readingExercise.Content;
           _context.ReadingExercises.Update(result);
           await _context.SaveChangesAsync();
           return result;

   }

   public async Task<ReadingExercise> DeleteAsync(int id)
   {
       var result = await _context.ReadingExercises
           .Include(e => e.ReadingQuestions)
           .FirstOrDefaultAsync(e => e.Id == id);
       if (result == null)
       {
           return null;
       }
       _context.SoftDelete(result.ReadingQuestions);
       _context.SoftDelete(result);
       await _context.SaveChangesAsync();
       return result;
   }
   
}