using System.Text.Json;
using EnglishLearning.BLL.DTOs.SpeakingAssessment;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;

namespace EnglishLearning.BLL.Services;

public sealed class SpeakingAssessmentService : ISpeakingAssessmentService
{
    private const long MaxAudioFileBytes = 10 * 1024 * 1024;
    private const long MaxAttemptAudioBytes = 20 * 1024 * 1024;
    private const int MaxPartSeconds = 300;
    private const int TimeUpToleranceSeconds = 5;
    private const string InProgress = "IN_PROGRESS";
    private const string Submitted = "SUBMITTED";
    private const string Grading = "GRADING";
    private const string GradingFailed = "GRADING_FAILED";
    private const string Graded = "GRADED";

    private static readonly string[] CriterionCodes =
    [
        "FLUENCY_COHERENCE",
        "LEXICAL_RESOURCE",
        "GRAMMAR_ACCURACY",
        "PRONUNCIATION"
    ];

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly ISpeakingAssessmentRepository _repository;
    private readonly ISpeakingGradingLlmService _llm;
    private readonly ILogger<SpeakingAssessmentService> _logger;
    private readonly string _audioStoragePath;

    public SpeakingAssessmentService(
        ISpeakingAssessmentRepository repository,
        ISpeakingGradingLlmService llm,
        IConfiguration configuration,
        ILogger<SpeakingAssessmentService> logger)
    {
        _repository = repository;
        _llm = llm;
        _logger = logger;
        _audioStoragePath = Path.GetFullPath(
            configuration["Speaking:AudioStoragePath"]
                ?? Path.Combine(
                    Directory.GetCurrentDirectory(),
                    "App_Data",
                    "speaking"));
    }

    public async Task<SpeakingAttemptCreatedDto> CreateAttemptAsync(
        int userId,
        int exerciseId,
        bool startNewAttempt = false,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0 || exerciseId <= 0)
            throw new ArgumentException("Thông tin người dùng hoặc đề không hợp lệ.");

        var exercise = await _repository.GetExerciseWithQuestionsAsync(
            exerciseId,
            cancellationToken);

        if (exercise is null)
            throw new KeyNotFoundException("Không tìm thấy đề Speaking.");
        if (exercise.Questions.Count == 0)
            throw new InvalidOperationException("Đề Speaking chưa có câu hỏi.");

        return await _repository.WithAttemptCreationLockAsync(
            userId,
            async () =>
            {
                var unfinishedAttempt = await _repository.GetInProgressAttemptAsync(
                    userId,
                    exerciseId,
                    cancellationToken);

                if (unfinishedAttempt is not null && !startNewAttempt)
                {
                    return new SpeakingAttemptCreatedDto
                    {
                        AttemptId = unfinishedAttempt.Id,
                        Status = unfinishedAttempt.Status
                    };
                }

                if (!exercise.IsActive)
                    throw new InvalidOperationException(
                        "Đề Speaking đã ngừng hoạt động và không nhận lượt làm mới.");

                if (unfinishedAttempt is not null)
                    await DeleteDraftAsync(unfinishedAttempt, cancellationToken);

                var attempt = new UserSpeakingAttempt
                {
                    UserId = userId,
                    ExerciseId = exerciseId,
                    Status = InProgress,
                    StartedAt = DateTime.UtcNow
                };

                await _repository.AddAttemptAsync(attempt, cancellationToken);

                return new SpeakingAttemptCreatedDto
                {
                    AttemptId = attempt.Id,
                    Status = attempt.Status
                };
            },
            cancellationToken);
    }

    public async Task<SpeakingAttemptCreatedDto?> GetInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0 || exerciseId <= 0)
            throw new ArgumentException("Thông tin người dùng hoặc đề không hợp lệ.");

        var attempt = await _repository.GetInProgressAttemptAsync(
            userId,
            exerciseId,
            cancellationToken);
        if (attempt is null)
            return null;

        var answers = await _repository.GetAnswersAsync(
            attempt.Id,
            cancellationToken);
        if (!answers.Any(answer => !string.IsNullOrWhiteSpace(answer.AudioUrl)))
            return null;

        return new SpeakingAttemptCreatedDto
        {
            AttemptId = attempt.Id,
            Status = attempt.Status
        };
    }

    public async Task DeleteInProgressAttemptAsync(
        int userId,
        int exerciseId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0 || exerciseId <= 0)
            throw new ArgumentException("Thông tin người dùng hoặc đề không hợp lệ.");

        var exercise = await _repository.GetExerciseWithQuestionsAsync(
            exerciseId,
            cancellationToken);
        if (exercise is null)
            throw new KeyNotFoundException("Không tìm thấy đề Speaking.");
        if (!exercise.IsActive || exercise.Questions.Count == 0)
            throw new InvalidOperationException(
                "Đề Speaking không thể bắt đầu lượt làm mới.");

        await _repository.WithAttemptCreationLockAsync(
            userId,
            async () =>
            {
                var attempt = await _repository.GetInProgressAttemptAsync(
                    userId,
                    exerciseId,
                    cancellationToken);
                if (attempt is not null)
                    await DeleteDraftAsync(attempt, cancellationToken);

                return true;
            },
            cancellationToken);
    }

    public async Task<int> DeleteLegacyAbandonedAttemptsAsync(
        CancellationToken cancellationToken = default)
    {
        var attempts = await _repository.GetLegacyAbandonedAttemptsAsync(cancellationToken);
        foreach (var attempt in attempts)
            await DeleteDraftAsync(attempt, cancellationToken);
        return attempts.Count;
    }

    private async Task DeleteDraftAsync(
        UserSpeakingAttempt attempt,
        CancellationToken cancellationToken)
    {
        var answers = await _repository.GetAnswersAsync(attempt.Id, cancellationToken);
        var attemptFolder = Path.GetFullPath(Path.Combine(
            _audioStoragePath, attempt.UserId.ToString(), attempt.Id.ToString()))
            + Path.DirectorySeparatorChar;
        var audioPaths = answers
            .Where(answer => !string.IsNullOrWhiteSpace(answer.AudioUrl))
            .Select(answer => ResolveStoredAudio(answer.AudioUrl))
            .ToList();
        if (audioPaths.Any(path => !path.StartsWith(
                attemptFolder, StringComparison.OrdinalIgnoreCase)))
            throw new InvalidOperationException(
                "Đường dẫn file ghi âm không thuộc lượt Speaking cần xóa.");

        foreach (var audioPath in audioPaths)
        {
            cancellationToken.ThrowIfCancellationRequested();
            File.Delete(audioPath);
        }

        await _repository.DeleteAttemptAsync(attempt, cancellationToken);
    }

    public async Task SaveAnswerAsync(
        int userId,
        int attemptId,
        int questionId,
        string transcript,
        Stream audio,
        long audioLength,
        string contentType,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(transcript))
            throw new ArgumentException("Transcript câu trả lời không được để trống.");
        if (audioLength <= 0 || audioLength > MaxAudioFileBytes)
            throw new ArgumentException("File ghi âm phải nhỏ hơn hoặc bằng 10 MB.");
        if (!string.Equals(
                contentType,
                "audio/wav",
                StringComparison.OrdinalIgnoreCase))
        {
            throw new ArgumentException(
                "File ghi âm phải ở định dạng WAV.");
        }

        var attempt = await _repository.GetOwnedAttemptAsync(
            userId,
            attemptId,
            cancellationToken: cancellationToken);

        if (attempt is null)
            throw new KeyNotFoundException("Không tìm thấy lượt làm Speaking.");
        if (attempt.Status != InProgress)
            throw new InvalidOperationException(
                "Lượt làm đã được nộp và không thể sửa câu trả lời.");

        var questionBelongsToExercise =
            await _repository.QuestionBelongsToExerciseAsync(
            questionId,
            attempt.ExerciseId,
            cancellationToken);

        if (!questionBelongsToExercise)
            throw new ArgumentException("Câu hỏi không thuộc đề Speaking này.");

        var folder = Path.Combine(
            _audioStoragePath,
            userId.ToString(),
            attemptId.ToString());
        Directory.CreateDirectory(folder);

        var fileName = $"{questionId}-{Guid.NewGuid():N}.wav";
        var fullPath = Path.Combine(folder, fileName);
        var relativePath = Path.GetRelativePath(_audioStoragePath, fullPath)
            .Replace(Path.DirectorySeparatorChar, '/');

        try
        {
            await using (var file = new FileStream(
                fullPath,
                FileMode.CreateNew,
                FileAccess.Write,
                FileShare.None,
                bufferSize: 81920,
                useAsync: true))
            {
                await audio.CopyToAsync(file, cancellationToken);
            }
            var storedAudioLength = new FileInfo(fullPath).Length;
            if (storedAudioLength <= 0 || storedAudioLength > MaxAudioFileBytes)
                throw new ArgumentException(
                    "File ghi âm phải lớn hơn 0 và nhỏ hơn hoặc bằng 10 MB.");
            SpeakingAudioValidator.Validate(
                await File.ReadAllBytesAsync(fullPath, cancellationToken));

            var answer = await _repository.GetAnswerAsync(
                attemptId,
                questionId,
                cancellationToken);

            var previousAudioPath = answer?.AudioUrl;
            if (answer is null)
            {
                answer = new UserSpeakingAnswer
                {
                    AttemptId = attemptId,
                    QuestionId = questionId
                };
            }

            answer.AudioUrl = relativePath;
            answer.Transcript = transcript.Trim();
            answer.SubmittedAt = DateTime.UtcNow;

            await _repository.SaveAnswerAsync(answer, cancellationToken);

            if (previousAudioPath is not null)
                DeleteStoredAudio(previousAudioPath);
        }
        catch
        {
            DeleteStoredAudio(relativePath);
            throw;
        }
    }

    public async Task SubmitAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        var attempt = await _repository.GetOwnedAttemptAsync(
            userId,
            attemptId,
            cancellationToken: cancellationToken);

        if (attempt is null)
            throw new KeyNotFoundException("Không tìm thấy lượt làm Speaking.");
        if (attempt.Status != InProgress)
            throw new InvalidOperationException(
                "Lượt làm Speaking đã được nộp hoặc đang xử lý.");

        var questionIds = await _repository.GetQuestionIdsAsync(
            attempt.ExerciseId,
            cancellationToken);
        var answers = await _repository.GetAnswersAsync(
            attemptId,
            cancellationToken);

        var hasUnansweredQuestions = questionIds
            .Except(answers.Select(answer => answer.QuestionId))
            .Any();

        if (questionIds.Count == 0 ||
            answers.Count == 0 ||
            answers.Any(answer =>
                !questionIds.Contains(answer.QuestionId) ||
                string.IsNullOrWhiteSpace(answer.Transcript) ||
                string.IsNullOrWhiteSpace(answer.AudioUrl)) ||
            (hasUnansweredQuestions &&
                !await IsPartTimeUpAsync(attempt.ExerciseId, answers, cancellationToken)))
        {
            throw new ArgumentException(
                "Hãy ghi âm và lưu transcript cho tất cả câu hỏi trước khi nộp.");
        }

        attempt.Status = Submitted;
        attempt.CompletedAt = DateTime.UtcNow;
        await _repository.SaveAttemptAsync(attempt, cancellationToken);
    }

    // Cả part dùng chung một quỹ thời gian (khớp frontend/src/utils/speakingTiming.js).
    // Các câu đã lưu dùng hết giờ thì được nộp dù còn câu chưa trả lời.
    private async Task<bool> IsPartTimeUpAsync(
        int exerciseId,
        IEnumerable<UserSpeakingAnswer> answers,
        CancellationToken cancellationToken)
    {
        var exercise = await _repository.GetExerciseWithQuestionsAsync(
            exerciseId,
            cancellationToken);
        var configuredSeconds = exercise?.Questions
            .OrderBy(question => question.QuestionNumber)
            .FirstOrDefault()?.ResponseTime;
        var partSeconds = configuredSeconds is > 0
            ? Math.Clamp(configuredSeconds.Value, 10, MaxPartSeconds)
            : MaxPartSeconds;

        return answers.Sum(answer => GetAudioDuration(answer.AudioUrl)) >=
            partSeconds - TimeUpToleranceSeconds;
    }

    public async Task<SpeakingAttemptStatusDto?> GetAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        var attempt = await _repository.GetOwnedAttemptAsync(
            userId,
            attemptId,
            includeAnswers: true,
            cancellationToken: cancellationToken);

        if (attempt is null)
            return null;

        SpeakingGradingResultDto? result = null;
        if (attempt.GradingResult is not null)
        {
            result = JsonSerializer.Deserialize<SpeakingGradingResultDto>(
                attempt.GradingResult,
                JsonOptions);

            if (result is not null)
            {
                result.OverallScore = attempt.OverallScore ?? result.OverallScore;
                result.Criteria ??= [];
                result.AnswerFeedback ??= [];
                result.Criteria = (await _repository.GetCriterionScoresAsync(
                    attemptId,
                    cancellationToken))
                    .Select(score => new SpeakingCriterionResultDto
                    {
                        CriterionCode = score.CriterionCode,
                        Score = score.Score,
                        Feedback = score.Feedback ?? "",
                        Strengths = score.Strengths ?? "",
                        Weaknesses = score.Weaknesses ?? "",
                        Suggestions = score.Suggestions ?? "",
                        Issues = JsonSerializer.Deserialize<List<SpeakingIssueDto>>(
                            score.Issues,
                            JsonOptions) ?? []
                    })
                    .ToList();
            }
        }

        return new SpeakingAttemptStatusDto
        {
            AttemptId = attempt.Id,
            ExerciseId = attempt.ExerciseId,
            Status = attempt.Status,
            OverallScore = attempt.OverallScore,
            CompletedAt = attempt.CompletedAt,
            Result = result,
            Answers = attempt.UserSpeakingAnswers
                .OrderBy(answer => answer.Question.QuestionNumber)
                .Select(answer => new SpeakingAnswerResultDto
                {
                    QuestionId = answer.QuestionId,
                    Question = answer.Question.QuestionText,
                    Transcript = answer.Transcript ?? "",
                    DurationSeconds = GetAudioDuration(answer.AudioUrl)
                })
                .ToList()
        };
    }

    public async Task<string?> GetAnswerAudioPathAsync(
        int userId,
        int attemptId,
        int questionId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0 || attemptId <= 0 || questionId <= 0)
            throw new ArgumentException("Thông tin lượt làm hoặc câu hỏi không hợp lệ.");

        var attempt = await _repository.GetOwnedAttemptAsync(
            userId,
            attemptId,
            includeAnswers: true,
            cancellationToken: cancellationToken);

        if (attempt is null)
            return null;

        var answer = attempt.UserSpeakingAnswers
            .FirstOrDefault(item => item.QuestionId == questionId);
        if (answer is null)
            return null;

        var audioPath = ResolveStoredAudio(answer.AudioUrl);
        return File.Exists(audioPath) ? audioPath : null;
    }

    public async Task RetryGradingAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        var attempt = await _repository.GetOwnedAttemptAsync(
            userId,
            attemptId,
            cancellationToken: cancellationToken);

        if (attempt is null)
            throw new KeyNotFoundException("Không tìm thấy lượt làm Speaking.");
        if (attempt.Status != GradingFailed)
            throw new InvalidOperationException(
                "Chỉ có thể chấm lại lượt chấm bị lỗi.");

        attempt.Status = Submitted;
        await _repository.SaveAttemptAsync(attempt, cancellationToken);
    }

    public async Task<IReadOnlyList<int>> GetUnfinishedAttemptIdsAsync(
        CancellationToken cancellationToken = default)
    {
        return await _repository.GetUnfinishedAttemptIdsAsync(cancellationToken);
    }

    public Task<IReadOnlyList<int>> GetAttemptedExerciseIdsAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0)
            throw new ArgumentException("Người dùng không hợp lệ.", nameof(userId));

        return _repository.GetAttemptedExerciseIdsAsync(userId, cancellationToken);
    }

    public async Task<List<SpeakingAttemptSummaryDto>> GetHistoryAsync(
        int userId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0)
            throw new ArgumentException("Người dùng không hợp lệ.", nameof(userId));

        var attempts = await _repository.GetHistoryByUserIdAsync(
            userId,
            cancellationToken);

        return attempts.Select(attempt => new SpeakingAttemptSummaryDto
        {
            AttemptId = attempt.Id,
            ExerciseId = attempt.ExerciseId,
            TopicId = attempt.Exercise.TopicId,
            ExerciseTitle = attempt.Exercise.Title,
            TopicName = attempt.Exercise.Topic.Name,
            SpeakingType = attempt.Exercise.SpeakingType,
            Status = attempt.Status,
            OverallScore = attempt.OverallScore,
            CompletedAt = attempt.CompletedAt
        }).ToList();
    }

    public async Task<bool> DeleteHistoryAttemptAsync(
        int userId,
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        if (userId <= 0)
            throw new ArgumentException("Người dùng không hợp lệ.", nameof(userId));
        if (attemptId <= 0)
            throw new ArgumentException("ID lượt làm không hợp lệ.", nameof(attemptId));

        var attempt = await _repository.GetOwnedAttemptAsync(
            userId,
            attemptId,
            includeAnswers: true,
            cancellationToken: cancellationToken);
        if (attempt is null)
            return false;

        var audioPaths = attempt.UserSpeakingAnswers
            .Select(answer => answer.AudioUrl)
            .Where(path => !string.IsNullOrWhiteSpace(path))
            .ToList();

        await _repository.DeleteAttemptAsync(attempt, cancellationToken);

        foreach (var audioPath in audioPaths)
            DeleteStoredAudio(audioPath);

        return true;
    }

    public async Task ProcessGradingAsync(
        int attemptId,
        CancellationToken cancellationToken = default)
    {
        var attempt = await _repository.GetAttemptForGradingAsync(
            attemptId,
            cancellationToken);

        if (attempt is null ||
            attempt.Status == Graded ||
            (attempt.Status != Submitted && attempt.Status != Grading))
        {
            return;
        }

        attempt.Status = Grading;
        await _repository.SaveAttemptAsync(attempt, cancellationToken);

        try
        {
            var orderedAnswers = attempt.UserSpeakingAnswers
                .OrderBy(answer => answer.Question.QuestionNumber)
                .ToList();

            // Có thể ít hơn số câu của đề: người học đã dùng hết giờ của part.
            if (orderedAnswers.Count == 0 ||
                orderedAnswers.Any(answer =>
                    string.IsNullOrWhiteSpace(answer.Transcript)))
            {
                throw new InvalidOperationException(
                    "Lượt làm thiếu câu trả lời hoặc transcript.");
            }

            var gradingInputs = new List<SpeakingGradingInputDto>();
            long totalAudioBytes = 0;
            foreach (var answer in orderedAnswers)
            {
                var audioPath = ResolveStoredAudio(answer.AudioUrl);
                var fileInfo = new FileInfo(audioPath);
                if (!fileInfo.Exists || fileInfo.Length == 0)
                    throw new InvalidOperationException(
                        "Không tìm thấy file ghi âm của một câu trả lời.");

                totalAudioBytes += fileInfo.Length;
                if (totalAudioBytes > MaxAttemptAudioBytes)
                    throw new InvalidOperationException(
                        "Tổng dung lượng ghi âm của lượt làm vượt quá 20 MB.");

                gradingInputs.Add(new SpeakingGradingInputDto
                {
                    SpeakingType = attempt.Exercise.SpeakingType,
                    QuestionId = answer.QuestionId,
                    QuestionNumber = answer.Question.QuestionNumber,
                    QuestionText = answer.Question.QuestionText,
                    Transcript = answer.Transcript!,
                    MimeType = "audio/wav",
                    AudioData = await File.ReadAllBytesAsync(
                        audioPath,
                        cancellationToken)
                });
            }

            var aiResult = await _llm.GradeAsync(
                gradingInputs,
                cancellationToken);
            ValidateResult(aiResult, orderedAnswers.Select(item => item.QuestionId));

            // Tự tính điểm tổng: Gemini đôi khi tính trung bình hoặc làm tròn sai.
            var overallScore = Math.Round(
                aiResult.Criteria.Average(item => item.Score) * 2,
                MidpointRounding.AwayFromZero) / 2;

            var result = new SpeakingGradingResultDto
            {
                OverallScore = overallScore,
                OverallFeedback = aiResult.OverallFeedback.Trim(),
                Criteria = aiResult.Criteria,
                AnswerFeedback = aiResult.AnswerFeedback
            };

            var scores = aiResult.Criteria.Select(item =>
                new SpeakingCriterionScore
                {
                    AttemptId = attempt.Id,
                    CriterionCode = item.CriterionCode,
                    Score = item.Score,
                    Feedback = item.Feedback,
                    Strengths = item.Strengths,
                    Weaknesses = item.Weaknesses,
                    Suggestions = item.Suggestions,
                    Issues = JsonSerializer.Serialize(item.Issues)
                }).ToList();

            attempt.OverallScore = overallScore;
            await _repository.SaveGradingResultAsync(
                attempt,
                scores,
                JsonSerializer.Serialize(result),
                cancellationToken);
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch
        {
            attempt.Status = GradingFailed;
            await _repository.SaveAttemptAsync(attempt, CancellationToken.None);
            throw;
        }
    }

    private static void ValidateResult(
        GeminiSpeakingGradingResultDto result,
        IEnumerable<int> questionIds)
    {
        if (result.Criteria is null || result.AnswerFeedback is null)
            throw new InvalidOperationException(
                "Gemini trả về kết quả Speaking thiếu danh sách.");
        if (result.Criteria.Any(item => item is null) ||
            result.AnswerFeedback.Any(item => item is null))
        {
            throw new InvalidOperationException(
                "Gemini trả về tiêu chí hoặc nhận xét rỗng.");
        }

        if (string.IsNullOrWhiteSpace(result.OverallFeedback))
            throw new InvalidOperationException(
                "Gemini không trả về nhận xét tổng thể.");

        if (result.Criteria.Count != CriterionCodes.Length ||
            result.Criteria.Select(item => item.CriterionCode)
                .Distinct(StringComparer.Ordinal)
                .Count() != CriterionCodes.Length ||
            CriterionCodes.Except(
                result.Criteria.Select(item => item.CriterionCode),
                StringComparer.Ordinal).Any())
        {
            throw new InvalidOperationException(
                "Gemini trả về thiếu hoặc trùng tiêu chí Speaking.");
        }

        foreach (var criterion in result.Criteria)
        {
            if (criterion.Score < 0 ||
                criterion.Score > 9 ||
                criterion.Score * 2 != decimal.Truncate(criterion.Score * 2) ||
                string.IsNullOrWhiteSpace(criterion.Feedback) ||
                string.IsNullOrWhiteSpace(criterion.Strengths) ||
                string.IsNullOrWhiteSpace(criterion.Weaknesses) ||
                string.IsNullOrWhiteSpace(criterion.Suggestions) ||
                criterion.Issues is null ||
                criterion.Issues.Count > 3 ||
                criterion.Issues.Any(issue =>
                    issue is null ||
                    string.IsNullOrWhiteSpace(issue.OriginalText) ||
                    string.IsNullOrWhiteSpace(issue.Correction) ||
                    string.IsNullOrWhiteSpace(issue.Explanation) ||
                    string.IsNullOrWhiteSpace(issue.Category)))
            {
                throw new InvalidOperationException(
                    "Gemini trả về điểm hoặc nhận xét tiêu chí không hợp lệ.");
            }
        }

        var expectedQuestionIds = questionIds.ToHashSet();
        if (result.AnswerFeedback.Count != expectedQuestionIds.Count ||
            result.AnswerFeedback.Select(item => item.QuestionId)
                .Distinct()
                .Count() != expectedQuestionIds.Count ||
            !expectedQuestionIds.SetEquals(
                result.AnswerFeedback.Select(item => item.QuestionId)) ||
            result.AnswerFeedback.Any(item =>
                string.IsNullOrWhiteSpace(item.Feedback)))
        {
            throw new InvalidOperationException(
                "Gemini trả về nhận xét câu trả lời không đầy đủ.");
        }
    }

    private string ResolveStoredAudio(string relativePath)
    {
        var fullPath = Path.GetFullPath(
            Path.Combine(_audioStoragePath, relativePath.Replace('/', Path.DirectorySeparatorChar)));

        if (!fullPath.StartsWith(
                _audioStoragePath + Path.DirectorySeparatorChar,
                StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                "Đường dẫn file ghi âm không hợp lệ.");
        }

        return fullPath;
    }

    // File đã lưu luôn là WAV PCM 16 kHz, mono, 16-bit (xem SpeakingAudioValidator).
    private double GetAudioDuration(string? relativePath)
    {
        if (string.IsNullOrWhiteSpace(relativePath)) return 0;
        try
        {
            var file = new FileInfo(ResolveStoredAudio(relativePath));
            return file.Exists ? Math.Max(0, (file.Length - 44) / 32000d) : 0;
        }
        catch (Exception exception) when (
            exception is IOException or
            UnauthorizedAccessException or
            InvalidOperationException)
        {
            return 0;
        }
    }

    private void DeleteStoredAudio(string relativePath)
    {
        try
        {
            var fullPath = ResolveStoredAudio(relativePath);
            if (File.Exists(fullPath))
                File.Delete(fullPath);
        }
        catch (Exception exception) when (
            exception is IOException or
            UnauthorizedAccessException or
            InvalidOperationException)
        {
            _logger.LogWarning(
                exception,
                "Could not remove obsolete Speaking audio file.");
        }
    }
}
