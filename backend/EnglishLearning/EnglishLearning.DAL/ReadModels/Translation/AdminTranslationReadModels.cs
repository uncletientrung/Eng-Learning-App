namespace EnglishLearning.DAL.ReadModels;

public sealed class AdminTranslationParentDto
{
    public int Id { get; set; }
    public string Title { get; set; } = "";
    public string? Level { get; set; }
    public int DisplayOrder { get; set; }
    public string Status { get; set; } = "";
    public int SubmissionCount { get; set; }
    public List<AdminTranslationExerciseSummaryDto> Exercises { get; set; } = [];
}

public class AdminTranslationExerciseSummaryDto
{
    public int Id { get; set; }
    public int ParentId { get; set; }
    public string Title { get; set; } = "";
    public string? Level { get; set; }
    public int DisplayOrder { get; set; }
    public string Status { get; set; } = "";
    public int ContentCount { get; set; }
    public int SubmissionCount { get; set; }
}

public sealed class AdminTranslationExerciseDto : AdminTranslationExerciseSummaryDto
{
    public List<AdminTranslationContentDto> Contents { get; set; } = [];
}

public sealed class AdminTranslationContentDto
{
    public int Id { get; set; }
    public int DisplayOrder { get; set; }
    public string Status { get; set; } = "";
    public string VietnameseText { get; set; } = "";
    public string Answer { get; set; } = "";
}

public sealed class AdminTranslationParentRequestDto
{
    public string Title { get; set; } = "";
    public string? Level { get; set; }
    public int DisplayOrder { get; set; }
    public string Status { get; set; } = "DRAFT";
}

public sealed class AdminTranslationExerciseRequestDto
{
    public int ParentId { get; set; }
    public string Title { get; set; } = "";
    public string? Level { get; set; }
    public int DisplayOrder { get; set; }
    public string Status { get; set; } = "DRAFT";
    public List<AdminTranslationContentRequestDto> Contents { get; set; } = [];
}

public sealed class AdminTranslationContentRequestDto
{
    public int? Id { get; set; }
    public int DisplayOrder { get; set; }
    public string Status { get; set; } = "DRAFT";
    public string VietnameseText { get; set; } = "";
    public string Answer { get; set; } = "";
}

public sealed class AdminTranslationSubmissionQueryDto
{
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 10;
    public string? Search { get; set; }
    public string? UserSearch { get; set; }
    public string? ResponseSearch { get; set; }
    public int? UserId { get; set; }
    public int? ExerciseId { get; set; }
    public int? ContentId { get; set; }
    public int? MinScore { get; set; }
    public int? MaxScore { get; set; }
    public bool? UngradedOnly { get; set; }
    public DateTime? FromDate { get; set; }
    public DateTime? ToDate { get; set; }
}

public sealed class AdminTranslationIssueDto
{
    public string OriginalText { get; set; } = "";
    public string Correction { get; set; } = "";
    public string Explanation { get; set; } = "";
}

public sealed class AdminTranslationSubmissionDto
{
    public int AttemptId { get; set; }
    public int UserId { get; set; }
    public string StudentName { get; set; } = "";
    public string Username { get; set; } = "";
    public string Email { get; set; } = "";
    public string ParentTitle { get; set; } = "";
    public string ExerciseTitle { get; set; } = "";
    public int? ContentId { get; set; }
    public string VietnameseText { get; set; } = "";
    public string ReferenceAnswer { get; set; } = "";
    public string UserResponse { get; set; } = "";
    public int? Score { get; set; }
    public string? Feedback { get; set; }
    public List<AdminTranslationIssueDto> Issues { get; set; } = [];
    public string? ImprovedVersion { get; set; }
    public DateTime CreatedAt { get; set; }
}

public sealed class AdminTranslationSubmissionUpdateDto
{
    public int? Score { get; set; }
    public string? Feedback { get; set; }
    public List<AdminTranslationIssueDto>? Issues { get; set; }
    public string? ImprovedVersion { get; set; }
}
