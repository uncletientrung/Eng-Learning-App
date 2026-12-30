using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IReadingTestRepository
{
    Task<List<ReadingTest>> GetAllAsync();
    
    Task<ReadingTest?> GetByIdAsync(int id);
    
    Task<ReadingTest> AddAsync(ReadingTest readingTest);
    
    Task<ReadingTest> UpdateAsync(int id,ReadingTest readingTest);
    
    Task<ReadingTest> DeleteAsync(int id);

    Task<bool> SetStatusAsync(int id, bool isActive);

    Task<bool> CanLearnerViewAsync(int testId, int userId);

    Task<bool> CanLearnerViewExerciseAsync(int exerciseId, int userId);
}