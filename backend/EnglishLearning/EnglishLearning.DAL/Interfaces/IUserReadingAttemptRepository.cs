using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IUserReadingAttemptRepository
{
    Task<List<UserReadingAttempt>> GetAllAsync();
    
    Task<UserReadingAttempt?> GetByIdAsync(int id);
    
    Task<List<UserReadingAttempt>> GetByUserID(int userId);

    /// <summary>Mọi câu hỏi của đề kèm đáp án, dùng để chấm bài.</summary>
    Task<List<ReadingQuestion>> GetQuestionsAsync(int testId);
    Task <UserReadingAttempt> AddAsync(UserReadingAttempt readingTest);
    
    Task<UserReadingAttempt> DeleteAsync(int id);
    
    
}