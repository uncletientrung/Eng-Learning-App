using System.Security.Cryptography;
using EnglishLearning.BLL.Interfaces;
using MailKit.Net.Smtp;
using MailKit.Security;
using MimeKit;
using MimeKit.Text;
using Microsoft.Extensions.Configuration;
using MailKit;

namespace EnglishLearning.BLL.Services;


public class EmailSenderService: IEmailSender
{
    private readonly IConfiguration _configuration;
    public EmailSenderService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public async Task SendEmailAsync(string to,string token)
    {
        // Đọc cấu hình tại đây thay vì lúc khởi tạo, để thiếu cấu hình mail không làm hỏng đăng nhập.
        var host = GetSetting("SMTP_HOST", "Email:SmtpHost") ?? "smtp.gmail.com";
        var port = int.TryParse(GetSetting("SMTP_PORT", "Email:SmtpPort"), out var parsedPort) ? parsedPort : 587;
        var email = GetSetting("SMTP_EMAIL", "Email:Username");
        var password = GetSetting("SMTP_PASSWORD", "Email:Password");
        if (email is null || password is null)
        {
            throw new InvalidOperationException(
                "Chưa cấu hình email: cần đặt SMTP_EMAIL và SMTP_PASSWORD trong file .env.");
        }

        var mailsend = new MimeMessage();
        var from = new MailboxAddress("EngLearning", email);
        mailsend.From.Add(from);
        var toemail = new MailboxAddress("user", to);
        mailsend.To.Add(toemail);
        mailsend.Subject = "Reset mật khẩu IELTS SUNNY";
        var expiryMinutes = 5;
        string resetLink = $"http://localhost:5173/reset-password?email={Uri.EscapeDataString(to)}&token={Uri.EscapeDataString(token)}";
       string body = $$"""
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        body {
            margin: 0;
            padding: 0;
            background-color: #f3f1eb;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            color: #2b2b2b;
        }
        .wrapper {
            width: 100%;
            padding: 40px 16px;
            box-sizing: border-box;
        }
        .container {
            max-width: 520px;
            margin: 0 auto;
            background-color: #ffffff;
            border-radius: 14px;
            overflow: hidden;
            border: 1px solid #e6e3da;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.03);
        }
        .header {
            background-color: #23330f;
            padding: 18px 28px;
            display: flex;
            align-items: center;
        }
        .logo-circle {
            display: inline-block;
            width: 34px;
            height: 34px;
            line-height: 34px;
            border-radius: 50%;
            background-color: #f6e073;
            color: #23330f;
            font-weight: 800;
            font-size: 13px;
            text-align: center;
            margin-right: 12px;
        }
        .brand-name {
            color: #ffffff;
            font-size: 16px;
            font-weight: 700;
            letter-spacing: 0.2px;
        }
        .content {
            padding: 36px 36px 32px 36px;
            text-align: center;
        }
        .sun-icon {
            font-size: 46px;
            line-height: 1;
            margin-bottom: 16px;
        }
        h1 {
            margin: 0 0 16px 0;
            font-size: 23px;
            font-weight: 700;
            color: #111111;
        }
        .description {
            font-size: 14.5px;
            line-height: 1.6;
            color: #3a3a3a;
            margin: 0 0 28px 0;
        }
        .email-highlight {
            color: #1a56db;
            font-weight: 600;
            text-decoration: underline;
        }
        .btn {
            display: inline-block;
            background-color: #61743b;
            color: #ffffff !important;
            text-decoration: none;
            font-weight: 700;
            font-size: 14px;
            padding: 15px 38px;
            border-radius: 12px;
            letter-spacing: 0.4px;
        }
        .expiry-note {
            font-size: 12.5px;
            color: #777777;
            margin: 22px 0 26px 0;
        }
        .fallback-section {
            text-align: left;
            font-size: 12.5px;
            line-height: 1.5;
            color: #666666;
            margin-bottom: 24px;
        }
        .fallback-link {
            display: block;
            margin-top: 6px;
            color: #4f6d2a;
            word-break: break-all;
            text-decoration: underline;
        }
        .divider {
            border: 0;
            border-top: 1px solid #eceae4;
            margin: 24px 0;
        }
        .warning-box {
            background-color: #fcf7dc;
            border: 1px solid #e9dfa6;
            border-radius: 10px;
            padding: 14px 18px;
            text-align: left;
            font-size: 12.5px;
            line-height: 1.55;
            color: #6b5b26;
        }
        .footer {
            margin-top: 28px;
            text-align: center;
            font-size: 12px;
            line-height: 1.6;
            color: #888888;
        }
        .footer-domain {
            color: #333333;
            font-weight: 700;
            text-decoration: none;
        }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="container">
            <!-- Header -->
            <table width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #23330f;">
                <tr>
                    <td style="padding: 18px 28px;">
                        <span class="logo-circle">TID</span>
                        <span class="brand-name">IELTS SUNNY</span>
                    </td>
                </tr>
            </table>

            <!-- Main Content -->
            <div class="content">
                <div class="sun-icon">☀️</div>
                <h1>Đặt lại mật khẩu</h1>
                <p class="description">
                    Bạn (hoặc ai đó) vừa yêu cầu đặt lại mật khẩu cho tài khoản<br>
                    <span class="email-highlight">{{to}}</span>. Bấm nút bên dưới để tạo mật<br>
                    khẩu mới.
                </p>

                <a href="{{resetLink}}" class="btn">ĐẶT LẠI MẬT KHẨU &rarr;</a>

                <p class="expiry-note">Link này sẽ hết hạn sau <strong>{{expiryMinutes}} phút</strong> vì lý do bảo mật.</p>

                <div class="fallback-section">
                    Nếu nút không hoạt động, hãy sao chép và dán đường dẫn này vào trình duyệt:
                    <a href="{{resetLink}}" class="fallback-link">{{resetLink}}</a>
                </div>

                <hr class="divider">

                <div class="warning-box">
                    🔒 <strong>Không phải bạn?</strong> Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này — mật khẩu của bạn vẫn được giữ nguyên và an toàn.
                </div>

                <div class="footer">
                    IELTS SUNNY — Học IELTS mỗi ngày cùng Sunny ☀️<br>
                </div>
            </div>
        </div>
    </div>
</body>
</html>
""";
       mailsend.Body = new TextPart("html")
       {
           Text = body
       };
        using var smtp = new SmtpClient();
        await smtp.ConnectAsync(host, port, SecureSocketOptions.StartTls);
        await smtp.AuthenticateAsync(email, password);
        await smtp.SendAsync(mailsend);
        await smtp.DisconnectAsync(true);
    }
    private string? GetSetting(string envName, string configKey)
    {
        var value = Environment.GetEnvironmentVariable(envName);
        if (string.IsNullOrWhiteSpace(value)) value = _configuration[configKey];
        return string.IsNullOrWhiteSpace(value) ? null : value;
    }
    private static string GenerateOtp()
    {
        return RandomNumberGenerator
            .GetInt32(0, 1_000_000)
            .ToString("D6");
    }
    }
    
