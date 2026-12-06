using EnglishLearning.BLL.DTOs.SpeakingAssessment;

namespace EnglishLearning.BLL.Interfaces;

public interface ISpeakingAssessmentService
{
    Task<SpeakingAttemptCreatedDto?> GetInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default);

    Task DeleteInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default);

    Task<int> DeleteLegacyAbandonedAttemptsAsync(
        CancellationToken cancellationToken = default);

    Task<SpeakingAttemptCreatedDto> CreateAttemptAsync(
        int userId,
        int exerciseId,
        bool startNewAttempt = false,
        CancellationToken cancellationToken = default);

    Task SaveAnswerAsync(
        int userId,
        int attemptId,
        int questionId,
        string transcript,
        Stream audio,
        long audioLength,
        string contentType,
        CancellationToken cancellationToken = default);

    Task SubmitAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default);

    Task<SpeakingAttemptStatusDto?> GetAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default);

    Task<string?> GetAnswerAudioPathAsync(
        int userId,
        int attemptId,
        int questionId,
        CancellationToken cancellationToken = default);

    Task RetryGradingAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<int>> GetUnfinishedAttemptIdsAsync(
        CancellationToken cancellationToken = default);

    Task<IReadOnlyList<int>> GetAttemptedExerciseIdsAsync(
        int userId,
        CancellationToken cancellationToken = default);

    Task<List<SpeakingAttemptSummaryDto>> GetHistoryAsync(
        int userId,
        CancellationToken cancellationToken = default);

    Task<bool> DeleteHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default);

    Task ProcessGradingAsync(
        int attemptId,
        CancellationToken cancellationToken = default);
}
