using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EnglishLearning.DAL.Entities;

public static class LearningPackageTypes
{
    public const string SingleSkill = "SINGLE_SKILL";
    public const string MultipleSkills = "MULTI_SKILL";
}

public static class LearningPackageBadges
{
    public const string Standard = "STANDARD";
    public const string Popular = "POPULAR";
    public const string BestValue = "BEST_VALUE";
}

[Table("learning_packages")]
public sealed class LearningPackage
{
    [Key]
    [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    [Required, StringLength(64)]
    public string Code { get; set; } = "";

    [Required, StringLength(255)]
    public string Name { get; set; } = "";

    [Required, StringLength(1000)]
    public string Description { get; set; } = "";

    [Required, StringLength(32)]
    public string PackageType { get; set; } = LearningPackageTypes.SingleSkill;

    [Required, StringLength(20)]
    public string DisplayBadge { get; set; } = LearningPackageBadges.Standard;

    [Column(TypeName = "decimal(18,0)")]
    public decimal Amount { get; set; }

    public int DurationDays { get; set; }

    [Required, Column(TypeName = "json")]
    public string IncludedSkillsJson { get; set; } = "[]";

    [Required, Column(TypeName = "json")]
    public string FeaturesJson { get; set; } = "[]";

    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }

    public DateTime CreatedAtUtc { get; set; }

    public DateTime UpdatedAtUtc { get; set; }
}
