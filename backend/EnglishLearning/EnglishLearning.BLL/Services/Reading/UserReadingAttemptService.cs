using System.Text.RegularExpressions;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using EnglishLearning.DAL.Repositories;

namespace EnglishLearning.BLL.Services;

public class UserReadingAttemptService : IUserReadingAttemptService
{
    private const string InProgress = "IN_PROGRESS";
    private const string Submitted = "SUBMITTED";
    private const int MaxProgressLength = 15000;
    private const int MaxAnswerLength = 2000;

    private readonly IUserReadingAttemptRepository _userReadingAttemptRepository;

    public UserReadingAttemptService(IUserReadingAttemptRepository userReadingAttemptRepository)
    {
        _userReadingAttemptRepository = userReadingAttemptRepository;
    }

    // Database lưu giờ UTC nhưng đọc lên không kèm múi giờ, trình duyệt sẽ hiểu nhầm là giờ địa phương.
    private static DateTime AsUtc(DateTime value) => DateTime.SpecifyKind(value, DateTimeKind.Utc);
    private static DateTime? AsUtc(DateTime? value) => value is { } time ? AsUtc(time) : null;

    // Câu "Which TWO..." có nhiều đáp án đúng: mỗi đáp án một dòng.
    private static string GetCorrectAnswer(ReadingQuestion question) =>
        string.Join("\n", question.ReadingQuestionOptions
            .Where(o => o.IsCorrect)
            .OrderBy(o => o.OptionKey)
            .Select(o => o.OptionText));

    private static List<UserReadingAnswerReviewDTO> ToReviewDTOs(
        UserReadingAttempt attempt, Dictionary<int, (string Number, string Title)>? passages = null)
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
            Part = passages?.GetValueOrDefault(a.Question.ExerciseId).Number ?? "",
            PartTitle = passages?.GetValueOrDefault(a.Question.ExerciseId).Title ?? "",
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
        var testIds = result.Select(e => e.TestId).Distinct().ToList();
        var tests = await _userReadingAttemptRepository.GetTestsAsync(testIds);
        var passages = await _userReadingAttemptRepository.GetPassagesAsync(testIds);
        return result.Select(e => new UserReadingAttemptDTO
            
        {
            Id = e.Id,
            UserId = e.UserId,
            TestId = e.TestId,
            Status = e.Status,
            Mode = e.Mode,
            FullName = e.User?.Name,
            Username = e.User?.Username,
            Email = e.User?.Email,
            TestTitle = tests.GetValueOrDefault(e.TestId)?.Title,
            TestImageUrl = tests.GetValueOrDefault(e.TestId)?.ImageUrl,
            Score = e.Score,
            StartedAt = AsUtc(e.StartedAt),
            CompletedAt = AsUtc(e.CompletedAt),
            TotalQuestions = e.TotalQuestions,
            CorrectAnswersNum = e.CorrectAnswersNum,
            UserReadingAnswers = ToReviewDTOs(e, passages)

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
            Status = e.Status,
            Mode = e.Mode,
            Score = e.Score,
            StartedAt = AsUtc(e.StartedAt),
            CompletedAt = AsUtc(e.CompletedAt),
            TotalQuestions = e.TotalQuestions,
            CorrectAnswersNum = e.CorrectAnswersNum,
            UserReadingAnswers = ToReviewDTOs(e)

        }).ToList();
    }
    public async Task<UserReadingAttemptDTO?> GetByIdAsync(int id)
    {
        var result = await _userReadingAttemptRepository.GetByIdAsync(id);
        if (result == null) return null;
        var tests = await _userReadingAttemptRepository.GetTestsAsync([result.TestId]);
        var passages = await _userReadingAttemptRepository.GetPassagesAsync([result.TestId]);
        return new UserReadingAttemptDTO
        {
            Id = result.Id,
            UserId = result.UserId,
            TestId = result.TestId,
            Status = result.Status,
            Mode = result.Mode,
            FullName = result.User?.Name,
            Username = result.User?.Username,
            Email = result.User?.Email,
            TestTitle = tests.GetValueOrDefault(result.TestId)?.Title,
            TestImageUrl = tests.GetValueOrDefault(result.TestId)?.ImageUrl,
            Score = result.Score,
            StartedAt = AsUtc(result.StartedAt),
            CompletedAt = AsUtc(result.CompletedAt),
            TotalQuestions = result.TotalQuestions,
            CorrectAnswersNum = result.CorrectAnswersNum,
            UserReadingAnswers = ToReviewDTOs(result, passages)
        };
    }

    public async Task<ReadingInProgressAttemptDTO?> GetInProgressAttemptAsync(int userId, int testId, string mode)
    {
        ValidateMode(mode);
        var attempt = await _userReadingAttemptRepository.GetInProgressAttemptAsync(userId, testId, mode);
        return attempt == null ? null : new ReadingInProgressAttemptDTO
        {
            AttemptId = attempt.Id,
            Status = attempt.Status,
            StartedAt = AsUtc(attempt.StartedAt),
            Progress = attempt.Progress,
            Answers = attempt.UserReadingAnswers
                .Select(a => new ReadingDraftAnswerDTO { QuestionId = a.QuestionId, UserAnswer = a.UserAnswer })
                .ToList()
        };
    }

    public async Task SaveInProgressAttemptAsync(
        int userId, int testId, string mode, SaveReadingAttemptRequestDTO request)
    {
        ValidateMode(mode);
        if (request.Progress?.Length > MaxProgressLength)
            throw new ArgumentException("Dữ liệu tiến độ quá dài, không thể lưu.");
        if (request.Answers.Any(a => a.UserAnswer?.Length > MaxAnswerLength))
            throw new ArgumentException($"Câu trả lời không được vượt quá {MaxAnswerLength} ký tự.");
        if (!(await _userReadingAttemptRepository.GetTestsAsync([testId])).Values.Any(t => t.DeletedAt == null))
            throw new KeyNotFoundException("Không tìm thấy đề Reading.");

        await _userReadingAttemptRepository.SaveInProgressAttemptAsync(new UserReadingAttempt
        {
            UserId = userId,
            TestId = testId,
            Mode = mode,
            Status = InProgress,
            Progress = request.Progress,
            UserReadingAnswers = request.Answers
                .Where(a => !string.IsNullOrWhiteSpace(a.UserAnswer))
                .GroupBy(a => a.QuestionId)
                .Select(g => new UserReadingAnswer { QuestionId = g.Key, UserAnswer = g.Last().UserAnswer })
                .ToList()
        });
    }

    public async Task DeleteInProgressAttemptAsync(int userId, int testId, string mode)
    {
        ValidateMode(mode);
        await _userReadingAttemptRepository.DeleteInProgressAttemptAsync(userId, testId, mode);
    }

    private static void ValidateMode(string mode)
    {
        if (!Regex.IsMatch(mode ?? "", @"^(FULL_TEST|FULL_PRACTICE|PART_\d{1,2})$"))
            throw new ArgumentException("Cách làm bài không hợp lệ.");
    }

        public async Task<UserReadingAttemptDTO> AddAsync(UserReadingAttemptDTO dto)
        {
            if (dto.Mode != null) ValidateMode(dto.Mode);
            // Không dùng điểm người dùng gửi lên. Chấm mọi câu của những phần có trong bài nộp,
            // câu không gửi thì tính là bỏ trống.
            var questions = await _userReadingAttemptRepository.GetQuestionsAsync(dto.TestId);
            if (questions.Count == 0) throw new ArgumentException("Đề Reading này không còn tồn tại nên không thể nộp bài.");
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
                Status = Submitted,
                Mode = dto.Mode,
                Score = ExamGrader.GetReadingBand(dto.Mode, correct, total),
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
                Status = test.Status,
                Mode = test.Mode,
                Score = test.Score,
                StartedAt = AsUtc(test.StartedAt),
                CompletedAt = AsUtc(test.CompletedAt),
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
                StartedAt = AsUtc(result.StartedAt),
                CompletedAt = AsUtc(result.CompletedAt),
                TotalQuestions = result.TotalQuestions,
                CorrectAnswersNum = result.CorrectAnswersNum,
               
            };
        }
}