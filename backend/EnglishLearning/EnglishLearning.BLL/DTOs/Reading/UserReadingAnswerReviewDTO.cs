namespace EnglishLearning.BLL.DTOs;

public class UserReadingAnswerReviewDTO
{
    public int Id { get; set; }
    public int AttemptId { get; set; }
    public int QuestionId { get; set; }
    public int QuestionNumber { get; set; }
    /// <summary>Số và tiêu đề Passage, chỉ có khi xem từng bài hoặc danh sách của admin.</summary>
    public string Part { get; set; } = "";
    public string PartTitle { get; set; } = "";

    public string QuestionText { get; set; } = "";
    public string QuestionType { get; set; } = "";

    public string UserAnswer { get; set; } = "";
    public string CorrectAnswer { get; set; } = "";

    public bool IsCorrect { get; set; }
    /// <summary>Số điểm đạt được và điểm tối đa của câu, câu "Which TWO" tối đa 2 điểm.</summary>
    public int Points { get; set; }
    public int MaxPoints { get; set; } = 1;
    public string Explanation { get; set; } = "";

    public List<ReadingFillBlankAnswerDTO> ReadingFillBlankAnswerDtos { get; set; }
        = new List<ReadingFillBlankAnswerDTO>();}