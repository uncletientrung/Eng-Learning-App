using EnglishLearning.BLL.DTOs;
using EnglishLearning.DAL.Entities;

namespace EnglishLearning.BLL.Interfaces;

public interface IReadingTestService
{
    
    Task<List<ReadingTestDTO>> GetAllAsync();
    Task<ReadingTestDTO?> GetByIdAsync(int id);
    Task<ReadingTestDTO> AddAsync(ReadingTestDTO readingTest);
    Task<ReadingTestDTO> UpdateAsync(int id,ReadingTestDTO readingTest);
    
    Task<ReadingTestDTO> DeleteAsync(int id);
    Task<bool> SetStatusAsync(int id, bool isActive);
    Task<bool> CanLearnerViewAsync(int testId, int userId);
    Task<bool> CanLearnerViewExerciseAsync(int exerciseId, int userId);
}