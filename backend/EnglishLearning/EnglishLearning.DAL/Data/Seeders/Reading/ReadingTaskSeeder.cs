using System.Reflection;
using System.Text.Json;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class ReadingTaskSeeder
{
    private const string ResourceName = "EnglishLearning.DAL.Data.Seeders.ReadingTaskSeed.json";

    public static async Task SeedAsync(
        AppDbContext context,
        CancellationToken cancellationToken = default)
    {
        await using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException($"Embedded reading task seed resource '{ResourceName}' was not found.");
        var seeds = await JsonSerializer.DeserializeAsync<List<SeedTest>>(
            stream,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true },
            cancellationToken)
            ?? throw new InvalidOperationException("The embedded reading task seed resource is empty or invalid.");

        var topicIdsByName = (await context.Topics
                .Select(topic => new { topic.Id, topic.Name })
                .ToListAsync(cancellationToken))
            .GroupBy(topic => Normalize(topic.Name))
            .ToDictionary(group => group.Key, group => group.First().Id);
        var now = DateTime.UtcNow;
        for (var testIndex = 0; testIndex < seeds.Count; testIndex++)
        {
            var seed = seeds[testIndex];
            // Tính cả đề và passage đã xóa, để mục admin đã xóa không bị tạo lại khi khởi động.
            var test = await context.ReadingTests
                .IgnoreQueryFilters()
                .Where(existing => existing.Title == seed.Title)
                .OrderBy(existing => existing.DeletedAt != null)
                .ThenBy(existing => existing.Id)
                .FirstOrDefaultAsync(cancellationToken);
            if (test?.DeletedAt is not null) continue;
            if (test is null)
            {
                test = new ReadingTest
                {
                    Title = seed.Title,
                    ImageUrl = seed.ImageUrl,
                    Level = seed.Level,
                    CreatedAt = now.AddMinutes(-testIndex)
                };
                context.ReadingTests.Add(test);
                await context.SaveChangesAsync(cancellationToken);
            }
            else if (string.IsNullOrEmpty(test.ImageUrl) && !string.IsNullOrEmpty(seed.ImageUrl))
            {
                test.ImageUrl = seed.ImageUrl;
                // Giữ nguyên created_at (cột tự đổi khi UPDATE) để không xáo thứ tự đề.
                context.Entry(test).Property(item => item.CreatedAt).IsModified = true;
            }

            var existingPassages = (await context.ReadingExercises
                    .IgnoreQueryFilters()
                    .Where(exercise => exercise.ReadingTestId == test.Id)
                    .ToListAsync(cancellationToken))
                .GroupBy(exercise => exercise.Title, StringComparer.OrdinalIgnoreCase)
                .ToDictionary(group => group.Key, group => group.First(), StringComparer.OrdinalIgnoreCase);

            for (var exerciseIndex = 0; exerciseIndex < seed.Exercises.Count; exerciseIndex++)
            {
                var exerciseSeed = seed.Exercises[exerciseIndex];
                int? topicId = topicIdsByName.TryGetValue(Normalize(exerciseSeed.TopicName), out var mappedTopicId)
                    ? mappedTopicId
                    : null;
                if (existingPassages.TryGetValue(exerciseSeed.Title, out var existingPassage))
                {
                    if (existingPassage.TopicId is null && topicId.HasValue)
                        existingPassage.TopicId = topicId;
                    if (existingPassage.DeletedAt is null)
                        await FillMissingAnswersAsync(context, existingPassage.Id, exerciseSeed.Questions, now, cancellationToken);
                    continue;
                }

                var exercise = new ReadingExercise
                {
                    ReadingTestId = test.Id,
                    TopicId = topicId,
                    Title = exerciseSeed.Title,
                    Content = exerciseSeed.Content,
                    ImageUrl = seed.ImageUrl ?? string.Empty,
                    Passage = exerciseSeed.Passage,
                    CreatedAt = now.AddMinutes(-testIndex).AddSeconds(-exerciseIndex),
                    ReadingQuestions = exerciseSeed.Questions.Select(question => new ReadingQuestion
                    {
                        QuestionNumber = (byte)question.Number,
                        QuestionType = question.Type,
                        QuestionText = question.Text,
                        Explanation = question.Explanation ?? string.Empty,
                        ReadingQuestionOptions = ToOptions(question),
                        FillinBlanksAnswers = ToBlankAnswers(question)
                    }).ToList()
                };

                context.ReadingExercises.Add(exercise);
                await context.SaveChangesAsync(cancellationToken);
                existingPassages.Add(exercise.Title, exercise);
            }
        }

        await context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>
    /// Cập nhật câu đã nạp từ bản cũ chưa có đáp án theo dữ liệu mới. Câu đã có đáp án
    /// (kể cả do admin nhập) được giữ nguyên.
    /// </summary>
    private static async Task FillMissingAnswersAsync(
        AppDbContext context, int exerciseId, List<SeedQuestion> seeds, DateTime now, CancellationToken cancellationToken)
    {
        var answered = seeds.Where(HasAnswer).ToDictionary(seed => seed.Number);
        if (answered.Count == 0) return;

        var questions = await context.ReadingQuestions
            .Include(question => question.ReadingQuestionOptions)
            .Where(question => question.ExerciseId == exerciseId
                && !question.ReadingQuestionOptions.Any(option => option.IsCorrect)
                && !question.FillinBlanksAnswers!.Any())
            .ToListAsync(cancellationToken);
        foreach (var question in questions)
        {
            if (answered.TryGetValue(question.QuestionNumber, out var seed))
            {
                question.QuestionType = seed.Type;
                question.QuestionText = seed.Text;
                context.ReadingQuestionOptions.RemoveRange(question.ReadingQuestionOptions);
                question.ReadingQuestionOptions = ToOptions(seed);
                question.FillinBlanksAnswers = ToBlankAnswers(seed);
            }
            // Số câu này đã thuộc câu "chọn TWO" đứng ngay trước.
            else if (answered.Values.Any(item => question.QuestionNumber > item.Number
                && question.QuestionNumber < item.Number + item.Options.Count(option => option.IsCorrect)))
            {
                question.DeletedAt = now;
            }
        }
    }

    private static bool HasAnswer(SeedQuestion question) =>
        question.BlankAnswer is not null || question.Options.Any(option => option.IsCorrect);

    private static List<ReadingQuestionOption> ToOptions(SeedQuestion question) =>
        question.Options.Select(option => new ReadingQuestionOption
        {
            OptionKey = option.Key,
            OptionText = option.Text,
            IsCorrect = option.IsCorrect
        }).ToList();

    private static List<ReadingFillBlankAnswer> ToBlankAnswers(SeedQuestion question) =>
        question.BlankAnswer is null ? [] : [new() { BlankNumber = 1, CorrectAnswer = question.BlankAnswer }];

    private static string Normalize(string value) => value.Trim().ToUpperInvariant();

    private sealed class SeedTest
    {
        public string Title { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public string Level { get; set; } = "HARD";
        public List<SeedExercise> Exercises { get; set; } = [];
    }

    private sealed class SeedExercise
    {
        public string Title { get; set; } = string.Empty;
        public string TopicName { get; set; } = string.Empty;
        public string Passage { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public List<SeedQuestion> Questions { get; set; } = [];
    }

    private sealed class SeedQuestion
    {
        public int Number { get; set; }
        public string Type { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
        public string? Explanation { get; set; }
        public List<SeedOption> Options { get; set; } = [];
        public string? BlankAnswer { get; set; }
    }

    private sealed class SeedOption
    {
        public string Key { get; set; } = string.Empty;
        public string Text { get; set; } = string.Empty;
        public bool IsCorrect { get; set; }
    }
}
