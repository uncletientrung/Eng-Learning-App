using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text;

namespace EnglishLearning.DAL.Entities
{
    [Table("speaking_exercises")]
    public class SpeakingExercise : ISoftDeletable
    {
        [Key, DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Column("topic_id")]
        public int TopicId { get; set; }

        [Required, StringLength(255)]
        public string Title { get; set; } = string.Empty;

        [Required, StringLength(50)]
        [Column("speaking_type")]
        public string SpeakingType { get; set; } = string.Empty;

        [Required, Column("created_at", TypeName = "timestamp")]
        public DateTime CreatedAt { get; set; }

        [Column("is_active")]
        public bool IsActive { get; set; } = true;

        [ForeignKey(nameof(TopicId))]
        public Topic Topic { get; set; } = null!;

        public ICollection<SpeakingQuestion> Questions { get; set; } = new List<SpeakingQuestion>();

        [Column("deleted_at")]
        public DateTime? DeletedAt { get; set; }
    }
}
