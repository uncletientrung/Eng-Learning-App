namespace EnglishLearning.BLL.DTOs;

public class ListeningQuestionDTO
{
    public int Id { get; set; }
    public int ExerciseId { get; set; }
    public byte QuestionNumber { get; set; }

    public string QuestionType { get; set; } = string.Empty;
    public string QuestionText { get; set; } = string.Empty;
    public string CorrectAnswer { get; set; } = string.Empty;
    public string Explanation { get; set; } = string.Empty;
    public string Script { get; set; } = string.Empty;
    /// <summary>Số đáp án cần chọn (câu "Which TWO" là 2). Gửi riêng vì người học không được nhận đáp án.</summary>
    public int RequiredAnswers { get; set; } = 1;
    public List<ListeningQuestionOptionDTO> ListeningQuestionOptions { get; set; } = new();

    public List<ListeningFillBlankDTO> ListeningFillBlankAnswers { get; set; } = new();
}