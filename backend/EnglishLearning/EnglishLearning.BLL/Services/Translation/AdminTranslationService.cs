using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using EnglishLearning.BLL.DTOs.TranslationGrading;
using System.Text.Json;

namespace EnglishLearning.BLL.Services;

public sealed class AdminTranslationService(IAdminTranslationRepository repository) : IAdminTranslationService
{
    private static readonly HashSet<string> AllowedStatuses =
        new(StringComparer.Ordinal) { "DRAFT", "PUBLISHED", "HIDDEN" };

    public Task<List<AdminTranslationParentDto>> GetParentsAsync(CancellationToken cancellationToken) =>
        repository.GetParentsAsync(cancellationToken);

    public Task<AdminTranslationExerciseDto?> GetExerciseAsync(int id, CancellationToken cancellationToken)
    {
        if (id <= 0)
            throw new ArgumentException("ID bài dịch không hợp lệ.");
        return repository.GetExerciseAsync(id, cancellationToken);
    }

    public async Task<AdminTranslationParentDto> CreateParentAsync(
        AdminTranslationParentRequestDto request,
        CancellationToken cancellationToken)
    {
        var parent = MapAndValidateParent(request);
        await repository.AddParentAsync(parent, cancellationToken);
        return (await repository.GetParentsAsync(cancellationToken))
            .Single(item => item.Id == parent.Id);
    }

    public async Task<AdminTranslationParentDto?> UpdateParentAsync(
        int id,
        AdminTranslationParentRequestDto request,
        CancellationToken cancellationToken)
    {
        if (id <= 0)
            throw new ArgumentException("ID nhóm bài dịch không hợp lệ.");
        var parent = MapAndValidateParent(request);
        if (!await repository.UpdateParentAsync(id, parent, cancellationToken))
            return null;
        return (await repository.GetParentsAsync(cancellationToken))
            .Single(item => item.Id == id);
    }

    public async Task DeleteParentAsync(int id, CancellationToken cancellationToken)
    {
        if (id <= 0)
            throw new ArgumentException("ID nhóm bài dịch không hợp lệ.");
        if (!await repository.DeleteParentAsync(id, cancellationToken))
            throw new KeyNotFoundException("Không tìm thấy nhóm bài dịch.");
    }

    public async Task<AdminTranslationExerciseDto> CreateExerciseAsync(
        AdminTranslationExerciseRequestDto request,
        CancellationToken cancellationToken)
    {
        var (exercise, contents) = await MapAndValidateExerciseAsync(request, cancellationToken);
        await repository.AddExerciseAsync(exercise, contents, cancellationToken);
        return await repository.GetExerciseAsync(exercise.Id, cancellationToken)
            ?? throw new InvalidOperationException("Không thể tải bài dịch vừa tạo.");
    }

    public async Task<AdminTranslationExerciseDto?> UpdateExerciseAsync(
        int id,
        AdminTranslationExerciseRequestDto request,
        CancellationToken cancellationToken)
    {
        if (id <= 0)
            throw new ArgumentException("ID bài dịch không hợp lệ.");
        var (exercise, contents) = await MapAndValidateExerciseAsync(request, cancellationToken);
        var result = await repository.UpdateExerciseAsync(id, exercise, contents, cancellationToken);
        if (!result.Exists)
            return null;
        if (result.HasUnknownContent)
            throw new ArgumentException("Một hoặc nhiều câu không thuộc bài tập này.");
        if (result.HasHistoryConflict)
            throw new InvalidOperationException("Không thể xóa câu đã có bài nộp hoặc tiến độ học tập. Hãy giữ lại câu đó để bảo toàn lịch sử.");
        return await repository.GetExerciseAsync(id, cancellationToken)
            ?? throw new InvalidOperationException("Không thể tải bài dịch vừa cập nhật.");
    }

    public Task<bool> SetExerciseStatusAsync(int id, string status, CancellationToken cancellationToken)
    {
        if (id <= 0)
            throw new ArgumentException("ID bài dịch không hợp lệ.");
        return repository.SetExerciseStatusAsync(id, NormalizeStatus(status), cancellationToken);
    }

    public async Task DeleteExerciseAsync(int id, CancellationToken cancellationToken)
    {
        if (id <= 0)
            throw new ArgumentException("ID bài dịch không hợp lệ.");
        if (!await repository.DeleteExerciseAsync(id, cancellationToken))
            throw new KeyNotFoundException("Không tìm thấy bài dịch.");
    }

    private static readonly JsonSerializerOptions GradingJsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    public async Task<AdminPageDto<AdminTranslationSubmissionDto>> GetSubmissionsAsync(
        AdminTranslationSubmissionQueryDto query,
        CancellationToken cancellationToken)
    {
        query.Page = Math.Max(1, query.Page);
        query.PageSize = Math.Clamp(query.PageSize, 1, 100);
        if (query.UserId is <= 0)
            throw new ArgumentException("ID học viên không hợp lệ.");
        if (query.ExerciseId is <= 0)
            throw new ArgumentException("ID bài dịch không hợp lệ.");
        if (query.ContentId is <= 0)
            throw new ArgumentException("ID câu dịch (content_id) không hợp lệ.");
        if (query.MinScore is < 0 or > 100)
            throw new ArgumentException("Điểm tối thiểu phải nằm trong khoảng 0 đến 100.");
        if (query.MaxScore is < 0 or > 100)
            throw new ArgumentException("Điểm tối đa phải nằm trong khoảng 0 đến 100.");
        if (query.MinScore.HasValue && query.MaxScore.HasValue && query.MinScore > query.MaxScore)
            throw new ArgumentException("Điểm tối thiểu không được lớn hơn điểm tối đa.");
        if (query.FromDate.HasValue && query.ToDate.HasValue && query.FromDate.Value.Date > query.ToDate.Value.Date)
            throw new ArgumentException("Ngày bắt đầu không được lớn hơn ngày kết thúc.");

        var submissions = await repository.GetSubmissionsAsync(query, cancellationToken);
        foreach (var submission in submissions.Items)
            HydrateGradingFeedback(submission);
        return submissions;
    }

    public async Task<AdminTranslationSubmissionDto?> GetSubmissionAsync(
        int attemptId,
        CancellationToken cancellationToken)
    {
        if (attemptId <= 0)
            throw new ArgumentException("ID bài nộp không hợp lệ.");
        var submission = await repository.GetSubmissionAsync(attemptId, cancellationToken);
        if (submission is not null)
            HydrateGradingFeedback(submission);
        return submission;
    }

    public async Task<AdminTranslationSubmissionDto?> UpdateSubmissionAsync(
        int attemptId,
        AdminTranslationSubmissionUpdateDto request,
        CancellationToken cancellationToken)
    {
        if (attemptId <= 0)
            throw new ArgumentException("ID bài nộp không hợp lệ.");
        if (request.Score is < 0 or > 100)
            throw new ArgumentException("Điểm phải nằm trong khoảng 0 đến 100.");

        var feedback = request.Feedback?.Trim() ?? "";
        var improvedVersion = request.ImprovedVersion?.Trim() ?? "";
        var issues = (request.Issues ?? [])
            .Where(issue => issue is not null)
            .Select(issue => new TranslationIssue(
                issue.OriginalText?.Trim() ?? "",
                issue.Correction?.Trim() ?? "",
                issue.Explanation?.Trim() ?? ""))
            .Where(issue => issue.OriginalText.Length > 0 || issue.Correction.Length > 0 || issue.Explanation.Length > 0)
            .ToList();

        string? llmFeedback = null;
        if (feedback.Length > 0 || issues.Count > 0 || improvedVersion.Length > 0 || request.Score.HasValue)
        {
            llmFeedback = JsonSerializer.Serialize(new TranslationGradingResult(
                request.Score ?? 0,
                feedback,
                issues,
                improvedVersion));
        }

        var updated = await repository.UpdateSubmissionAsync(
            attemptId,
            request.Score.HasValue ? (sbyte)request.Score.Value : null,
            llmFeedback,
            cancellationToken);

        if (updated is not null)
            HydrateGradingFeedback(updated);

        return updated;
    }

    private static void HydrateGradingFeedback(AdminTranslationSubmissionDto submission)
    {
        // Lưu theo giờ UTC, phải ghi rõ để trình duyệt đổi sang giờ địa phương.
        submission.CreatedAt = DateTime.SpecifyKind(submission.CreatedAt, DateTimeKind.Utc);
        if (string.IsNullOrWhiteSpace(submission.Feedback))
            return;

        try
        {
            var grading = JsonSerializer.Deserialize<TranslationGradingResult>(submission.Feedback, GradingJsonOptions);
            if (grading is null)
                return;

            submission.Feedback = grading.Feedback ?? "";
            submission.ImprovedVersion = grading.ImprovedVersion;
            submission.Issues = (grading.Issues ?? [])
                .Select(issue => new AdminTranslationIssueDto
                {
                    OriginalText = issue.OriginalText ?? "",
                    Correction = issue.Correction ?? "",
                    Explanation = issue.Explanation ?? ""
                })
                .ToList();
        }
        catch (JsonException)
        {
        }
    }

    private static TranslationExercise MapAndValidateParent(AdminTranslationParentRequestDto request)
    {
        var title = request.Title?.Trim() ?? "";
        var level = request.Level?.Trim();
        if (title.Length == 0 || title.Length > 255)
            throw new ArgumentException("Tên nhóm bài dịch là bắt buộc và không được vượt quá 255 ký tự.");
        if (level?.Length > 2)
            throw new ArgumentException("Cấp độ không được vượt quá 2 ký tự.");
        if (request.DisplayOrder < 0)
            throw new ArgumentException("Thứ tự hiển thị không được âm.");

        return new TranslationExercise
        {
            Title = title,
            Level = string.IsNullOrWhiteSpace(level) ? null : level,
            DisplayOrder = request.DisplayOrder,
            Status = NormalizeStatus(request.Status)
        };
    }

    private async Task<(TranslationExercise Exercise, List<AdminTranslationContentRequestDto> Contents)>
        MapAndValidateExerciseAsync(
            AdminTranslationExerciseRequestDto request,
            CancellationToken cancellationToken)
    {
        if (request.ParentId <= 0)
            throw new ArgumentException("Vui lòng chọn nhóm bài dịch hợp lệ.");
        if (!(await repository.GetParentsAsync(cancellationToken)).Any(parent => parent.Id == request.ParentId))
            throw new ArgumentException("Nhóm bài dịch không tồn tại.");

        var title = request.Title?.Trim() ?? "";
        var level = request.Level?.Trim();
        if (title.Length == 0 || title.Length > 255)
            throw new ArgumentException("Tên bài dịch là bắt buộc và không được vượt quá 255 ký tự.");
        if (level?.Length > 2)
            throw new ArgumentException("Cấp độ không được vượt quá 2 ký tự.");
        if (request.DisplayOrder < 0)
            throw new ArgumentException("Thứ tự hiển thị không được âm.");
        if (request.Contents is null || request.Contents.Count == 0)
            throw new ArgumentException("Bài dịch phải có ít nhất một câu.");
        if (request.Contents.Any(content => content is null))
            throw new ArgumentException("Danh sách câu không hợp lệ.");
        if (request.Contents.Where(content => content.Id.HasValue).Any(content => content.Id <= 0) ||
            request.Contents.Where(content => content.Id.HasValue).Select(content => content.Id).Distinct().Count() !=
            request.Contents.Count(content => content.Id.HasValue))
            throw new ArgumentException("ID câu bị trùng hoặc không hợp lệ.");
        if (request.Contents.Any(content => content.DisplayOrder < 0 ||
            string.IsNullOrWhiteSpace(content.VietnameseText) ||
            string.IsNullOrWhiteSpace(content.Answer)))
            throw new ArgumentException("Mỗi câu cần có nội dung tiếng Việt, đáp án và thứ tự hiển thị hợp lệ.");

        var contents = request.Contents.Select(content => new AdminTranslationContentRequestDto
        {
            Id = content.Id,
            DisplayOrder = content.DisplayOrder,
            Status = NormalizeStatus(content.Status),
            VietnameseText = content.VietnameseText.Trim(),
            Answer = content.Answer.Trim()
        }).ToList();
        return (new TranslationExercise
        {
            ParentId = request.ParentId,
            Title = title,
            Level = string.IsNullOrWhiteSpace(level) ? null : level,
            DisplayOrder = request.DisplayOrder,
            Status = NormalizeStatus(request.Status)
        }, contents);
    }

    private static string NormalizeStatus(string? status)
    {
        var normalized = status?.Trim().ToUpperInvariant();
        if (normalized is null || !AllowedStatuses.Contains(normalized))
            throw new ArgumentException("Trạng thái bài dịch không hợp lệ.");
        return normalized;
    }
}
