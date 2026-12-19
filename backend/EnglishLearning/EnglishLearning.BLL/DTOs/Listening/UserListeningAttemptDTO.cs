namespace EnglishLearning.BLL.DTOs;

public class UserListeningAttemptDTO
{
    public int Id { get; set; }
    public int UserId { get; set; }
    public int TestId { get; set; }

    /// <summary>IN_PROGRESS khi đang làm dở, SUBMITTED khi đã nộp. Không đọc từ dữ liệu gửi lên.</summary>
    public string Status { get; set; } = "SUBMITTED";
    /// <summary>FULL_TEST, FULL_PRACTICE hoặc PART_n.</summary>
    public string? Mode { get; set; }

    /// <summary>Thông tin học viên và đề, chỉ để hiển thị. Không đọc từ dữ liệu gửi lên.</summary>
    public string? FullName { get; set; }
    public string? Username { get; set; }
    public string? Email { get; set; }
    public string? TestTitle { get; set; }
    public string? TestImageUrl { get; set; }

    public decimal? Score { get; set; }
    public byte TotalQuestions { get; set; }
    public byte CorrectAnswersNum { get; set; }

    public DateTime StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    

    public List<UserListeningAnswerReviewDTO> UserListeningAnswers
    { get; set; } = new();

    /// <summary>Lời thoại của những phần có trong lượt làm, chỉ trả về khi xem chi tiết.</summary>
    public List<ListeningTranscriptDTO> Transcripts { get; set; } = new();
}