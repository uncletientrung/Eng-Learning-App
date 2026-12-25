using System.Net;
using System.Text;
using System.Text.Json;
using EnglishLearning.BLL.Services;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class GeminiTranslationGradingServiceTests
{
    [Fact]
    public async Task GradeAsync_RetriesWhenGeminiIsOverloaded()
    {
        var handler = new SequenceHandler(HttpStatusCode.ServiceUnavailable, HttpStatusCode.OK);

        var result = await GradeAsync(handler);

        Assert.Equal(80, result.Score);
        Assert.Equal(2, handler.RequestCount);
    }

    [Theory]
    [InlineData(HttpStatusCode.ServiceUnavailable, 3)]
    [InlineData(HttpStatusCode.BadRequest, 1)]
    public async Task GradeAsync_ThrowsWithStatusWhenGeminiKeepsFailing(HttpStatusCode status, int expectedRequests)
    {
        var handler = new SequenceHandler(status);

        var exception = await Assert.ThrowsAsync<HttpRequestException>(() => GradeAsync(handler));

        Assert.Equal(status, exception.StatusCode);
        Assert.Equal(expectedRequests, handler.RequestCount);
    }

    private static async Task<EnglishLearning.BLL.DTOs.TranslationGrading.TranslationGradingResult> GradeAsync(
        HttpMessageHandler handler)
    {
        using var httpClient = new HttpClient(handler);
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Gemini:ApiKey"] = "test-key",
                ["Gemini:Model"] = "test-model"
            })
            .Build();
        return await new GeminiTranslationGradingService(httpClient, configuration)
            .GradeAsync("Bài", "Nhóm", "1", "Xin chào", "Hello", "Hi", CancellationToken.None);
    }

    // Trả lần lượt từng mã, hết danh sách thì lặp lại mã cuối.
    private sealed class SequenceHandler(params HttpStatusCode[] statuses) : HttpMessageHandler
    {
        public int RequestCount { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            var status = statuses[Math.Min(RequestCount, statuses.Length - 1)];
            RequestCount++;
            var grading = """{"score":80,"feedback":"Tốt.","issues":[],"improvedVersion":"Hello"}""";
            var body = status == HttpStatusCode.OK
                ? JsonSerializer.Serialize(new
                {
                    candidates = new[] { new { content = new { parts = new[] { new { text = grading } } } } }
                })
                : """{"error":{"message":"failed"}}""";
            return Task.FromResult(new HttpResponseMessage(status)
            {
                Content = new StringContent(body, Encoding.UTF8, "application/json")
            });
        }
    }
}
