using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.DAL.Interfaces;

public interface IAdminTranslationRepository
{
    Task<List<AdminTranslationParentDto>> GetParentsAsync(CancellationToken cancellationToken);
    Task<AdminTranslationExerciseDto?> GetExerciseAsync(int id, CancellationToken cancellationToken);
    Task AddParentAsync(TranslationExercise parent, CancellationToken cancellationToken);
    Task<bool> UpdateParentAsync(int id, TranslationExercise updatedParent, CancellationToken cancellationToken);
    Task<TranslationParentDeleteResult> DeleteParentAsync(int id, CancellationToken cancellationToken);
    Task AddExerciseAsync(
        TranslationExercise exercise,
        List<AdminTranslationContentRequestDto> contents,
        CancellationToken cancellationToken);
    Task<TranslationContentUpdateResult> UpdateExerciseAsync(
        int id,
        TranslationExercise updatedExercise,
        List<AdminTranslationContentRequestDto> contents,
        CancellationToken cancellationToken);
    Task<bool> SetExerciseStatusAsync(int id, string status, CancellationToken cancellationToken);
    Task<TranslationExerciseDeleteResult> DeleteExerciseAsync(int id, CancellationToken cancellationToken);
    Task<AdminPageDto<AdminTranslationSubmissionDto>> GetSubmissionsAsync(
        AdminTranslationSubmissionQueryDto query,
        CancellationToken cancellationToken);
    Task<AdminTranslationSubmissionDto?> UpdateSubmissionAsync(
        int attemptId,
        sbyte? score,
        string? llmFeedback,
        CancellationToken cancellationToken);
}

public sealed record TranslationParentDeleteResult(bool Exists, bool HasHistory);
public sealed record TranslationContentUpdateResult(bool Exists, bool HasUnknownContent, bool HasHistoryConflict);
public sealed record TranslationExerciseDeleteResult(bool Exists, bool HasHistory);
