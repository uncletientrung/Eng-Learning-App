using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IReadingQuestionRepository
{
    Task <List<ReadingQuestion>> getAllAsync(int id);
    Task<ReadingQuestion?> getbyIdAsync(int id,int questionId);
    /// <summary>Số câu của đề (mỗi ô trống, mỗi đáp án đúng là một câu), tách riêng câu đang sửa.</summary>
    Task<(int Others, int Current)> CountTestQuestionsAsync(int exerciseId, int? questionId = null);
    /// <summary>Số câu của mọi câu trong đề chứa bài này, theo id câu hỏi. Không có bài thì trả về null.</summary>
    Task<Dictionary<int, byte>?> GetTestQuestionNumbersAsync(int exerciseId);
    /// <summary>Bài chứa câu hỏi này. Không có câu hỏi thì trả về null.</summary>
    Task<int?> GetExerciseIdAsync(int questionId);
    Task<ReadingQuestion> AddAsync(ReadingQuestion readingQuestion);
    Task<ReadingQuestion> UpdateAsync(int id,ReadingQuestion readingQuestion);
    Task<ReadingQuestion> DeleteAsync(int id);
    
}