using EnglishLearning.BLL.DTOs.WritingGrading;

namespace EnglishLearning.BLL.Interfaces;

public interface IWritingGradingService
{
    Task<WritingGradingResultDto> GradeAsync(
        int userId,
        WritingGradingRequestDto request,
        CancellationToken cancellationToken = default);

    Task<List<WritingAttemptSummaryDto>> GetHistoryAsync(
        int userId,
        CancellationToken cancellationToken = default);

    Task<WritingAttemptHistoryDto?> GetHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default);

    Task<List<int>> GetUnattemptedExerciseIdsAsync(
        int userId,
        CancellationToken cancellationToken = default);

    Task<bool> DeleteHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default);

    Task<WritingAttemptInProgressDto?> GetInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default);

    Task SaveInProgressAttemptAsync(
        int userId,
        int exerciseId,
        string userResponse,
        CancellationToken cancellationToken = default);

    Task AbandonInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default);
}