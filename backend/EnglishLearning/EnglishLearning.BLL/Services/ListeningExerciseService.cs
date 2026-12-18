using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class ListeningExerciseService: IListeningExerciseService
{
    private readonly IListeningExerciseRepository _listeningExerciseRepository;

    public ListeningExerciseService(IListeningExerciseRepository listeningExerciseRepository)
    {
        _listeningExerciseRepository = listeningExerciseRepository;
    }

    public async Task<List<ListeningExerciseDTO>> GetAllAsync(int id)
    {
        var result = await _listeningExerciseRepository.GetAllAsync(id);
        return result.Select(e => new ListeningExerciseDTO
        {
            Id = e.Id,
            title = e.Title,
            Transcript = e.Transcript,
            AudioUrl = e.AudioUrl,
            AudioType = e.AudioType,
            Imageurl = e.ImageUrl,
            level = e.Level,
            Part = e.Passage,
            TopicId = e.TopicId,
            TopicName = e.Topic?.Name,
            ListeningTestId = e.ListeningTestId,
            CreatedAt = e.CreatedAt,
            ListeningQuestions = e.ListeningQuestions.Select(a => new ListeningQuestionDTO
            {
                Id = a.Id,
                QuestionNumber = a.QuestionNumber,
                QuestionType = a.QuestionType,
                QuestionText = a.QuestionText,
                Explanation = a.Explanation,
                ExerciseId = a.ExerciseId,
                RequiredAnswers = Math.Max(1, a.ListeningQuestionOptions.Count(o => o.IsCorrect)),
            }).ToList()
        }).ToList();
    }

    public async Task<ListeningExerciseDTO?> GetByIdAsync(int exerciseId)
    {
        var result = await _listeningExerciseRepository.GetByIdAsync(exerciseId);
        if (result == null)
        {
            return null;
        }
        else
        {
            return new ListeningExerciseDTO
            {
                Id = result.Id,
                title = result.Title,
                Transcript = result.Transcript,
                AudioUrl = result.AudioUrl,
                AudioType = result.AudioType,
                Imageurl = result.ImageUrl,
                level = result.Level,
                Part = result.Passage,
                TopicId= result.TopicId,
                TopicName = result.Topic?.Name,
                ListeningTestId = result.ListeningTestId,
                CreatedAt = result.CreatedAt,
                ListeningQuestions = result.ListeningQuestions.Select(a => new ListeningQuestionDTO
                {
                    Id = a.Id,
                    QuestionNumber = a.QuestionNumber,
                    QuestionType = a.QuestionType,
                    QuestionText = a.QuestionText,
                    Explanation = a.Explanation,
                    ExerciseId = a.ExerciseId,
                    RequiredAnswers = Math.Max(1, a.ListeningQuestionOptions.Count(o => o.IsCorrect)),
                }).ToList()
            };
        }
    }

    public async Task<ListeningExerciseDTO> AddAsync(ListeningExerciseDTO listeningExerciseDTO)
    {
        var result = new ListeningExercise
        {
            Title = listeningExerciseDTO.title,
            Transcript = listeningExerciseDTO.Transcript,
            AudioUrl = listeningExerciseDTO.AudioUrl,
            AudioType = listeningExerciseDTO.AudioType,
            ImageUrl = listeningExerciseDTO.Imageurl,
            Level = listeningExerciseDTO.level,
            Passage = listeningExerciseDTO.Part,
            ListeningTestId = listeningExerciseDTO.ListeningTestId,
            TopicId = listeningExerciseDTO.TopicId,
            CreatedAt = DateTime.Now,
        };
        await _listeningExerciseRepository.AddAsync(result);
        return new ListeningExerciseDTO
        {
            Id = result.Id,
            title = result.Title,
            Transcript = result.Transcript,
            AudioUrl = result.AudioUrl,
            AudioType = result.AudioType,
            Imageurl = result.ImageUrl,
            level=result.Level,
            Part = result.Passage,
            ListeningTestId =result.ListeningTestId,
            TopicId= result.TopicId,
            CreatedAt = result.CreatedAt,
        };
    }

    public async Task<ListeningExerciseDTO> UpdateAsync(int id, ListeningExerciseDTO listeningExerciseDTO)
    {
        var test = new ListeningExercise
        {
            Id = listeningExerciseDTO.Id,
            Transcript = listeningExerciseDTO.Transcript,
            AudioUrl = listeningExerciseDTO.AudioUrl,
            AudioType = listeningExerciseDTO.AudioType,
            ImageUrl = listeningExerciseDTO.Imageurl,
            Level = listeningExerciseDTO.level,
            Passage = listeningExerciseDTO.Part,
            Title = listeningExerciseDTO.title,
            TopicId = listeningExerciseDTO.TopicId,
        };
        var result = await _listeningExerciseRepository.UpdateAsync(id, test);
        
        if (result == null)
            throw new KeyNotFoundException("Listening exercise not found.");

        return new ListeningExerciseDTO
        {
            Id = result.Id,
            title = result.Title,
            Transcript = result.Transcript,
            AudioUrl = result.AudioUrl,
            AudioType = result.AudioType,
            Imageurl = result.ImageUrl,
            level = result.Level,
            Part = result.Passage,
            ListeningTestId = result.ListeningTestId,
            TopicId = result.TopicId,
            CreatedAt = result.CreatedAt,

        };
    }

    public async Task<ListeningExerciseDTO> DeleteAsync(int id)
    {
        var result = await _listeningExerciseRepository.DeleteAsync(id);
        return new ListeningExerciseDTO
        {
            Id = result.Id,
            title = result.Title,
            Transcript = result.Transcript,
            AudioUrl = result.AudioUrl,
            AudioType = result.AudioType,
            Imageurl = result.ImageUrl,
            level = result.Level,
            Part = result.Passage,
            ListeningTestId = result.ListeningTestId,
            TopicId = result.TopicId,
            CreatedAt = result.CreatedAt,
        };
        
    }
}