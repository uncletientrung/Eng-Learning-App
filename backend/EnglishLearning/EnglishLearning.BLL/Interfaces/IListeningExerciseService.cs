using EnglishLearning.BLL.DTOs;

namespace EnglishLearning.BLL.Interfaces;

public interface IListeningExerciseService
{
    Task<List<ListeningExerciseDTO>> GetAllAsync(int id);
    Task<ListeningExerciseDTO?> GetByIdAsync(int exerciseId);
    Task<ListeningExerciseDTO> AddAsync(ListeningExerciseDTO listeningExerciseDTO);
    
    Task<ListeningExerciseDTO> UpdateAsync(int id,ListeningExerciseDTO listeningExerciseDTO);
    Task<ListeningExerciseDTO> DeleteAsync(int id);
    
}