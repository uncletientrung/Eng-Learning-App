namespace EnglishLearning.BLL.DTOs;

public class ListeningTestDTO
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string level { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public string? image_url { get; set; } = string.Empty;

    public List<ListeningExerciseDTO> listeningExercises { get; set; } = new();
}