using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Services.Auth;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public class AuthServiceForgotPasswordTests
{
    private static readonly TimeSpan Wait = TimeSpan.FromSeconds(5);
    private readonly Mock<IUserRepository> _users = new();
    private readonly Mock<IEmailSender> _mail = new();

    private AuthService Service() => new(_users.Object, new PasswordHasher<User>(),
        new ConfigurationBuilder().Build(), _mail.Object, NullLogger<AuthService>.Instance);

    [Fact]
    public async Task UnknownEmail_CompletesWithoutErrorOrMail()
    {
        await Service().ForgotPassword("khong-co@example.com");

        _mail.Verify(mail => mail.SendEmailAsync(It.IsAny<string>(), It.IsAny<string>()), Times.Never);
    }

    [Fact]
    public async Task KnownEmail_DoesNotWaitForMail_AndTokenResetsPassword()
    {
        const string email = "co-tai-khoan@example.com";
        var user = new User { Id = 1, Email = email, Password = "cu" };
        var sent = new TaskCompletionSource<string>();
        _users.Setup(users => users.GetByEmailAsync(email)).ReturnsAsync(user);
        // Mail không bao giờ gửi xong: yêu cầu vẫn phải trả lời ngay như với email lạ.
        _mail.Setup(mail => mail.SendEmailAsync(email, It.IsAny<string>()))
            .Returns((string _, string token) => { sent.SetResult(token); return new TaskCompletionSource().Task; });
        var service = Service();

        await service.ForgotPassword($" {email.ToUpperInvariant()} ").WaitAsync(Wait);
        await service.ResetPassword(email, await sent.Task.WaitAsync(Wait), "MatKhauMoi1");

        _users.Verify(users => users.UpdateAsync(user), Times.Once);
        Assert.NotEqual("cu", user.Password);
    }

    [Fact]
    public async Task MailFailure_IsNotReportedToCaller()
    {
        const string email = "loi-mail@example.com";
        _users.Setup(users => users.GetByEmailAsync(email)).ReturnsAsync(new User { Id = 2, Email = email });
        _mail.Setup(mail => mail.SendEmailAsync(email, It.IsAny<string>()))
            .ThrowsAsync(new InvalidOperationException("SMTP hỏng"));

        await Service().ForgotPassword(email);
    }
}
