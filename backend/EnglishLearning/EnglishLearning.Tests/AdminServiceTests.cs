using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class AdminServiceTests
{
    private readonly Mock<IAdminRepository> _repository = new();
    private readonly AdminService _service;

    public AdminServiceTests()
    {
        _service = new AdminService(_repository.Object);
    }

    [Theory]
    [InlineData("TASK_1", "Opinion Essay", "TASK_1")]
    [InlineData("bar chart", null, "TASK_1")]
    [InlineData(null, "Advantages & Disadvantages", "TASK_2")]
    [InlineData("---", "Pie Chart", "TASK_1")]
    [InlineData("unknown", "Pie Chart", null)]
    [InlineData(null, "TASK_1", null)]
    public void WritingTaskClassifier_MatchesWritingLabels(string? type, string? topic, string? expected)
    {
        Assert.Equal(expected, WritingTaskClassifier.GetTask(type, topic));
    }

    [Theory]
    [InlineData(0, "TASK_1")]
    [InlineData(1, "TASK_3")]
    public async Task GetWritingSubmissionsAsync_RejectsInvalidFilters(int topicId, string task)
    {
        await Assert.ThrowsAsync<ArgumentException>(() => _service.GetWritingSubmissionsAsync(
            new AdminWritingSubmissionQueryDto { TopicId = topicId, WritingTask = task },
            CancellationToken.None));
        _repository.Verify(repository => repository.GetWritingSubmissionsAsync(
            It.IsAny<AdminWritingSubmissionQueryDto>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task GetWritingSubmissionsAsync_NormalizesAndForwardsNewFilters()
    {
        var query = new AdminWritingSubmissionQueryDto { TopicId = 12, WritingTask = " task_2 " };
        _repository.Setup(repository => repository.GetWritingSubmissionsAsync(query, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AdminPageDto<AdminWritingSubmissionDto>());

        await _service.GetWritingSubmissionsAsync(query, CancellationToken.None);

        Assert.Equal("TASK_2", query.WritingTask);
        _repository.Verify(repository => repository.GetWritingSubmissionsAsync(query, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateWritingSubmissionAsync_RecalculatesOverallScoreFromCriteria()
    {
        var criteria = new List<AdminWritingCriterionUpdateDto>
        {
            Criterion("TASK_RESPONSE", 6),
            Criterion("COHERENCE_COHESION", 6.5m),
            Criterion("LEXICAL_RESOURCE", 7),
            Criterion("GRAMMAR", 7.5m)
        };
        var updatedSubmission = new AdminWritingSubmissionDetailDto
        {
            AttemptId = 12,
            OverallScore = 7
        };
        _repository
            .Setup(repository => repository.UpdateWritingSubmissionAsync(
                12,
                7,
                It.IsAny<List<AdminWritingCriterionUpdateDto>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _repository
            .Setup(repository => repository.GetWritingSubmissionAsync(
                12,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(updatedSubmission);

        var result = await _service.UpdateWritingSubmissionAsync(
            12,
            new AdminWritingSubmissionUpdateDto { Criteria = criteria },
            CancellationToken.None);

        Assert.Same(updatedSubmission, result);
        _repository.Verify(repository => repository.UpdateWritingSubmissionAsync(
            12,
            7,
            It.Is<List<AdminWritingCriterionUpdateDto>>(items =>
                items[0].Feedback == "Feedback"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateWritingSubmissionAsync_AcceptsTaskAchievementCriterion()
    {
        var criteria = new List<AdminWritingCriterionUpdateDto>
        {
            Criterion("TASK_ACHIEVEMENT", 6),
            Criterion("COHERENCE_COHESION", 6.5m),
            Criterion("LEXICAL_RESOURCE", 7),
            Criterion("GRAMMAR", 7.5m)
        };
        _repository
            .Setup(repository => repository.UpdateWritingSubmissionAsync(
                12,
                7,
                It.IsAny<List<AdminWritingCriterionUpdateDto>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _repository
            .Setup(repository => repository.GetWritingSubmissionAsync(
                12,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AdminWritingSubmissionDetailDto
            {
                AttemptId = 12,
                OverallScore = 7
            });

        var result = await _service.UpdateWritingSubmissionAsync(
            12,
            new AdminWritingSubmissionUpdateDto { Criteria = criteria },
            CancellationToken.None);

        Assert.NotNull(result);
        _repository.Verify(repository => repository.UpdateWritingSubmissionAsync(
            12,
            7,
            It.Is<List<AdminWritingCriterionUpdateDto>>(items =>
                items[0].CriterionCode == "TASK_ACHIEVEMENT"),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task UpdateWritingSubmissionAsync_RejectsInvalidCriterionScore()
    {
        var criteria = ValidCriteria();
        criteria[0].Score = 4.2m;

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.UpdateWritingSubmissionAsync(
                12,
                new AdminWritingSubmissionUpdateDto { Criteria = criteria },
                CancellationToken.None));

        _repository.Verify(repository => repository.UpdateWritingSubmissionAsync(
            It.IsAny<int>(),
            It.IsAny<decimal>(),
            It.IsAny<List<AdminWritingCriterionUpdateDto>>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateWritingSubmissionAsync_RejectsDuplicateCriterionCodes()
    {
        var criteria = ValidCriteria();
        criteria[1].CriterionCode = criteria[0].CriterionCode;

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.UpdateWritingSubmissionAsync(
                12,
                new AdminWritingSubmissionUpdateDto { Criteria = criteria },
                CancellationToken.None));
    }

    [Fact]
    public async Task DeleteWritingSubmissionAsync_ReturnsFalseWhenAttemptDoesNotExist()
    {
        _repository
            .Setup(repository => repository.DeleteWritingSubmissionAsync(
                12,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(false);

        var deleted = await _service.DeleteWritingSubmissionAsync(
            12,
            CancellationToken.None);

        Assert.False(deleted);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("BAR_CHART")]
    [InlineData("TASK_3")]
    public async Task CreateWritingExerciseAsync_RejectsUnsupportedWritingType(
        string? writingType)
    {
        _repository
            .Setup(repository => repository.TopicIsWritingAsync(
                1,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.CreateWritingExerciseAsync(
                new AdminWritingExerciseRequestDto
                {
                    TopicId = 1,
                    Title = "Writing task",
                    QuestionText = "Describe the chart.",
                    WritingType = writingType
                },
                CancellationToken.None));

        _repository.Verify(repository => repository.AddWritingExerciseAsync(
            It.IsAny<EnglishLearning.DAL.Entities.WritingExercise>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    private static List<AdminWritingCriterionUpdateDto> ValidCriteria() =>
    [
        Criterion("TASK_RESPONSE", 6),
        Criterion("COHERENCE_COHESION", 6.5m),
        Criterion("LEXICAL_RESOURCE", 7),
        Criterion("GRAMMAR", 7.5m)
    ];

    private static AdminWritingCriterionUpdateDto Criterion(
        string code,
        decimal score) =>
        new()
        {
            CriterionCode = code,
            Score = score,
            Feedback = " Feedback "
        };
}
