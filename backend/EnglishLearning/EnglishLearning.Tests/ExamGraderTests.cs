using System.Security.Claims;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public class ExamGraderTests
{
    private static ListeningQuestion WhichTwo(int id = 1, int exerciseId = 1) => new()
    {
        Id = id,
        ExerciseId = exerciseId,
        ListeningQuestionOptions =
        [
            new() { OptionKey = "A", OptionText = "First" },
            new() { OptionKey = "B", OptionText = "Second", IsCorrect = true },
            new() { OptionKey = "C", OptionText = "Third" },
            new() { OptionKey = "D", OptionText = "Fourth", IsCorrect = true }
        ]
    };

    private static ListeningQuestion Notes(int id, int exerciseId, params string[] answers) => new()
    {
        Id = id,
        ExerciseId = exerciseId,
        FillinBlanksAnswers = answers
            .Select((a, i) => new ListeningFillBlankAnswer { BlankNumber = (byte)(i + 1), CorrectAnswer = a }).ToList()
    };

    [Theory]
    [InlineData("[\"D\",\"B\"]", 2)]
    [InlineData("[\"B\",\"A\"]", 1)]
    [InlineData("[\"B\"]", 1)]
    [InlineData("[\"B\",\"B\"]", 1)]
    [InlineData("[\"A\",\"C\"]", 0)]
    [InlineData("[\"A\",\"B\",\"C\",\"D\"]", 0)]
    [InlineData("[\"B\",\"D\",\"khác\"]", 0)]
    [InlineData("[]", 0)]
    [InlineData("", 0)]
    [InlineData(null, 0)]
    public void ChooseTwo_GivesOnePointPerCorrectOption(string? answer, int points) =>
        Assert.Equal(new QuestionScore(points, 2), ExamGrader.Grade(WhichTwo(), answer));

    [Theory]
    [InlineData("[\" Disks \",\"new  york\"]", 2)]
    [InlineData("[\"discs/disks\",\"\"]", 1)]
    [InlineData("[\"\",\"New York\"]", 1)]
    [InlineData("[\"/\",\"york\"]", 0)]
    [InlineData("[broken", 0)]
    public void Blanks_AreOnePointEach(string answer, int points) =>
        Assert.Equal(points, ExamGrader.Grade(Notes(1, 1, "discs/disks", "New York"), answer).Points);

    [Fact]
    public void Reading_MatchesOptionTextBeforeKey()
    {
        // Nội dung lựa chọn có thể trùng chữ cái của lựa chọn khác.
        var question = new ReadingQuestion
        {
            ReadingQuestionOptions =
            [
                new() { OptionKey = "A", OptionText = "B", IsCorrect = true },
                new() { OptionKey = "B", OptionText = "A" }
            ]
        };
        Assert.True(ExamGrader.Grade(question, "B").IsCorrect);
        Assert.False(ExamGrader.Grade(question, "A").IsCorrect);
    }

    [Fact]
    public void ScoreSaved_KeepsOldTotals()
    {
        (QuestionScore, bool)[] answers = [(new(1, 2), false), (new(2, 2), true), (new(3, 5, true), false)];
        Assert.Equal([2, 2, 5], ExamGrader.ScoreSaved(9, answers).Select(s => s.MaxPoints));
        var old = ExamGrader.ScoreSaved(7, answers);
        Assert.Equal([1, 1, 5], old.Select(s => s.MaxPoints));
        Assert.Equal([0, 1, 3], old.Select(s => s.Points));
    }

    [Fact]
    public async Task AddAsync_IgnoresClientScoreAndFillsMissingQuestions()
    {
        UserListeningAttempt? saved = null;
        var repository = new Mock<IUserListeningAttemptRepository>();
        repository.Setup(r => r.GetQuestionsAsync(5)).ReturnsAsync(
            [WhichTwo(1, 1), Notes(2, 1, "a", "b"), Notes(3, 2, "c")]);
        repository.Setup(r => r.AddAsync(It.IsAny<UserListeningAttempt>()))
            .Callback<UserListeningAttempt>(a => saved = a).ReturnsAsync((UserListeningAttempt a) => a);

        await new UserListeningAttemptService(repository.Object).AddAsync(new UserListeningAttemptDTO
        {
            TestId = 5,
            Score = 9,
            TotalQuestions = 40,
            CorrectAnswersNum = 40,
            UserListeningAnswers =
            [
                new() { QuestionId = 1, UserAnswer = "[\"B\",\"A\"]", IsCorrect = true },
                new() { QuestionId = 99, UserAnswer = "x", IsCorrect = true }
            ]
        });

        Assert.Equal(4, saved!.TotalQuestions);
        Assert.Equal(1, saved.CorrectAnswersNum);
        Assert.Equal(3.5, (double)saved.Score!);
        Assert.Equal([1, 2], saved.UserListeningAnswers.Select(a => a.QuestionId));
        Assert.All(saved.UserListeningAnswers, a => Assert.False(a.IsCorrect));
    }

    [Theory]
    [InlineData("PART_2", null)]
    [InlineData("FULL_TEST", 9.0)]
    [InlineData("FULL_PRACTICE", 9.0)]
    public async Task AddAsync_OnlyScoresFullTests(string mode, double? band)
    {
        UserListeningAttempt? saved = null;
        var repository = new Mock<IUserListeningAttemptRepository>();
        repository.Setup(r => r.GetQuestionsAsync(5)).ReturnsAsync([Notes(2, 1, "a", "b")]);
        repository.Setup(r => r.AddAsync(It.IsAny<UserListeningAttempt>()))
            .Callback<UserListeningAttempt>(a => saved = a).ReturnsAsync((UserListeningAttempt a) => a);

        await new UserListeningAttemptService(repository.Object).AddAsync(new UserListeningAttemptDTO
        {
            TestId = 5, Mode = mode, UserListeningAnswers = [new() { QuestionId = 2, UserAnswer = "[\"a\",\"b\"]" }]
        });

        Assert.Equal(band, (double?)saved!.Score);
        Assert.Equal((2, 2), (saved.CorrectAnswersNum, saved.TotalQuestions));
    }

    [Fact]
    public async Task AddAsync_RejectsAnswersFromAnotherTest()
    {
        var repository = new Mock<IUserReadingAttemptRepository>();
        repository.Setup(r => r.GetQuestionsAsync(5)).ReturnsAsync([new ReadingQuestion { Id = 1, ExerciseId = 1 }]);
        await Assert.ThrowsAsync<ArgumentException>(() => new UserReadingAttemptService(repository.Object).AddAsync(
            new UserReadingAttemptDTO { TestId = 5, UserReadingAnswers = [new() { QuestionId = 99, UserAnswer = "x" }] }));
    }

    [Theory]
    [InlineData("USER", false)]
    [InlineData("ADMIN", true)]
    public void AnswerMask_OnlyAdminSeesAnswers(string role, bool visible)
    {
        var user = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.Role, role)], "test"));
        var listening = new ListeningTestDTO
        {
            listeningExercises =
            [
                new()
                {
                    Transcript = "secret",
                    ListeningQuestions =
                    [
                        new()
                        {
                            CorrectAnswer = "secret", Explanation = "secret", Script = "secret", RequiredAnswers = 2,
                            ListeningQuestionOptions = [new() { OptionKey = "A", IsCorrect = true }],
                            ListeningFillBlankAnswers = [new() { CorrectAnswer = "secret" }]
                        }
                    ]
                }
            ]
        }.HideAnswersFor(user);
        var reading = new ReadingTestDTO
        {
            readingExercises =
            [
                new()
                {
                    ReadingQuestions =
                    [
                        new()
                        {
                            Explanation = "secret", RequiredAnswers = 2,
                            ReadingQuestionOptions = [new() { OptionKey = "A", IsCorrect = true }],
                            FillinBlanksAnswers = [new() { CorrectAnswer = "secret" }]
                        }
                    ]
                }
            ]
        }.HideAnswersFor(user);

        var json = System.Text.Json.JsonSerializer.Serialize(new object[] { listening, reading });
        Assert.Equal(visible, json.Contains("secret"));
        Assert.Equal(visible, json.Contains("\"IsCorrect\":true"));
        Assert.Contains("\"RequiredAnswers\":2", json);
    }
}
