using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class AdminTranslationServiceTests
{
    private readonly Mock<IAdminTranslationRepository> _repository = new();
    private readonly AdminTranslationService _service;

    public AdminTranslationServiceTests()
    {
        _service = new AdminTranslationService(_repository.Object);
    }

    [Theory]
    [InlineData("INVALID")]
    [InlineData("")]
    public async Task SetExerciseStatusAsync_RejectsUnsupportedStatus(string status)
    {
        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.SetExerciseStatusAsync(1, status, CancellationToken.None));

        _repository.Verify(repository => repository.SetExerciseStatusAsync(
            It.IsAny<int>(), It.IsAny<string>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateExerciseAsync_RejectsUnsupportedContentStatus()
    {
        _repository.Setup(repository => repository.GetParentsAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync([new AdminTranslationParentDto { Id = 4 }]);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.CreateExerciseAsync(new AdminTranslationExerciseRequestDto
            {
                ParentId = 4,
                Title = "Translate",
                Status = "DRAFT",
                Contents =
                [
                    new AdminTranslationContentRequestDto
                    {
                        Status = "ARCHIVED",
                        VietnameseText = "Xin chào",
                        Answer = "Hello"
                    }
                ]
            }, CancellationToken.None));

        _repository.Verify(repository => repository.AddExerciseAsync(
            It.IsAny<EnglishLearning.DAL.Entities.TranslationExercise>(),
            It.IsAny<List<AdminTranslationContentRequestDto>>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task UpdateExerciseAsync_RejectsRemovingContentWithHistory()
    {
        _repository.Setup(repository => repository.GetParentsAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync([new AdminTranslationParentDto { Id = 4 }]);
        _repository.Setup(repository => repository.UpdateExerciseAsync(
                12,
                It.IsAny<EnglishLearning.DAL.Entities.TranslationExercise>(),
                It.IsAny<List<AdminTranslationContentRequestDto>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new TranslationContentUpdateResult(true, false, true));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.UpdateExerciseAsync(12, new AdminTranslationExerciseRequestDto
            {
                ParentId = 4,
                Title = "Translate",
                Status = "PUBLISHED",
                Contents =
                [
                    new AdminTranslationContentRequestDto
                    {
                        Id = 7,
                        Status = "PUBLISHED",
                        VietnameseText = "Xin chào",
                        Answer = "Hello"
                    }
                ]
            }, CancellationToken.None));

        _repository.Verify(repository => repository.GetExerciseAsync(
            It.IsAny<int>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task DeleteExerciseAsync_RejectsDeletingExerciseWithHistory()
    {
        _repository.Setup(repository => repository.DeleteExerciseAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new TranslationExerciseDeleteResult(true, true));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.DeleteExerciseAsync(12, CancellationToken.None));
    }

    [Fact]
    public async Task DeleteParentAsync_RejectsDeletingGroupWithChildHistory()
    {
        _repository.Setup(repository => repository.DeleteParentAsync(4, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new TranslationParentDeleteResult(true, true));

        var exception = await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.DeleteParentAsync(4, CancellationToken.None));

        Assert.Contains("bài nộp hoặc tiến độ", exception.Message);
    }

    [Fact]
    public async Task DeleteParentAsync_DeletesGroupAndChildrenWhenNoHistoryExists()
    {
        _repository.Setup(repository => repository.DeleteParentAsync(4, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new TranslationParentDeleteResult(true, false));

        await _service.DeleteParentAsync(4, CancellationToken.None);

        _repository.Verify(repository => repository.DeleteParentAsync(4, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetSubmissionsAsync_ExtractsReadableFeedbackFromStoredGradingJson()
    {
        _repository.Setup(repository => repository.GetSubmissionsAsync(
                It.IsAny<AdminTranslationSubmissionQueryDto>(), It.IsAny<CancellationToken>()))
            .ReturnsAsync(new AdminPageDto<AdminTranslationSubmissionDto>
            {
                Items =
                [
                    new AdminTranslationSubmissionDto
                    {
                        AttemptId = 3,
                        Feedback = "{\"Score\":80,\"Feedback\":\"A clear translation.\",\"Issues\":[],\"ImprovedVersion\":\"Hello.\"}"
                    }
                ]
            });

        var result = await _service.GetSubmissionsAsync(
            new AdminTranslationSubmissionQueryDto(),
            CancellationToken.None);

        Assert.Equal("A clear translation.", result.Items[0].Feedback);
    }
}
