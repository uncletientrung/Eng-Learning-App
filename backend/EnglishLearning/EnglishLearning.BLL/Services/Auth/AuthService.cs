using System.Collections.Concurrent;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using EnglishLearning.BLL.DTOs.Auth;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Interfaces.Auth;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;

namespace EnglishLearning.BLL.Services.Auth;

public class AuthService : IAuthService
{
    private readonly IUserRepository _userRepository;
    private readonly IPasswordHasher<User> _passwordHasher;
    private readonly IConfiguration _configuration;
    private readonly IEmailSender _emailSender;
    private static readonly ConcurrentDictionary<string, string> _otpMap = new();

    private static readonly ConcurrentDictionary<string, DateTime> _expiryMap = new();
    public AuthService(IUserRepository userRepository, IPasswordHasher<User> passwordHasher,
        IConfiguration configuration,IEmailSender emailSender)
    {
        _userRepository = userRepository;
        _passwordHasher = passwordHasher;
        _configuration = configuration;
        _emailSender = emailSender;
    }

    public async Task<LoginResponseDTO> LoginAsync(LoginRequestDTO request, CancellationToken cancellationToken)
    {
        var email = request.Email.Trim();
        var user = await _userRepository.GetByEmailAsync(email);

        if (user is null || user.Status == 0 || !VerifyPassword(user, request.Password))
        {
            throw new InvalidOperationException("Email hoặc mật khẩu không chính xác");
        }

        return GenerateLoginResponse(user);

    }


    public async Task<UserResponseDTO> RegisterAsync(RegisterRequestDTO request)
    {
        if (await _userRepository.GetByEmailAsync(request.email) != null)
        {
            throw new InvalidOperationException("Email đã tồn tại");
        }

        User user = new User
        {
            Email = request.email,
            Name = request.fullname,
            Role = "User",
            Status = 1,
            CurrentStreak = 0,
        };
        user.Password = _passwordHasher.HashPassword(user, request.password);
        var result = await _userRepository.CreateAsync(user);
        return new UserResponseDTO
        {
            UserId = result.Id,
            email = request.email,
            fullname = request.fullname,
            role = user.Role,
            status = user.Status,
            current_streak = user.CurrentStreak,
        };
    }

  


    private bool VerifyPassword(User user, string password)
    {
        if (string.IsNullOrEmpty(user.Password))
        {
            return false;
        }

        var result = _passwordHasher.VerifyHashedPassword(
            user, user.Password, password
        );

        return result is PasswordVerificationResult.Success
            or PasswordVerificationResult.SuccessRehashNeeded;
    }

    public async Task<LoginResponseDTO> GoogleLoginAsync(GoogleLoginRequestDTO request, CancellationToken cancellationToken)
    {
        if (!request.EmailConfirmed)
        {
            throw new InvalidOperationException(
                "Email Google chưa được xác minh");
        }

        if (string.IsNullOrWhiteSpace(request.GoogleId) ||
            string.IsNullOrWhiteSpace(request.Email))
        {
            throw new InvalidOperationException(
                "Thông tin Google không hợp lệ");
        }

        var user = await _userRepository
            .GetByGoogleIdAsync(request.GoogleId);

        if (user == null)
        {
            user = await _userRepository
                .GetByEmailAsync(request.Email);

            if (user != null)
            {
                if (user.Status == 0)
                {
                    throw new InvalidOperationException(
                        "Tài khoản đã bị khóa");
                }
                if (!string.IsNullOrWhiteSpace(user.googleId))
                {
                    throw new InvalidOperationException(
                        "Tài khoản đã liên kết với Google khác");
                }

                return new LoginResponseDTO
                {
                    requireLink = true,
                    user = new UserResponseDTO
                    {
                        email = request.Email,
                    }
                };
            }
            user = new User
            {
                Name = request.Name,
                Email = request.Email,
                googleId = request.GoogleId,
                Username = Guid.NewGuid().ToString("N"),
                Phone = "",
                Role = "User",
                Status = 1
            };

            await _userRepository.CreateAsync(user);
        }
        
        if (user.Status == 0)
        {
            throw new InvalidOperationException(
                "Tài khoản đã bị khóa");
        }

        return GenerateLoginResponse(user);
    }

    public async Task<LoginResponseDTO> LinkAccount(LinkAccountRequestDTO request,string GoogleId,CancellationToken cancellationToken)
    {
        var user = await _userRepository.GetByEmailAsync(request.email);
        if (user == null)
        {
            throw new InvalidOperationException("Email không tồn tại");
        }
        else if (!VerifyPassword(user, request.password))

        {
            throw new InvalidOperationException("Mật khẩu không chính xác");
        }
        Console.WriteLine("email: " + request.email);
        Console.WriteLine("password:" + request.password);
        user.googleId = GoogleId;
        await _userRepository.UpdateAsync(user);
        return GenerateLoginResponse(user);
    }
        
    
    private LoginResponseDTO GenerateLoginResponse(User user)
    {
        var expiresAt = DateTime.UtcNow.AddMinutes(
            _configuration.GetValue<int>("Jwt:ExpirationMinutes", 300));

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Name ?? ""),
            new Claim(ClaimTypes.Role, user.Role)
        };

        var key = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(
                _configuration["Jwt:SigningKey"]!));

        var credentials = new SigningCredentials(
            key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _configuration["Jwt:Issuer"],
            audience: _configuration["Jwt:Audience"],
            claims: claims,
            expires: expiresAt,
            signingCredentials: credentials);

        var accessToken = new JwtSecurityTokenHandler()
            .WriteToken(token);

        return new LoginResponseDTO
        {
            accessToken = accessToken,
            token_type = "Bearer",
            expiresAt = expiresAt,
            user = new UserResponseDTO
            {
                UserId = user.Id,
                fullname = user.Name,
                email = user.Email,
                role = user.Role
            }
        };
    }

    public async Task ForgotPassword(string email)
    {
        
        email = email.Trim().ToLowerInvariant();
        var user = await _userRepository.GetByEmailAsync(email);
        foreach (var entry in _expiryMap)
        {
            if (entry.Value < DateTime.UtcNow)
            {
                _expiryMap.TryRemove(entry.Key, out _);
                _otpMap.TryRemove(entry.Key, out _);
            }
        }
        if (user == null)
        {
            throw new InvalidOperationException("Email không tồn tai");
        }
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32));
        await _emailSender.SendEmailAsync(email, token);

        _otpMap[email] = token;

        _expiryMap[email] = DateTime.UtcNow.AddMinutes(5);
    }

    public async Task ResetPassword(
        string email,
        string otp,
        string newPassword)
    {
        email = email.Trim().ToLowerInvariant();

        // Lấy OTP đã lưu
        if (!_otpMap.TryGetValue(email, out var savedOtp) ||
            savedOtp != otp)
        {
            throw new InvalidOperationException("OTP không hợp lệ");
        }

        // Kiểm tra thời hạn
        if (!_expiryMap.TryGetValue(email, out var expiry) ||
            DateTime.UtcNow > expiry)
        {
            _otpMap.TryRemove(email, out _);
            _expiryMap.TryRemove(email, out _);

            throw new InvalidOperationException("OTP đã hết hạn");
        }

        // Tìm user
        var user = await _userRepository.GetByEmailAsync(email);

        if (user == null)
        {
            throw new InvalidOperationException("Tài khoản không hợp lệ");
        }

        // Kiểm tra mật khẩu mới
        if (string.IsNullOrWhiteSpace(newPassword) ||
            newPassword.Length < 8)
        {
            throw new InvalidOperationException("Mật khẩu quá ngắn");
        }

        // Hash mật khẩu
        user.Password = _passwordHasher.HashPassword(user, newPassword);

        await _userRepository.UpdateAsync(user);

        // Xóa OTP sau khi reset thành công
        _otpMap.TryRemove(email, out _);
        _expiryMap.TryRemove(email, out _);
    }
}