using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class ListeningExerciseServiceTests
{
    private readonly Mock<IListeningExerciseRepository> _repository = new();
    private readonly ListeningExerciseService _service;

    public ListeningExerciseServiceTests()
    {
        // Đề 20 đang có Part 1 (id 5) và Part 2.
        _repository.Setup(r => r.PartExistsAsync(20, It.IsIn("1", "2"))).ReturnsAsync(true);
        _repository.Setup(r => r.GetByIdAsync(5))
            .ReturnsAsync(new ListeningExercise { Id = 5, ListeningTestId = 20, Passage = "1" });
        _repository.Setup(r => r.UpdateAsync(5, It.IsAny<ListeningExercise>()))
            .ReturnsAsync((int _, ListeningExercise exercise) => exercise);
        _service = new ListeningExerciseService(_repository.Object);
    }

    [Fact]
    public async Task Part_that_is_already_in_the_test_is_rejected()
    {
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.AddAsync(new ListeningExerciseDTO { ListeningTestId = 20, Part = "1" }));
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.UpdateAsync(5, new ListeningExerciseDTO { Part = "2" }));
        _repository.Verify(r => r.AddAsync(It.IsAny<ListeningExercise>()), Times.Never);
        _repository.Verify(r => r.UpdateAsync(It.IsAny<int>(), It.IsAny<ListeningExercise>()), Times.Never);
    }

    [Theory]
    [InlineData("1")]
    [InlineData("3")]
    public async Task Update_with_the_same_or_a_free_part_is_saved(string part) =>
        Assert.Equal(part, (await _service.UpdateAsync(5, new ListeningExerciseDTO { Part = part })).Part);
}
