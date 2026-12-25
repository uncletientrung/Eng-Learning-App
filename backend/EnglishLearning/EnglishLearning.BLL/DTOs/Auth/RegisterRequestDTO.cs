using System.ComponentModel.DataAnnotations;

namespace EnglishLearning.BLL.DTOs.Auth;

public class RegisterRequestDTO
{
    [Required(ErrorMessage = "Vui lòng nhập họ tên."),MaxLength(50, ErrorMessage = "Họ tên tối đa 50 ký tự.")]
    public string fullname { get; set; }
    [EmailAddress(ErrorMessage = "Email không đúng định dạng."),Required(ErrorMessage = "Vui lòng nhập email."),MaxLength(50, ErrorMessage = "Email tối đa 50 ký tự.")]
    public string email { get; set; }
    [Required(ErrorMessage = "Vui lòng nhập mật khẩu."),MinLength(8, ErrorMessage = "Mật khẩu tối thiểu 8 ký tự."),MaxLength(50, ErrorMessage = "Mật khẩu tối đa 50 ký tự.")]
    public string password { get; set; }
}