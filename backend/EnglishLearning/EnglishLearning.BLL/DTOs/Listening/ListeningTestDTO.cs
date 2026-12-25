using System.ComponentModel.DataAnnotations;

namespace EnglishLearning.BLL.DTOs;

public class ListeningTestDTO
{
    public int Id { get; set; }
    [Required(ErrorMessage = "Vui lòng nhập tên đề."), StringLength(255, ErrorMessage = "Tên đề tối đa 255 ký tự.")]
    public string Title { get; set; } = string.Empty;
    public string level { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public bool IsActive { get; set; } = true;
    public string? image_url { get; set; } = string.Empty;

    public List<ListeningExerciseDTO> listeningExercises { get; set; } = new();
}