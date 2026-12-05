namespace EnglishLearning.BLL.DTOs.Auth;

public class GoogleLoginRequestDTO
{
    public String GoogleId { get; set; }
    public String Email { get; set; }
    public String Name { get; set; }
    public bool EmailConfirmed { get; set; }
}