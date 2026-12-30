using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text;

namespace EnglishLearning.DAL.Entities
{
    [Table("listening_exercises")]
    public class ListeningExercise : ISoftDeletable
    {
        [Key, DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public int Id { get; set; }

        [Column("topic_id")]
        public int? TopicId { get; set; }
        
        [Column("ListeningTest_id")]
        public int ListeningTestId{ get; set; }
        [Required, StringLength(255)]
        public string Level { get; set; } = string.Empty;

        [Required, StringLength(255)]
        public string Title { get; set; } = string.Empty;
        
        [Required, Column(TypeName = "text")]
        public string Passage { get; set; } = string.Empty;
        [Required, StringLength(255)]
        [Column("image_url")]
        public string ImageUrl { get; set; } = string.Empty;
        
        
        [Required, StringLength(255)]
        [Column("audio_type")]
        public string AudioType { get; set; } = string.Empty;

        [Required, StringLength(500)]
        [Column("audio_url")]
        public string AudioUrl { get; set; } = string.Empty;

        [Required, Column(TypeName = "text")]
        public string Transcript { get; set; } = string.Empty;

        [Required, Column("created_at", TypeName = "timestamp")]
        public DateTime CreatedAt { get; set; }

        [ForeignKey(nameof(TopicId))]
        public Topic Topic { get; set; } = null!;
        
        
        public ICollection<ListeningQuestion> ListeningQuestions { get; set; } = new List<ListeningQuestion>();

        [Column("deleted_at")]
        public DateTime? DeletedAt { get; set; }
    }
}
