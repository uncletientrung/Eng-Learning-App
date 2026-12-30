using EnglishLearning.BLL.DTOs.WritingGrading;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class WritingGradingServiceTests
{
    [Fact]
    public async Task DeleteInProgressAttemptAsync_DeletesOnlyTheUsersDraft()
    {
        var exerciseRepository = new Mock<IWritingExerciseRepository>();
        var gradingRepository = new Mock<IWritingGradingRepository>();
        exerciseRepository
            .Setup(repository => repository.GetByIdAsync(42))
            .ReturnsAsync(new WritingExercise { Id = 42 });
        var service = new WritingGradingService(
            exerciseRepository.Object, gradingRepository.Object, Mock.Of<ILlmGradingService>());

        await service.DeleteInProgressAttemptAsync(7, 42);

        gradingRepository.Verify(repository => repository.DeleteInProgressAttemptAsync(
            7, 42, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SaveInProgressAttemptAsync_TrimsResponseAndSetsStatus()
    {
        var exerciseRepository = new Mock<IWritingExerciseRepository>();
        var gradingRepository = new Mock<IWritingGradingRepository>();
        var llm = new Mock<ILlmGradingService>();
        exerciseRepository
            .Setup(repository => repository.GetByIdAsync(42))
            .ReturnsAsync(new WritingExercise { Id = 42 });
        var service = new WritingGradingService(
            exerciseRepository.Object,
            gradingRepository.Object,
            llm.Object);

        await service.SaveInProgressAttemptAsync(7, 42, "  A saved draft.  ");

        gradingRepository.Verify(
            repository => repository.SaveInProgressAttemptAsync(
                It.Is<UserWritingAttempt>(attempt =>
                    attempt.UserId == 7 &&
                    attempt.ExerciseId == 42 &&
                    attempt.Status == "IN_PROGRESS" &&
                    attempt.UserResponse == "A saved draft."),
                It.IsAny<CancellationToken>()),
            Times.Once);
    }

    [Fact]
    public async Task SaveInProgressAttemptAsync_RejectsEmptyResponse()
    {
        var exerciseRepository = new Mock<IWritingExerciseRepository>();
        var gradingRepository = new Mock<IWritingGradingRepository>();
        var llm = new Mock<ILlmGradingService>();
        var service = new WritingGradingService(
            exerciseRepository.Object,
            gradingRepository.Object,
            llm.Object);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.SaveInProgressAttemptAsync(7, 42, "  "));

        gradingRepository.Verify(
            repository => repository.SaveInProgressAttemptAsync(
                It.IsAny<UserWritingAttempt>(),
                It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task GradeAsync_RejectsTaskTypeThatDoesNotMatchExercise()
    {
        var exerciseRepository = new Mock<IWritingExerciseRepository>();
        var gradingRepository = new Mock<IWritingGradingRepository>();
        var llm = new Mock<ILlmGradingService>();
        exerciseRepository
            .Setup(repository => repository.GetByIdAsync(42))
            .ReturnsAsync(new WritingExercise
            {
                Id = 42,
                WritingType = "TASK_1"
            });
        var service = new WritingGradingService(
            exerciseRepository.Object,
            gradingRepository.Object,
            llm.Object);

        await Assert.ThrowsAsync<ArgumentException>(() =>
            service.GradeAsync(
                7,
                new WritingGradingRequestDto
                {
                    ExerciseId = 42,
                    WritingType = "TASK_2",
                    UserResponse = "A submitted response."
                }));

        llm.Verify(
            grader => grader.GradeAsync(
                It.IsAny<string>(),
                It.IsAny<string>(),
                It.IsAny<string?>(),
                It.IsAny<string?>(),
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()),
            Times.Never);
        gradingRepository.Verify(
            repository => repository.SaveAsync(
                It.IsAny<UserWritingAttempt>(),
                It.IsAny<List<UserWritingCriterionScore>>(),
                It.IsAny<CancellationToken>()),
            Times.Never);
    }
}
