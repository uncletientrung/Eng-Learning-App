using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IListeningQuestionRepository
{
    Task<List<ListeningQuestion>> GetAllAsync(int id);
    Task<ListeningQuestion?> GetbyIdAsync(int id, int questionId);
    /// <summary>Số câu của đề (mỗi ô trống, mỗi đáp án đúng là một câu), tách riêng câu đang sửa.</summary>
    Task<(int Others, int Current)> CountTestQuestionsAsync(int exerciseId, int? questionId = null);
    Task<ListeningQuestion> AddAsync(ListeningQuestion listeningQuestion);
    Task<ListeningQuestion> UpdateAsync(int id, ListeningQuestion listeningQuestion);
    Task<ListeningQuestion> DeleteAsync(int id);
}