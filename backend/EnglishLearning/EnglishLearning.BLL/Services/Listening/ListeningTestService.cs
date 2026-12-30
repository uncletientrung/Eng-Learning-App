using System.Collections.Immutable;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class ListeningTestService : IListeningTestService
{
    IListeningTestRepository _repository;
    public ListeningTestService(IListeningTestRepository repository)
    {
        _repository = repository;
    }

    public async Task<List<ListeningTestDTO>> GetAllAsync()
    {
        var list = await _repository.GetAllAsync();
        return list.Select(e => new ListeningTestDTO
        {
            Id = e.Id,
            Title = e.Title,
            level = e.Level,
            image_url = e.ImageUrl,
            CreatedAt = e.CreatedAt,
            IsActive = e.IsActive,
            listeningExercises = e.ListeningExercises.Select(a => new ListeningExerciseDTO
            {
                Id = a.Id,
                Transcript = a.Transcript,
                AudioUrl = a.AudioUrl,
                AudioType = a.AudioType,
                Imageurl = a.ImageUrl,
                level = a.Level,
                CreatedAt = a.CreatedAt,
                Part = a.Passage,
                ListeningTestId = a.ListeningTestId,
                title = a.Title,
                TopicId = a.TopicId,
                TopicName = a.Topic?.Name,
                ListeningQuestions = a.ListeningQuestions.Select(q => new ListeningQuestionDTO
                {
                    Id = q.Id,
                    QuestionNumber = q.QuestionNumber,
                    QuestionType = q.QuestionType,
                    QuestionText = q.QuestionText,
                    Explanation = q.Explanation,
                    ExerciseId = q.ExerciseId,
                    RequiredAnswers = Math.Max(1, q.ListeningQuestionOptions.Count(o => o.IsCorrect)),
                }).ToList()
            }).ToList()
        }).ToList();
    }

    public async Task<ListeningTestDTO> GetByIdAsync(int id)
    {
        var test = await _repository.GetByIdAsync(id);
        if (test == null)
        {
            return null;
        }
        return new ListeningTestDTO
        {
            Id = test.Id,
            Title = test.Title,
            level = test.Level,
            image_url = test.ImageUrl,
            CreatedAt = test.CreatedAt,
            IsActive = test.IsActive,
            listeningExercises = test.ListeningExercises.Select( a => new ListeningExerciseDTO
            {
                Id=a.Id,
                Transcript = a.Transcript,
                AudioUrl = a.AudioUrl,
                AudioType = a.AudioType,
                Imageurl = a.ImageUrl,
                level=a.Level,
                CreatedAt = a.CreatedAt,
                Part = a.Passage,
                ListeningTestId = a.ListeningTestId,
                title = a.Title,
                TopicId= a.TopicId,
                TopicName = a.Topic?.Name,
                ListeningQuestions = a.ListeningQuestions.Select(q => new ListeningQuestionDTO
                {
                    Id = q.Id,
                    QuestionNumber = q.QuestionNumber,
                    QuestionType = q.QuestionType,
                    QuestionText = q.QuestionText,
                    Explanation = q.Explanation,
                    ExerciseId = q.ExerciseId,
                    RequiredAnswers = Math.Max(1, q.ListeningQuestionOptions.Count(o => o.IsCorrect)),
                }).ToList()
            }).ToList()
        };  
    }

    public async Task<ListeningTestDTO> AddAsync(ListeningTestDTO listeningTest)
    {
        var test = new ListeningTest
        {
            Title = listeningTest.Title,
            Level = listeningTest.level,
            ImageUrl = listeningTest.image_url,
            CreatedAt = DateTime.Now,
            
        };
        await _repository.AddAsync(test);

        return new ListeningTestDTO
        {
            Id = test.Id,
            Title = test.Title,
            level = test.Level,
            image_url = test.ImageUrl,
            CreatedAt = test.CreatedAt,
            IsActive = test.IsActive,
        };

    }

    public async Task<ListeningTestDTO> UpdateAsync(int id, ListeningTestDTO listeningTest)
    {
        var test = new ListeningTest
        {
            Title = listeningTest.Title,
            Level = listeningTest.level,
            ImageUrl = listeningTest.image_url,
        };
        var result = await _repository.UpdateAsync(id, test);
        if (result == null)
        {
            return null; 
        }
        return new ListeningTestDTO
        {
            Id = result.Id,
            Title = result.Title,
            level = result.Level,
            image_url = result.ImageUrl,
            CreatedAt = result.CreatedAt,
            IsActive = result.IsActive,
        };
    }

    public Task<bool> SetStatusAsync(int id, bool isActive) => _repository.SetStatusAsync(id, isActive);

    public Task<bool> CanLearnerViewAsync(int testId, int userId) =>
        _repository.CanLearnerViewAsync(testId, userId);

    public Task<bool> CanLearnerViewExerciseAsync(int exerciseId, int userId) =>
        _repository.CanLearnerViewExerciseAsync(exerciseId, userId);

    public async Task<ListeningTestDTO> DeleteAsync(int id)
    {
       var test= await _repository.DeleteAsync(id);
       if (test == null)
       {
           return null;
       }
       return new ListeningTestDTO
       {
           Id = test.Id,
           Title = test.Title,
           level = test.Level,
           CreatedAt = test.CreatedAt,
       };
    }
}
