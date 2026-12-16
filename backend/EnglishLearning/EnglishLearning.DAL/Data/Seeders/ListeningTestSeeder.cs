using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class ListeningTestSeeder
{
    private const string TestTitle = "Cambridge 20 - Listening Test 2";
    private const string TestLevel = "MEDIUM";

    private sealed record NoteQuestion(
        int Number,
        string Type,
        string QuestionText,
        string CorrectAnswer,
        string Explanation);

    private sealed record ChoiceQuestion(
        int Number,
        string QuestionText,
        string CorrectAnswer,
        string Explanation,
        (string Key, string Text)[] Options);

    private sealed record ExerciseSeed(
        string Title,
        string Passage,
        string Transcript,
        NoteQuestion[] NoteQuestions,
        ChoiceQuestion[] ChoiceQuestions);

    private static readonly ExerciseSeed[] Exercises =
    [
        // ==================== PART 1 (Q1–Q10) ====================
        new ExerciseSeed(
            Title: "Support for carers",
            Passage: "1",
            Transcript:
                "[Paraphrased transcript summary]\n" +
                "WOMAN: She has left her job to care for her mother and misses her colleagues. Her mother is cheerful but requires considerable help.\n" +
                "MAN: Council assistance may free up time for other duties and give carers a break. A needs assessment will consider how much time is spent caring, and daily responsibilities such as dressing.\n" +
                "WOMAN: She also helps her mother shower. [The supplied transcript omits the exchange relevant to question 4.]\n" +
                "WOMAN: Her mother's memory is deteriorating, so she may forget meals and lose track of the date.\n" +
                "MAN: The council can advise on lifting and preventing falls. Financial assistance may cover taxi journeys to appointments, or fuel and insurance when the carer drives. Domestic help and advice about managing stress may also be available.\n" +
                "WOMAN: She feels better after the conversation and plans to contact the council.",
            NoteQuestions:
            [
                new(1, "Note-Completion",
                    "## Support for people looking after older relatives at home\n" +
                    "## Benefits of council assistance\n" +
                    "- Extra time for other duties\n" +
                    "- A chance to have a [1]",
                    "break",
                    "The man explains that council assistance allows carers time away from their responsibilities, including an opportunity for a break."),
                new(2, "Note-Completion",
                    "## Assessing the mother's care requirements\n- The amount of [1] needed for care",
                    "time",
                    "The assessment considers the amount of time the woman devotes to looking after her mother each day."),
                new(3, "Note-Completion",
                    "## Everyday duties\n- Getting dressed, assisting with a [1]",
                    "shower",
                    "The woman describes helping her mother get into the shower each morning."),
                new(4, "Note-Completion",
                    "- Shopping, preparing food and handling [1]",
                    "money",
                    "Answer key: money. The supplied transcript skips the relevant exchange between the discussion of showering and the woman saying a task has become difficult. No direct supporting line is available."),
                new(5, "Note-Completion",
                    "## Particularly challenging issues\n- Reduced [1]",
                    "memory",
                    "The woman reports problems with her mother’s memory, illustrated by forgetting meals and losing track of the day."),
                new(6, "Note-Completion",
                    "- [1] her",
                    "lifting",
                    "The man asks about physically demanding tasks such as lifting her mother; she worries about injuring her back."),
                new(7, "Note-Completion",
                    "- Avoiding a [1]",
                    "fall",
                    "The man explains that the council can offer advice to reduce the risk of her mother having a fall."),
                new(8, "Note-Completion",
                    "## Possible practical help\n- Travel expenses, such as a [1]",
                    "taxi",
                    "The man gives a taxi ride to a medical appointment as an example of an eligible travel expense."),
                new(9, "Note-Completion",
                    "- Motoring expenses, including petrol and [1]",
                    "insurance",
                    "When the woman asks about petrol costs, the man confirms that insurance expenses may also be claimed."),
                new(10, "Note-Completion",
                    "- Assistance with domestic chores\n- Assistance in lowering [1]",
                    "stress",
                    "The man notices the woman is under stress and recommends asking the council for advice about reducing it."),
            ],
            ChoiceQuestions: []),

        // ==================== PART 2 (Q11–Q14) ====================
        new ExerciseSeed(
            Title: "Council volunteers",
            Passage: "2",
            Transcript:
                "[Paraphrased transcript summary]\n" +
                "Steve Wainwright introduces Elmley's volunteer programme. Volunteers welcome visitors, provide directions and recommendations, guide concert audiences to their seats, and encourage local clubs to cooperate. They collect reactions to events for the town magazine, entertain retired residents after an annual lunch, and publicise the council website.\n" +
                "The book festival runs for three days and the music festival for a week. The two-day science festival requires the most volunteers because it uses numerous venues. Interest in an event is helpful and schedules may change because of weather, but the essential skill is dealing effectively with people, including difficult attendees. Training begins on 2 September; regular duties start on 9 September, with individual feedback meetings in the week of 23 September. The forthcoming thank-you outing is a canal journey to Dewhurst and back on 28 September; previous events included a party and a barbecue.",
            NoteQuestions: [],
            ChoiceQuestions:
            [
                new(11,
                    "At which festival are the most volunteer helpers needed?",
                    "B",
                    "B — Science. Although the music festival lasts longer, the science festival requires even more helpers across its venues.",
                    [("A", "Music"), ("B", "Science"), ("C", "Books")]),
                new(12,
                    "Which quality matters most when selecting festival helpers?",
                    "A",
                    "A — Interpersonal skills. Interest and flexibility are useful, but the speaker identifies getting along with others and handling difficult people as essential.",
                    [("A", "Ability to deal with other people"), ("B", "Enthusiasm for the particular festival"), ("C", "Willingness to adapt")]),
                new(13,
                    "Which date marks the beginning of the first working week for newly recruited helpers?",
                    "B",
                    "B — 9 September. Training starts on 2 September; duties begin the following week. The week of 23 September is for feedback meetings.",
                    [("A", "September 2"), ("B", "September 9"), ("C", "September 23")]),
                new(14,
                    "Which yearly social activity for volunteers is coming up next?",
                    "A",
                    "A — Boat trip. The next event is a canal outing to Dewhurst and back. The party and barbecue took place in previous years.",
                    [("A", "An outing on a boat"), ("B", "An outdoor barbecue"), ("C", "A celebration party")]),
            ]),

        // ==================== PART 3 (Q15–Q19) ====================
        new ExerciseSeed(
            Title: "Human geography and cities",
            Passage: "3",
            Transcript:
                "[Paraphrased transcript summary]\n" +
                "ROSIE and COLIN discuss possible geography assignment topics. Population data should be easy to obtain; they enjoyed the lecture linking health and geography. Economics may no longer be on the syllabus. The culture lecture lacked specific examples, and poverty figures can be manipulated.\n" +
                "They settle on urbanisation. Rosie says unemployment in her city is worsening and contributes to crime; homelessness has become less severe. Colin dislikes the effect of out-of-town shopping centres on central shops. Both cities have new conference facilities, but they would like more sports facilities.\n" +
                "They agree that converting former industrial sites may be unexpectedly expensive because hazardous materials must be removed. For Masdar City, they decide to focus on renewable energy rather than transport or recycling. Colin knows the aims and objections concerning Greenhill Abbotts, but needs to check how much construction has been completed.",
            NoteQuestions: [],
            ChoiceQuestions:
            [
                new(15,
                    "What does Rosie identify as the biggest difficulty in the city where she lives?",
                    "C",
                    "C — Unemployment. Rosie links crime to a more serious and worsening shortage of jobs; homelessness has improved somewhat.",
                    [("A", "Criminal activity"), ("B", "Accommodation"), ("C", "Lack of jobs")]),
                new(16,
                    "Which new facilities on the edges of their respective cities please both students?",
                    "A",
                    "A — Conference centres. Both students mention new conference facilities positively. Shopping centres harm central shops, and both would like more sports facilities.",
                    [("A", "Venues for conferences"), ("B", "Facilities for sports"), ("C", "Shopping complexes")]),
                new(17,
                    "What possible drawback of redeveloping abandoned industrial land do both students recognise?",
                    "A",
                    "A — Unexpected costs. Rosie explains that hazardous materials must be cleared from former industrial land, and Colin notes that this expense may not have been budgeted for.",
                    [("A", "Unanticipated expense"), ("B", "Harm to the city environment"), ("C", "Loss of important historic structures")]),
                new(18,
                    "Which goal will the students illustrate with the case of Masdar City?",
                    "B",
                    "B — Sustainable energy use. The students discuss several environmental goals of Masdar City but explicitly choose to focus on renewable power.",
                    [("A", "Recycling waste collected every day"), ("B", "Using energy sustainably"), ("C", "Providing transport at no charge")]),
                new(19,
                    "What does Colin not know for certain about the Greenhill Abbots ecological settlement?",
                    "C",
                    "C — How much has been built. Colin describes the aims and opposition to the ecotown but says he needs to check its construction progress.",
                    [("A", "Its intended aims"), ("B", "The reasons people objected"), ("C", "The extent of completed construction")]),
            ]),

        // ==================== PART 4 (Q20–Q29) ====================
        new ExerciseSeed(
            Title: "Food trends",
            Passage: "4",
            Transcript:
                "[Paraphrased transcript summary]\n" +
                "The speaker describes how smartphones and the sharing of food photographs accelerated food fashions. Companies use online influencers to promote new products; vegan brands were early successes. Supermarkets watch online ingredient trends and the menus of prominent chefs.\n" +
                "A British publicity campaign took journalists to meet avocado growers in South Africa and presented avocados as a nutritious food with health advantages. The campaign substantially expanded UK sales. A Swedish oat-milk brand attracted publicity by challenging dairy competitors. In the US it introduced the product through coffee chains rather than funding a major advertising campaign. Oat milk appeals to environmentally concerned shoppers because its production requires relatively little water and has a lower carbon footprint.\n" +
                "The promotion of Norwegian skrei improved perceptions of the country's seafood more broadly. Food fashions may benefit producers and encourage sustainable purchases, but sudden demand can have harmful effects. Quinoa became too expensive for some local people in Peru, and year-round cultivation depleted soil fertility. The supplied recording text ends as the speaker begins introducing another example.",
            NoteQuestions:
            [
                new(20, "Note-Completion-Part-4",
                    "## How food fashions develop\n" +
                    "- Online sharing of food [1] sparked growing attention to food trends.\n" +
                    "- British food producers continually introduce unfamiliar or updated goods.",
                    "photos",
                    "The speaker connects the rise in food fashions with smartphones and people sharing photos of their meals online."),
                new(21, "Note-Completion-Part-4",
                    "- Influencers act as representatives of brands; this has boosted purchases of [1] food products.",
                    "vegan",
                    "The speaker identifies vegan food companies as early examples of rapid sales growth through influencer marketing."),
                new(22, "Note-Completion-Part-4",
                    "- Retailers monitor ingredient popularity online; well-known [1] can shape demand.",
                    "chefs",
                    "Supermarkets follow online trends, especially the dishes featured on menus by prominent chefs."),
                new(23, "Note-Completion-Part-4",
                    "## Promotional strategies\n## Avocados\n- Growers in South Africa hosted [1].",
                    "journalists",
                    "A publicity company funded a trip for journalists to meet avocado growers in South Africa."),
                new(24, "Note-Completion-Part-4",
                    "- Promotions emphasised advantages for [1].",
                    "health",
                    "The advertising presented avocados as nutrient-rich and beneficial to health."),
                new(25, "Note-Completion-Part-4",
                    "## Oat milk\n" +
                    "- A Swedish company's publicity drew attention by provoking competitors.\n" +
                    "- US promotion through [1] shops meant less advertising was necessary.",
                    "coffee",
                    "The Swedish oat-milk brand entered the US market through coffee chains, reducing the need for a large advertising campaign."),
                new(26, "Note-Completion-Part-4",
                    "- The product attracted people worried about the [1].",
                    "environment",
                    "The speaker explains that consumers choose oat milk because of its lower environmental impact, including reduced water use."),
                new(27, "Note-Completion-Part-4",
                    "## Norwegian skrei\n- It improved the [1] of seafood from Norway.",
                    "reputation",
                    "The popularity of Norwegian skrei was used to strengthen the reputation of Norway’s seafood industry as a whole."),
                new(28, "Note-Completion-Part-4",
                    "## Ethical issues: quinoa\n- Rising popularity pushed up its [1].",
                    "price",
                    "When quinoa became fashionable, its price rose sharply, making it too expensive for some local consumers."),
                new(29, "Note-Completion-Part-4",
                    "- Excessive resource use left the [1] in poor condition.",
                    "soil",
                    "Farmers cultivated quinoa throughout the year to meet demand, which substantially reduced the fertility of the soil."),
            ],
            ChoiceQuestions: []),
    ];

    public static async Task SeedAsync(AppDbContext context, CancellationToken cancellationToken = default)
    {
        // Idempotent: nếu test đã có thì bỏ qua
        if (await context.ListeningTests
                .AnyAsync(t => t.Title == TestTitle, cancellationToken))
        {
            return;
        }

        var test = new ListeningTest
        {
            Title = TestTitle,
            Level = TestLevel,
            CreatedAt = DateTime.Now
        };
        context.ListeningTests.Add(test);
        await context.SaveChangesAsync(cancellationToken);

        foreach (var exerciseSeed in Exercises)
        {
            await SeedExerciseAsync(context, test.Id, exerciseSeed, cancellationToken);
        }
    }

    private static async Task SeedExerciseAsync(
        AppDbContext context,
        int listeningTestId,
        ExerciseSeed seed,
        CancellationToken cancellationToken)
    {
        var exercise = new ListeningExercise
        {
            TopicId = null,                          // nullable FK, giống SQL
            ListeningTestId = listeningTestId,
            Level = TestLevel,
            Title = seed.Title,
            Passage = seed.Passage,
            ImageUrl = string.Empty,
            AudioType = string.Empty,
            AudioUrl = string.Empty,
            Transcript = seed.Transcript,
            CreatedAt = DateTime.Now
        };
        context.ListeningExercises.Add(exercise);
        await context.SaveChangesAsync(cancellationToken);

        foreach (var q in seed.NoteQuestions)
        {
            await AddNoteQuestionAsync(context, exercise.Id, q, cancellationToken);
        }

        foreach (var q in seed.ChoiceQuestions)
        {
            await AddChoiceQuestionAsync(context, exercise.Id, q, cancellationToken);
        }
    }

    private static async Task AddNoteQuestionAsync(
        AppDbContext context,
        int exerciseId,
        NoteQuestion q,
        CancellationToken cancellationToken)
    {
        var entity = new ListeningQuestion
        {
            ExerciseId = exerciseId,
            QuestionNumber = (byte)q.Number,         // byte, không phải int
            QuestionType = q.Type,                    // vd "Note-Completion"
            Script = string.Empty,                    // [Required, StringLength(30)] – field mới
            QuestionText = q.QuestionText,
            CorrectAnswer = string.Empty,             // đáp án lưu ở fill_blank_answers
            Explanation = q.Explanation
        };
        context.ListeningQuestions.Add(entity);
        await context.SaveChangesAsync(cancellationToken);

        context.ListeningFillBlankAnswers.Add(new ListeningFillBlankAnswer
        {
            QuestionId = entity.Id,
            BlankNumber = 1,                          // byte – implicit convert từ int literal OK
            CorrectAnswer = q.CorrectAnswer
        });
        await context.SaveChangesAsync(cancellationToken);
    }

    private static async Task AddChoiceQuestionAsync(
        AppDbContext context,
        int exerciseId,
        ChoiceQuestion q,
        CancellationToken cancellationToken)
    {
        var entity = new ListeningQuestion
        {
            ExerciseId = exerciseId,
            QuestionNumber = (byte)q.Number,         // byte
            QuestionType = "Multiple-Choice",
            Script = string.Empty,                    // [Required, StringLength(30)]
            QuestionText = q.QuestionText,
            CorrectAnswer = string.Empty,             // đáp án lưu ở is_correct của options
            Explanation = q.Explanation
        };
        context.ListeningQuestions.Add(entity);
        await context.SaveChangesAsync(cancellationToken);

        foreach (var (key, text) in q.Options)
        {
            context.ListeningQuestionOptions.Add(new ListeningQuestionOption
            {
                QuestionId = entity.Id,
                OptionKey = key,
                OptionText = text,
                IsCorrect = key == q.CorrectAnswer   // bool → tinyint(1) EF tự map
            });
        }
        await context.SaveChangesAsync(cancellationToken);
    }
}