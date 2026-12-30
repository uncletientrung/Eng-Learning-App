using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text;

namespace EnglishLearning.DAL.Entities
{
    [Table("idioms")]
    public class Idiom : ISoftDeletable
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Column("is_active")]
        public bool IsActive { get; set; } = true;

        [Required, StringLength(255)]
        [Column("idiom_text")]
        public string IdiomText { get; set; } = string.Empty;

        [Column("topic_id")]
        public int TopicId { get; set; }

        [Required, StringLength(1)] 
        [Column("first_letter")]
        public string FirstLetter { get; set; } = string.Empty;

        [StringLength(255)]
        public string? Phonetic { get; set; }

        [Required, Column("meaning_en", TypeName = "text")]
        public string MeaningEn { get; set; } = string.Empty;

        [Required, Column("meaning_vi", TypeName = "text")]
        public string MeaningVi { get; set; } = string.Empty;

        [Column(TypeName = "text")]
        public string? example_en { get; set; }

        [Column(TypeName = "text")]
        public string? example_vi { get; set; }

        [Required]
        [Column("created_at", TypeName = "timestamp")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        [ForeignKey(nameof(TopicId))]
        public Topic Topic { get; set; } = null!;

        [Column("deleted_at")]
        public DateTime? DeletedAt { get; set; }
    }
}
