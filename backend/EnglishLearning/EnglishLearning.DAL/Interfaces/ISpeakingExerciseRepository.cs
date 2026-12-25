using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface ISpeakingExerciseRepository
{
    Task<List<SpeakingExercise>> GetAllAsync();

    Task<List<SpeakingExercise>> GetAllWithQuestionsAsync();

    Task<SpeakingExercise?> GetByIdAsync(int id);

    /// <summary>Đề đang mở, hoặc đề đã ẩn mà học viên từng làm.</summary>
    Task<bool> CanLearnerViewAsync(int id, int userId);
}