using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class ReadingQuestionService : iReadingQuestionService
{
    private readonly IReadingQuestionRepository _readingQuestionRepository;

    public ReadingQuestionService(IReadingQuestionRepository readingQuestionRepository)
    {
        _readingQuestionRepository = readingQuestionRepository;
    }

    public async Task<List<ReadingQuestionDTO>> GetAllAsync(int id)
    {
        var result = await _readingQuestionRepository.getAllAsync(id);
        return result.Select(ToDTO).ToList();
    }

    public async Task<ReadingQuestionDTO?> GetByIdAsync(int id, int exerciseId)
    {
        var result = await _readingQuestionRepository.getbyIdAsync(id, exerciseId);
        return result == null ? null : ToDTO(result);
    }

    public async Task<ReadingQuestionDTO> AddAsync(int exerciseId, ReadingQuestionDTO readingQuestionDTO)
    {
        var question = BuildQuestion(readingQuestionDTO, exerciseId);
        var numbers = await _readingQuestionRepository.GetTestQuestionNumbersAsync(exerciseId)
            ?? throw new KeyNotFoundException("Không tìm thấy Passage.");
        ExamGrader.EnsureQuestionNumber(numbers, 0, question.QuestionNumber);
        ExamGrader.EnsureTestLimit(
            await _readingQuestionRepository.CountTestQuestionsAsync(exerciseId), ExamGrader.Grade(question, null).MaxPoints);
        await _readingQuestionRepository.AddAsync(question);
        return ToDTO(question);
    }

    public async Task<ReadingQuestionDTO?> UpdateAsync(int questionId, ReadingQuestionDTO readingQuestionDTO)
    {
        var question = BuildQuestion(readingQuestionDTO, exerciseId: 0);
        var exerciseId = await _readingQuestionRepository.GetExerciseIdAsync(questionId);
        if (exerciseId == null)
        {
            return null;
        }

        var numbers = await _readingQuestionRepository.GetTestQuestionNumbersAsync(exerciseId.Value) ?? [];
        ExamGrader.EnsureQuestionNumber(numbers, questionId, question.QuestionNumber);
        // Tham số đầu là id bài đọc, không cần khi đã có id câu hỏi.
        ExamGrader.EnsureTestLimit(
            await _readingQuestionRepository.CountTestQuestionsAsync(0, questionId), ExamGrader.Grade(question, null).MaxPoints);
        var result = await _readingQuestionRepository.UpdateAsync(questionId, question);
        return result == null ? null : ToDTO(result);
    }

    public async Task<ReadingQuestionDTO?> DeleteAsync(int questionId)
    {
        var question = await _readingQuestionRepository.DeleteAsync(questionId);
        return question == null ? null : ToDTO(question);
    }

    private static ReadingQuestion BuildQuestion(ReadingQuestionDTO dto, int exerciseId)
    {
        var question = new ReadingQuestion
        {
            QuestionNumber = dto.QuestionNumber,
            QuestionType = dto.QuestionType,
            QuestionText = dto.QuestionText,
            Explanation = dto.Explanation,
            ExerciseId = exerciseId,
        };
        if (dto.QuestionType == "Fill-in-Blank")
        {
            ExamGrader.EnsureBlankAnswers(dto.FillinBlanksAnswers?.Select(a => a.CorrectAnswer));
            foreach (var answer in dto.FillinBlanksAnswers!)
            {
                question.FillinBlanksAnswers!.Add(new ReadingFillBlankAnswer
                {
                    BlankNumber = answer.BlankNumber,
                    CorrectAnswer = answer.CorrectAnswer,
                });
            }
        }
        else
        {
            ExamGrader.EnsureOptions(dto.ReadingQuestionOptions?.Select(o => ((string?)o.OptionText, o.IsCorrect)));
            foreach (var option in dto.ReadingQuestionOptions!)
            {
                question.ReadingQuestionOptions.Add(new ReadingQuestionOption
                {
                    OptionKey = option.OptionKey,
                    OptionText = option.OptionText,
                    IsCorrect = option.IsCorrect,
                });
            }
        }

        return question;
    }

    private static ReadingQuestionDTO ToDTO(ReadingQuestion question) => new()
    {
        Id = question.Id,
        QuestionNumber = question.QuestionNumber,
        QuestionType = question.QuestionType,
        QuestionText = question.QuestionText,
        Explanation = question.Explanation,
        ExerciseId = question.ExerciseId,
        RequiredAnswers = Math.Max(1, question.ReadingQuestionOptions.Count(o => o.IsCorrect)),
        ReadingQuestionOptions = question.ReadingQuestionOptions.Select(a => new ReadingQuestionOptionDTO
        {
            Id = a.Id,
            IsCorrect = a.IsCorrect,
            OptionKey = a.OptionKey,
            OptionText = a.OptionText,
            QuestionId = a.QuestionId,
        }).ToList(),
        FillinBlanksAnswers = (question.FillinBlanksAnswers ?? []).Select(a => new ReadingFillinBlankDTO
        {
            BlankNumber = a.BlankNumber,
            CorrectAnswer = a.CorrectAnswer
        }).ToList()
    };
}
