using EnglishLearning.BLL.DTOs;

namespace EnglishLearning.BLL.Interfaces;

public interface IListeningFillBlankService
{
    Task<List<ListeningFillBlankDTO>> GetAllAsync(int questionId);

    Task<ListeningFillBlankDTO?> GetById(int id);

    Task<ListeningFillBlankDTO> AddAsync(
        ListeningFillBlankDTO listeningFillBlankAnswerDTO);

    Task<ListeningFillBlankDTO?> UpdateAsync(
        int id,
        ListeningFillBlankDTO listeningFillBlankAnswerDTO);

    Task<ListeningFillBlankDTO?> DeleteAsync(int id);
}