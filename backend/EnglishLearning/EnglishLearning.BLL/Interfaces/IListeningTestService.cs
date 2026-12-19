using EnglishLearning.BLL.DTOs;
using EnglishLearning.DAL.Entities;

namespace EnglishLearning.BLL.Interfaces;

public interface IListeningTestService
{
    
    Task<List<ListeningTestDTO>> GetAllAsync();
    Task<ListeningTestDTO> GetByIdAsync(int id);
    Task<ListeningTestDTO> AddAsync(ListeningTestDTO listeningTest);
    Task<ListeningTestDTO> UpdateAsync(int id,ListeningTestDTO listeningTest);
    
    Task<ListeningTestDTO> DeleteAsync(int id);
    Task<bool> SetStatusAsync(int id, bool isActive);
    Task<bool> CanLearnerViewAsync(int testId, int userId);
    Task<bool> CanLearnerViewExerciseAsync(int exerciseId, int userId);
}