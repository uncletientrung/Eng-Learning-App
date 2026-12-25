using System.ComponentModel.DataAnnotations;
using EnglishLearning.DAL.Entities;

namespace EnglishLearning.BLL.DTOs;

public class ReadingTestDTO
{
    public int Id { get; set; }
    [Required(ErrorMessage = "Vui lòng nhập tên đề."), StringLength(255, ErrorMessage = "Tên đề tối đa 255 ký tự.")]
    public string Title { get; set; }
    
    public string? ImageUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public bool IsActive { get; set; } = true;

    public string level { get; set; }

    public List<ReadingExerciseDTO> readingExercises { get; set; } = new List<ReadingExerciseDTO>();
}