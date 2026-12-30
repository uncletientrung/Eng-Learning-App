using System.Security.Claims;
using EnglishLearning.BLL.Interfaces;

namespace EnglishLearning.API.Services;

/// <summary>
/// Đề Listening đã ẩn chỉ admin và người học từng nộp bài (để xem lại) mới mở được.
/// </summary>
public static class ListeningTestVisibility
{
    public static async Task<bool> CanViewTestAsync(
        this IListeningTestService service, ClaimsPrincipal user, int testId) =>
        user.IsInRole("ADMIN") ||
        (TryGetUserId(user, out var userId) && await service.CanLearnerViewAsync(testId, userId));

    public static async Task<bool> CanViewExerciseAsync(
        this IListeningTestService service, ClaimsPrincipal user, int exerciseId) =>
        user.IsInRole("ADMIN") ||
        (TryGetUserId(user, out var userId) && await service.CanLearnerViewExerciseAsync(exerciseId, userId));

    private static bool TryGetUserId(ClaimsPrincipal user, out int userId) =>
        int.TryParse(user.FindFirstValue(ClaimTypes.NameIdentifier), out userId);
}
