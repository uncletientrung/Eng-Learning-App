using System.ComponentModel.DataAnnotations;

namespace EnglishLearning.DAL.ReadModels;

public sealed class AdminIdiomQuery
{
    [Range(1, int.MaxValue)]
    public int Page { get; set; } = 1;
    [Range(1, 100)]
    public int PageSize { get; set; } = 10;
    [StringLength(255)]
    public string? Search { get; set; }
    public bool? IsActive { get; set; }
    [Required]
    public string SortBy { get; set; } = "id";
    [Required, RegularExpression("^(asc|desc)$")]
    public string SortDirection { get; set; } = "desc";
}

public sealed record AdminIdiomTopicDto(int Id, string Name, string? Description, int IdiomCount, string? ImageURL, bool IsActive);
public sealed record AdminIdiomDto(
    int Id, int TopicId, string Text, string? Phonetic, string MeaningEn, string MeaningVi,
    string? ExampleEn, string? ExampleVi, bool IsActive);

public sealed class AdminIdiomTopicRequest
{
    [Required, StringLength(255)]
    public string Name { get; set; } = "";
    [StringLength(10000)]
    public string? Description { get; set; }
    [StringLength(255)]
    public string? ImageURL { get; set; }
}

public sealed class AdminIdiomRequest
{
    [Required, StringLength(255)]
    public string Text { get; set; } = "";
    [StringLength(255)]
    public string? Phonetic { get; set; }
    [Required, StringLength(10000)]
    public string MeaningEn { get; set; } = "";
    [Required, StringLength(10000)]
    public string MeaningVi { get; set; } = "";
    [StringLength(10000)]
    public string? ExampleEn { get; set; }
    [StringLength(10000)]
    public string? ExampleVi { get; set; }
}

public sealed class AdminIdiomStatusRequest
{
    [Required]
    public bool? IsActive { get; set; }
}
