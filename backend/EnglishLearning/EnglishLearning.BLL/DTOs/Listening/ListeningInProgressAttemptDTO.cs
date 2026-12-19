namespace EnglishLearning.BLL.DTOs;

/// <summary>Bài Listening đang làm dở. Không chứa đáp án đúng.</summary>
public class ListeningInProgressAttemptDTO
{
    public int AttemptId { get; set; }
    public string Status { get; set; } = "";
    public DateTime StartedAt { get; set; }
    public string? Progress { get; set; }
    public List<ListeningDraftAnswerDTO> Answers { get; set; } = new();
}

public class SaveListeningAttemptRequestDTO
{
    /// <summary>Chuỗi JSON do trang làm bài tự ghi và tự đọc: thời gian, ghi chú, vị trí audio.</summary>
    public string? Progress { get; set; }
    public List<ListeningDraftAnswerDTO> Answers { get; set; } = new();
}

public class ListeningDraftAnswerDTO
{
    public int QuestionId { get; set; }
    public string UserAnswer { get; set; } = "";
}
