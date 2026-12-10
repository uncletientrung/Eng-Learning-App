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
}