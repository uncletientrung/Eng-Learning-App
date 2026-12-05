namespace EnglishLearning.BLL.DTOs.Auth;

public class LoginResponseDTO
{
    
    public string token_type { get; set; }
    public string accessToken { get; set; }
    public DateTime expiresAt { get; set; }
    public bool requireLink { get; set; }
    public UserResponseDTO user { get; set; }
}