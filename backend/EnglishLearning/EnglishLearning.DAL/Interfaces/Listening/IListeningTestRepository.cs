using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface IListeningTestRepository
{
    Task<List<ListeningTest>> GetAllAsync();

    Task<ListeningTest?> GetByIdAsync(int id);

    Task<ListeningTest> AddAsync(ListeningTest listeningTest);

    Task<ListeningTest> UpdateAsync(int id, ListeningTest listeningTest);

    Task<ListeningTest> DeleteAsync(int id);

    Task<bool> SetStatusAsync(int id, bool isActive);

    Task<bool> CanLearnerViewAsync(int testId, int userId);

    Task<bool> CanLearnerViewExerciseAsync(int exerciseId, int userId);
}