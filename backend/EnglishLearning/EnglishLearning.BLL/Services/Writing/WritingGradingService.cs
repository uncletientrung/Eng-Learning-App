using System.Text.Json;
using EnglishLearning.BLL.DTOs.WritingGrading;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.BLL.Services;

public class WritingGradingService : IWritingGradingService
{
    private static readonly JsonSerializerOptions HistoryJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly IWritingExerciseRepository _exerciseRepository;
    private readonly IWritingGradingRepository _gradingRepository;
    private readonly ILlmGradingService _llm;

    public WritingGradingService(
        IWritingExerciseRepository exerciseRepository,
        IWritingGradingRepository gradingRepository,
        ILlmGradingService llm)
    {
        _exerciseRepository = exerciseRepository;
        _gradingRepository = gradingRepository;
        _llm = llm;
    }

    public async Task<WritingGradingResultDto> GradeAsync(
        int userId,
        WritingGradingRequestDto request,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0)
            throw new ArgumentException("User ID không hợp lệ.");

        if (string.IsNullOrWhiteSpace(request.UserResponse))
            throw new ArgumentException("Bạn chưa nhập bài viết.");

        var exercise = await _exerciseRepository.GetByIdAsync(request.ExerciseId);

        if (exercise == null)
            throw new KeyNotFoundException(
                "Không tìm thấy đề Writing.");

        if (string.IsNullOrWhiteSpace(request.WritingType))
            throw new ArgumentException(
                "Loại bài Writing phải là Task 1 hoặc Task 2.");

        var requestedWritingType = request.WritingType.Trim().ToUpperInvariant();
        var exerciseWritingType = exercise.WritingType?.Trim().ToUpperInvariant();

        if (requestedWritingType is not ("TASK_1" or "TASK_2"))
            throw new ArgumentException(
                "Loại bài Writing phải là Task 1 hoặc Task 2.");

        if (!string.Equals(
                requestedWritingType,
                exerciseWritingType,
                StringComparison.Ordinal))
        {
            throw new ArgumentException(
                "Loại bài gửi lên không khớp với đề Writing.");
        }

        var userResponse = request.UserResponse.Trim();
        var inProgressAttempt = await _gradingRepository.GetInProgressAttemptAsync(
            userId,
            exercise.Id,
            cancellationToken);

        // Gọi Gemini chấm bài.
        var (result, rawJson) = await _llm.GradeAsync(
            exercise.Title,
            exercise.QuestionText,
            exercise.Instruction,
            requestedWritingType,
            userResponse,
            cancellationToken);

        // Tính lại điểm tổng thể từ bốn tiêu chí thay vì tin
        // hoàn toàn vào điểm tổng thể do LLM trả về.
        var average = result.Criteria.Average(c => c.Score);

        var overallScore = (decimal)(
            Math.Round(
                (double)average * 2,
                MidpointRounding.AwayFromZero) / 2);

        var completedAt = DateTime.UtcNow;

        var attempt = new UserWritingAttempt
        {
            UserId = userId,
            ExerciseId = exercise.Id,
            Status = "SUBMITTED",
            UserResponse = userResponse,
            OverallScore = overallScore,
            LlmRawResponse = rawJson,
            StartedAt = inProgressAttempt?.StartedAt ?? completedAt,
            CompletedAt = completedAt
        };

        var scores = result.Criteria.Select(c =>
            new UserWritingCriterionScore
            {
                CriterionCode = c.CriterionCode,
                Score = c.Score,
                Feedback = c.Feedback,
                Strengths = c.Strengths,
                Weaknesses = c.Weaknesses,
                Suggestions = c.Suggestions,
                Issues = JsonSerializer.Serialize(c.Issues)
            }).ToList();

        await _gradingRepository.SaveAsync(
            attempt, scores, cancellationToken);

        return new WritingGradingResultDto
        {
            AttemptId = attempt.Id,
            OverallScore = overallScore,
            OverallFeedback = result.OverallFeedback,
            ImprovedVersion = result.ImprovedVersion,
            Criteria = result.Criteria
        };
    }

    public async Task<List<WritingAttemptSummaryDto>> GetHistoryAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        var attempts = await _gradingRepository.GetHistoryByUserIdAsync(
            userId,
            cancellationToken);

        return attempts.Select(attempt => new WritingAttemptSummaryDto
        {
            AttemptId = attempt.Id,
            ExerciseId = attempt.ExerciseId,
            TopicId = attempt.Exercise.TopicId,
            ExerciseTitle = attempt.Exercise.Title,
            TopicName = attempt.Exercise.Topic.Name,
            WritingType = attempt.Exercise.WritingType,
            ImageUrl = attempt.Exercise.ImageUrl,
            QuestionText = attempt.Exercise.QuestionText,
            OverallScore = attempt.OverallScore
                ?? throw new InvalidOperationException("Bài Writing chưa có điểm."),
            CompletedAt = attempt.CompletedAt
        }).ToList();
    }

    public async Task<WritingAttemptHistoryDto?> GetHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        var attempt = await _gradingRepository.GetHistoryAttemptAsync(
            userId,
            attemptId,
            cancellationToken);

        if (attempt == null)
            return null;

        var savedResult = JsonSerializer.Deserialize<GeminiGradingResultDto>(
            attempt.LlmRawResponse
                ?? throw new InvalidOperationException("Bài Writing chưa có kết quả chấm."),
            HistoryJsonOptions)
            ?? throw new InvalidOperationException(
                "Không đọc được kết quả chấm đã lưu.");

        var criteria = attempt.CriterionScores
            .Select(score => new CriterionResultDto
            {
                CriterionCode = score.CriterionCode,
                Score = score.Score,
                Feedback = score.Feedback,
                Strengths = score.Strengths,
                Weaknesses = score.Weaknesses,
                Suggestions = score.Suggestions,
                Issues = JsonSerializer.Deserialize<List<WritingIssueDto>>(
                    score.Issues,
                    HistoryJsonOptions) ?? []
            })
            .ToList();

        return new WritingAttemptHistoryDto
        {
            AttemptId = attempt.Id,
            ExerciseId = attempt.ExerciseId,
            TopicId = attempt.Exercise.TopicId,
            ExerciseTitle = attempt.Exercise.Title,
            TopicName = attempt.Exercise.Topic.Name,
            WritingType = attempt.Exercise.WritingType,
            ImageUrl = attempt.Exercise.ImageUrl,
            QuestionText = attempt.Exercise.QuestionText,
            OverallScore = attempt.OverallScore
                ?? throw new InvalidOperationException("Bài Writing chưa có điểm."),
            CompletedAt = attempt.CompletedAt,
            UserResponse = attempt.UserResponse,
            Result = new WritingGradingResultDto
            {
                AttemptId = attempt.Id,
                OverallScore = attempt.OverallScore
                    ?? throw new InvalidOperationException("Bài Writing chưa có điểm."),
                OverallFeedback = savedResult.OverallFeedback,
                ImprovedVersion = savedResult.ImprovedVersion,
                Criteria = criteria
            }
        };
    }

    public Task<List<int>> GetUnattemptedExerciseIdsAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0)
            throw new ArgumentException("User ID không hợp lệ.");

        return _gradingRepository.GetUnattemptedExerciseIdsAsync(
            userId,
            cancellationToken);
    }

    public Task<bool> DeleteHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0)
            throw new ArgumentException("User ID không hợp lệ.");
        if (attemptId <= 0)
            throw new ArgumentException("ID lượt làm không hợp lệ.");

        return _gradingRepository.DeleteHistoryAttemptAsync(
            userId,
            attemptId,
            cancellationToken);
    }

    public async Task<WritingAttemptInProgressDto?> GetInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default)
    {
        ValidateAttemptIdentifiers(userId, exerciseId);
        var attempt = await _gradingRepository.GetInProgressAttemptAsync(
            userId,
            exerciseId,
            cancellationToken);

        return attempt == null
            ? null
            : new WritingAttemptInProgressDto
            {
                AttemptId = attempt.Id,
                ExerciseId = attempt.ExerciseId,
                Status = attempt.Status,
                UserResponse = attempt.UserResponse,
                StartedAt = attempt.StartedAt
            };
    }

    public async Task SaveInProgressAttemptAsync(
        int userId,
        int exerciseId,
        string userResponse,
        CancellationToken cancellationToken = default)
    {
        ValidateAttemptIdentifiers(userId, exerciseId);
        var response = userResponse?.Trim();
        if (string.IsNullOrWhiteSpace(response))
            throw new ArgumentException("Bạn chưa nhập bài viết.");
        if (response.Length > 15000)
            throw new ArgumentException("Bài viết không được vượt quá 15000 ký tự.");

        var exercise = await _exerciseRepository.GetByIdAsync(exerciseId);
        if (exercise == null)
            throw new KeyNotFoundException("Không tìm thấy đề Writing.");

        await _gradingRepository.SaveInProgressAttemptAsync(
            new UserWritingAttempt
            {
                UserId = userId,
                ExerciseId = exerciseId,
                Status = "IN_PROGRESS",
                UserResponse = response
            },
            cancellationToken);
    }

    public async Task AbandonInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default)
    {
        ValidateAttemptIdentifiers(userId, exerciseId);
        var exercise = await _exerciseRepository.GetByIdAsync(exerciseId);
        if (exercise == null)
            throw new KeyNotFoundException("Không tìm thấy đề Writing.");

        await _gradingRepository.AbandonInProgressAttemptAsync(
            userId,
            exerciseId,
            cancellationToken);
    }

    private static void ValidateAttemptIdentifiers(int userId, int exerciseId)
    {
        if (userId <= 0)
            throw new ArgumentException("User ID không hợp lệ.");
        if (exerciseId <= 0)
            throw new ArgumentException("ID đề Writing không hợp lệ.");
    }
}