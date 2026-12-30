using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class ReadingExerciseService: IReadingExerciseService
{
    private readonly IReadingExerciseRepository _readingExerciseRepository;

    public ReadingExerciseService(IReadingExerciseRepository readingExerciseRepository)
    {
        _readingExerciseRepository = readingExerciseRepository;
    }

    public async Task<List<ReadingExerciseDTO>> GetAllAsync(int id)
    {
        var result = await _readingExerciseRepository.GetAllAsync(id);
        return result.Select(e => new ReadingExerciseDTO
        {
            Id = e.Id,
            title = e.Title,
            Content = e.Content,
            Imageurl = e.ImageUrl,
            Passage = e.Passage,
            TopicId = e.TopicId,
            TopicName = e.Topic?.Name,
            ReadingTestId = e.ReadingTestId,
            CreatedAt = e.CreatedAt,
            ReadingQuestions = e.ReadingQuestions.Select(a => new ReadingQuestionDTO
            {
                Id = a.Id,
                QuestionNumber = a.QuestionNumber,
                QuestionType = a.QuestionType,
                QuestionText = a.QuestionText,
                Explanation = a.Explanation,
                ExerciseId = a.ExerciseId,
                RequiredAnswers = Math.Max(1, a.ReadingQuestionOptions.Count(o => o.IsCorrect)),
                ReadingQuestionOptions = a.ReadingQuestionOptions.Select(q => new ReadingQuestionOptionDTO
                {
                    Id = q.Id,
                    IsCorrect = q.IsCorrect,
                    OptionKey = q.OptionKey,
                    OptionText = q.OptionText,
                    QuestionId = q.QuestionId
                }).ToList()
            }).ToList()
        }).ToList();
    }

    public async Task<ReadingExerciseDTO?> GetByIdAsync(int exerciseId)
    {
        var result = await _readingExerciseRepository.GetByIdAsync(exerciseId);
        if (result == null)
        {
            return null;
        }
        else
        {
            return new ReadingExerciseDTO
            {
                Id = result.Id,
                title = result.Title,
                Content = result.Content,
                Imageurl = result.ImageUrl,
                Passage = result.Passage,
                TopicId= result.TopicId,
                TopicName = result.Topic?.Name,
                ReadingTestId = result.ReadingTestId,
                CreatedAt = result.CreatedAt,
                ReadingQuestions = result.ReadingQuestions.Select(a => new ReadingQuestionDTO
                {
                    Id = a.Id,
                    QuestionNumber = a.QuestionNumber,
                    QuestionType = a.QuestionType,
                    QuestionText = a.QuestionText,
                    Explanation = a.Explanation,
                    ExerciseId = a.ExerciseId,
                    RequiredAnswers = Math.Max(1, a.ReadingQuestionOptions.Count(o => o.IsCorrect)),
                    ReadingQuestionOptions = a.ReadingQuestionOptions.Select(q => new ReadingQuestionOptionDTO
                    {
                        Id = q.Id,
                        IsCorrect = q.IsCorrect,
                        OptionKey = q.OptionKey,
                        OptionText = q.OptionText,
                        QuestionId = q.QuestionId
                    }).ToList()
                }).ToList()
            };
        }
    }

    // Mỗi đề chỉ có một Passage cho mỗi số thứ tự.
    private async Task EnsurePassageIsFreeAsync(int testId, string passage)
    {
        if (await _readingExerciseRepository.PassageExistsAsync(testId, passage))
            throw new InvalidOperationException($"Đề này đã có Passage {passage}. Hãy chọn Passage khác.");
    }

    public async Task<ReadingExerciseDTO> AddAsync(ReadingExerciseDTO readingExerciseDTO)
    {
        await EnsurePassageIsFreeAsync(readingExerciseDTO.ReadingTestId, readingExerciseDTO.Passage);
        var result = new ReadingExercise
        {
            Title = readingExerciseDTO.title,
            Content = readingExerciseDTO.Content,
            ImageUrl = readingExerciseDTO.Imageurl,
            Passage = readingExerciseDTO.Passage,
            ReadingTestId = readingExerciseDTO.ReadingTestId,
            TopicId = readingExerciseDTO.TopicId,
            CreatedAt = DateTime.Now,
        };
        await _readingExerciseRepository.AddAsync(result);
        return new ReadingExerciseDTO
        {
            Id = result.Id,
            title = readingExerciseDTO.title,
            Content = readingExerciseDTO.Content,
            Imageurl = readingExerciseDTO.Imageurl,
            Passage = readingExerciseDTO.Passage,
            ReadingTestId =readingExerciseDTO.ReadingTestId,
            TopicId= readingExerciseDTO.TopicId,
            CreatedAt =  DateTime.Now,
        };
    }

    public async Task<ReadingExerciseDTO> UpdateAsync(int id, ReadingExerciseDTO readingExerciseDTO)
    {
        var current = await _readingExerciseRepository.GetByIdAsync(id);
        if (current == null)
        {
            return null;
        }
        // Chỉ kiểm tra khi đổi số, để Passage trùng tạo từ trước vẫn sửa được nội dung.
        if (current.Passage != readingExerciseDTO.Passage)
            await EnsurePassageIsFreeAsync(current.ReadingTestId, readingExerciseDTO.Passage);

        var test = new ReadingExercise
        {
            Id = readingExerciseDTO.Id,
            Content = readingExerciseDTO.Content,
            ImageUrl = readingExerciseDTO.Imageurl,
            Passage = readingExerciseDTO.Passage,
            Title = readingExerciseDTO.title,
            TopicId = readingExerciseDTO.TopicId,
        };
        var result = await _readingExerciseRepository.UpdateAsync(id, test);
        if (result == null)
        {
            return null;
        }
        
        return new ReadingExerciseDTO
        {
            Id = result.Id,
            title = result.Title,
            Content = result.Content,
            Imageurl = result.ImageUrl,
            Passage = result.Passage,
            ReadingTestId = result.ReadingTestId,
            TopicId = result.TopicId,
            CreatedAt = result.CreatedAt,

        };
    }

    public async Task<ReadingExerciseDTO> DeleteAsync(int id)
    {
        var result = await _readingExerciseRepository.DeleteAsync(id);
        if (result == null)
        {
            return null;
        }
        return new ReadingExerciseDTO
        {
            Id = result.Id,
            title = result.Title,
            Content = result.Content,
            Imageurl = result.ImageUrl,
            Passage = result.Passage,
            ReadingTestId = result.ReadingTestId,
            TopicId = result.TopicId,
            CreatedAt = result.CreatedAt,
        };
        
    }
}