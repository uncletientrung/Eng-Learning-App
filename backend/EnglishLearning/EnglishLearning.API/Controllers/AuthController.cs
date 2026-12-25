using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using EnglishLearning.BLL.DTOs.Auth;
using EnglishLearning.BLL.Interfaces.Auth;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;
    private readonly IConfiguration _configuration;

    public AuthController(IAuthService authService, IConfiguration configuration)
    {
        _authService = authService;
        _configuration = configuration;
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequestDTO request,CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }
        try
        {
            var result = await _authService.LoginAsync(request, cancellationToken);
            return Ok(result);
        }
        catch (UnauthorizedAccessException ex)
        {
            return Unauthorized(new { message = ex.Message });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }        
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequestDTO request)
    {
        try
        {
            var result = await _authService.RegisterAsync(request);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return Conflict(new { message = ex.Message });
        }
    }

    [HttpGet("oauth2/Google")]
    public IActionResult GoogleLogin()
    {
        var properties = new AuthenticationProperties
        {
            RedirectUri = _configuration["Authentication:Google:FrontendCallbackUrl"]
                ?? "http://localhost:5173/auth/google/callback"
        };
        return Challenge(properties, "Google");
    }
    [HttpGet("oauth2/google/callback")]
    public async Task<IActionResult> GoogleCallback(CancellationToken cancellationToken)
    {
        var result = await HttpContext.AuthenticateAsync(
            "ExternalCookie"
        );

        if (!result.Succeeded || result.Principal == null)
        {
            return Unauthorized();
        }

        var principal = result.Principal;

        var googleId = principal.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        var email = principal.FindFirstValue(
            ClaimTypes.Email
        );

        var name = principal.FindFirstValue(
            ClaimTypes.Name
        );
        
        GoogleLoginRequestDTO dto = new GoogleLoginRequestDTO();
        dto.Email = email;
        dto.Name = name;
        dto.GoogleId = googleId;
        dto.EmailConfirmed = bool.TryParse(
            principal.FindFirstValue("email_verified"),
            out var verified
        ) && verified;
        var user = await _authService.GoogleLoginAsync(dto,cancellationToken);
       return Ok(user);
    }

    [HttpPost("oauth2/link-account")]
    public async Task<IActionResult> LinkAccount([FromBody] LinkAccountRequestDTO request,CancellationToken cancellationToken)
    {
        var temp = await HttpContext.AuthenticateAsync(
            "ExternalCookie"
        );
        if (!temp.Succeeded || temp.Principal == null)
        {
            return Unauthorized();
        }
        var principal = temp.Principal;
        var googleId = principal.FindFirstValue(
            ClaimTypes.NameIdentifier
        );
        var result = await _authService.LinkAccount(request,googleId,cancellationToken);
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }
        return Ok(result);
    }
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(
        [FromBody] ForgotPasswordRequestDTO request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            await _authService.ForgotPassword(request.Email);

            return Ok(new
            {
                message = "Nếu email đã đăng ký, hệ thống sẽ gửi link đặt lại mật khẩu."
            });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(
        [FromBody] ResetPasswordRequestDTO request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }

        try
        {
            await _authService.ResetPassword(request.Email, request.token, request.NewPassword);

            return Ok(new { message = "Đặt lại mật khẩu thành công." });
        }
        catch (Exception ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}
