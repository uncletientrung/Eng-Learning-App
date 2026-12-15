using System.Text.Json;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public sealed class AdminRepository : IAdminRepository
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    private readonly AppDbContext _context;

    public AdminRepository(AppDbContext context)
    {
        _context = context;
    }

    public async Task<AdminDashboardDto> GetDashboardAsync(
        CancellationToken cancellationToken)
    {
        var now = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(now.AddHours(7)); // Ngày học được ghi theo giờ Việt Nam.
        var yesterday = today.AddDays(-1);
        var weekStart = today.AddDays(-6);
        var since = now.AddDays(-30);
        var users = _context.Users.AsNoTracking();

        var paidOrders = await _context.PaymentOrders
            .AsNoTracking()
            .Where(order => order.Status == PaymentOrder.PaidStatus && order.PaidAtUtc != null)
            .Select(order => new PaidPackageOrder(
                order.UserId,
                order.PlanCode,
                order.PlanName,
                order.DurationDays,
                order.PaidAtUtc!.Value))
            .ToListAsync(cancellationToken);

        var topLearners = await users
            .Select(user => new AdminTopLearnerDto
            {
                UserId = user.Id,
                Name = user.Name,
                AttemptCount =
                    _context.UserWritingAttempts.Count(attempt => attempt.UserId == user.Id) +
                    _context.UserSpeakingAttempts.Count(attempt => attempt.UserId == user.Id) +
                    _context.UserReadingAttempts.Count(attempt => attempt.UserId == user.Id) +
                    _context.UserListeningAttempts.Count(attempt => attempt.UserId == user.Id) +
                    _context.UserTranslationAttempts.Count(attempt => attempt.UserId == user.Id),
                ProgressCount =
                    _context.UserWordProgresses.Count(progress => progress.UserId == user.Id) +
                    _context.UserTranslationContentProgresses.Count(progress => progress.UserId == user.Id),
                // Bỏ lỡ từ hôm qua trở về trước thì chuỗi đã đứt, dù số cũ vẫn còn trong database.
                CurrentStreak = user.LastStudyDate >= yesterday ? user.CurrentStreak : 0
            })
            .OrderByDescending(learner => learner.AttemptCount)
            .ThenByDescending(learner => learner.ProgressCount)
            .ThenBy(learner => learner.UserId)
            .Take(3)
            .ToListAsync(cancellationToken);

        var writing = await _context.UserWritingAttempts
            .AsNoTracking()
            .Where(attempt => attempt.StartedAt >= since)
            .Select(attempt => attempt.OverallScore)
            .ToListAsync(cancellationToken);
        var speaking = await _context.UserSpeakingAttempts
            .AsNoTracking()
            .Where(attempt => attempt.StartedAt >= since)
            .Select(attempt => attempt.OverallScore)
            .ToListAsync(cancellationToken);
        var reading = await _context.UserReadingAttempts
            .AsNoTracking()
            .Where(attempt => attempt.StartedAt >= since)
            .Select(attempt => new { attempt.CorrectAnswersNum, attempt.TotalQuestions })
            .ToListAsync(cancellationToken);
        var listening = await _context.UserListeningAttempts
            .AsNoTracking()
            .Where(attempt => attempt.StartedAt >= since)
            .Select(attempt => new { attempt.CorrectAnswersNum, attempt.TotalQuestions })
            .ToListAsync(cancellationToken);

        return new AdminDashboardDto
        {
            TotalUsers = await users.CountAsync(cancellationToken),
            AdminUsers = await users.CountAsync(user => user.Role == "ADMIN", cancellationToken),
            PaidUsers = paidOrders
                .GroupBy(order => order.UserId)
                .Count(group => ActivePackages.From(group, now).Count > 0),
            ActiveUsersLast7Days = await users.CountAsync(
                user => user.LastStudyDate >= weekStart,
                cancellationToken),
            LongestStreak = await users
                .Where(user => user.LastStudyDate >= yesterday)
                .MaxAsync(user => (int?)user.CurrentStreak, cancellationToken) ?? 0,
            LatestStudyDate = await users.MaxAsync(user => user.LastStudyDate, cancellationToken),
            TopLearners = topLearners,
            Skills =
            [
                new("LISTENING", listening.Count, IeltsBand.Average(listening
                    .Where(attempt => attempt.TotalQuestions > 0)
                    .Select(attempt => IeltsBand.FromCorrectAnswers(attempt.CorrectAnswersNum, attempt.TotalQuestions)))),
                new("SPEAKING", speaking.Count, IeltsBand.Average(speaking.OfType<decimal>())),
                new("READING", reading.Count, IeltsBand.Average(reading
                    .Where(attempt => attempt.TotalQuestions > 0)
                    .Select(attempt => IeltsBand.FromCorrectAnswers(attempt.CorrectAnswersNum, attempt.TotalQuestions)))),
                new("WRITING", writing.Count, IeltsBand.Average(writing.OfType<decimal>()))
            ]
        };
    }

    public async Task<AdminPageDto<AdminWritingExerciseDto>> GetWritingExercisesAsync(
        AdminWritingExerciseQueryDto query,
        CancellationToken cancellationToken)
    {
        var exercises = _context.WritingExercises.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim();
            exercises = exercises.Where(exercise =>
                exercise.Title.Contains(search) ||
                exercise.Topic.Name.Contains(search));
        }

        if (query.TopicId.HasValue)
            exercises = exercises.Where(exercise => exercise.TopicId == query.TopicId.Value);

        if (!string.IsNullOrWhiteSpace(query.Status))
            exercises = exercises.Where(exercise => exercise.Status == query.Status);

        var totalCount = await exercises.CountAsync(cancellationToken);
        var exercisesView = exercises
            .Select(exercise => new AdminWritingExerciseDto
            {
                Id = exercise.Id,
                TopicId = exercise.TopicId,
                TopicName = exercise.Topic.Name,
                Title = exercise.Title,
                ImageUrl = exercise.ImageUrl,
                WritingType = exercise.WritingType,
                QuestionText = exercise.QuestionText,
                Instruction = exercise.Instruction,
                ReferenceAnswer = exercise.ReferenceAnswer,
                Status = exercise.Status,
                CreatedAt = exercise.CreatedAt,
                UpdatedAt = exercise.UpdatedAt,
                SubmissionCount = _context.UserWritingAttempts.Count(
                    attempt => attempt.ExerciseId == exercise.Id &&
                        attempt.Status == "SUBMITTED")
            });
        var ordered = query.SortBy?.ToLowerInvariant() switch
        {
            "id" => exercisesView.AdminOrderBy(item => item.Id, query.SortDirection),
            "title" => exercisesView.AdminOrderBy(item => item.Title, query.SortDirection),
            "writingtype" => exercisesView.AdminOrderBy(item => item.WritingType, query.SortDirection),
            "createdat" => exercisesView.AdminOrderBy(item => item.CreatedAt, query.SortDirection),
            _ => exercisesView.OrderByDescending(item => item.CreatedAt)
        };
        var items = await ordered
            .ThenByDescending(item => item.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        return new AdminPageDto<AdminWritingExerciseDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public Task<AdminWritingExerciseDto?> GetWritingExerciseAsync(
        int id,
        CancellationToken cancellationToken)
    {
        return _context.WritingExercises
            .AsNoTracking()
            .Where(exercise => exercise.Id == id)
            .Select(exercise => new AdminWritingExerciseDto
            {
                Id = exercise.Id,
                TopicId = exercise.TopicId,
                TopicName = exercise.Topic.Name,
                Title = exercise.Title,
                ImageUrl = exercise.ImageUrl,
                WritingType = exercise.WritingType,
                QuestionText = exercise.QuestionText,
                Instruction = exercise.Instruction,
                ReferenceAnswer = exercise.ReferenceAnswer,
                Status = exercise.Status,
                CreatedAt = exercise.CreatedAt,
                UpdatedAt = exercise.UpdatedAt,
                SubmissionCount = _context.UserWritingAttempts.Count(
                    attempt => attempt.ExerciseId == exercise.Id &&
                        attempt.Status == "SUBMITTED")
            })
            .SingleOrDefaultAsync(cancellationToken);
    }

    public Task<bool> TopicIsWritingAsync(
        int topicId,
        CancellationToken cancellationToken)
    {
        return _context.Topics.AnyAsync(
            topic => topic.Id == topicId && topic.IsActive && topic.ModuleType == "WRITING",
            cancellationToken);
    }

    public async Task AddWritingExerciseAsync(
        WritingExercise exercise,
        CancellationToken cancellationToken)
    {
        await _context.WritingExercises.AddAsync(exercise, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task<bool> UpdateWritingExerciseAsync(
        int id,
        WritingExercise updatedExercise,
        CancellationToken cancellationToken)
    {
        var exercise = await _context.WritingExercises
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (exercise is null)
            return false;

        exercise.TopicId = updatedExercise.TopicId;
        exercise.Title = updatedExercise.Title;
        exercise.ImageUrl = updatedExercise.ImageUrl;
        exercise.WritingType = updatedExercise.WritingType;
        exercise.QuestionText = updatedExercise.QuestionText;
        exercise.Instruction = updatedExercise.Instruction;
        exercise.ReferenceAnswer = updatedExercise.ReferenceAnswer;
        exercise.Status = updatedExercise.Status;
        exercise.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> SetWritingExerciseStatusAsync(
        int id,
        string status,
        CancellationToken cancellationToken)
    {
        var exercise = await _context.WritingExercises
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (exercise is null)
            return false;

        exercise.Status = status;
        exercise.UpdatedAt = DateTime.UtcNow;
        // Explicitly retain created_at instead of triggering its ON UPDATE default.
        _context.Entry(exercise).Property(item => item.CreatedAt).IsModified = true;
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<ExerciseDeleteResult> DeleteWritingExerciseAsync(
        int id,
        CancellationToken cancellationToken)
    {
        var exercise = await _context.WritingExercises
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (exercise is null)
            return new ExerciseDeleteResult(false, false);

        var hasSubmissions = await _context.UserWritingAttempts.AnyAsync(
            attempt => attempt.ExerciseId == id,
            cancellationToken);
        if (hasSubmissions)
            return new ExerciseDeleteResult(true, true);

        _context.WritingExercises.Remove(exercise);
        await _context.SaveChangesAsync(cancellationToken);
        return new ExerciseDeleteResult(true, false);
    }

    public async Task<AdminPageDto<AdminWritingSubmissionDto>> GetWritingSubmissionsAsync(
        AdminWritingSubmissionQueryDto query,
        CancellationToken cancellationToken)
    {
        var submissions = _context.UserWritingAttempts
            .AsNoTracking()
            .Where(attempt =>
                attempt.Status == "IN_PROGRESS" ||
                attempt.Status == "SUBMITTED");
        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var search = query.Search.Trim();
            submissions = submissions.Where(attempt =>
                attempt.User.Name.Contains(search) ||
                attempt.User.Username.Contains(search) ||
                attempt.User.Email.Contains(search) ||
                attempt.Exercise.Title.Contains(search));
        }

        if (query.Status == "PENDING")
            submissions = submissions.Where(attempt => attempt.Status == "IN_PROGRESS");
        else if (query.Status == "COMPLETED")
            submissions = submissions.Where(attempt => attempt.Status == "SUBMITTED");

        if (query.ExerciseId.HasValue)
            submissions = submissions.Where(attempt =>
                attempt.ExerciseId == query.ExerciseId.Value);
        if (query.UserId.HasValue)
            submissions = submissions.Where(attempt =>
                attempt.UserId == query.UserId.Value);
        if (query.TopicId.HasValue)
            submissions = submissions.Where(attempt =>
                attempt.Exercise.TopicId == query.TopicId.Value);
        if (!string.IsNullOrWhiteSpace(query.WritingTask))
        {
            var writingTypes = await _context.WritingExercises
                .Select(exercise => exercise.WritingType)
                .Distinct()
                .ToListAsync(cancellationToken);
            var matchingTypes = writingTypes
                .Where(type => WritingTaskClassifier.HasType(type) &&
                    WritingTaskClassifier.GetTask(type, null) == query.WritingTask)
                .ToArray();
            var fallbackTypes = writingTypes
                .Where(type => type != null && !WritingTaskClassifier.HasType(type))
                .ToArray();
            var topics = await _context.Topics
                .Select(topic => new { topic.Id, topic.Name })
                .ToListAsync(cancellationToken);
            var matchingTopicIds = topics
                .Where(topic => WritingTaskClassifier.GetTask(null, topic.Name) == query.WritingTask)
                .Select(topic => topic.Id)
                .ToArray();
            submissions = submissions.Where(attempt =>
                matchingTypes.Contains(attempt.Exercise.WritingType) ||
                ((attempt.Exercise.WritingType == null || fallbackTypes.Contains(attempt.Exercise.WritingType)) &&
                    matchingTopicIds.Contains(attempt.Exercise.TopicId)));
        }

        if (query.MinimumScore.HasValue)
            submissions = submissions.Where(attempt => attempt.OverallScore >= query.MinimumScore.Value);
        if (query.MaximumScore.HasValue)
            submissions = submissions.Where(attempt => attempt.OverallScore <= query.MaximumScore.Value);
        if (query.From.HasValue)
            submissions = submissions.Where(attempt =>
                (attempt.CompletedAt ?? attempt.StartedAt) >= query.From.Value);
        if (query.To.HasValue)
            submissions = submissions.Where(attempt =>
                (attempt.CompletedAt ?? attempt.StartedAt) < query.To.Value.Date.AddDays(1));

        var totalCount = await submissions.CountAsync(cancellationToken);
        var submissionsView = submissions
            .Select(attempt => new AdminWritingSubmissionDto
            {
                AttemptId = attempt.Id,
                UserId = attempt.UserId,
                FullName = attempt.User.Name,
                Username = attempt.User.Username,
                Email = attempt.User.Email,
                ExerciseId = attempt.ExerciseId,
                ExerciseTitle = attempt.Exercise.Title,
                TopicName = attempt.Exercise.Topic.Name,
                WritingType = attempt.Exercise.WritingType,
                OverallScore = attempt.OverallScore,
                Status = attempt.Status == "IN_PROGRESS" ? "PENDING" : "COMPLETED",
                StartedAt = attempt.StartedAt,
                CompletedAt = attempt.CompletedAt
            });
        var ordered = query.SortBy?.ToLowerInvariant() switch
        {
            "username" => submissionsView.AdminOrderBy(item => item.FullName, query.SortDirection),
            "exercisetitle" => submissionsView.AdminOrderBy(item => item.ExerciseTitle, query.SortDirection),
            _ => submissionsView.OrderByDescending(item => item.CompletedAt ?? item.StartedAt)
        };
        var items = await ordered
            .ThenByDescending(item => item.AttemptId)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .ToListAsync(cancellationToken);

        return new AdminPageDto<AdminWritingSubmissionDto>
        {
            Items = items,
            Page = query.Page,
            PageSize = query.PageSize,
            TotalCount = totalCount
        };
    }

    public async Task<AdminWritingSubmissionDetailDto?> GetWritingSubmissionAsync(
        int attemptId,
        CancellationToken cancellationToken)
    {
        var attempt = await _context.UserWritingAttempts
            .AsNoTracking()
            .Include(item => item.User)
            .Include(item => item.Exercise)
                .ThenInclude(exercise => exercise.Topic)
            .Include(item => item.CriterionScores)
            .SingleOrDefaultAsync(
                item => item.Id == attemptId &&
                    (item.Status == "IN_PROGRESS" || item.Status == "SUBMITTED"),
                cancellationToken);
        if (attempt is null)
            return null;

        return new AdminWritingSubmissionDetailDto
        {
            AttemptId = attempt.Id,
            UserId = attempt.UserId,
            FullName = attempt.User.Name,
            Username = attempt.User.Username,
            Email = attempt.User.Email,
            ExerciseId = attempt.ExerciseId,
            ExerciseTitle = attempt.Exercise.Title,
            TopicName = attempt.Exercise.Topic.Name,
            WritingType = attempt.Exercise.WritingType,
            OverallScore = attempt.OverallScore,
            Status = attempt.Status == "IN_PROGRESS" ? "PENDING" : "COMPLETED",
            StartedAt = attempt.StartedAt,
            CompletedAt = attempt.CompletedAt,
            QuestionText = attempt.Exercise.QuestionText,
            Instruction = attempt.Exercise.Instruction,
            ImageUrl = attempt.Exercise.ImageUrl,
            UserResponse = attempt.UserResponse,
            Criteria = attempt.CriterionScores
                .OrderBy(score => score.CriterionCode)
                .Select(score => new AdminWritingCriterionDto
                {
                    CriterionCode = score.CriterionCode,
                    Score = score.Score,
                    Feedback = score.Feedback,
                    Strengths = score.Strengths,
                    Weaknesses = score.Weaknesses,
                    Suggestions = score.Suggestions,
                    Issues = JsonSerializer.Deserialize<List<AdminWritingIssueDto>>(
                        score.Issues,
                        JsonOptions) ?? []
                })
                .ToList()
        };
    }

    public async Task<bool> UpdateWritingSubmissionAsync(
        int attemptId,
        decimal overallScore,
        List<AdminWritingCriterionUpdateDto> criteria,
        CancellationToken cancellationToken)
    {
        var attempt = await _context.UserWritingAttempts
            .Include(item => item.CriterionScores)
            .SingleOrDefaultAsync(
                item => item.Id == attemptId &&
                    item.Status == "SUBMITTED",
                cancellationToken);
        if (attempt is null)
            return false;

        attempt.OverallScore = overallScore;
        var existingScores = attempt.CriterionScores
            .ToDictionary(score => score.CriterionCode, StringComparer.Ordinal);

        foreach (var criterion in criteria)
        {
            if (!existingScores.TryGetValue(criterion.CriterionCode, out var score))
            {
                score = new UserWritingCriterionScore
                {
                    AttemptId = attempt.Id,
                    CriterionCode = criterion.CriterionCode,
                    Issues = "[]"
                };
                attempt.CriterionScores.Add(score);
            }

            score.Score = criterion.Score;
            score.Feedback = criterion.Feedback;
            score.Strengths = criterion.Strengths;
            score.Weaknesses = criterion.Weaknesses;
            score.Suggestions = criterion.Suggestions;
        }

        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteWritingSubmissionAsync(
        int attemptId,
        CancellationToken cancellationToken)
    {
        var attempt = await _context.UserWritingAttempts
            .SingleOrDefaultAsync(item => item.Id == attemptId, cancellationToken);
        if (attempt is null)
            return false;

        _context.UserWritingAttempts.Remove(attempt);
        await _context.SaveChangesAsync(cancellationToken);
        return true;
    }
}
