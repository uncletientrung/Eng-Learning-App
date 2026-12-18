using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace EnglishLearning.DAL.Entities;

[Table("user_idiom_progress")]
public sealed class UserIdiomProgress
{
    [Key, DatabaseGenerated(DatabaseGeneratedOption.Identity)]
    public int Id { get; set; }

    [Column("user_id")]
    public int UserId { get; set; }

    [Column("idiom_id")]
    public int IdiomId { get; set; }

    [Column(TypeName = "tinyint")]
    public byte Status { get; set; }

    [Required, Column("next_review_at", TypeName = "date")]
    public DateTime NextReviewAt { get; set; }

    [Required, Column("last_reviewed_at", TypeName = "date")]
    public DateTime LastReviewedAt { get; set; }

    [Column(TypeName = "tinyint")]
    public byte Level { get; set; }

    [ForeignKey(nameof(UserId))]
    public User User { get; set; } = null!;

    [ForeignKey(nameof(IdiomId))]
    public Idiom Idiom { get; set; } = null!;
}
