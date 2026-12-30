using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IUserReadingAttemptRepository
{
    Task<List<UserReadingAttempt>> GetAllAsync();
    
    Task<UserReadingAttempt?> GetByIdAsync(int id);
    
    Task<List<UserReadingAttempt>> GetByUserID(int userId);

    /// <summary>Mọi câu hỏi của đề kèm đáp án, dùng để chấm bài.</summary>
    Task<List<ReadingQuestion>> GetQuestionsAsync(int testId);

    Task<Dictionary<int, ReadingTest>> GetTestsAsync(IReadOnlyCollection<int> testIds);

    /// <summary>Số và tiêu đề Passage theo id bài đọc, không tải nội dung bài đọc.</summary>
    Task<Dictionary<int, (string Number, string Title)>> GetPassagesAsync(IReadOnlyCollection<int> testIds);

    Task<UserReadingAttempt?> GetInProgressAttemptAsync(int userId, int testId, string mode);

    /// <summary>Tạo hoặc cập nhật bài đang làm dở. Câu hỏi không thuộc đề thì bỏ qua.</summary>
    Task SaveInProgressAttemptAsync(UserReadingAttempt attempt);

    Task DeleteInProgressAttemptAsync(int userId, int testId, string mode);

    /// <summary>Lưu bài đã chấm. Nếu đang có bài làm dở cùng cách làm thì chuyển chính bài đó thành đã nộp.</summary>
    Task<UserReadingAttempt> AddAsync(UserReadingAttempt readingTest);

    Task<UserReadingAttempt> DeleteAsync(int id);
    
    
}