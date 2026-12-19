using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class SpeakingExerciseSeeder
{
    // Chỉ thêm đề mẫu khi bảng đang trống, kể cả trên database đã có user.
    public static async Task SeedAsync(
        AppDbContext context,
        IReadOnlyDictionary<int, int> topicIds,
        CancellationToken cancellationToken = default)
    {
        if (await context.SpeakingExercises.IgnoreQueryFilters().AnyAsync(cancellationToken))
            return;

        var now = DateTime.UtcNow;
        // Danh sách đề sắp xếp theo CreatedAt giảm dần, nên lùi thời gian để giữ đúng thứ tự bên dưới.
        context.SpeakingExercises.AddRange(Exercises.Select((seed, index) => new SpeakingExercise
        {
            TopicId = topicIds[seed.TopicId],
            Title = seed.Title,
            SpeakingType = seed.SpeakingType,
            CreatedAt = now.AddMinutes(-index),
            IsActive = true,
            Questions = seed.Questions.Select((question, questionIndex) => new SpeakingQuestion
            {
                QuestionNumber = (byte)(questionIndex + 1),
                QuestionText = question.Text,
                Cues = question.Cues?.ToList(),
                Closing = question.Closing,
                PreparationTime = question.PreparationTime,
                ResponseTime = question.ResponseTime
            }).ToList()
        }));

        await context.SaveChangesAsync(cancellationToken);
    }

    // TopicId là SourceId trong TopicSeeder, không phải khóa chính trong database.
    private sealed record SeedExercise(
        int TopicId, string Title, string SpeakingType, SeedQuestion[] Questions);

    private sealed record SeedQuestion(
        string Text, int PreparationTime, int ResponseTime,
        string[]? Cues = null, string? Closing = null);

    private static SeedQuestion Question(string text) => new(text, 0, 300);

    private static SeedQuestion CueCard(string text, string closing, params string[] cues) =>
        new(text, 60, 120, cues, closing);

    private static readonly SeedExercise[] Exercises =
    [
        // Part 1
        new(14, "Hometown", "INTRODUCTION_INTERVIEW",
        [
            Question("Let's talk about your hometown. Where is your hometown?"),
            Question("What do you like most about your hometown?"),
            Question("Has your hometown changed much in recent years?"),
            Question("Would you say your hometown is a good place for young people to live?"),
            Question("Do you think you will live in your hometown in the future?")
        ]),
        new(15, "Work or Study", "INTRODUCTION_INTERVIEW",
        [
            Question("Do you work or are you a student?"),
            Question("Why did you choose that job or subject?"),
            Question("What do you enjoy most about your work or studies?"),
            Question("Do you prefer to work or study in the morning or in the evening?"),
            Question("What would you like to do in the future?")
        ]),
        new(17, "Technology", "INTRODUCTION_INTERVIEW",
        [
            Question("What electronic devices do you use every day?"),
            Question("What do you usually use your phone for?"),
            Question("Did you use computers much when you were a child?"),
            Question("Do you find it easy to learn how to use new technology?"),
            Question("Is there any piece of technology you would like to buy in the future?")
        ]),

        // Part 2
        new(14, "Family member", "TOPIC",
        [
            CueCard(
                "Describe a family member you are closest to.",
                "and explain why you feel especially close to this person.",
                "who this person is",
                "what they are like",
                "what you usually do together",
                "how long you have been close")
        ]),
        new(14, "Your hometown", "TOPIC",
        [
            CueCard(
                "Describe an interesting place in your hometown.",
                "and explain why you find this place interesting.",
                "where it is",
                "what it looks like",
                "what people can do there",
                "how often you go there")
        ]),

        // Part 3
        new(17, "Technology in daily life", "TOPIC_DISCUSS",
        [
            Question("How has technology changed people's daily lives?"),
            Question("Do you think people rely too much on technology?"),
            Question("What are the advantages and disadvantages of using smartphones?")
        ]),
        new(15, "Education", "TOPIC_DISCUSS",
        [
            Question("What qualities do you think make a good teacher?"),
            Question("Should schools focus more on practical skills than on academic knowledge?"),
            Question("How has the internet changed the way people learn?"),
            Question("Do you think online classes will ever replace traditional classrooms?")
        ])
    ];
}
