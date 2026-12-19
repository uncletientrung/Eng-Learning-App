namespace EnglishLearning.BLL.DTOs;

/// <summary>Bài Reading đang làm dở. Không chứa đáp án đúng.</summary>
public class ReadingInProgressAttemptDTO
{
    public int AttemptId { get; set; }
    public string Status { get; set; } = "";
    public DateTime StartedAt { get; set; }
    public string? Progress { get; set; }
    public List<ReadingDraftAnswerDTO> Answers { get; set; } = new();
}

public class SaveReadingAttemptRequestDTO
{
    /// <summary>Chuỗi JSON do trang làm bài tự ghi và tự đọc: thời gian, Passage đang mở.</summary>
    public string? Progress { get; set; }
    public List<ReadingDraftAnswerDTO> Answers { get; set; } = new();
}

public class ReadingDraftAnswerDTO
{
    public int QuestionId { get; set; }
    public string UserAnswer { get; set; } = "";
}
