using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using EnglishLearning.API.Controllers;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class ListeningAccessTests : IAsyncLifetime
{
    private readonly Mock<IUserListeningAttemptService> _attempts = new();
    private WebApplication _app = null!;
    private HttpClient _client = null!;

    public async Task InitializeAsync()
    {
        _attempts.Setup(s => s.GetByIdAsync(1)).ReturnsAsync(new UserListeningAttemptDTO { Id = 1, UserId = 1 });
        _attempts.Setup(s => s.DeleteAsync(1)).ReturnsAsync(new UserListeningAttemptDTO { Id = 1, UserId = 1 });
        _attempts.Setup(s => s.GetAllAsync()).ReturnsAsync([]);
        _attempts.Setup(s => s.GetByUserID(It.IsAny<int>())).ReturnsAsync([]);

        // Mọi người dùng trong test đều có gói Listening: chỉ kiểm tra phần quyền admin và chủ sở hữu.
        var payments = new Mock<IPaymentService>();
        payments.Setup(s => s.HasSkillAccessAsync(It.IsAny<int>(), It.IsAny<string>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        var builder = WebApplication.CreateBuilder();
        builder.WebHost.UseUrls("http://127.0.0.1:0");
        builder.Services.AddControllers().AddApplicationPart(typeof(ListeningTestController).Assembly);
        builder.Services.AddAuthentication("test").AddScheme<AuthenticationSchemeOptions, HeaderAuthHandler>("test", _ => { });
        builder.Services.AddAuthorization(options => options.AddPolicy(PremiumAccessPolicies.Listening, policy => policy
            .RequireAuthenticatedUser()
            .AddRequirements(new PremiumSkillRequirement(PremiumSkillCodes.Listening))));
        builder.Services.AddSingleton<Microsoft.AspNetCore.Authorization.IAuthorizationHandler, PremiumSkillAuthorizationHandler>();
        builder.Services.AddSingleton(payments.Object);
        builder.Services.AddSingleton(_attempts.Object);
        builder.Services.AddSingleton(new Mock<IListeningTestService> { DefaultValue = DefaultValue.Mock }.Object);
        builder.Services.AddSingleton(new Mock<IListeningExerciseService> { DefaultValue = DefaultValue.Mock }.Object);
        builder.Services.AddSingleton(new Mock<IListeningQuestionService> { DefaultValue = DefaultValue.Mock }.Object);
        builder.Services.AddSingleton(new Mock<IListeningQuestionOptionService> { DefaultValue = DefaultValue.Mock }.Object);
        builder.Services.AddSingleton(new Mock<IListeningFillBlankService> { DefaultValue = DefaultValue.Mock }.Object);
        _app = builder.Build();
        _app.UseAuthentication();
        _app.UseAuthorization();
        _app.MapControllers();
        await _app.StartAsync();
        var address = _app.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()!.Addresses.Single();
        _client = new HttpClient { BaseAddress = new Uri(address) };
    }

    public async Task DisposeAsync()
    {
        _client.Dispose();
        await _app.DisposeAsync();
    }

    private async Task<HttpStatusCode> Send(string method, string url, int userId, string role = "USER")
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), url);
        request.Headers.Add("X-User", userId.ToString());
        request.Headers.Add("X-Role", role);
        if (method is "POST" or "PUT") request.Content = JsonContent.Create(new { });
        using var response = await _client.SendAsync(request);
        return response.StatusCode;
    }

    [Theory]
    [InlineData("/api/listening-tests", "/api/listening-tests/1")]
    [InlineData("/api/listening-tests/1/listening-exercises", "/api/listening-tests/1/listening-exercises/1")]
    [InlineData("/api/listening-exercises/1/listening-questions", "/api/listening-exercises/1/listening-questions/1")]
    public async Task Content_LearnerCanReadButOnlyAdminCanWrite(string collection, string item)
    {
        Assert.Equal(HttpStatusCode.OK, await Send("GET", collection, 1));
        foreach (var (method, url) in new[] { ("POST", collection), ("PUT", item), ("DELETE", item) })
        {
            Assert.Equal(HttpStatusCode.Forbidden, await Send(method, url, 1));
            Assert.NotEqual(HttpStatusCode.Forbidden, await Send(method, url, 9, "ADMIN"));
        }
    }

    [Theory]
    [InlineData("/api/listening-questions/1/listening-question-options", "/api/listening-questions/1/listening-question-options/1")]
    [InlineData("/api/listening-questions/1/listening-fill-blank", "/api/listening-questions/1/listening-fill-blank/1")]
    public async Task AnswerKeys_AreAdminOnly(string collection, string item)
    {
        foreach (var (method, url) in new[] { ("GET", collection), ("GET", item), ("POST", collection), ("PUT", item), ("DELETE", item) })
        {
            Assert.Equal(HttpStatusCode.Forbidden, await Send(method, url, 1));
            Assert.NotEqual(HttpStatusCode.Forbidden, await Send(method, url, 9, "ADMIN"));
        }
    }

    [Fact]
    public async Task Attempts_AreLimitedToOwnerAndAdmin()
    {
        Assert.Equal(HttpStatusCode.OK, await Send("GET", "/api/users/1/listening-attempts/1", 1));
        Assert.Equal(HttpStatusCode.OK, await Send("GET", "/api/users/1/listening-attempts", 1));
        Assert.Equal(HttpStatusCode.NotFound, await Send("GET", "/api/users/1/listening-attempts/404", 1));

        // Đổi id trên đường dẫn cũng không xem hay xoá được bài của người khác.
        Assert.Equal(HttpStatusCode.NotFound, await Send("GET", "/api/users/2/listening-attempts/1", 2));
        Assert.Equal(HttpStatusCode.NotFound, await Send("GET", "/api/users/1/listening-attempts/1", 2));
        Assert.Equal(HttpStatusCode.Forbidden, await Send("GET", "/api/users/1/listening-attempts", 2));
        Assert.Equal(HttpStatusCode.Forbidden, await Send("GET", "/api/listening-attempts", 2));
        Assert.Equal(HttpStatusCode.Forbidden, await Send("GET", "/api/listening-attempts/1", 2));
        Assert.Equal(HttpStatusCode.NotFound, await Send("DELETE", "/api/users/2/listening-attempts/1", 2));
        _attempts.Verify(s => s.DeleteAsync(It.IsAny<int>()), Times.Never);

        Assert.Equal(HttpStatusCode.OK, await Send("GET", "/api/listening-attempts", 9, "ADMIN"));
        Assert.Equal(HttpStatusCode.OK, await Send("GET", "/api/listening-attempts/1", 9, "ADMIN"));
        Assert.Equal(HttpStatusCode.OK, await Send("DELETE", "/api/users/1/listening-attempts/1", 1));
    }

    [Fact]
    public async Task GetById_ReturnsEveryCorrectOption()
    {
        var question = new ListeningQuestion
        {
            ListeningQuestionOptions =
            [
                new() { OptionKey = "D", OptionText = "Fourth", IsCorrect = true },
                new() { OptionKey = "A", OptionText = "First" },
                new() { OptionKey = "B", OptionText = "Second", IsCorrect = true }
            ]
        };
        var repository = new Mock<IUserListeningAttemptRepository>();
        repository.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(new UserListeningAttempt
        {
            UserListeningAnswers = [new() { Question = question }]
        });

        var attempt = await new UserListeningAttemptService(repository.Object).GetByIdAsync(1);

        Assert.Equal("Second\nFourth", attempt!.UserListeningAnswers.Single().CorrectAnswer);
    }

    private sealed class HeaderAuthHandler(
        IOptionsMonitor<AuthenticationSchemeOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
    {
        protected override Task<AuthenticateResult> HandleAuthenticateAsync()
        {
            var identity = new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, Request.Headers["X-User"].ToString()),
                new Claim(ClaimTypes.Role, Request.Headers["X-Role"].ToString())
            ], Scheme.Name);
            return Task.FromResult(AuthenticateResult.Success(
                new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name)));
        }
    }
}
