using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using EnglishLearning.DAL.Repositories;

namespace EnglishLearning.BLL.Services;

public class UserReadingAttemptService : IUserReadingAttemptService
{
    private readonly IUserReadingAttemptRepository _userReadingAttemptRepository;

    public UserReadingAttemptService(IUserReadingAttemptRepository userReadingAttemptRepository)
    {
        _userReadingAttemptRepository = userReadingAttemptRepository;
    }

    // Câu "Which TWO..." có nhiều đáp án đúng: mỗi đáp án một dòng.
    private static string GetCorrectAnswer(ReadingQuestion question) =>
        string.Join("\n", question.ReadingQuestionOptions
            .Where(o => o.IsCorrect)
            .OrderBy(o => o.OptionKey)
            .Select(o => o.OptionText));

    private static List<UserReadingAnswerReviewDTO> ToReviewDTOs(UserReadingAttempt attempt)
    {
        var scores = ExamGrader.ScoreSaved(attempt.TotalQuestions, attempt.UserReadingAnswers
            .Select(a => (ExamGrader.Grade(a.Question, a.UserAnswer), a.IsCorrect)).ToList());
        return attempt.UserReadingAnswers.Select((a, i) => new UserReadingAnswerReviewDTO
        {
            Id = a.Id,
            AttemptId = a.AttemptId,
            QuestionId = a.QuestionId,
            UserAnswer = a.UserAnswer,
            IsCorrect = a.IsCorrect,
            Points = scores[i].Points,
            MaxPoints = scores[i].MaxPoints,
            QuestionNumber = a.Question.QuestionNumber,
            QuestionText = a.Question.QuestionText,
            QuestionType = a.Question.QuestionType,
            Explanation = a.Question.Explanation,
            CorrectAnswer = GetCorrectAnswer(a.Question),
            ReadingFillBlankAnswerDtos = a.Question.FillinBlanksAnswers.Select(f => new ReadingFillBlankAnswerDTO
            {
                Id = f.Id,
                BlankNumber = f.BlankNumber,
                CorrectAnswer = f.CorrectAnswer,
                QuestionId = f.QuestionId
            }).ToList()
        }).ToList();
    }

    public async Task<List<UserReadingAttemptDTO>> GetAllAsync()
    {
        var result = await _userReadingAttemptRepository.GetAllAsync();
        return result.Select(e => new UserReadingAttemptDTO
            
        {
            Id = e.Id,
            UserId = e.UserId,
            TestId = e.TestId,
            Score = e.Score,
            StartedAt = e.StartedAt,
            CompletedAt = e.CompletedAt,
            TotalQuestions = e.TotalQuestions,
            CorrectAnswersNum = e.CorrectAnswersNum,
            UserReadingAnswers = ToReviewDTOs(e)

        }).ToList();
    }

    public async Task<List<UserReadingAttemptDTO>> GetByUserID(int userId)
    {
        var result = await _userReadingAttemptRepository.GetByUserID(userId);
        return result.Select(e => new UserReadingAttemptDTO
        {
            Id = e.Id,
            UserId = e.UserId,
            TestId = e.TestId,
            Score = e.Score,
            StartedAt = e.StartedAt,
            CompletedAt = e.CompletedAt,
            TotalQuestions = e.TotalQuestions,
            CorrectAnswersNum = e.CorrectAnswersNum,
            UserReadingAnswers = ToReviewDTOs(e)

        }).ToList();
    }
    public async Task<UserReadingAttemptDTO?> GetByIdAsync(int id)
    {
        var result = await _userReadingAttemptRepository.GetByIdAsync(id);
        if (result == null) return null;
        return new UserReadingAttemptDTO
        {
            Id = result.Id,
            UserId = result.UserId,
            TestId = result.TestId,
            Score = result.Score,
            StartedAt = result.StartedAt,
            CompletedAt = result.CompletedAt,
            TotalQuestions = result.TotalQuestions,
            CorrectAnswersNum = result.CorrectAnswersNum,
            UserReadingAnswers = ToReviewDTOs(result)
        };
    }


        public async Task<UserReadingAttemptDTO> AddAsync(UserReadingAttemptDTO dto)
        {
            // Không dùng điểm người dùng gửi lên. Chấm mọi câu của những phần có trong bài nộp,
            // câu không gửi thì tính là bỏ trống.
            var questions = await _userReadingAttemptRepository.GetQuestionsAsync(dto.TestId);
            var submitted = dto.UserReadingAnswers
                .GroupBy(a => a.QuestionId)
                .ToDictionary(g => g.Key, g => g.Last().UserAnswer ?? "");
            var exerciseIds = questions.Where(q => submitted.ContainsKey(q.Id)).Select(q => q.ExerciseId).ToHashSet();
            if (exerciseIds.Count == 0) throw new ArgumentException("Bài nộp không có câu hỏi nào thuộc đề này.");

            var graded = questions.Where(q => exerciseIds.Contains(q.ExerciseId)).Select(q =>
            {
                var answer = submitted.GetValueOrDefault(q.Id, "");
                return (Question: q, Answer: answer, Score: ExamGrader.Grade(q, answer));
            }).ToList();
            var total = graded.Sum(g => g.Score.MaxPoints);
            var correct = graded.Sum(g => g.Score.Points);

            var result = new UserReadingAttempt
            {
                UserId = dto.UserId,
                TestId = dto.TestId,
                Score = IeltsBand.FromCorrectAnswers(correct, total),
                StartedAt = dto.StartedAt,
                CompletedAt = dto.CompletedAt,
                TotalQuestions = (byte)Math.Min(total, byte.MaxValue),
                CorrectAnswersNum = (byte)Math.Min(correct, byte.MaxValue),
                UserReadingAnswers = graded.Select(g => new UserReadingAnswer
                {
                    QuestionId = g.Question.Id,
                    UserAnswer = g.Answer,
                    IsCorrect = g.Score.IsCorrect,
                }).ToList()
            };
            var test = await _userReadingAttemptRepository.AddAsync(result);
            return new UserReadingAttemptDTO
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

        public async Task<UserReadingAttemptDTO?> DeleteAsync(int id)
        {
            var result = await _userReadingAttemptRepository.DeleteAsync(id);
            if (result == null) return null;
            return new UserReadingAttemptDTO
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