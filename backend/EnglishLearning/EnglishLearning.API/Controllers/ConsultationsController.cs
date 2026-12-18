using System.ComponentModel.DataAnnotations;
using System.Net;
using System.Net.Mail;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace EnglishLearning.API.Controllers;

public sealed class ConsultationRequest
{
    [Required(ErrorMessage = "Vui lòng nhập họ và tên.")]
    [StringLength(100, MinimumLength = 2, ErrorMessage = "Họ và tên phải từ 2 đến 100 ký tự.")]
    public string FullName { get; set; } = "";

    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [RegularExpression(@"^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)*\.[^\s@.]{2,}$", ErrorMessage = "Email không hợp lệ.")]
    [StringLength(254)]
    public string Email { get; set; } = "";

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại.")]
    // Di động (03x, 05x, 07x, 08x, 09x) hoặc máy bàn (02x), đầu 0 / 84 / +84. Giữ khớp với AboutAndConsult.jsx.
    [RegularExpression(@"^(?:\+?84|0)[ .\-]?(?:(?:3[ .\-]?[2-9]|5[ .\-]?[25689]|7[ .\-]?[06-9]|8[ .\-]?[1-9]|9[ .\-]?[0-9])(?:[ .\-]?[0-9]){7}|2(?:[ .\-]?[0-9]){9})$", ErrorMessage = "Số điện thoại Việt Nam không hợp lệ.")]
    public string Phone { get; set; } = "";
}

// Form "Nhận tư vấn IELTS miễn phí" ở trang chủ: gửi thông tin người dùng về email quản trị.
[ApiController]
[Route("api/consultations")]
public sealed class ConsultationsController(
    IConfiguration configuration,
    ILogger<ConsultationsController> logger) : ControllerBase
{
    [HttpPost]
    [AllowAnonymous]
    [EnableRateLimiting("consultation")]
    public async Task<IActionResult> Create([FromBody] ConsultationRequest request, CancellationToken cancellationToken)
    {
        var host = configuration["Email:SmtpHost"] ?? "smtp.gmail.com";
        var port = int.TryParse(configuration["Email:SmtpPort"], out var parsedPort) ? parsedPort : 587;
        var username = configuration["Email:Username"];
        var password = configuration["Email:Password"];
        var recipient = configuration["Email:ConsultationRecipient"];

        if (string.IsNullOrWhiteSpace(username) || string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(recipient))
        {
            logger.LogError("Email is not configured: set Email:Username, Email:Password and Email:ConsultationRecipient.");
            return StatusCode(StatusCodes.Status503ServiceUnavailable,
                new { message = "Chức năng gửi tư vấn chưa được cấu hình. Vui lòng thử lại sau." });
        }

        var fullName = request.FullName.Trim();
        var email = request.Email.Trim();
        var phone = request.Phone.Trim();
        var sentAt = TimeZoneInfo.ConvertTime(DateTimeOffset.UtcNow, TimeZoneInfo.FindSystemTimeZoneById("SE Asia Standard Time"));

        using var message = new MailMessage
        {
            From = new MailAddress(username, "IELTSUNNY"),
            Subject = $"[IELTSUNNY] Yêu cầu tư vấn mới từ {fullName}",
            IsBodyHtml = true,
            Body = $"""
                <h2>Yêu cầu tư vấn IELTS mới</h2>
                <p><b>Họ và tên:</b> {WebUtility.HtmlEncode(fullName)}</p>
                <p><b>Email:</b> {WebUtility.HtmlEncode(email)}</p>
                <p><b>Số điện thoại:</b> {WebUtility.HtmlEncode(phone)}</p>
                <p><b>Thời gian:</b> {sentAt:HH:mm dd/MM/yyyy}</p>
                """,
        };
        message.To.Add(recipient);
        message.ReplyToList.Add(new MailAddress(email, fullName));

        using var client = new SmtpClient(host, port)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(username, password),
        };

        try
        {
            await client.SendMailAsync(message, cancellationToken);
        }
        catch (SmtpException exception)
        {
            logger.LogError(exception, "Failed to send consultation email.");
            return StatusCode(StatusCodes.Status502BadGateway,
                new { message = "Không gửi được yêu cầu tư vấn. Vui lòng thử lại sau." });
        }

        return Ok(new { message = "Đã gửi! Chúng tôi sẽ liên hệ với bạn sớm." });
    }
}
