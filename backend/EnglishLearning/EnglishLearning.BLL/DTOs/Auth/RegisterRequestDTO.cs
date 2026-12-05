using System.ComponentModel.DataAnnotations;

namespace EnglishLearning.BLL.DTOs.Auth;

public class RegisterRequestDTO
{
    [Required,MinLength(8),MaxLength(50)]
    public string fullname { get; set; }
    [EmailAddress,Required,MinLength(8),MaxLength(50)]
    public string email { get; set; }
    [Required,MinLength(8),MaxLength(50)]
    public string password { get; set; }
}