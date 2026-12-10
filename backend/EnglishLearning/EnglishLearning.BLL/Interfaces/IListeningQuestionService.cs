using EnglishLearning.BLL.DTOs;

namespace EnglishLearning.BLL.Interfaces;

public interface IListeningQuestionService
{
    Task<List<ListeningQuestionDTO>> GetAllAsync(int id);
    Task<ListeningQuestionDTO> GetByIdAsync(int id,int exerciseId);
    Task<ListeningQuestionDTO> AddAsync(int exerciseId,ListeningQuestionDTO listeningQuestionDTO);
    Task<ListeningQuestionDTO> UpdateAsync(int questionId,ListeningQuestionDTO listeningQuestionDTO);
    Task<ListeningQuestionDTO> DeleteAsync(int questionId);
    
}