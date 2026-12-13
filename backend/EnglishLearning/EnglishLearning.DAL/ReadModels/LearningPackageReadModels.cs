namespace EnglishLearning.DAL.ReadModels;

public sealed class AdminPackageDto
{
    public int Id { get; set; }
    public string Code { get; set; } = "";
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public string PackageType { get; set; } = "";
    public string DisplayBadge { get; set; } = "";
    public decimal Amount { get; set; }
    public int DurationDays { get; set; }
    public IReadOnlyList<string> IncludedSkills { get; set; } = [];
    public IReadOnlyList<string> Features { get; set; } = [];
    public bool IsActive { get; set; }
    public int DisplayOrder { get; set; }
    public int SoldCount { get; set; }
}

public sealed class SavePackageRequestDto
{
    /// <summary>Chỉ dùng khi tạo mới; đơn hàng và người dùng tham chiếu gói theo mã này.</summary>
    public string? Code { get; set; }
    public string? Name { get; set; }
    public string? Description { get; set; }
    public string? DisplayBadge { get; set; }
    public decimal Amount { get; set; }
    public int DurationDays { get; set; }
    public List<string>? IncludedSkills { get; set; }
    public List<string>? Features { get; set; }
    public bool IsActive { get; set; } = true;
    public int DisplayOrder { get; set; }
}

public sealed class UpdatePackageStatusRequestDto
{
    public bool IsActive { get; set; }
}
