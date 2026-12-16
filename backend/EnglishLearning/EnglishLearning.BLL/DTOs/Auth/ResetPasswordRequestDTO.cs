namespace EnglishLearning.BLL.DTOs.Auth;

public class ResetPasswordRequestDTO
{
    public string Email { get; set; } = string.Empty;
    public string token { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}