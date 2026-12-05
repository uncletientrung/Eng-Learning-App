using System.ComponentModel.DataAnnotations;

namespace EnglishLearning.BLL.DTOs.Auth;

public class LoginRequestDTO
{
    [Required]
    [EmailAddress]
    [StringLength(255)]
    public string Email { get; set; } = string.Empty;

    [Required]
    [StringLength(255)]
    public string Password { get; set; } = string.Empty;
}