using System.Reflection;
using System.Text.Json;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class WritingTaskSeeder
{
    private const string ResourceName = "EnglishLearning.DAL.Data.Seeders.WritingTaskSeed.json";

    public static async Task SeedAsync(
        AppDbContext context,
        IReadOnlyDictionary<int, int> topicIds,
        CancellationToken cancellationToken = default)
    {
        await using var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(ResourceName)
            ?? throw new InvalidOperationException($"Embedded writing task seed resource '{ResourceName}' was not found.");
        var seeds = await JsonSerializer.DeserializeAsync<List<SeedWritingTask>>(
            stream,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true },
            cancellationToken)
            ?? throw new InvalidOperationException("The embedded writing task seed resource is empty or invalid.");

        var existingTitles = (await context.WritingExercises
                .IgnoreQueryFilters()
                .Select(exercise => exercise.Title)
                .ToListAsync(cancellationToken))
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var now = DateTime.UtcNow;
        var additions = new List<WritingExercise>();

        for (var index = 0; index < seeds.Count; index++)
        {
            var seed = seeds[index];
            if (!topicIds.TryGetValue(seed.TopicId, out var topicId) || !existingTitles.Add(seed.Title))
                continue;

            additions.Add(new WritingExercise
            {
                TopicId = topicId,
                Title = seed.Title,
                WritingType = seed.WritingType,
                QuestionText = seed.QuestionText,
                ImageUrl = string.IsNullOrWhiteSpace(seed.ImageUrl) ? null : seed.ImageUrl,
                Instruction = string.IsNullOrWhiteSpace(seed.Instruction) ? null : seed.Instruction,
                Status = "PUBLISHED",
                CreatedAt = now.AddMinutes(-index)
            });
        }

        if (additions.Count == 0)
            return;

        context.WritingExercises.AddRange(additions);

        await context.SaveChangesAsync(cancellationToken);
    }

    private sealed class SeedWritingTask
    {
        public int TopicId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string WritingType { get; set; } = string.Empty;
        public string QuestionText { get; set; } = string.Empty;
        public string? ImageUrl { get; set; }
        public string? Instruction { get; set; }
    }
}
