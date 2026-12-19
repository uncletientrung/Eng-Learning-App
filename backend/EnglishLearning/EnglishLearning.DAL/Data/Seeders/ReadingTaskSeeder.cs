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
                        // The downloaded API responses contain prompts and choice text, but no answer keys.
                        // Preserve the choices without marking any as correct.
                        ReadingQuestionOptions = question.Options.Select(option => new ReadingQuestionOption
                        {
                            OptionKey = option.Key,
                            OptionText = option.Text,
                            IsCorrect = option.IsCorrect
                        }).ToList(),
                        FillinBlanksAnswers = question.BlankAnswer is null
                            ? new List<ReadingFillBlankAnswer>()
                            : new List<ReadingFillBlankAnswer>
                            {
                                new() { BlankNumber = 1, CorrectAnswer = question.BlankAnswer }
                            }
                    }).ToList()
                };

                context.ReadingExercises.Add(exercise);
                await context.SaveChangesAsync(cancellationToken);
                existingPassages.Add(exercise.Title, exercise);
            }
        }

        await context.SaveChangesAsync(cancellationToken);
    }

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
