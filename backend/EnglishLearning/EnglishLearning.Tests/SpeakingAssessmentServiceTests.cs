using EnglishLearning.BLL.DTOs.SpeakingAssessment;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using Moq;
using System.Text;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class SpeakingAssessmentServiceTests : IDisposable
{
    private readonly Mock<ISpeakingAssessmentRepository> _repository = new();
    private readonly Mock<ISpeakingGradingLlmService> _llm = new();
    private readonly string _audioRoot = Path.Combine(
        Path.GetTempPath(),
        "speaking-tests",
        Guid.NewGuid().ToString("N"));
    private readonly UserSpeakingAttempt _attempt;
    private readonly SpeakingQuestion _question;
    private readonly List<SpeakingCriterionScore> _savedScores = [];
    private int _gradingSaveCount;
    private readonly SpeakingAssessmentService _service;

    public SpeakingAssessmentServiceTests()
    {
        _question = new SpeakingQuestion
        {
            Id = 12,
            QuestionNumber = 1,
            QuestionText = "Describe your hometown."
        };
        _attempt = new UserSpeakingAttempt
        {
            Id = 5,
            UserId = 3,
            ExerciseId = 11,
            Status = "SUBMITTED",
            Exercise = new SpeakingExercise
            {
                Id = 11,
                Questions = [_question]
            },
            UserSpeakingAnswers =
            [
                new UserSpeakingAnswer
                {
                    Id = 20,
                    AttemptId = 5,
                    QuestionId = 12,
                    AudioUrl = "3/5/12.wav",
                    Transcript = "I live in a small coastal town.",
                    Question = _question
                }
            ]
        };

        var audioPath = Path.Combine(_audioRoot, "3", "5", "12.wav");
        Directory.CreateDirectory(Path.GetDirectoryName(audioPath)!);
        File.WriteAllBytes(audioPath, CreatePcmWav(3, 0.1));

        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Speaking:AudioStoragePath"] = _audioRoot
            })
            .Build();

        _repository
            .Setup(repository => repository.WithAttemptCreationLockAsync(
                It.IsAny<int>(),
                It.IsAny<Func<Task<SpeakingAttemptCreatedDto>>>(),
                It.IsAny<CancellationToken>()))
            .Returns((int _, Func<Task<SpeakingAttemptCreatedDto>> action,
                CancellationToken _) => action());
        _repository
            .Setup(repository => repository.WithAttemptCreationLockAsync(
                It.IsAny<int>(),
                It.IsAny<Func<Task<bool>>>(),
                It.IsAny<CancellationToken>()))
            .Returns((int _, Func<Task<bool>> action, CancellationToken _) => action());
        _repository
            .Setup(repository => repository.GetAttemptForGradingAsync(
                _attempt.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.SaveAttemptAsync(
                It.IsAny<UserSpeakingAttempt>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        _repository
            .Setup(repository => repository.SaveGradingResultAsync(
                It.IsAny<UserSpeakingAttempt>(),
                It.IsAny<List<SpeakingCriterionScore>>(),
                It.IsAny<string>(),
                It.IsAny<CancellationToken>()))
            .Callback<UserSpeakingAttempt, List<SpeakingCriterionScore>,
                string, CancellationToken>(
                (attempt, scores, gradingResult, _) =>
                {
                    _gradingSaveCount++;
                    _savedScores.Clear();
                    _savedScores.AddRange(scores);
                    attempt.GradingResult = gradingResult;
                    attempt.Status = "GRADED";
                })
            .Returns(Task.CompletedTask);

        _llm
            .Setup(service => service.GradeAsync(
                It.IsAny<IReadOnlyList<SpeakingGradingInputDto>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(ValidResult());

        _service = new SpeakingAssessmentService(
            _repository.Object,
            _llm.Object,
            configuration,
            Mock.Of<ILogger<SpeakingAssessmentService>>());
    }

    [Fact]
    public async Task ProcessGradingAsync_SavesValidatedCriteriaAndOverallScore()
    {
        await _service.ProcessGradingAsync(_attempt.Id);

        Assert.Equal("GRADED", _attempt.Status);
        Assert.Equal(6.5m, _attempt.OverallScore);
        Assert.Equal(4, _savedScores.Count);
        Assert.All(_savedScores, score => Assert.Equal(_attempt.Id, score.AttemptId));
        Assert.Contains(_savedScores, score =>
            score.CriterionCode == "GRAMMAR_ACCURACY" &&
            score.Issues.Contains("I has"));
        Assert.NotNull(_attempt.GradingResult);
        _repository.Verify(repository => repository.SaveGradingResultAsync(
            _attempt,
            It.Is<List<SpeakingCriterionScore>>(scores => scores.Count == 4),
            It.IsAny<string>(),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetAttemptAsync_LoadsCriteriaAndIssuesFromAttemptScores()
    {
        await _service.ProcessGradingAsync(_attempt.Id);
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                true,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.GetCriterionScoresAsync(
                _attempt.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_savedScores);

        var status = await _service.GetAttemptAsync(3, _attempt.Id);

        Assert.NotNull(status?.Result);
        Assert.Contains(
            status.Result.Criteria,
            criterion => criterion.Issues.Any(issue =>
                issue.OriginalText == "I has"));
        Assert.Equal(6.5m, status.OverallScore);
    }

    [Fact]
    public async Task GetAnswerAudioPathAsync_ReturnsAudioForOwnedAttemptAnswer()
    {
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                true,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);

        var audioPath = await _service.GetAnswerAudioPathAsync(
            3,
            _attempt.Id,
            _question.Id);

        Assert.Equal(
            Path.Combine(_audioRoot, "3", "5", "12.wav"),
            audioPath);
    }

    [Fact]
    public async Task GetAnswerAudioPathAsync_DoesNotReturnAudioForUnownedAttempt()
    {
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                9,
                _attempt.Id,
                true,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserSpeakingAttempt?)null);

        var audioPath = await _service.GetAnswerAudioPathAsync(
            9,
            _attempt.Id,
            _question.Id);

        Assert.Null(audioPath);
    }

    [Fact]
    public async Task GetAttemptedExerciseIdsAsync_ReturnsIdsForTheRequestedUser()
    {
        IReadOnlyList<int> exerciseIds = [11, 17];
        _repository
            .Setup(repository => repository.GetAttemptedExerciseIdsAsync(
                3,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(exerciseIds);

        var result = await _service.GetAttemptedExerciseIdsAsync(3);

        Assert.Equal(exerciseIds, result);
        _repository.Verify(repository => repository.GetAttemptedExerciseIdsAsync(
            3,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetHistoryAsync_MapsCompletedAttemptSummaries()
    {
        _attempt.Status = "GRADED";
        _attempt.CompletedAt = DateTime.UtcNow;
        _attempt.Exercise.Title = "Family member";
        _attempt.Exercise.SpeakingType = "INTRODUCTION_INTERVIEW";
        _attempt.Exercise.TopicId = 8;
        _attempt.Exercise.Topic = new Topic { Id = 8, Name = "Family" };
        _repository
            .Setup(repository => repository.GetHistoryByUserIdAsync(
                3,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([_attempt]);

        var history = await _service.GetHistoryAsync(3);

        var summary = Assert.Single(history);
        Assert.Equal(_attempt.Id, summary.AttemptId);
        Assert.Equal(_attempt.ExerciseId, summary.ExerciseId);
        Assert.Equal("Family member", summary.ExerciseTitle);
        Assert.Equal("Family", summary.TopicName);
        Assert.Equal("INTRODUCTION_INTERVIEW", summary.SpeakingType);
        Assert.Equal(_attempt.OverallScore, summary.OverallScore);
    }

    [Fact]
    public async Task DeleteHistoryAttemptAsync_DeletesOwnedAttemptAndAudio()
    {
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                true,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.DeleteAttemptAsync(
                _attempt,
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);
        var audioPath = Path.Combine(_audioRoot, "3", "5", "12.wav");

        var deleted = await _service.DeleteHistoryAttemptAsync(3, _attempt.Id);

        Assert.True(deleted);
        Assert.False(File.Exists(audioPath));
        _repository.Verify(repository => repository.DeleteAttemptAsync(
            _attempt,
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteHistoryAttemptAsync_ReturnsFalseForUnownedAttempt()
    {
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                true,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((UserSpeakingAttempt?)null);

        var deleted = await _service.DeleteHistoryAttemptAsync(3, _attempt.Id);

        Assert.False(deleted);
        _repository.Verify(repository => repository.DeleteAttemptAsync(
            It.IsAny<UserSpeakingAttempt>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    // Trung bình 4 tiêu chí là 6.25, làm tròn thành 6.5 dù Gemini tính ra số khác.
    [Theory]
    [InlineData(6.0)]
    [InlineData(6.25)]
    [InlineData(0)]
    public async Task ProcessGradingAsync_ComputesOverallScoreWhenAiMiscalculatesIt(double aiScore)
    {
        var result = ValidResult();
        result.OverallScore = (decimal)aiScore;
        _llm
            .Setup(service => service.GradeAsync(
                It.IsAny<IReadOnlyList<SpeakingGradingInputDto>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(result);

        await _service.ProcessGradingAsync(_attempt.Id);

        Assert.Equal("GRADED", _attempt.Status);
        Assert.Equal(6.5m, _attempt.OverallScore);
    }

    [Fact]
    public async Task ProcessGradingAsync_InvalidAiResultMarksAttemptFailed()
    {
        _llm
            .Setup(service => service.GradeAsync(
                It.IsAny<IReadOnlyList<SpeakingGradingInputDto>>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new GeminiSpeakingGradingResultDto
            {
                OverallFeedback = "Nhận xét",
                Criteria = [],
                AnswerFeedback =
                [
                    new SpeakingAnswerFeedbackDto
                    {
                        QuestionId = 12,
                        Feedback = "Nhận xét câu trả lời."
                    }
                ]
            });

        await Assert.ThrowsAsync<InvalidOperationException>(
            () => _service.ProcessGradingAsync(_attempt.Id));

        Assert.Equal("GRADING_FAILED", _attempt.Status);
        Assert.Empty(_savedScores);
    }

    [Fact]
    public async Task ProcessGradingAsync_TimeoutMarksAttemptFailed()
    {
        _llm
            .Setup(service => service.GradeAsync(
                It.IsAny<IReadOnlyList<SpeakingGradingInputDto>>(),
                It.IsAny<CancellationToken>()))
            .ThrowsAsync(new TaskCanceledException("Gemini request timed out."));

        await Assert.ThrowsAsync<TaskCanceledException>(
            () => _service.ProcessGradingAsync(_attempt.Id));

        Assert.Equal("GRADING_FAILED", _attempt.Status);
        Assert.Empty(_savedScores);
    }

    [Fact]
    public async Task SubmitAttemptAsync_RejectsMissingTranscript()
    {
        _attempt.Status = "IN_PROGRESS";
        _attempt.UserSpeakingAnswers.Single().Transcript = null;
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                false,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.GetQuestionIdsAsync(
                _attempt.ExerciseId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync([_question.Id]);
        _repository
            .Setup(repository => repository.GetAnswersAsync(
                _attempt.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt.UserSpeakingAnswers.ToList());

        await Assert.ThrowsAsync<ArgumentException>(
            () => _service.SubmitAttemptAsync(3, _attempt.Id));

        _repository.Verify(repository => repository.SaveAttemptAsync(
            It.IsAny<UserSpeakingAttempt>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    // Đề có câu 12 đã trả lời và câu 13 chưa trả lời.
    [Theory]
    [InlineData(10)]
    [InlineData(300)]
    public async Task SubmitAttemptAsync_RejectsUnansweredQuestionsWhileTimeRemains(
        int partSeconds) =>
        Assert.False(await TrySubmitWithUnansweredQuestion(3, partSeconds));

    [Theory]
    [InlineData(10, 10)]
    [InlineData(295, 300)]
    [InlineData(300, null)]
    public async Task SubmitAttemptAsync_AllowsUnansweredQuestionsWhenPartTimeIsUp(
        int spokenSeconds, int? partSeconds) =>
        Assert.True(await TrySubmitWithUnansweredQuestion(spokenSeconds, partSeconds));

    private async Task<bool> TrySubmitWithUnansweredQuestion(int spokenSeconds, int? partSeconds)
    {
        File.WriteAllBytes(
            Path.Combine(_audioRoot, "3", "5", "12.wav"),
            CreatePcmWav(spokenSeconds, 0.1));
        _question.ResponseTime = partSeconds;
        var unanswered = new SpeakingQuestion
        {
            Id = 13, QuestionNumber = 2, ResponseTime = partSeconds
        };
        _attempt.Status = "IN_PROGRESS";
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3, _attempt.Id, false, It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.GetQuestionIdsAsync(
                _attempt.ExerciseId, It.IsAny<CancellationToken>()))
            .ReturnsAsync([_question.Id, unanswered.Id]);
        _repository
            .Setup(repository => repository.GetExerciseWithQuestionsAsync(
                _attempt.ExerciseId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new SpeakingExercise
            {
                Id = _attempt.ExerciseId, Questions = [_question, unanswered]
            });
        _repository
            .Setup(repository => repository.GetAnswersAsync(
                _attempt.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt.UserSpeakingAnswers.ToList());

        try
        {
            await _service.SubmitAttemptAsync(3, _attempt.Id);
        }
        catch (ArgumentException)
        {
            Assert.Equal("IN_PROGRESS", _attempt.Status);
            return false;
        }

        Assert.Equal("SUBMITTED", _attempt.Status);
        return true;
    }

    [Fact]
    public async Task ProcessGradingAsync_GradesAnsweredQuestionsWhenOthersWereSkipped()
    {
        _attempt.Exercise.Questions = [_question, new SpeakingQuestion { Id = 13, QuestionNumber = 2 }];

        await _service.ProcessGradingAsync(_attempt.Id);

        Assert.Equal("GRADED", _attempt.Status);
        _llm.Verify(service => service.GradeAsync(
            It.Is<IReadOnlyList<SpeakingGradingInputDto>>(inputs =>
                inputs.Count == 1 && inputs[0].QuestionId == _question.Id),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SaveAnswerAsync_RejectsSilentRecording()
    {
        _attempt.Status = "IN_PROGRESS";
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                false,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.QuestionBelongsToExerciseAsync(
                _question.Id,
                _attempt.ExerciseId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        await using var audio = new MemoryStream(CreatePcmWav(3, 0));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.SaveAnswerAsync(
                3,
                _attempt.Id,
                _question.Id,
                "A transcript",
                audio,
                audio.Length,
                "audio/wav"));

        _repository.Verify(repository => repository.SaveAnswerAsync(
            It.IsAny<UserSpeakingAnswer>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(1)]
    [InlineData(306)]
    public async Task SaveAnswerAsync_RejectsRecordingOutsideAllowedDuration(int durationSeconds)
    {
        _attempt.Status = "IN_PROGRESS";
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                false,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.QuestionBelongsToExerciseAsync(
                _question.Id,
                _attempt.ExerciseId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);

        await using var audio = new MemoryStream(CreatePcmWav(durationSeconds, 0.1));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.SaveAnswerAsync(
                3,
                _attempt.Id,
                _question.Id,
                "A transcript",
                audio,
                audio.Length,
                "audio/wav"));

        _repository.Verify(repository => repository.SaveAnswerAsync(
            It.IsAny<UserSpeakingAnswer>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData(3)]
    [InlineData(300)]
    public async Task SaveAnswerAsync_PersistsValidAudioAndTranscript(int durationSeconds)
    {
        _attempt.Status = "IN_PROGRESS";
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                false,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.QuestionBelongsToExerciseAsync(
                _question.Id,
                _attempt.ExerciseId,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _repository
            .Setup(repository => repository.SaveAnswerAsync(
                It.IsAny<UserSpeakingAnswer>(),
                It.IsAny<CancellationToken>()))
            .Returns(Task.CompletedTask);

        await using var audio = new MemoryStream(CreatePcmWav(durationSeconds, 0.1));

        await _service.SaveAnswerAsync(
            3,
            _attempt.Id,
            _question.Id,
            "  I live in a coastal town.  ",
            audio,
            audio.Length,
            "audio/wav");

        _repository.Verify(repository => repository.SaveAnswerAsync(
            It.Is<UserSpeakingAnswer>(answer =>
                answer.Transcript == "I live in a coastal town." &&
                answer.AudioUrl.EndsWith(".wav")),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task SaveAnswerAsync_ReplacesAudioOnlyAfterSavingAnswer()
    {
        _attempt.Status = "IN_PROGRESS";
        var existingAnswer = _attempt.UserSpeakingAnswers.Single();
        var oldPath = Path.Combine(_audioRoot, "3", "5", "12.wav");
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3, _attempt.Id, false, It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.QuestionBelongsToExerciseAsync(
                _question.Id, _attempt.ExerciseId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _repository
            .Setup(repository => repository.GetAnswerAsync(
                _attempt.Id, _question.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingAnswer);
        _repository
            .Setup(repository => repository.SaveAnswerAsync(
                existingAnswer, It.IsAny<CancellationToken>()))
            .Callback(() => Assert.True(File.Exists(oldPath)))
            .Returns(Task.CompletedTask);

        await using var audio = new MemoryStream(CreatePcmWav(3, 0.2));
        await _service.SaveAnswerAsync(
            3, _attempt.Id, _question.Id, "New transcript", audio, audio.Length, "audio/wav");

        Assert.False(File.Exists(oldPath));
        Assert.Equal("New transcript", existingAnswer.Transcript);
        Assert.True(File.Exists(Path.Combine(_audioRoot, existingAnswer.AudioUrl)));
    }

    [Fact]
    public async Task SaveAnswerAsync_WhenReplacementSaveFails_KeepsOldAudioAndDeletesNewAudio()
    {
        _attempt.Status = "IN_PROGRESS";
        var existingAnswer = _attempt.UserSpeakingAnswers.Single();
        var folder = Path.Combine(_audioRoot, "3", "5");
        var oldPath = Path.Combine(folder, "12.wav");
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3, _attempt.Id, false, It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);
        _repository
            .Setup(repository => repository.QuestionBelongsToExerciseAsync(
                _question.Id, _attempt.ExerciseId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(true);
        _repository
            .Setup(repository => repository.GetAnswerAsync(
                _attempt.Id, _question.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync(existingAnswer);
        _repository
            .Setup(repository => repository.SaveAnswerAsync(
                existingAnswer, It.IsAny<CancellationToken>()))
            .ThrowsAsync(new InvalidOperationException("Save failed"));

        await using var audio = new MemoryStream(CreatePcmWav(3, 0.2));
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.SaveAnswerAsync(
                3, _attempt.Id, _question.Id, "New transcript", audio, audio.Length, "audio/wav"));

        Assert.True(File.Exists(oldPath));
        Assert.Single(Directory.GetFiles(folder));
    }

    [Fact]
    public async Task CreateAttemptAsync_ResumesExistingAttemptWithoutCreatingAnother()
    {
        var existing = new UserSpeakingAttempt
        {
            Id = 40,
            UserId = 3,
            ExerciseId = 11,
            Status = "IN_PROGRESS"
        };
        var exercise = new SpeakingExercise { Id = 11, Questions = [_question] };
        _repository
            .Setup(repository => repository.GetExerciseWithQuestionsAsync(
                11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(exercise);
        _repository
            .Setup(repository => repository.GetInProgressAttemptAsync(
                3, 11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(existing);

        var result = await _service.CreateAttemptAsync(3, 11);

        Assert.Equal(40, result.AttemptId);
        _repository.Verify(repository => repository.AddAttemptAsync(
            It.IsAny<UserSpeakingAttempt>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task GetInProgressAttemptAsync_UsesUserAndExerciseToFindDraft()
    {
        _repository
            .Setup(repository => repository.GetInProgressAttemptAsync(
                3, 11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserSpeakingAttempt { Id = 40, Status = "IN_PROGRESS" });
        _repository
            .Setup(repository => repository.GetAnswersAsync(
                40, It.IsAny<CancellationToken>()))
            .ReturnsAsync([new UserSpeakingAnswer { AudioUrl = "3/40/12.wav" }]);

        var existing = await _service.GetInProgressAttemptAsync(3, 11);
        var otherExercise = await _service.GetInProgressAttemptAsync(3, 12);
        var otherUser = await _service.GetInProgressAttemptAsync(4, 11);

        Assert.Equal(40, existing?.AttemptId);
        Assert.Null(otherExercise);
        Assert.Null(otherUser);
    }

    [Theory]
    [InlineData(false)]
    [InlineData(true)]
    public async Task GetInProgressAttemptAsync_DoesNotReturnAttemptWithoutSavedAudio(
        bool hasEmptyAnswer)
    {
        _repository
            .Setup(repository => repository.GetInProgressAttemptAsync(
                3, 11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserSpeakingAttempt { Id = 40, Status = "IN_PROGRESS" });
        _repository
            .Setup(repository => repository.GetAnswersAsync(
                40, It.IsAny<CancellationToken>()))
            .ReturnsAsync(hasEmptyAnswer
                ? [new UserSpeakingAnswer { AudioUrl = " " }]
                : []);

        var result = await _service.GetInProgressAttemptAsync(3, 11);

        Assert.Null(result);
    }

    [Fact]
    public async Task DeleteInProgressAttemptAsync_DeletesDraftAndAudioWithoutCreatingAttempt()
    {
        var oldAttempt = new UserSpeakingAttempt
        {
            Id = 40,
            UserId = 3,
            ExerciseId = 11,
            Status = "IN_PROGRESS"
        };
        _repository
            .Setup(repository => repository.GetExerciseWithQuestionsAsync(
                11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new SpeakingExercise { Id = 11, Questions = [_question] });
        _repository
            .Setup(repository => repository.GetInProgressAttemptAsync(
                3, 11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(oldAttempt);
        var audioPath = Path.Combine(_audioRoot, "3", "40", "12.wav");
        Directory.CreateDirectory(Path.GetDirectoryName(audioPath)!);
        File.WriteAllBytes(audioPath, [1]);
        _repository
            .Setup(repository => repository.GetAnswersAsync(40, It.IsAny<CancellationToken>()))
            .ReturnsAsync([new UserSpeakingAnswer { AudioUrl = "3/40/12.wav" }]);

        await _service.DeleteInProgressAttemptAsync(3, 11);

        Assert.False(File.Exists(audioPath));
        _repository.Verify(repository => repository.DeleteAttemptAsync(
            oldAttempt, It.IsAny<CancellationToken>()), Times.Once);
        _repository.Verify(repository => repository.AddAttemptAsync(
            It.IsAny<UserSpeakingAttempt>(), It.IsAny<CancellationToken>()),
            Times.Never);
    }

    [Fact]
    public async Task CreateAttemptAsync_StartNewAttemptDeletesPriorUnfinishedAttempt()
    {
        var oldAttempt = new UserSpeakingAttempt
        {
            Id = 40,
            UserId = 3,
            ExerciseId = 11,
            Status = "IN_PROGRESS",
            StartedAt = DateTime.UtcNow.AddMinutes(-5)
        };
        var exercise = new SpeakingExercise
        {
            Id = 11,
            Questions = [_question]
        };
        _repository
            .Setup(repository => repository.GetExerciseWithQuestionsAsync(
                exercise.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(exercise);
        _repository
            .Setup(repository => repository.GetInProgressAttemptAsync(
                3,
                exercise.Id,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(oldAttempt);
        _repository
            .Setup(repository => repository.GetAnswersAsync(
                oldAttempt.Id, It.IsAny<CancellationToken>()))
            .ReturnsAsync([]);
        _repository
            .Setup(repository => repository.AddAttemptAsync(
                It.IsAny<UserSpeakingAttempt>(),
                It.IsAny<CancellationToken>()))
            .Callback<UserSpeakingAttempt, CancellationToken>(
                (attempt, _) => attempt.Id = 41)
            .Returns(Task.CompletedTask);

        var created = await _service.CreateAttemptAsync(
            3,
            exercise.Id,
            startNewAttempt: true);

        _repository.Verify(repository => repository.DeleteAttemptAsync(
            oldAttempt, It.IsAny<CancellationToken>()), Times.Once);
        Assert.Equal(41, created.AttemptId);
        Assert.Equal("IN_PROGRESS", created.Status);
        _repository.Verify(repository => repository.AddAttemptAsync(
            It.Is<UserSpeakingAttempt>(attempt =>
                attempt.Status == "IN_PROGRESS" &&
                attempt.ExerciseId == exercise.Id),
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteLegacyAbandonedAttemptsAsync_DeletesAnswersAudioAndAttempt()
    {
        var oldAttempt = new UserSpeakingAttempt { Id = 5, UserId = 3, Status = "ABANDONED" };
        var audioPath = Path.Combine(_audioRoot, "3", "5", "12.wav");
        _repository
            .Setup(repository => repository.GetLegacyAbandonedAttemptsAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync([oldAttempt]);
        _repository
            .Setup(repository => repository.GetAnswersAsync(5, It.IsAny<CancellationToken>()))
            .ReturnsAsync([new UserSpeakingAnswer { AudioUrl = "3/5/12.wav" }]);

        var count = await _service.DeleteLegacyAbandonedAttemptsAsync();

        Assert.Equal(1, count);
        Assert.False(File.Exists(audioPath));
        _repository.Verify(repository => repository.DeleteAttemptAsync(
            oldAttempt, It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task DeleteInProgressAttemptAsync_RejectsAudioBelongingToAnotherAttempt()
    {
        var oldAttempt = new UserSpeakingAttempt { Id = 40, UserId = 3, ExerciseId = 11, Status = "IN_PROGRESS" };
        _repository
            .Setup(repository => repository.GetExerciseWithQuestionsAsync(11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new SpeakingExercise { Id = 11, Questions = [_question] });
        _repository
            .Setup(repository => repository.GetInProgressAttemptAsync(3, 11, It.IsAny<CancellationToken>()))
            .ReturnsAsync(oldAttempt);
        _repository
            .Setup(repository => repository.GetAnswersAsync(40, It.IsAny<CancellationToken>()))
            .ReturnsAsync([new UserSpeakingAnswer { AudioUrl = "3/5/12.wav" }]);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.DeleteInProgressAttemptAsync(3, 11));

        Assert.True(File.Exists(Path.Combine(_audioRoot, "3", "5", "12.wav")));
        _repository.Verify(repository => repository.DeleteAttemptAsync(
            It.IsAny<UserSpeakingAttempt>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task RetryGradingAsync_ReplacesCriteriaForTheSameAttempt()
    {
        await _service.ProcessGradingAsync(_attempt.Id);
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                false,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);

        _attempt.Status = "GRADING_FAILED";
        await _service.RetryGradingAsync(3, _attempt.Id);
        await _service.ProcessGradingAsync(_attempt.Id);

        Assert.Equal(2, _gradingSaveCount);
        Assert.Equal(4, _savedScores.Count);
        Assert.All(_savedScores, score => Assert.Equal(_attempt.Id, score.AttemptId));
        Assert.Equal("GRADED", _attempt.Status);
    }

    [Fact]
    public async Task RetryGradingAsync_RejectsGradedAttempt()
    {
        _attempt.Status = "GRADED";
        _repository
            .Setup(repository => repository.GetOwnedAttemptAsync(
                3,
                _attempt.Id,
                false,
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(_attempt);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.RetryGradingAsync(3, _attempt.Id));

        Assert.Equal("GRADED", _attempt.Status);
    }

    public void Dispose()
    {
        if (Directory.Exists(_audioRoot))
            Directory.Delete(_audioRoot, recursive: true);
    }

    private static GeminiSpeakingGradingResultDto ValidResult()
    {
        return new GeminiSpeakingGradingResultDto
        {
            OverallScore = 6.5m,
            OverallFeedback = "Bạn diễn đạt khá rõ ràng.",
            Criteria =
            [
                Criterion("FLUENCY_COHERENCE", 6.0m),
                Criterion("LEXICAL_RESOURCE", 6.5m),
                Criterion("GRAMMAR_ACCURACY", 6.0m),
                Criterion("PRONUNCIATION", 6.5m)
            ],
            AnswerFeedback =
            [
                new SpeakingAnswerFeedbackDto
                {
                    QuestionId = 12,
                    Feedback = "Câu trả lời rõ ràng, cần phát triển thêm ý."
                }
            ]
        };
    }

    private static SpeakingCriterionResultDto Criterion(
        string code,
        decimal score)
    {
        return new SpeakingCriterionResultDto
        {
            CriterionCode = code,
            Score = score,
            Feedback = "Nhận xét tiêu chí.",
            Strengths = "Điểm mạnh.",
            Weaknesses = "Điểm cần cải thiện.",
            Suggestions = "Gợi ý luyện tập.",
            Issues = code == "GRAMMAR_ACCURACY"
                ?
                [
                    new SpeakingIssueDto
                    {
                        OriginalText = "I has",
                        Correction = "I have",
                        Explanation = "Chủ ngữ số ít không dùng have.",
                        Category = "Ngữ pháp"
                    }
                ]
                : []
        };
    }

    private static byte[] CreatePcmWav(int durationSeconds, double amplitude)
    {
        const int sampleRate = 16000;
        const short channels = 1;
        const short bitsPerSample = 16;
        const short blockAlign = channels * (bitsPerSample / 8);
        var sampleCount = durationSeconds * sampleRate;
        var dataLength = sampleCount * blockAlign;

        using var stream = new MemoryStream();
        using var writer = new BinaryWriter(stream, Encoding.ASCII, leaveOpen: true);
        writer.Write(Encoding.ASCII.GetBytes("RIFF"));
        writer.Write(36 + dataLength);
        writer.Write(Encoding.ASCII.GetBytes("WAVE"));
        writer.Write(Encoding.ASCII.GetBytes("fmt "));
        writer.Write(16);
        writer.Write((short)1);
        writer.Write(channels);
        writer.Write(sampleRate);
        writer.Write(sampleRate * blockAlign);
        writer.Write(blockAlign);
        writer.Write(bitsPerSample);
        writer.Write(Encoding.ASCII.GetBytes("data"));
        writer.Write(dataLength);

        for (var index = 0; index < sampleCount; index++)
        {
            var sample = Math.Sin(2 * Math.PI * 440 * index / sampleRate);
            writer.Write((short)(sample * amplitude * short.MaxValue));
        }

        writer.Flush();
        return stream.ToArray();
    }
}
