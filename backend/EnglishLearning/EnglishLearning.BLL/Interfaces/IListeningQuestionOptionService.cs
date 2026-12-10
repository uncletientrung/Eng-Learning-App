using EnglishLearning.BLL.DTOs;

namespace EnglishLearning.BLL.Interfaces;

public interface IListeningQuestionOptionService
{
    Task<List<ListeningQuestionOptionDTO>> GetAllAsync(int questionId);
    Task<ListeningQuestionOptionDTO> GetById(int optionid);
    Task<ListeningQuestionOptionDTO> AddAsync(ListeningQuestionOptionDTO listeningQuestionOptionDTO);
    Task<ListeningQuestionOptionDTO> UpdateAsync(int optionid,ListeningQuestionOptionDTO listeningQuestionOptionDTO);
    Task<ListeningQuestionOptionDTO> DeleteAsync(int optionid);
}