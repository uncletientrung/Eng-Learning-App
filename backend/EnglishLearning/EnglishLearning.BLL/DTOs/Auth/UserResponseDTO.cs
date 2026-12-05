namespace EnglishLearning.BLL.DTOs.Auth;

public class UserResponseDTO
{
    public int UserId { get; set; }
    public string fullname { get; set; }
    public string email { get; set; }
    public string role { get; set; }
    public int current_streak { get; set; }
    public int status { get; set; }
    
}