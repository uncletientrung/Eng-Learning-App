namespace EnglishLearning.BLL.DTOs;

public class UserListeningAnswerReviewDTO
{
    public int Id { get; set; }
    public int AttemptId { get; set; }
    public int QuestionId { get; set; }
    public int QuestionNumber { get; set; }

    public string QuestionText { get; set; } = "";
    public string QuestionType { get; set; } = "";

    public string UserAnswer { get; set; } = "";
    public string CorrectAnswer { get; set; } = "";

    public bool IsCorrect { get; set; }
    /// <summary>Số điểm đạt được và điểm tối đa của câu, câu "Which TWO" tối đa 2 điểm.</summary>
    public int Points { get; set; }
    public int MaxPoints { get; set; } = 1;
    public string Explanation { get; set; } = "";
    
    public string Script { get; set; } = "";
    public string Part { get; set; } = "";
    public List<ListeningQuestionOptionDTO> ListeningQuestionOptions { get; set; } = new();
    public List<ListeningFillBlankDTO> ListeningFillBlankAnswerDtos
    { get; set; } = new();
}