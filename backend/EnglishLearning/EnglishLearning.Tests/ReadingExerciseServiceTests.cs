using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class ReadingExerciseServiceTests
{
    private readonly Mock<IReadingExerciseRepository> _repository = new();
    private readonly ReadingExerciseService _service;

    public ReadingExerciseServiceTests()
    {
        // Đề 20 đang có Passage 1 (id 5) và Passage 2.
        _repository.Setup(r => r.PassageExistsAsync(20, It.IsIn("1", "2"))).ReturnsAsync(true);
        _repository.Setup(r => r.GetByIdAsync(5))
            .ReturnsAsync(new ReadingExercise { Id = 5, ReadingTestId = 20, Passage = "1" });
        _repository.Setup(r => r.UpdateAsync(5, It.IsAny<ReadingExercise>()))
            .ReturnsAsync((int _, ReadingExercise exercise) => exercise);
        _service = new ReadingExerciseService(_repository.Object);
    }

    [Fact]
    public async Task Add_PassageAlreadyInTest_IsRejected()
    {
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.AddAsync(new ReadingExerciseDTO { ReadingTestId = 20, Passage = "1" }));
        _repository.Verify(r => r.AddAsync(It.IsAny<ReadingExercise>()), Times.Never);
    }

    [Theory]
    [InlineData(20, "3")]
    [InlineData(21, "1")]
    public async Task Add_FreePassage_IsSaved(int testId, string passage)
    {
        await _service.AddAsync(new ReadingExerciseDTO { ReadingTestId = testId, Passage = passage });
        _repository.Verify(r => r.AddAsync(It.IsAny<ReadingExercise>()), Times.Once);
    }

    [Theory]
    [InlineData("1")]
    [InlineData("3")]
    public async Task Update_SameOrFreePassage_IsSaved(string passage) =>
        Assert.Equal(passage, (await _service.UpdateAsync(5, new ReadingExerciseDTO { Passage = passage })).Passage);

    [Fact]
    public async Task Update_ToPassageOfAnotherExercise_IsRejected()
    {
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.UpdateAsync(5, new ReadingExerciseDTO { Passage = "2" }));
        _repository.Verify(r => r.UpdateAsync(It.IsAny<int>(), It.IsAny<ReadingExercise>()), Times.Never);
    }
}
