using EnglishLearning.BLL.DTOs.Auth;

namespace EnglishLearning.BLL.Interfaces.Auth;

public interface IAuthService
{
    Task<UserResponseDTO> RegisterAsync(RegisterRequestDTO request);
    Task<LoginResponseDTO> LoginAsync(LoginRequestDTO request,CancellationToken cancellationToken);
    Task<LoginResponseDTO> GoogleLoginAsync(GoogleLoginRequestDTO request, CancellationToken cancellationToken);
    Task<LoginResponseDTO> LinkAccount(LinkAccountRequestDTO request, string GoogleId,CancellationToken cancellationToken);
    Task ForgotPassword(string email);
    Task ResetPassword(string email, string resetCode,string password);
}