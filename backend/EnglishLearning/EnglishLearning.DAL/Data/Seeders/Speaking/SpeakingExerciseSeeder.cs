using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class SpeakingExerciseSeeder
{
    // Thêm các đề mẫu còn thiếu (đối chiếu theo tên và loại), kể cả đề đã xóa mềm để không tạo lại.
    public static async Task SeedAsync(
        AppDbContext context,
        IReadOnlyDictionary<int, int> topicIds,
        CancellationToken cancellationToken = default)
    {
        var existing = (await context.SpeakingExercises.IgnoreQueryFilters()
                .Select(exercise => new { exercise.Title, exercise.SpeakingType })
                .ToListAsync(cancellationToken))
            .Select(exercise => (exercise.Title, exercise.SpeakingType))
            .ToHashSet();

        var now = DateTime.UtcNow;
        // Danh sách đề sắp xếp theo CreatedAt giảm dần, nên lùi thời gian để giữ đúng thứ tự bên dưới.
        context.SpeakingExercises.AddRange(Exercises
            .Where(seed => !existing.Contains((seed.Title, seed.SpeakingType)))
            .Select((seed, index) => new SpeakingExercise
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

    // Thời gian trả lời tính cho cả part: Part 1 và 3 là 5 phút, Part 2 là 4 phút.
    private static SeedQuestion Question(string text) => new(text, 0, 300);

    private static SeedQuestion CueCard(string text, string closing, params string[] cues) =>
        new(text, 60, 240, cues, closing);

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
        new(15, "Study, Work & Memory", "INTRODUCTION_INTERVIEW",
        [
            Question("What is your full name, and what would you like me to call you?"),
            Question("Do you work or are you a student?"),
            Question("What do you like most about your studies or your job?"),
            Question("Is there a teacher you still remember well? Why?"),
            Question("Did you enjoy maths when you were at school?"),
            Question("Do you find it easy to memorise things?"),
            Question("What do you usually do to help you remember information?")
        ]),
        new(14, "Home & Surroundings", "INTRODUCTION_INTERVIEW",
        [
            Question("Where is your hometown?"),
            Question("Do you live in a house or a flat at the moment?"),
            Question("Which room in your home do you like best?"),
            Question("Would you like to live in the countryside? Why or why not?"),
            Question("Are there many trees near the place where you live?"),
            Question("Do you often look at the sky?"),
            Question("Is it easy to see the stars where you live?")
        ]),
        new(19, "Weather, Holidays & Weekends", "INTRODUCTION_INTERVIEW",
        [
            Question("What is the weather usually like in your country?"),
            Question("Which season do you like best? Why?"),
            Question("What is the most important holiday in your country?"),
            Question("How do you usually spend your public holidays?"),
            Question("What do you normally do at weekends?"),
            Question("What do you like to do in your leisure time?"),
            Question("Would you like to have more free time? Why?")
        ]),
        new(19, "Getting Around & Punctuality", "INTRODUCTION_INTERVIEW",
        [
            Question("How do you usually travel to school or work?"),
            Question("Do you like travelling by train? Why or why not?"),
            Question("Do you often take taxis?"),
            Question("Is public transport good in your city?"),
            Question("Are you usually a punctual person?"),
            Question("Do you ever have to do things in a hurry?"),
            Question("What do you do to avoid being late?")
        ]),
        new(16, "Television, Film & Music", "INTRODUCTION_INTERVIEW",
        [
            Question("Do you often watch TV programmes?"),
            Question("What kind of TV programme did you enjoy as a child?"),
            Question("What type of films do you like?"),
            Question("Do you prefer watching films at home or at the cinema?"),
            Question("What kind of music do you listen to?"),
            Question("When do you usually listen to music?"),
            Question("Have you ever learned to play a musical instrument?")
        ]),
        new(16, "Art, History & Style", "INTRODUCTION_INTERVIEW",
        [
            Question("Do you like visiting museums or art galleries?"),
            Question("Did you enjoy learning history at school?"),
            Question("Do you like taking photographs?"),
            Question("What do you usually take photos of?"),
            Question("What is your favourite colour? Why?"),
            Question("What kind of clothes do you usually wear?"),
            Question("Is the colour important to you when you buy clothes?")
        ]),
        new(20, "Reading & Handwriting", "INTRODUCTION_INTERVIEW",
        [
            Question("Do you like reading? What do you read?"),
            Question("Did you read much when you were a child?"),
            Question("Do you prefer paper books or reading on a screen?"),
            Question("Do you often read newspapers?"),
            Question("How do people in your country usually get the news?"),
            Question("Do you often write by hand?"),
            Question("Do you think good handwriting is still important?")
        ]),
        new(17, "Messages & Social Networks", "INTRODUCTION_INTERVIEW",
        [
            Question("Do you prefer sending text messages or making phone calls?"),
            Question("Who do you text most often?"),
            Question("How often do you send emails?"),
            Question("Have you ever written a letter to someone?"),
            Question("Which social network do you use the most?"),
            Question("How much time do you spend on social media each day?"),
            Question("Is there anything you dislike about social networks?")
        ]),
        new(14, "Friends & Teamwork", "INTRODUCTION_INTERVIEW",
        [
            Question("Do you have a lot of friends or just a few close ones?"),
            Question("What do you usually do when you hang out with your friends?"),
            Question("Do you sometimes like being alone? Why?"),
            Question("Do you prefer working alone or in a team?"),
            Question("What are you good at when you work in a team?"),
            Question("Do you often help other people?"),
            Question("When was the last time someone helped you?")
        ]),
        new(18, "Sports, Food & Sleep", "INTRODUCTION_INTERVIEW",
        [
            Question("Do you play any sports?"),
            Question("Can you swim? How did you learn?"),
            Question("What fruit do you like most?"),
            Question("Did you eat a lot of fruit when you were a child?"),
            Question("What snacks do you usually eat?"),
            Question("How many hours do you usually sleep each night?"),
            Question("Do you ever take a nap during the day?")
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
        new(19, "A foreign country", "TOPIC",
        [
            CueCard(
                "Describe a foreign country you would like to go to.",
                "and explain why you would like to go there.",
                "which country it is",
                "how you know about it",
                "what you would do there")
        ]),
        new(14, "A gift you gave", "TOPIC",
        [
            CueCard(
                "Describe a gift that you recently gave to someone.",
                "and explain why you chose this gift.",
                "who you gave it to",
                "what the gift was",
                "why you gave it to this person")
        ]),
        new(16, "An interesting song", "TOPIC",
        [
            CueCard(
                "Describe a song that you find interesting.",
                "and explain why you find this song interesting.",
                "what the song is",
                "when you first heard it",
                "what it is about")
        ]),
        new(20, "A creative person", "TOPIC",
        [
            CueCard(
                "Describe a creative inventor or musician.",
                "and explain why you think this person is creative.",
                "who this person is",
                "how you know about them",
                "what they have created")
        ]),
        new(19, "An interesting animal", "TOPIC",
        [
            CueCard(
                "Describe an interesting animal.",
                "and explain why you think this animal is interesting.",
                "what the animal is",
                "where it lives",
                "when you first learned about it")
        ]),
        new(18, "A meal with friends", "TOPIC",
        [
            CueCard(
                "Describe a meal you had with your friends.",
                "and explain why you remember this meal.",
                "when and where you had it",
                "who you were with",
                "what you ate")
        ]),
        new(15, "A small business", "TOPIC",
        [
            CueCard(
                "Describe a small business that you would like to own if you had the chance.",
                "and explain why you would like to run this business.",
                "what kind of business it would be",
                "where you would open it",
                "what you would need to start it")
        ]),
        new(20, "Using your imagination", "TOPIC",
        [
            CueCard(
                "Describe a time when you needed to use your imagination.",
                "and explain how you felt about using your imagination.",
                "when it was",
                "what you needed to do",
                "how you used your imagination")
        ]),
        new(15, "Your perfect job", "TOPIC",
        [
            CueCard(
                "Describe what you think would be the perfect job for you.",
                "and explain why this job would be perfect for you.",
                "what the job is",
                "what you would do in this job",
                "what skills you would need")
        ]),
        new(16, "A magazine or newspaper", "TOPIC",
        [
            CueCard(
                "Describe a magazine or newspaper that you like to read.",
                "and explain why you like reading it.",
                "what it is",
                "how often you read it",
                "what kind of articles it has")
        ]),

        // Part 3
        new(17, "Technology in daily life", "TOPIC_DISCUSS",
        [
            Question("How has technology changed people's daily lives?"),
            Question("Do you think people rely too much on technology?"),
            Question("What are the advantages and disadvantages of using smartphones?")
        ]),
        new(19, "Travel & Tourism", "TOPIC_DISCUSS",
        [
            Question("Why do so many people like travelling to foreign countries?"),
            Question("How does tourism affect the local environment?"),
            Question("Do you think tourists should learn about local customs before they visit a place?"),
            Question("How might travelling change in the future?"),
            Question("Is it better to travel alone or with other people? Why?")
        ]),
        new(15, "Work & Business", "TOPIC_DISCUSS",
        [
            Question("What makes a job satisfying?"),
            Question("Why do some people prefer to start their own business?"),
            Question("What difficulties do small businesses face today?"),
            Question("Do you think young people should change jobs often?"),
            Question("How will technology change the jobs that people do?")
        ]),
        new(20, "Creativity & Imagination", "TOPIC_DISCUSS",
        [
            Question("Why is imagination important for children?"),
            Question("Can creativity be taught, or are people born with it?"),
            Question("What can schools do to encourage students to be more creative?"),
            Question("Which jobs require the most creativity?"),
            Question("Do you think artificial intelligence can be truly creative?")
        ])
    ];
}
