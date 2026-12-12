using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.Repositories;

namespace EnglishLearning.BLL.Services;

public class UserListeningAttemptService : IUserListeningAttemptService
{
    private readonly IUserListeningAttemptRepository _userListeningAttemptRepository;

    public UserListeningAttemptService(IUserListeningAttemptRepository userListeningAttemptRepository)
    {
        _userListeningAttemptRepository = userListeningAttemptRepository;
    }

    public async Task<List<UserListeningAttemptDTO>> GetAllAsync()
    {
        var result = await _userListeningAttemptRepository.GetAllAsync();
        return result.Select(e => new UserListeningAttemptDTO
            
        {
            Id = e.Id,
            UserId = e.UserId,
            TestId = e.TestId,
            Score = e.Score,
            StartedAt = e.StartedAt,
            CompletedAt = e.CompletedAt,
            TotalQuestions = e.TotalQuestions,
            CorrectAnswersNum = e.CorrectAnswersNum,
            UserListeningAnswers = e.UserListeningAnswers.Select(a =>
            {
                var correctOptions = a.Question.ListeningQuestionOptions
                    .Where(o => o.IsCorrect)
                    .Select(o => o.OptionText);
                return new UserListeningAnswerReviewDTO
                {
                    Id = a.Id,
                    AttemptId = a.AttemptId,
                    QuestionId = a.QuestionId,

                    UserAnswer = a.UserAnswer,
                    IsCorrect = a.IsCorrect,

                    QuestionNumber = a.Question.QuestionNumber,
                    QuestionText = a.Question.QuestionText,
                    QuestionType = a.Question.QuestionType,
                    Explanation = a.Question.Explanation,
                    CorrectAnswer = string.Join(", ", correctOptions),
                    Script = a.Question.Script,
                    Part = a.Question.Exercise.Passage,
                    ListeningFillBlankAnswerDtos = a.Question.FillinBlanksAnswers.Select(f => new ListeningFillBlankDTO
                    {
                        Id = f.Id,
                        BlankNumber = f.BlankNumber,
                        CorrectAnswer = f.CorrectAnswer,
                        QuestionId = f.QuestionId
                    }).ToList()
                };
            }).ToList()

        }).ToList();
    }

    public async Task<List<UserListeningAttemptDTO>> GetByUserID(int userId)
    {
        var result = await _userListeningAttemptRepository.GetByUserID(userId);
        return result.Select(e => new UserListeningAttemptDTO
        {
            Id = e.Id,
            UserId = e.UserId,
            TestId = e.TestId,
            Score = e.Score,
            StartedAt = e.StartedAt,
            CompletedAt = e.CompletedAt,
            TotalQuestions = e.TotalQuestions,
            CorrectAnswersNum = e.CorrectAnswersNum,
            UserListeningAnswers = e.UserListeningAnswers.Select(a =>
            {
                var correctOptions = a.Question.ListeningQuestionOptions
                    .Where(o => o.IsCorrect)
                    .Select(o => o.OptionText);
               
                return new UserListeningAnswerReviewDTO
                {
                    Id = a.Id,
                    AttemptId = a.AttemptId,
                    QuestionId = a.QuestionId,

                    UserAnswer = a.UserAnswer,
                    IsCorrect = a.IsCorrect,

                    QuestionNumber = a.Question.QuestionNumber,
                    QuestionText = a.Question.QuestionText,
                    QuestionType = a.Question.QuestionType,
                    Explanation = a.Question.Explanation,
                    CorrectAnswer = string.Join(", ", correctOptions),
                    Script = a.Question.Script,
                    Part = a.Question.Exercise.Passage,
                    ListeningFillBlankAnswerDtos = a.Question.FillinBlanksAnswers.Select(f => new ListeningFillBlankDTO
                    {
                        Id = f.Id,
                        BlankNumber = f.BlankNumber,
                        CorrectAnswer = f.CorrectAnswer,
                        QuestionId = f.QuestionId
                    }).ToList()
                };
            }).ToList()

        }).ToList();
    }
    public async Task<UserListeningAttemptDTO> GetByIdAsync(int id)
    {
        var result = await _userListeningAttemptRepository.GetByIdAsync(id);
        return new UserListeningAttemptDTO
        {
            Id = result.Id,
            UserId = result.UserId,
            TestId = result.TestId,
            Score = result.Score,
            StartedAt = result.StartedAt,
            CompletedAt = result.CompletedAt,
            TotalQuestions = result.TotalQuestions,
            CorrectAnswersNum = result.CorrectAnswersNum,
            UserListeningAnswers = result.UserListeningAnswers.Select(a =>
            {
                var correctOptions = a.Question.ListeningQuestionOptions
                    .Where(o => o.IsCorrect)
                    .Select(o => o.OptionText);
                return new UserListeningAnswerReviewDTO
                {
                    Id = a.Id,
                    AttemptId = a.AttemptId,
                    QuestionId = a.QuestionId,

                    UserAnswer = a.UserAnswer,
                    IsCorrect = a.IsCorrect,

                    QuestionNumber = a.Question.QuestionNumber,
                    QuestionText = a.Question.QuestionText,
                    QuestionType = a.Question.QuestionType,
                    Explanation = a.Question.Explanation,
                    CorrectAnswer = string.Join(", ", correctOptions),  
                    Script = a.Question.Script,
                    Part = a.Question.Exercise.Passage,
                    ListeningFillBlankAnswerDtos = a.Question.FillinBlanksAnswers.Select(f => new ListeningFillBlankDTO
                    {
                    Id = f.Id,
                    BlankNumber = f.BlankNumber,
                    CorrectAnswer = f.CorrectAnswer,
                    QuestionId = f.QuestionId
                 }).ToList()
                };
            }).ToList()
        };
    }


        public async Task<UserListeningAttemptDTO> AddAsync(UserListeningAttemptDTO dto)
        {
            var result = new UserListeningAttempt
            {
                Id = dto.Id,
                UserId = dto.UserId,
                TestId = dto.TestId,
                Score = dto.Score,
                StartedAt = dto.StartedAt,
                CompletedAt = dto.CompletedAt,
                TotalQuestions = dto.TotalQuestions,
                CorrectAnswersNum = dto.CorrectAnswersNum,
                UserListeningAnswers = dto.UserListeningAnswers.Select(a =>
                    new UserListeningAnswer
                    {
                        QuestionId = a.QuestionId,
                        UserAnswer = a.UserAnswer,
                        IsCorrect = a.IsCorrect,
                    }
                ).ToList()

            };
            var test = await _userListeningAttemptRepository.AddAsync(result);
            return new UserListeningAttemptDTO
            {
                Id = test.Id,
                UserId = test.UserId,
                TestId = test.TestId,
                Score = test.Score,
                StartedAt = test.StartedAt,
                CompletedAt = test.CompletedAt,
                TotalQuestions = test.TotalQuestions,
                CorrectAnswersNum = test.CorrectAnswersNum,
                
            };
            
        }

        public async Task<UserListeningAttemptDTO> DeleteAsync(int id)
        {
            var result = await _userListeningAttemptRepository.DeleteAsync(id);
            return new UserListeningAttemptDTO
            {
                Id = result.Id,
                UserId = result.UserId,
                TestId = result.TestId,
                Score = result.Score,
                StartedAt = result.StartedAt,
                CompletedAt = result.CompletedAt,
                TotalQuestions = result.TotalQuestions,
                CorrectAnswersNum = result.CorrectAnswersNum,
               
            };
        }
}