using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Interfaces;

public interface IAdminTranslationService
{
    Task<List<AdminTranslationParentDto>> GetParentsAsync(CancellationToken cancellationToken);
    Task<AdminTranslationExerciseDto?> GetExerciseAsync(int id, CancellationToken cancellationToken);
    Task<AdminTranslationParentDto> CreateParentAsync(
        AdminTranslationParentRequestDto request,
        CancellationToken cancellationToken);
    Task<AdminTranslationParentDto?> UpdateParentAsync(
        int id,
        AdminTranslationParentRequestDto request,
        CancellationToken cancellationToken);
    Task DeleteParentAsync(int id, CancellationToken cancellationToken);
    Task<AdminTranslationExerciseDto> CreateExerciseAsync(
        AdminTranslationExerciseRequestDto request,
        CancellationToken cancellationToken);
    Task<AdminTranslationExerciseDto?> UpdateExerciseAsync(
        int id,
        AdminTranslationExerciseRequestDto request,
        CancellationToken cancellationToken);
    Task<bool> SetExerciseStatusAsync(int id, string status, CancellationToken cancellationToken);
    Task DeleteExerciseAsync(int id, CancellationToken cancellationToken);
    Task<AdminPageDto<AdminTranslationSubmissionDto>> GetSubmissionsAsync(
        AdminTranslationSubmissionQueryDto query,
        CancellationToken cancellationToken);
    Task<AdminTranslationSubmissionDto?> GetSubmissionAsync(int attemptId, CancellationToken cancellationToken);
    Task<AdminTranslationSubmissionDto?> UpdateSubmissionAsync(
        int attemptId,
        AdminTranslationSubmissionUpdateDto request,
        CancellationToken cancellationToken);
}
