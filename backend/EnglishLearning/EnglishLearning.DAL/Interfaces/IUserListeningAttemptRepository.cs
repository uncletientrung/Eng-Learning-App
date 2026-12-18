using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IUserListeningAttemptRepository
{
    Task<List<UserListeningAttempt>> GetAllAsync();

    Task<UserListeningAttempt?> GetByIdAsync(int id);

    Task<List<UserListeningAttempt>> GetByUserID(int userId);

    /// <summary>Mọi câu hỏi của đề kèm đáp án, dùng để chấm bài.</summary>
    Task<List<ListeningQuestion>> GetQuestionsAsync(int testId);

    Task<UserListeningAttempt> AddAsync(UserListeningAttempt listeningTest);

    Task<UserListeningAttempt> DeleteAsync(int id);
}