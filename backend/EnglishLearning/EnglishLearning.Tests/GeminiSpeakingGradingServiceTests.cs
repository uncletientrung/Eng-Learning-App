using System.Net;
using System.Text;
using System.Text.Json;
using EnglishLearning.BLL.DTOs.SpeakingAssessment;
using EnglishLearning.BLL.Services;
using Microsoft.Extensions.Configuration;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class GeminiSpeakingGradingServiceTests
{
    [Theory]
    [InlineData("INTRODUCTION_INTERVIEW", "IELTS Speaking Part 1")]
    [InlineData("TOPIC", "IELTS Speaking Part 2")]
    [InlineData("TOPIC_DISCUSS", "IELTS Speaking Part 3")]
    public async Task GradeAsync_SendsBandRubricPartTranscriptAndAudio(
        string speakingType,
        string expectedPart)
    {
        var handler = new CapturingHandler();
        using var httpClient = new HttpClient(handler);
        var service = CreateService(httpClient);

        await service.GradeAsync([Answer(speakingType)]);

        using var request = JsonDocument.Parse(handler.RequestBody!);
        var prompt = request.RootElement.GetProperty("systemInstruction")
            .GetProperty("parts")[0].GetProperty("text").GetString()!;
        foreach (var criterion in new[]
                 {
                     "FLUENCY_COHERENCE", "LEXICAL_RESOURCE",
                     "GRAMMAR_ACCURACY", "PRONUNCIATION"
                 })
        {
            // Mỗi tiêu chí có tiêu đề riêng, theo sau là đủ band 9 đến 1.
            var section = prompt.ReplaceLineEndings("\n")
                .Split($"{criterion}\nBand 9:")[1];
            for (var band = 8; band >= 1; band--)
                Assert.Contains($"Band {band}:", section);
        }
        Assert.DoesNotContain("{{", prompt);

        var parts = request.RootElement.GetProperty("contents")[0]
            .GetProperty("parts");
        var text = parts[0].GetProperty("text").GetString()!;
        Assert.StartsWith(expectedPart + "\n", text);
        Assert.Contains("Do you like music?", text);
        Assert.Contains("Transcript: Yes, I do.", text);
        Assert.Equal(
            Convert.ToBase64String(new byte[] { 1, 2, 3 }),
            parts[1].GetProperty("inlineData").GetProperty("data").GetString());
    }

    [Fact]
    public async Task GradeAsync_RejectsUnknownSpeakingType()
    {
        var handler = new CapturingHandler();
        using var httpClient = new HttpClient(handler);

        await Assert.ThrowsAsync<ArgumentException>(
            () => CreateService(httpClient).GradeAsync([Answer("UNKNOWN")]));

        Assert.Null(handler.RequestBody);
    }

    private static GeminiSpeakingGradingService CreateService(HttpClient httpClient) =>
        new(httpClient, new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Gemini:ApiKey"] = "test-key",
                ["Gemini:Model"] = "test-model"
            })
            .Build());

    private static SpeakingGradingInputDto Answer(string speakingType) => new()
    {
        SpeakingType = speakingType,
        QuestionId = 12,
        QuestionNumber = 1,
        QuestionText = "Do you like music?",
        Transcript = "Yes, I do.",
        MimeType = "audio/wav",
        AudioData = [1, 2, 3]
    };

    private sealed class CapturingHandler : HttpMessageHandler
    {
        public string? RequestBody { get; private set; }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            RequestBody = await request.Content!.ReadAsStringAsync(cancellationToken);
            var body = JsonSerializer.Serialize(new
            {
                candidates = new[]
                {
                    new { content = new { parts = new[] { new { text = "{}" } } } }
                }
            });
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(body, Encoding.UTF8, "application/json")
            };
        }
    }
}
