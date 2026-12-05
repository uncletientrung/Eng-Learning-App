using System.ComponentModel.DataAnnotations;

namespace EnglishLearning.BLL.DTOs.Auth;

public class LinkAccountRequestDTO
{
    [Required]
    [StringLength(255)]
    public string password { get; set; }
    [Required]
    [StringLength(255)]
    [EmailAddress]
    public string email { get; set; }
    
}