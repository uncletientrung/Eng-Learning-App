using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IUserListeningAttemptRepository
{
    Task<List<UserListeningAttempt>> GetAllAsync();

    Task<UserListeningAttempt?> GetByIdAsync(int id);

    Task<List<UserListeningAttempt>> GetByUserID(int userId);

    /// <summary>Mọi câu hỏi của đề kèm đáp án, dùng để chấm bài.</summary>
    Task<List<ListeningQuestion>> GetQuestionsAsync(int testId);

    Task<Dictionary<int, ListeningTest>> GetTestsAsync(IReadOnlyCollection<int> testIds);

    Task<UserListeningAttempt?> GetInProgressAttemptAsync(int userId, int testId, string mode);

    /// <summary>Tạo hoặc cập nhật bài đang làm dở. Câu hỏi không thuộc đề thì bỏ qua.</summary>
    Task SaveInProgressAttemptAsync(UserListeningAttempt attempt);

    Task DeleteInProgressAttemptAsync(int userId, int testId, string mode);

    /// <summary>Lưu bài đã chấm. Nếu đang có bài làm dở cùng cách làm thì chuyển chính bài đó thành đã nộp.</summary>
    Task<UserListeningAttempt> AddAsync(UserListeningAttempt listeningTest);

    Task<UserListeningAttempt> DeleteAsync(int id);
}