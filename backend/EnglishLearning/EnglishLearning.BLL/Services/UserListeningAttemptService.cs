using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using EnglishLearning.DAL.Repositories;

namespace EnglishLearning.BLL.Services;

public class UserListeningAttemptService : IUserListeningAttemptService
{
    private readonly IUserListeningAttemptRepository _userListeningAttemptRepository;

    public UserListeningAttemptService(IUserListeningAttemptRepository userListeningAttemptRepository)
    {
        _userListeningAttemptRepository = userListeningAttemptRepository;
    }

    private static UserListeningAnswerReviewDTO ToReviewDTO(UserListeningAnswer a, QuestionScore score) => new()
    {
        Id = a.Id,
        AttemptId = a.AttemptId,
        QuestionId = a.QuestionId,
        UserAnswer = a.UserAnswer,
        IsCorrect = a.IsCorrect,
        Points = score.Points,
        MaxPoints = score.MaxPoints,
        QuestionNumber = a.Question.QuestionNumber,
        QuestionText = a.Question.QuestionText,
        QuestionType = a.Question.QuestionType,
        Explanation = a.Question.Explanation,
        // Câu "Which TWO..." có nhiều đáp án đúng: mỗi đáp án một dòng.
        CorrectAnswer = string.Join("\n", a.Question.ListeningQuestionOptions
            .Where(o => o.IsCorrect)
            .OrderBy(o => o.OptionKey)
            .Select(o => o.OptionText)),
        Script = a.Question.Script,
        Part = a.Question.Exercise?.Passage ?? "",
        // Bài làm chỉ lưu chữ cái (A, B...), cần nội dung từng lựa chọn để hiện ở trang kết quả.
        ListeningQuestionOptions = a.Question.ListeningQuestionOptions
            .OrderBy(o => o.OptionKey)
            .Select(o => new ListeningQuestionOptionDTO
            {
                Id = o.Id,
                QuestionId = o.QuestionId,
                OptionKey = o.OptionKey,
                OptionText = o.OptionText,
                IsCorrect = o.IsCorrect
            }).ToList(),
        ListeningFillBlankAnswerDtos = a.Question.FillinBlanksAnswers
            .OrderBy(f => f.BlankNumber)
            .Select(f => new ListeningFillBlankDTO
            {
                Id = f.Id,
                BlankNumber = f.BlankNumber,
                CorrectAnswer = f.CorrectAnswer,
                QuestionId = f.QuestionId
            }).ToList()
    };

    private static List<UserListeningAnswerReviewDTO> ToReviewDTOs(UserListeningAttempt attempt)
    {
        var scores = ExamGrader.ScoreSaved(attempt.TotalQuestions, attempt.UserListeningAnswers
            .Select(a => (ExamGrader.Grade(a.Question, a.UserAnswer), a.IsCorrect)).ToList());
        return attempt.UserListeningAnswers.Select((a, i) => ToReviewDTO(a, scores[i])).ToList();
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
            UserListeningAnswers = ToReviewDTOs(e)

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
            UserListeningAnswers = ToReviewDTOs(e)

        }).ToList();
    }
    public async Task<UserListeningAttemptDTO?> GetByIdAsync(int id)
    {
        var result = await _userListeningAttemptRepository.GetByIdAsync(id);
        if (result == null) return null;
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
            UserListeningAnswers = ToReviewDTOs(result),
            Transcripts = result.UserListeningAnswers
                .Select(a => a.Question.Exercise)
                .Where(e => e != null)
                .DistinctBy(e => e.Id)
                .Select(e => new ListeningTranscriptDTO
                {
                    ExerciseId = e.Id,
                    Part = e.Passage,
                    Title = e.Title,
                    Transcript = e.Transcript
                }).ToList()
        };
    }


        public async Task<UserListeningAttemptDTO> AddAsync(UserListeningAttemptDTO dto)
        {
            // Không dùng điểm người dùng gửi lên. Chấm mọi câu của những phần có trong bài nộp,
            // câu không gửi thì tính là bỏ trống.
            var questions = await _userListeningAttemptRepository.GetQuestionsAsync(dto.TestId);
            var submitted = dto.UserListeningAnswers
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

            var result = new UserListeningAttempt
            {
                UserId = dto.UserId,
                TestId = dto.TestId,
                Score = IeltsBand.FromCorrectAnswers(correct, total),
                StartedAt = dto.StartedAt,
                CompletedAt = dto.CompletedAt,
                TotalQuestions = (byte)Math.Min(total, byte.MaxValue),
                CorrectAnswersNum = (byte)Math.Min(correct, byte.MaxValue),
                UserListeningAnswers = graded.Select(g => new UserListeningAnswer
                {
                    QuestionId = g.Question.Id,
                    UserAnswer = g.Answer,
                    IsCorrect = g.Score.IsCorrect,
                }).ToList()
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

        public async Task<UserListeningAttemptDTO?> DeleteAsync(int id)
        {
            var result = await _userListeningAttemptRepository.DeleteAsync(id);
            if (result == null) return null;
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