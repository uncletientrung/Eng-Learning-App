using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
namespace EnglishLearning.DAL.Entities;
[Table("Listening_Test")]
public class ListeningTest : ISoftDeletable
{
    [Key,DatabaseGenerated(DatabaseGeneratedOption.Identity)] 
    public int Id { get; set; }
    [Required, StringLength(255)]
    [Column("Listening_Test_title")]
    public string Title { get; set; }
    
    [Required, StringLength(255)]
    public string Level { get; set; } = string.Empty;
    
    [StringLength(255)]
    [Column("image_url")]
    public string? ImageUrl { get; set; }
    
    [Required, Column("created_at", TypeName = "timestamp")]
    public DateTime CreatedAt { get; set; }

    [Column("is_active")]
    public bool IsActive { get; set; } = true;
    
    public ICollection<ListeningExercise> ListeningExercises { get; set; } = new List<ListeningExercise>();

    [Column("deleted_at")]
    public DateTime? DeletedAt { get; set; }
}
