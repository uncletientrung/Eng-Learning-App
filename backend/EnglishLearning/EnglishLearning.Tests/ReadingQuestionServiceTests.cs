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

    // Đề có Passage 7, trong đó câu 5 (id) mang số 14 và câu 6 mang số 15.
    public ReadingQuestionServiceTests()
    {
        _repository.Setup(r => r.GetExerciseIdAsync(5)).ReturnsAsync(7);
        _repository.Setup(r => r.GetTestQuestionNumbersAsync(7))
            .ReturnsAsync(new Dictionary<int, byte> { [5] = 14, [6] = 15 });
    }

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
            QuestionNumber = 14,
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

    private static ReadingQuestionDTO WhichTwo(byte number = 14) => new()
    {
        QuestionNumber = number,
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
        var add = () => new ReadingQuestionService(_repository.Object).AddAsync(7, WhichTwo(20));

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

    [Theory]
    [InlineData(15)]
    [InlineData(0)]
    [InlineData(41)]
    public async Task Add_and_update_reject_a_number_that_is_taken_or_out_of_range(byte number)
    {
        var service = new ReadingQuestionService(_repository.Object);
        await Assert.ThrowsAsync<ArgumentException>(() => service.AddAsync(7, WhichTwo(number)));
        await Assert.ThrowsAsync<ArgumentException>(() => service.UpdateAsync(5, WhichTwo(number)));
        _repository.Verify(r => r.AddAsync(It.IsAny<ReadingQuestion>()), Times.Never);
        _repository.Verify(r => r.UpdateAsync(It.IsAny<int>(), It.IsAny<ReadingQuestion>()), Times.Never);
    }

    [Fact]
    public async Task Add_rejects_an_unknown_passage() =>
        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            new ReadingQuestionService(_repository.Object).AddAsync(99, WhichTwo(20)));

    [Fact]
    public async Task Add_rejects_missing_correct_option_and_empty_blank()
    {
        var service = new ReadingQuestionService(_repository.Object);
        var noCorrect = WhichTwo(20);
        foreach (var option in noCorrect.ReadingQuestionOptions) option.IsCorrect = false;

        await Assert.ThrowsAsync<ArgumentException>(() => service.AddAsync(7, noCorrect));
        await Assert.ThrowsAsync<ArgumentException>(() => service.AddAsync(7, new ReadingQuestionDTO
        {
            QuestionNumber = 20,
            QuestionType = "Fill-in-Blank",
            FillinBlanksAnswers = [new ReadingFillinBlankDTO { BlankNumber = 1, CorrectAnswer = "  " }],
        }));
    }
}
