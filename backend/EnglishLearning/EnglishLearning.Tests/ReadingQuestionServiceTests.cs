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

    private static ReadingQuestionDTO WhichTwo() => new()
    {
        QuestionType = "Multiple-Choice",
        ReadingQuestionOptions =
        [
            new ReadingQuestionOptionDTO { OptionKey = "A", OptionText = "One", IsCorrect = true },
            new ReadingQuestionOptionDTO { OptionKey = "B", OptionText = "Two", IsCorrect = true },
            new ReadingQuestionOptionDTO { OptionKey = "C", OptionText = "Three" },
        ],
    };

    [Theory]
    [InlineData(38, true)]
    [InlineData(39, false)]
    public async Task Add_counts_each_correct_option_towards_the_40_question_limit(int others, bool allowed)
    {
        _repository.Setup(r => r.CountTestQuestionsAsync(7, null)).ReturnsAsync((others, 0));
        var add = () => new ReadingQuestionService(_repository.Object).AddAsync(7, WhichTwo());

        if (allowed) await add();
        else await Assert.ThrowsAsync<ArgumentException>(add);
        _repository.Verify(r => r.AddAsync(It.IsAny<ReadingQuestion>()), allowed ? Times.Once : Times.Never);
    }

    [Theory]
    [InlineData(39, 1, false)]
    [InlineData(43, 2, true)]
    public async Task Update_only_blocks_edits_that_add_questions_beyond_the_limit(int others, int current, bool allowed)
    {
        _repository.Setup(r => r.CountTestQuestionsAsync(0, 5)).ReturnsAsync((others, current));
        _repository.Setup(r => r.UpdateAsync(5, It.IsAny<ReadingQuestion>()))
            .ReturnsAsync((int _, ReadingQuestion question) => question);
        var update = () => new ReadingQuestionService(_repository.Object).UpdateAsync(5, WhichTwo());

        if (allowed) await update();
        else await Assert.ThrowsAsync<ArgumentException>(update);
    }
}
