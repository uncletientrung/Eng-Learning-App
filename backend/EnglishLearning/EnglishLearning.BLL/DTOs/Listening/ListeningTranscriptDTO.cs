namespace EnglishLearning.BLL.DTOs;

public class ListeningTranscriptDTO
{
    public int ExerciseId { get; set; }
    public string Part { get; set; } = "";
    public string Title { get; set; } = "";
    public string Transcript { get; set; } = "";
}
