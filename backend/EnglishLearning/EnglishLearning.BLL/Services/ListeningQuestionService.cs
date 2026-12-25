using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class ListeningQuestionService : IListeningQuestionService
{
    private readonly IListeningQuestionRepository _listeningQuestionRepository;

    public ListeningQuestionService(IListeningQuestionRepository listeningQuestionRepository)
    {
        _listeningQuestionRepository = listeningQuestionRepository;
    }

    public async Task<List<ListeningQuestionDTO>> GetAllAsync(int id)
    {
        var result = await _listeningQuestionRepository.GetAllAsync(id);
        return result.Select(ToDTO).ToList();
    }

    public async Task<ListeningQuestionDTO> GetByIdAsync(int id, int exerciseId)
    {
        var result = await _listeningQuestionRepository.GetbyIdAsync(id, exerciseId);
        return ToDTO(result);
    }

    public async Task<ListeningQuestionDTO> AddAsync(int exerciseId, ListeningQuestionDTO dto)
    {
        var question = BuildQuestion(dto, exerciseId);
        var numbers = await _listeningQuestionRepository.GetTestQuestionNumbersAsync(exerciseId)
            ?? throw new KeyNotFoundException("Không tìm thấy Part.");
        ExamGrader.EnsureQuestionNumber(numbers, 0, question.QuestionNumber);
        ExamGrader.EnsureTestLimit(
            await _listeningQuestionRepository.CountTestQuestionsAsync(exerciseId), ExamGrader.Grade(question, null).MaxPoints);
        await _listeningQuestionRepository.AddAsync(question);
        return ToDTO(question);
    }

    public async Task<ListeningQuestionDTO> UpdateAsync(int questionId, ListeningQuestionDTO dto)
    {
        var question = BuildQuestion(dto, dto.ExerciseId);
        question.Id = questionId;
        ExamGrader.EnsureQuestionNumber(
            await _listeningQuestionRepository.GetTestQuestionNumbersAsync(dto.ExerciseId) ?? [],
            questionId, question.QuestionNumber);
        ExamGrader.EnsureTestLimit(
            await _listeningQuestionRepository.CountTestQuestionsAsync(exerciseId: 0, questionId), ExamGrader.Grade(question, null).MaxPoints);
        var result = await _listeningQuestionRepository.UpdateAsync(questionId, question);
        return ToDTO(result);
    }

    public async Task<ListeningQuestionDTO> DeleteAsync(int questionId)
    {
        var result = await _listeningQuestionRepository.DeleteAsync(questionId);
        return ToDTO(result);
    }

    private static ListeningQuestion BuildQuestion(ListeningQuestionDTO dto, int exerciseId)
    {
        var question = new ListeningQuestion
        {
            ExerciseId = exerciseId,
            QuestionNumber = dto.QuestionNumber,
            QuestionType = dto.QuestionType,
            QuestionText = dto.QuestionText,
            Explanation = dto.Explanation,
            Script = dto.Script,
        };

        if (dto.QuestionType == "Note-Completion" ||
            dto.QuestionType == "Fill-in-Blank")
        {
            ExamGrader.EnsureBlankAnswers(dto.ListeningFillBlankAnswers?.Select(a => a.CorrectAnswer));

            foreach (var answer in dto.ListeningFillBlankAnswers!)
            {
                question.FillinBlanksAnswers.Add(new ListeningFillBlankAnswer
                {
                    BlankNumber = answer.BlankNumber,
                    CorrectAnswer = answer.CorrectAnswer
                });
            }
        }
        else if (dto.QuestionType == "Multiple Choice" || dto.QuestionType == "Multiple-Choice")
        {
            ExamGrader.EnsureOptions(dto.ListeningQuestionOptions?.Select(o => ((string?)o.OptionText, o.IsCorrect)));

            foreach (var option in dto.ListeningQuestionOptions!)
            {
                question.ListeningQuestionOptions.Add(new ListeningQuestionOption
                {
                    OptionKey = option.OptionKey,
                    OptionText = option.OptionText,
                    IsCorrect = option.IsCorrect
                });
            }
        }
        else
        {
            throw new ArgumentException("Dạng câu hỏi Listening không hợp lệ.");
        }

        return question;
    }

    private static ListeningQuestionDTO ToDTO(ListeningQuestion question)
    {
        if (question == null)
            throw new KeyNotFoundException("Listening question not found.");

        return new ListeningQuestionDTO
        {
            Id = question.Id,
            ExerciseId = question.ExerciseId,
            QuestionNumber = question.QuestionNumber,
            QuestionType = question.QuestionType,
            QuestionText = question.QuestionText,
            Explanation = question.Explanation,
            Script = question.Script,
            RequiredAnswers = Math.Max(1, question.ListeningQuestionOptions.Count(o => o.IsCorrect)),
            ListeningQuestionOptions = question.ListeningQuestionOptions.Select(a => new ListeningQuestionOptionDTO
            {
                Id = a.Id,
                QuestionId = a.QuestionId,
                OptionKey = a.OptionKey,
                OptionText = a.OptionText,
                IsCorrect = a.IsCorrect
            }).ToList(),
            ListeningFillBlankAnswers = question.FillinBlanksAnswers.Select(a => new ListeningFillBlankDTO
            {
                BlankNumber = a.BlankNumber,
                CorrectAnswer = a.CorrectAnswer
            }).ToList()
        };
    }
}
