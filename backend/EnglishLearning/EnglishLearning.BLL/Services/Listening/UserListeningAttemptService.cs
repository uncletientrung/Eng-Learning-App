using System.Text.RegularExpressions;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using EnglishLearning.DAL.Repositories;

namespace EnglishLearning.BLL.Services;

public class UserListeningAttemptService : IUserListeningAttemptService
{
    private const string InProgress = "IN_PROGRESS";
    private const string Submitted = "SUBMITTED";
    private const int MaxProgressLength = 15000;
    private const int MaxAnswerLength = 2000;

    private readonly IUserListeningAttemptRepository _userListeningAttemptRepository;

    public UserListeningAttemptService(IUserListeningAttemptRepository userListeningAttemptRepository)
    {
        _userListeningAttemptRepository = userListeningAttemptRepository;
    }

    // Database lưu giờ UTC nhưng đọc lên không kèm múi giờ, trình duyệt sẽ hiểu nhầm là giờ địa phương.
    private static DateTime AsUtc(DateTime value) => DateTime.SpecifyKind(value, DateTimeKind.Utc);
    private static DateTime? AsUtc(DateTime? value) => value is { } time ? AsUtc(time) : null;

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
        var tests = await _userListeningAttemptRepository.GetTestsAsync(result.Select(e => e.TestId).Distinct().ToList());
        return result.Select(e => new UserListeningAttemptDTO
            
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
            Status = e.Status,
            Mode = e.Mode,
            Score = e.Score,
            StartedAt = AsUtc(e.StartedAt),
            CompletedAt = AsUtc(e.CompletedAt),
            TotalQuestions = e.TotalQuestions,
            CorrectAnswersNum = e.CorrectAnswersNum,
            UserListeningAnswers = ToReviewDTOs(e)

        }).ToList();
    }
    public async Task<UserListeningAttemptDTO?> GetByIdAsync(int id)
    {
        var result = await _userListeningAttemptRepository.GetByIdAsync(id);
        if (result == null) return null;
        var tests = await _userListeningAttemptRepository.GetTestsAsync([result.TestId]);
        return new UserListeningAttemptDTO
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


    public async Task<ListeningInProgressAttemptDTO?> GetInProgressAttemptAsync(int userId, int testId, string mode)
    {
        ValidateMode(mode);
        var attempt = await _userListeningAttemptRepository.GetInProgressAttemptAsync(userId, testId, mode);
        return attempt == null ? null : new ListeningInProgressAttemptDTO
        {
            AttemptId = attempt.Id,
            Status = attempt.Status,
            StartedAt = AsUtc(attempt.StartedAt),
            Progress = attempt.Progress,
            Answers = attempt.UserListeningAnswers
                .Select(a => new ListeningDraftAnswerDTO { QuestionId = a.QuestionId, UserAnswer = a.UserAnswer })
                .ToList()
        };
    }

    public async Task SaveInProgressAttemptAsync(
        int userId, int testId, string mode, SaveListeningAttemptRequestDTO request)
    {
        ValidateMode(mode);
        if (request.Progress?.Length > MaxProgressLength)
            throw new ArgumentException("Ghi chú quá dài, không thể lưu tiến độ.");
        if (request.Answers.Any(a => a.UserAnswer?.Length > MaxAnswerLength))
            throw new ArgumentException($"Câu trả lời không được vượt quá {MaxAnswerLength} ký tự.");
        if (!(await _userListeningAttemptRepository.GetTestsAsync([testId])).Values.Any(t => t.DeletedAt == null))
            throw new KeyNotFoundException("Không tìm thấy đề Listening.");

        await _userListeningAttemptRepository.SaveInProgressAttemptAsync(new UserListeningAttempt
        {
            UserId = userId,
            TestId = testId,
            Mode = mode,
            Status = InProgress,
            Progress = request.Progress,
            UserListeningAnswers = request.Answers
                .Where(a => !string.IsNullOrWhiteSpace(a.UserAnswer))
                .GroupBy(a => a.QuestionId)
                .Select(g => new UserListeningAnswer { QuestionId = g.Key, UserAnswer = g.Last().UserAnswer })
                .ToList()
        });
    }

    public async Task DeleteInProgressAttemptAsync(int userId, int testId, string mode)
    {
        ValidateMode(mode);
        await _userListeningAttemptRepository.DeleteInProgressAttemptAsync(userId, testId, mode);
    }

    private static void ValidateMode(string mode)
    {
        if (!Regex.IsMatch(mode ?? "", @"^(FULL_TEST|FULL_PRACTICE|PART_\d{1,2})$"))
            throw new ArgumentException("Cách làm bài không hợp lệ.");
    }

        public async Task<UserListeningAttemptDTO> AddAsync(UserListeningAttemptDTO dto)
        {
            if (dto.Mode != null) ValidateMode(dto.Mode);
            // Không dùng điểm người dùng gửi lên. Chấm mọi câu của những phần có trong bài nộp,
            // câu không gửi thì tính là bỏ trống.
            var questions = await _userListeningAttemptRepository.GetQuestionsAsync(dto.TestId);
            if (questions.Count == 0) throw new ArgumentException("Đề Listening này không còn tồn tại nên không thể nộp bài.");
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
                Status = Submitted,
                Mode = dto.Mode,
                Score = ExamGrader.GetListeningBand(dto.Mode, correct, total),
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
                Status = test.Status,
                Mode = test.Mode,
                Score = test.Score,
                StartedAt = AsUtc(test.StartedAt),
                CompletedAt = AsUtc(test.CompletedAt),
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
                StartedAt = AsUtc(result.StartedAt),
                CompletedAt = AsUtc(result.CompletedAt),
                TotalQuestions = result.TotalQuestions,
                CorrectAnswersNum = result.CorrectAnswersNum,
               
            };
        }
}