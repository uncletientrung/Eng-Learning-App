using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.DTOs.SpeakingExercises;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class SpeakingExerciseService : ISpeakingExerciseService
{
    private readonly ISpeakingExerciseRepository _repository;

    public SpeakingExerciseService(
        ISpeakingExerciseRepository repository)
    {
        _repository = repository;
    }

    public async Task<List<SpeakingExerciseDto>> GetAllAsync()
    {
        var exercises = await _repository.GetAllAsync();

        return exercises.Select(e => new SpeakingExerciseDto
        {
            Id = e.Id,
            TopicId = e.TopicId,
            Title = e.Title,
            SpeakingType = e.SpeakingType,
            CreatedAt = e.CreatedAt,
            IsActive = e.IsActive,
            Topic = e.Topic == null ? null : new TopicDto
            {
                Id = e.Topic.Id,
                Name = e.Topic.Name,
                Description = e.Topic.Description,
                ModuleType = e.Topic.ModuleType,
                CreateBy = e.Topic.CreateBy,
                CreateByUserId = e.Topic.CreateByUserId
            }
        }).ToList();
    }

    public async Task<List<SpeakingExerciseDto>> GetAllWithQuestionsAsync()
    {
        var exercises = await _repository.GetAllWithQuestionsAsync();

        return exercises.Select(e => new SpeakingExerciseDto
        {
            Id = e.Id,
            TopicId = e.TopicId,
            Title = e.Title,
            SpeakingType = e.SpeakingType,
            CreatedAt = e.CreatedAt,
            IsActive = e.IsActive,
            Topic = e.Topic == null ? null : new TopicDto
            {
                Id = e.Topic.Id,
                Name = e.Topic.Name,
                Description = e.Topic.Description,
                ModuleType = e.Topic.ModuleType,
                CreateBy = e.Topic.CreateBy,
                CreateByUserId = e.Topic.CreateByUserId
            },
            Questions = e.Questions.OrderBy(q => q.QuestionNumber).Select(q => new SpeakingQuestionDto
            {
                Id = q.Id,
                ExerciseId = q.ExerciseId,
                QuestionNumber = q.QuestionNumber,
                QuestionText = q.QuestionText,
                Cues = q.Cues,
                Closing = q.Closing,
                PreparationTime = q.PreparationTime,
                ResponseTime = q.ResponseTime
            }).ToList()
        }).ToList();
    }

    public async Task<SpeakingExerciseDto?> GetByIdAsync(int id)
    {
        if (id <= 0)
        {
            throw new ArgumentException("ID không hợp lệ.", nameof(id));
        }

        var exercise = await _repository.GetByIdAsync(id);

        if (exercise == null)
        {
            return null;
        }

        return new SpeakingExerciseDto
        {
            Id = exercise.Id,
            TopicId = exercise.TopicId,
            Title = exercise.Title,
            SpeakingType = exercise.SpeakingType,
            CreatedAt = exercise.CreatedAt,
            IsActive = exercise.IsActive,
            Topic = exercise.Topic == null ? null : new TopicDto
            {
                Id = exercise.Topic.Id,
                Name = exercise.Topic.Name,
                Description = exercise.Topic.Description,
                ModuleType = exercise.Topic.ModuleType,
                CreateBy = exercise.Topic.CreateBy,
                CreateByUserId = exercise.Topic.CreateByUserId
            },
            Questions = exercise.Questions.OrderBy(q => q.QuestionNumber).Select(q => new SpeakingQuestionDto
            {
                Id = q.Id,
                ExerciseId = q.ExerciseId,
                QuestionNumber = q.QuestionNumber,
                Cues = q.Cues,
                Closing = q.Closing,
                QuestionText = q.QuestionText,
                PreparationTime = q.PreparationTime,
                ResponseTime = q.ResponseTime
            }).ToList()
        };
    }

    public Task<bool> CanLearnerViewAsync(int id, int userId) =>
        _repository.CanLearnerViewAsync(id, userId);
}
