using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class ReadingQuestionServiceTests
{
    private readonly Mock<IReadingQuestionRepository> _repository = new();

    [Theory]
    [InlineData("True-False")]
    [InlineData("Yes-No")]
    [InlineData("Multiple-Choice")]
    public async Task Update_keeps_the_options_of_choice_questions(string type)
    {
        ReadingQuestion? saved = null;
        _repository.Setup(r => r.UpdateAsync(5, It.IsAny<ReadingQuestion>()))
            .Callback((int _, ReadingQuestion question) => saved = question)
            .ReturnsAsync((int _, ReadingQuestion question) => question);

        await new ReadingQuestionService(_repository.Object).UpdateAsync(5, new ReadingQuestionDTO
        {
            QuestionType = type,
            ReadingQuestionOptions =
            [
                new ReadingQuestionOptionDTO { OptionKey = "A", OptionText = "One", IsCorrect = true },
                new ReadingQuestionOptionDTO { OptionKey = "B", OptionText = "Two" },
            ],
        });

        Assert.Equal(["One", "Two"], saved!.ReadingQuestionOptions.Select(o => o.OptionText));
        Assert.Equal("A", Assert.Single(saved.ReadingQuestionOptions, o => o.IsCorrect).OptionKey);
    }

    [Fact]
    public async Task Update_rejects_a_choice_question_without_options()
    {
        await Assert.ThrowsAsync<ArgumentException>(() => new ReadingQuestionService(_repository.Object)
            .UpdateAsync(5, new ReadingQuestionDTO { QuestionType = "Multiple-Choice" }));
        _repository.VerifyNoOtherCalls();
    }
}
