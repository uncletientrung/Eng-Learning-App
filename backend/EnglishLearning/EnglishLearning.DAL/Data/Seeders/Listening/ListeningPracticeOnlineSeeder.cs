using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

/// <summary>
/// 5 đề Listening lấy từ ieltstrainingonline.com (đã được phép sử dụng).
/// Audio nằm ở frontend/public/audio.
/// Trong nội dung câu hỏi: dòng "> " là hướng dẫn, dòng "| a | b |" là bảng,
/// [1] [2]... là ô trống, mỗi ô tính một số câu.
/// </summary>
public static class ListeningPracticeOnlineSeeder
{
    private const string ImageUrl = "/images/listening/ito-cover.png";
    private const string Level = "MEDIUM";

    private sealed record OptionSeed(string Key, string Text, bool IsCorrect);

    private sealed record QuestionSeed(
        byte Number, string Type, string Text, string CorrectAnswer, string Script, string Explanation,
        OptionSeed[] Options, string[] Blanks);

    private sealed record ExerciseSeed(string Title, string Transcript, QuestionSeed[] Questions);

    // Tên topic (nhóm VOCABULARY) của Part 1-4 từng đề, theo thứ tự trong Tests.
    private static readonly string[][] TopicNames =
    [
        ["Giáo dục & Tâm lý học", "Kinh tế & Kinh doanh", "Giáo dục & Tâm lý học", "Đô thị & Kiến trúc"],
        ["Sức khỏe & Y tế", "Giáo dục & Tâm lý học", "Giáo dục & Tâm lý học", "Khoa học & Công nghệ"],
        ["Kinh tế & Kinh doanh", "Sức khỏe & Y tế", "Kinh tế & Kinh doanh", "Môi trường & Sinh thái"],
        ["Sức khỏe & Y tế", "Giáo dục & Tâm lý học", "Giáo dục & Tâm lý học", "Khoa học & Công nghệ"],
        ["Kinh tế & Kinh doanh", "Đô thị & Kiến trúc", "Giáo dục & Tâm lý học", "Xã hội & Văn hóa"],
    ];

    public static async Task SeedAsync(AppDbContext context, CancellationToken cancellationToken = default)
    {
        var topicIds = await context.Topics
            .Where(topic => topic.ModuleType == "VOCABULARY" && topic.CreateBy == "ADMIN")
            .ToDictionaryAsync(topic => topic.Name, topic => topic.Id, cancellationToken);

        for (var index = 0; index < Tests.Length; index++)
        {
            var title = $"IELTS Training Online - Listening Practice Test {index + 1:D2}";
            if (await context.ListeningTests.IgnoreQueryFilters()
                    .AnyAsync(test => test.Title == title, cancellationToken))
                continue;

            var test = new ListeningTest { Title = title, Level = Level, ImageUrl = ImageUrl, CreatedAt = DateTime.Now };
            context.ListeningTests.Add(test);
            await context.SaveChangesAsync(cancellationToken);

            // Trang thi đánh số Part theo thứ tự Id, nên lưu lần lượt từng Part.
            var part = 0;
            foreach (var seed in Tests[index])
            {
                part++;
                context.ListeningExercises.Add(new ListeningExercise
                {
                    ListeningTestId = test.Id,
                    Level = Level,
                    Title = seed.Title,
                    Passage = part.ToString(),
                    TopicId = topicIds.TryGetValue(TopicNames[index][part - 1], out var topicId) ? topicId : null,
                    ImageUrl = ImageUrl,
                    AudioType = "audio/mpeg",
                    AudioUrl = $"/audio/ito-test{index + 1}-part{part}.mp3",
                    Transcript = seed.Transcript,
                    CreatedAt = DateTime.Now,
                    ListeningQuestions = seed.Questions.Select(ToQuestion).ToList()
                });
                await context.SaveChangesAsync(cancellationToken);
            }
        }
    }

    private static ListeningQuestion ToQuestion(QuestionSeed seed) => new()
    {
        QuestionNumber = seed.Number,
        QuestionType = seed.Type,
        QuestionText = seed.Text,
        CorrectAnswer = seed.CorrectAnswer,
        Script = seed.Script,
        Explanation = seed.Explanation,
        ListeningQuestionOptions = seed.Options
            .Select(option => new ListeningQuestionOption
            {
                OptionKey = option.Key, OptionText = option.Text, IsCorrect = option.IsCorrect
            })
            .ToList(),
        FillinBlanksAnswers = seed.Blanks
            .Select((answer, i) => new ListeningFillBlankAnswer { BlankNumber = (byte)(i + 1), CorrectAnswer = answer })
            .ToList()
    };

    private static readonly ExerciseSeed[][] Tests =
    [
        // ----- Practice Test 01
        [
            new("School Excursion",
                """
                You will hear two teachers, Andrew and Katie, discussing the coming excursion of their language class.
                Andrew: Well, we have this school excursion planned, but when exactly is it? Is it this Tuesday or Wednesday?
                Katie: Well it can’t be Tuesday, with the English tests taking place.
                Andrew: Ah, right. Not Tuesday, but Wednesday (Example).
                Katie: That’s right - all day Wednesday - taking a bus outside the city.
                Andrew: And where are we going?
                Katie: Ah, last month we went to Arthur Island, so this time we’re going to the... Animal Park (Q1).
                Andrew: Arthur Island was okay, but it was too cold. Let’s hope the weather for this week’s excursion is better. I don’t suppose animals care about bad weather, but I certainly do. Have you heard the forecast?
                Katie: Yes, and it’s not too bad. Basically, they’re saying Monday will be sunny.
                Andrew: Good...
                Katie: But then the weather will change.
                Andrew: Not so good.
                Katie: Yes, Tuesday we’ll have some showers, but by Wednesday, the day of our excursion, it will be... well, their words are ‘old and cloudy’ (Q2).
                Andrew: Cold and cloudy. Well, as long as it isn’t ‘wet and rainy’, I’m happy enough. We won’t need umbrellas, just warm clothing. And what time will we get there?
                Katie: Let’s see. The bus picks us up at 8.30 am, and then it’s an hour and a half on the road, so we arrive at 10 am... sorry, with the 15 minutes break, that will actually be 10.15 am (Q3).
                Andrew: That’s early enough. Then all our students can see the animals, have their fun, and do whatever they want to do.
                Katie: Well, one fun event planned that day is ‘Birds of Prey’ (Q4).
                Andrew: What’s that?
                Katie: That’s when they bring out several birds of prey: eagles, falcons, kites, those sorts of birds, and throw pieces of meat into the air, and the birds swoop down and eat them. It’s quite impressive.
                Andrew: Sounds great. ‘Birds of Prey’. Are there any other activities?
                Katie: There’s a catered lunch, at the park restaurant. We’ve already paid for that, and in the afternoon there’s... well, I had a choice between the ‘Reptile Display’ and the ‘Koala Handling’. In the reptile display, the students can handle live pythons and various other snakes.
                Andrew: Surely they’d rather hold koalas?
                Katie: I’m sure, but the koalas can’t be handled unless the weather’s sunny, and given the forecast, I thought it better to choose the reptile display (Q5).
                Andrew: Ummm, that’s a shame. These Asian students would love the ‘Koala Handling’.
                Katie: Yes, I know, but we can’t control the weather.
                Andrew: And, then we get back. What time will that be?
                Katie: We leave the park at 4.30, but then we face traffic, so wo won't get back until well after 6pm. It will most likely be 6.30 (Q6). But that’s better than the last trip: we didn’t get home until 8.30 that time.
                Andrew: Yes, that was a bit too late, wasn’t it?
                Katie: Andrew, I understand you’ve been doing some research regarding the breakdown, by nationality of our student body. That must have produced some interesting results.
                Andrew: You’re right. I got some statistics from head office.
                Katie: I would imagine that most of our students are either Japanese or Chinese.
                Andrew: You imagine right. But it’s the Chinese (Q7) who constitute the majority, but only just. I had thought Koreans might be second, but it’s actually the Japanese (Q8), quite close behind. It’s somewhat surprising, but obviously all those Study Tours that our university markets in Japan are bringing in students.
                Katie: What’s the breakdown exactly?
                Andrew: Japanese are a quarter of the whole, which is considerable. Last year they were only 16%, so that market has grown nicely. Ah, the only other proportions of some weight are the Indonesians and Koreans - about the same. Indonesians at 15%, and... ah... the Koreans (Q9) are a little higher -not like last year when they were less than 10%.
                Katie: I thought we’d have more Indonesians than Koreans?
                Andrew: Well, as I said, they’re about the same - just like the Saudi and Thai student numbers, almost the same also - both just under 10.
                Katie: Which one is bigger?
                Andrew: Ah, Thai (Q10) students number just a fraction more. As for the other nationalities, collectively they’re only 3%, so it wasn’t worth giving each of them a separate category. I just grouped them under ‘other’ - that’s Vietnamese, South American, a couple of Russians, and so on.
                """,
            [
                new(1, "Note-Completion",
                    "> Complete the notes. Write NO MORE THAN THREE WORDS OR A NUMBER for each answer.\n## School Excursion\nDay: Wednesday (Example)\n- Destination: [1]",
                    "Animal Park/the Animal Park", "Animal Park",
                    "“Animal Park (Q1).”",
                    [], ["Animal Park/the Animal Park"]),
                new(2, "Note-Completion",
                    "- Weather: [1]",
                    "Cold and cloudy", "words are ‘old and cloudy",
                    "“well, their words are ‘old and cloudy’ (Q2).”",
                    [], ["Cold and cloudy"]),
                new(3, "Note-Completion",
                    "- Arrival time: [1]",
                    "10.15 am/10.15", "that will actually be 10.15 am",
                    "“sorry, with the 15 minutes break, that will actually be 10.15 am (Q3).”",
                    [], ["10.15 am/10.15"]),
                new(4, "Note-Completion",
                    "## Activities planned\n- See: [1]",
                    "Birds of prey", "that day is ‘Birds of Prey",
                    "“Katie: Well, one fun event planned that day is ‘Birds of Prey’ (Q4).”",
                    [], ["Birds of prey"]),
                new(5, "Note-Completion",
                    "- Eat: catered lunch\n- Attend: [1]",
                    "reptile display/the reptile display", "to choose the reptile display",
                    "“Katie: I’m sure, but the koalas can’t be handled unless the weather’s sunny, and given the forecast, I thought it better to choose the reptile display (Q5).”",
                    [], ["reptile display/the reptile display"]),
                new(6, "Note-Completion",
                    "- Return time: [1]",
                    "6.30 pm/6.30", "It will most likely be 6.30",
                    "“It will most likely be 6.30 (Q6).”",
                    [], ["6.30 pm/6.30"]),
                new(7, "Note-Completion",
                    "> Complete the table. Write ONE WORD ONLY for each answer.\n| Nationality | % |\n| [1] | 26 |\n| [2] | 25 |\n| [3] | 16 |\n| Indonesian | 15 |\n| [4] | 8 |\n| Saudi | 7 |\n| Other | 3 |",
                    "Chinese", "",
                    "Câu 7: “But it’s the Chinese (Q7) who constitute the majority, but only just.”\nCâu 8: “I had thought Koreans might be second, but it’s actually the Japanese (Q8), quite close behind.”\nCâu 9: “the Koreans (Q9) are a little higher -not like last year when they were less than 10%.”\nCâu 10: “Andrew: Ah, Thai (Q10) students number just a fraction more.”",
                    [], ["Chinese", "Japanese", "Korean/Koreans", "Thai"]),
            ]),
            new("EasyTravel Agency",
                """
                You will hear a representative from EasyTravel Travel Agency explaining to some customers the benefits of her company.
                Hello everyone. Now, you’re here because you’re interested in travel, right? And you’re in the right place, for at EasyTravel, we have the best deals for the best locations. We specialise in eco-travel, or holidays designed to get you amongst nature (Q11), ignoring the hustle and bustle of big cities. So, whether you want to hike in Nepal, as many people do, or follow some jungle paths in the rainforests of Queensland, we can give you the best deal.
                If you look at our office here, you’ll see our overseas consultants. That’s for trips overseas, obviously, to Europe, to North America, but primarily for the Asian market, which is generally more popular in this part of the world (Q12). Most people like that touch of the orient, right? But they also like the domestic market, since this country offers its fair share of beautiful natural vistas. What about the deserts, anyone? What about some striking red-rock gorges? Then, talk to our domestic consultants, who can arrange anything you want. But they deal with the accounts in the morning, so you’ll need to talk to them in the afternoon(Q13). And remember, our office doesn’t open at night, sorry to say.
                Now, around the outskirts and outer regions of this city, there are many beautiful places that you might not be aware of. And the advantages of these regional locations are many. Mostly, by being closer, some of them can be done in a day tour. Yes, it’s fast and convenient, with none of those long-haul bus trips which often leave you cramped and uncomfortable, and stuffing heavy suitcases into luggage racks (Q14).
                But, I should tell you about our buses, those that are needed for the somewhat more distant holiday destinations. They definitely do not suffer from those problems I just mentioned. We use the services of the famous Sleek Line Company, whose buses are known as the very best. Yes, they are big, yes, they are comfortable, but what makes them especially different is the personal attendant, who accompanies the driver, ready and willing to serve you (Q15), and ensure that your trip is the very best. So, whether it’s overseas or local, we can certainly give you what you want. Now, do you have any questions?
                Right, let me orient you to our main EasyTravel office here. On this table right beside us are travel magazines for you to browse through, and on the wall next to that are many more, for all parts of the world. Our four travel consultants sit over there, on the other side of that long counter. That’s right, four of them, side by side, all serving various regions.
                Now, let me tell you their specific functions. Firstly, the consultant on the left, next to the plant, is the Q16 ‘Local Tours’ consultant (Q16), serving tours in the immediate vicinity of this city. Next to her is what we call ‘Regional Tours’, targeting the state-wide options. - Next- to her is the ‘Interstate- Tours’, and that can involve either buses or planes (Q17), in the former case, utilising the SleekLine Bus service, as you know. And finally, next to her, in the corner, is ‘General Enquiries’, which is self-explanatory. If you have questions of a general nature, rather than one relating to specific destinations, you can go there.
                Now, as I said, we can do international tours, and for that you need our big office, just through that door - the one between those two plants (Q18). However, if your international tour is in the Asian region, which is generally our most popular option, then we deal with that in a separate room the one opposite International Tours, but not; the corner one. Just go through that door on the left - the one next to that cupboard (Q19). The door next to that is, in fact, our General Office, so please don’t go through there. That’s reserved for staff members only (Q20).
                """,
            [
                new(11, "Multiple-Choice",
                    "> Choose the correct letter, A, B or C.\nThe company deals mostly with:",
                    "B", "to get you amongst nature",
                    "“We specialise in eco-travel, or holidays designed to get you amongst nature (Q11), ignoring the hustle and bustle of big cities.”",
                    [new("A", "Big cities.", false), new("B", "Nature holidays.", true), new("C", "Nepal.", false)], []),
                new(12, "Multiple-Choice",
                    "The overseas consultants deal mostly with:",
                    "A", "in this part of the world",
                    "“That’s for trips overseas, obviously, to Europe, to North America, but primarily for the Asian market, which is generally more popular in this part of the world (Q12).”",
                    [new("A", "Asia.", true), new("B", "North America.", false), new("C", "Europe.", false)], []),
                new(13, "Multiple-Choice",
                    "For deserts and gorges, customers should come in the:",
                    "B", "talk to them in the afternoon",
                    "“But they deal with the accounts in the morning, so you’ll need to talk to them in the afternoon(Q13).”",
                    [new("A", "Morning.", false), new("B", "Afternoon.", true), new("C", "Night.", false)], []),
                new(14, "Multiple-Choice",
                    "Trips to regional locations are good because:",
                    "C", "suitcases into luggage racks",
                    "“Yes, it’s fast and convenient, with none of those long-haul bus trips which often leave you cramped and uncomfortable, and stuffing heavy suitcases into luggage racks (Q14).”",
                    [new("A", "The buses are comfortable.", false), new("B", "There is storage for suitcases.", false), new("C", "They can be seen quickly.", true)], []),
                new(15, "Multiple-Choice",
                    "SleekLine buses are particularly known for their:",
                    "A", "ready and willing to serve you",
                    "“Yes, they are big, yes, they are comfortable, but what makes them especially different is the personal attendant, who accompanies the driver, ready and willing to serve you (Q15), and ensure that your trip is the very best.”",
                    [new("A", "Service.", true), new("B", "Size.", false), new("C", "Comfort.", false)], []),
                new(16, "Multiple-Choice",
                    "> Identify the rooms in the office plan. Write the correct letter, A-G.\n| Room | Position on the plan |\n| A | Bottom left corner, with its own door |\n| B | Top left corner, entered between two potted plants |\n| C | Bottom centre, next to room A; a cupboard stands beside its door |\n| D | Top wall, first of four counters from the left, next to a potted plant |\n| E | Top wall, second counter from the left |\n| F | Top wall, third counter from the left |\n| G | Top wall, last counter, in the top right corner |\nLocal Tours",
                    "D", "Q16 ‘Local Tours’ consultant",
                    "“Firstly, the consultant on the left, next to the plant, is the Q16 ‘Local Tours’ consultant (Q16), serving tours in the immediate vicinity of this city.”",
                    [new("A", "Room A", false), new("B", "Room B", false), new("C", "Room C", false), new("D", "Room D", true), new("E", "Room E", false), new("F", "Room F", false), new("G", "Room G", false)], []),
                new(17, "Multiple-Choice",
                    "Interstate Tours",
                    "F", "involve either buses or planes",
                    "“- Next- to her is the ‘Interstate- Tours’, and that can involve either buses or planes (Q17), in the former case, utilising the SleekLine Bus service, as you know.”",
                    [new("A", "Room A", false), new("B", "Room B", false), new("C", "Room C", false), new("D", "Room D", false), new("E", "Room E", false), new("F", "Room F", true), new("G", "Room G", false)], []),
                new(18, "Multiple-Choice",
                    "International Tours",
                    "B", "one between those two plants",
                    "“Now, as I said, we can do international tours, and for that you need our big office, just through that door - the one between those two plants (Q18).”",
                    [new("A", "Room A", false), new("B", "Room B", true), new("C", "Room C", false), new("D", "Room D", false), new("E", "Room E", false), new("F", "Room F", false), new("G", "Room G", false)], []),
                new(19, "Multiple-Choice",
                    "Asian Region",
                    "C", "the one next to that cupboard",
                    "“Just go through that door on the left - the one next to that cupboard (Q19).”",
                    [new("A", "Room A", false), new("B", "Room B", false), new("C", "Room C", true), new("D", "Room D", false), new("E", "Room E", false), new("F", "Room F", false), new("G", "Room G", false)], []),
                new(20, "Multiple-Choice",
                    "General Office",
                    "A", "for staff members only",
                    "“That’s reserved for staff members only (Q20).”",
                    [new("A", "Room A", true), new("B", "Room B", false), new("C", "Room C", false), new("D", "Room D", false), new("E", "Room E", false), new("F", "Room F", false), new("G", "Room G", false)], []),
            ]),
            new("University Orientation",
                """
                You will hear two students, Sam: and Liz, discussing their university orientation program.
                Sam: Hi Liz. How do you feel about starting university here?
                Liz: A little bit nervous, but I’m confident I can handle it. This orientation program seems like it will help us a lot.
                Sam: Sure. I’m looking at the timetable here myself. It seems that there are choices available.
                Liz: I can see. So, what are you going to do Monday afternoon? In the morning we all have the opening lecture, but it looks like we have a choice later that day, as you said.
                Sam: Well, the ‘Careers Lecture’ might be helpful, but I am interested in the ‘Uni Tour’. It’s probably too early to be thinking of careers now, anyway, and I want to know what’s what at this new university, so. I’m doing the tour (Q21).
                Liz: Alright. I’ll come along with you. Might learn something interesting. After all, we haven’t seen much of this place yet, and we will be spending four years here.
                Sam: Tuesday is another full day, too. In the afternoon there’s a lecture about study skills, but that morning offers another choice.
                Liz: ‘Library Tour’ or ‘Student Union Induction’. What do you think?
                Sam: I think the student union is very important, but we can go there any time, right, so we should take advantage of the library tour while it’s being offered. Maybe the week after, you and I can go to the student union.
                Liz: Library it is, then (Q22). Now, Wednesday has a free session in the morning, but after lunch there’s a choice between visiting the computer lab, or attending a lecture on our legal rights.
                Sam: Well, law and rights are important, but computers are the basis of everything these days, so I’m going to the computer lab (Q23).
                Liz: Don’t you think knowing our legal rights is equally, if not more, important? We live in a very litigious and complex society now.
                Sam: Sure, but it’s something we can pick up later, so let’s leave that one out.
                Liz: Okay.
                Sam: Let me see the timetable. Thursday is a free day, and the week winds up with some celebrations on Friday afternoon. It looks like a fun choice, too. There’s either a BBQ on the main lawn, or the dance (Q24).
                Liz: I never pass up the chance to eat something. What about you?
                Sam: If I can get a free meal, I’ll take it any day, and I’m not good at dancing anyway.
                Liz: Well, that’s that decided. Right?
                Sam: Right!
                Sam: Guess what Liz? There’s another interesting thing in this orientation booklet, and it looks important -about a ‘style guide’.
                Liz: What’s that?
                Sam: Take a look yourself. It seems to be a set of rules regarding how to present written work - essays, and that sort of thing - to the lecturers. They want a uniform style of presentation.
                Liz: I can see. So, everything we hand in must have a header and a footer.
                Sam: A what?
                Liz: A header and a footer. The footer is at the bottom of the page, and the header (Q25) is at the very top. That’s why they call it a ‘header’, you know, that little bit of writing giving details about the work. And they also want the word count. Why do they need that?
                Sam: I guess because the lecturers will specify the number of words they want for their assignment, and they want to be sure students follow this.
                Liz: And even the heading on the page has to be a specific dimension. 16 (Q26) points, and bold print, and underlined.
                Sam: And subheadings are 14 points, and the font has to be Arial for everything.
                Liz: Yes, the main text is Arial, too, as you said, and the size is 12 (Q27) points, with the header and footer being slightly smaller, at 10 points each. Well, it seems logical. The size of everything is in proportion to its importance, but why do they need the spacing of the main text to be one and a half?The header and footer are different. They’re only single-spaced (Q28).
                Sam: Probably to allow the teacher to insert comments, or corrections, or just to make it all more readable, I suppose.
                Liz: And we need wide margins on the left, right, top, and bottom, probably for the same reason. Lots of space to allow the addition of comments. That’s a bit scary, actually. It seems to assume we will be making mistakes.
                Sam: And look what they want in the header and footer. The header has the name of the work (Q29).
                Liz: Not the name of the teacher?
                Sam: No, the work, but surely the teacher’s (Q30) name must go somewhere. Ah, here it is. It goes in the footer.
                Liz: Okay, I’d say this is all logical. If a page is lost, say, falls to the floor, then with all this information, it can always be traced back to the teacher involved.
                Sam: Right - as you say, all very logical.
                """,
            [
                new(21, "Multiple-Choice",
                    "> Complete the timetable. Write the correct letter, A-H.\n| | Morning | Afternoon |\n| Monday | Opening Lecture | 21 ……… |\n| Tuesday | 22 ……… | Study Skills |\n| Wednesday | x | 23 ……… |\n| Thursday | x | x |\n| Friday | x | 24 ……… |\nMonday afternoon (21)",
                    "G", "I’m doing the tour",
                    "“I’m doing the tour (Q21).”",
                    [new("A", "BBQ", false), new("B", "Careers lecture", false), new("C", "Computer lab visit", false), new("D", "Dance", false), new("E", "Library tour", false), new("F", "Student Union induction", false), new("G", "University tour", true), new("H", "Legal rights lecture", false)], []),
                new(22, "Multiple-Choice",
                    "Tuesday morning (22)",
                    "E", "Liz: Library it is, then",
                    "“Liz: Library it is, then (Q22).”",
                    [new("A", "BBQ", false), new("B", "Careers lecture", false), new("C", "Computer lab visit", false), new("D", "Dance", false), new("E", "Library tour", true), new("F", "Student Union induction", false), new("G", "University tour", false), new("H", "Legal rights lecture", false)], []),
                new(23, "Multiple-Choice",
                    "Wednesday afternoon (23)",
                    "C", "I’m going to the computer lab",
                    "“Sam: Well, law and rights are important, but computers are the basis of everything these days, so I’m going to the computer lab (Q23).”",
                    [new("A", "BBQ", false), new("B", "Careers lecture", false), new("C", "Computer lab visit", true), new("D", "Dance", false), new("E", "Library tour", false), new("F", "Student Union induction", false), new("G", "University tour", false), new("H", "Legal rights lecture", false)], []),
                new(24, "Multiple-Choice",
                    "Friday afternoon (24)",
                    "A", "on the main lawn, or the dance",
                    "“There’s either a BBQ on the main lawn, or the dance (Q24).”",
                    [new("A", "BBQ", true), new("B", "Careers lecture", false), new("C", "Computer lab visit", false), new("D", "Dance", false), new("E", "Library tour", false), new("F", "Student Union induction", false), new("G", "University tour", false), new("H", "Legal rights lecture", false)], []),
                new(25, "Note-Completion",
                    "> Complete the labels. Write ONE WORD OR A NUMBER for each answer.\n## University Style Guide (all text in Arial font, wide margins)\n- Box at the very top of the page: [1]\n- Heading: [2] points, bold, underline\n- Subheading: 14 points\n- Main text: [3] points, 1.5 spaced, word count at the end\n- Text in the box at the top: 10 points, [4]-spaced, name of the [5]\n- Footer: 10 points, single-spaced, includes the name of the [6]",
                    "Header", "",
                    "Câu 25: “The footer is at the bottom of the page, and the header (Q25) is at the very top.”\nCâu 26: “Liz: And even the heading on the page has to be a specific dimension. 16 (Q26) points, and bold print, and underlined.”\nCâu 27: “Liz: Yes, the main text is Arial, too, as you said, and the size is 12 (Q27) points, with the header and footer being slightly smaller, at 10 points each.”\nCâu 28: “They’re only single-spaced (Q28).”\nCâu 29: “The header has the name of the work (Q29).”\nCâu 30: “Sam: No, the work, but surely the teacher’s (Q30) name must go somewhere.”",
                    [], ["Header", "16", "12", "Single", "Work", "Teacher"]),
            ]),
            new("The History and Purpose of Parks",
                """
                You will hear a lecturer discussing public parks.
                Most of us are familiar with a local park. We spend time there, play there, and have some of our best memories in these places. But what is a park? Basically, it can be defined as a natural, or at least semi-natural, piece of land, planted with a variety of trees, bushes, and flowers, protected and reserved for the enjoyment of all citizens. There are usually regulations (Q31) about the sorts of behaviour that can take place within. And sometimes there are facilities such as children’s playgrounds, or fields for ball games and other sorts of activities. For this reason, if there is grass, it is kept short (Q32), and this also discourages the breeding of insect pests. A well-maintained park actually needs a lot of people to look after it, and more so if the park showcases special plants, flowers, or trees, in which ease it is called a ‘botanic garden’. In complete contrast, if the park is big and remote enough, it is sometimes designated as a wilderness park, to be left completely alone and untouched, protected from all development (Q33) in order to allow wild species, both plant and animal, to live undisturbed.
                But it is the urban park - the sort of park that most people are familiar with, that I want to talk about now. These preserve natural landscapes for the pleasure of the urban population, most commonly just for passive recreation - in other words, allowing people just to observe the trees, and lie in the grass, and such passive recreation (Q34) is certainly needed.
                Continuing on the subject of parks, it might surprise you to know that once there were none. A thousand years ago, there was no need, since there were already extensive open spaces, forests, and wilderness surrounding most cities and towns - for example, in Europe. These dark dank forests were large and even dangerous, full of wild animals and with the potentially fatal result of getting lost (Q35). Hence, fairy tales evolved about witches living in these areas, and the wolves and bears, which could threaten young children.
                However, with the rapidly increasing human population, the original wilderness and natural open spaces were intruded upon. Forests were cut down as populations spread, and with them, urban pollution and further deforestation. But it was only with the advent of the Industrial Revolution (Q36) that people realised natural areas needed to be preserved, to give the populace access to the sort of nature that was fast disappearing due to the uncontrolled development and demand for resources.
                The first park, expressly designed for that purpose, is usually considered to be Princes Park in Liverpool. This was in 1841, on land donated to the public by a rich iron merchant. With such a generous donation (worth about £ 50,000 (Q37)), the council decided to invest £5,000 of its own money in making it look good. Consequently, they hired a landscape designer, Joseph Paxton, who designed twisting turning pathways among shade-giving trees, all based around a central lake (Q38). In many ways, it became the prototype for all later large parks, including the famous Central Park in New York.
                But, if we were to pick the park that most people are familiar with, it would be the much smaller neighbourhood park. These can be tiny, but, by being in the midst of extensive development and dense populations, they are increasingly seen as a refuge (Q39), where one can get a glimpse of true nature. Many psychologists now maintain that this glimpse is necessary, for ultimately, as a species, we have an innate affinity for nature, and the concrete urban zoo clashes with our inner being. This has seen the rejuvenation of many urban parks that were once left to decay, for example, in New York or London, and indeed, some cities, such as Melbourne (Q40), are known all over the world for their abundance of carefully maintained parks, including a world famous botanic garden.
                """,
            [
                new(31, "Note-Completion",
                    "> Complete the sentences. Write NO MORE THAN TWO WORDS for each answer.\nBehaviour in parks is controlled by [1].",
                    "Regulations", "There are usually regulations",
                    "“There are usually regulations (Q31) about the sorts of behaviour that can take place within.”",
                    [], ["Regulations"]),
                new(32, "Note-Completion",
                    "Insect numbers are reduced by having [1].",
                    "short grass", "is grass, it is kept short",
                    "“For this reason, if there is grass, it is kept short (Q32), and this also discourages the breeding of insect pests.”",
                    [], ["short grass"]),
                new(33, "Note-Completion",
                    "A wilderness park does not have any [1].",
                    "Development", "protected from all development",
                    "“In complete contrast, if the park is big and remote enough, it is sometimes designated as a wilderness park, to be left completely alone and untouched, protected from all development (Q33) in order to allow wild species, both plant and animal, to live undisturbed.”",
                    [], ["Development"]),
                new(34, "Note-Completion",
                    "Observing trees and lying in the grass are examples of [1].",
                    "Passive recreation", "and such passive recreation",
                    "“These preserve natural landscapes for the pleasure of the urban population, most commonly just for passive recreation - in other words, allowing people just to observe the trees, and lie in the grass, and such passive recreation (Q34) is certainly needed.”",
                    [], ["Passive recreation"]),
                new(35, "Note-Completion",
                    "> Complete the notes. Write NO MORE THAN TWO WORDS OR A NUMBER for each answer.\n## PARKS\n## 1000 years ago\n- sufficient wilderness\n- large forests: people could [1]",
                    "Get lost", "fatal result of getting lost",
                    "“These dark dank forests were large and even dangerous, full of wild animals and with the potentially fatal result of getting lost (Q35).”",
                    [], ["Get lost"]),
                new(36, "Note-Completion",
                    "- desire to preserve nature began with [1]",
                    "Industrial Revolution", "of the Industrial Revolution",
                    "“But it was only with the advent of the Industrial Revolution (Q36) that people realised natural areas needed to be preserved, to give the populace access to the sort of nature that was fast disappearing due to the uncontrolled development and demand for resources.”",
                    [], ["Industrial Revolution"]),
                new(37, "Note-Completion",
                    "## Princes Park\n- land originally worth £[1]\n- designed by Joseph Paxton",
                    "50000/50,000", "donation (worth about £ 50,000",
                    "“With such a generous donation (worth about £ 50,000 (Q37)), the council decided to invest £5,000 of its own money in making it look good.”",
                    [], ["50000/50,000"]),
                new(38, "Note-Completion",
                    "- in the middle was a [1]",
                    "lake/central lake", "based around a central lake",
                    "“Consequently, they hired a landscape designer, Joseph Paxton, who designed twisting turning pathways among shade-giving trees, all based around a central lake (Q38).”",
                    [], ["lake/central lake"]),
                new(39, "Note-Completion",
                    "## Neighbourhood Parks\n- now regarded as a [1]\n- satisfy a natural desire",
                    "Refuge", "increasingly seen as a refuge",
                    "“These can be tiny, but, by being in the midst of extensive development and dense populations, they are increasingly seen as a refuge (Q39), where one can get a glimpse of true nature.”",
                    [], ["Refuge"]),
                new(40, "Note-Completion",
                    "- can be famous, e.g. in [1]",
                    "Melbourne", "some cities, such as Melbourne",
                    "“This has seen the rejuvenation of many urban parks that were once left to decay, for example, in New York or London, and indeed, some cities, such as Melbourne (Q40), are known all over the world for their abundance of carefully maintained parks, including a world famous botanic garden.”",
                    [], ["Melbourne"]),
            ]),
        ],
        // ----- Practice Test 02
        [
            new("A Sensible Eating Plan",
                """
                You will hear two students, Peter and Mary, discussing their new eating plan.
                Peter: Okay Mary, I know I’m putting on weight with all my bad eating habits.
                Mary: That’s right. Chocolate bars, pizzas, and all washed down with litres of soft drink. And with all the sugar in soft drink (Example), I think we can say you’re definitely overindulging, don’t you think?
                Peter: I know, I know. I intend to definitely stop drinking that from now on.
                Mary: And that’s part of the sensible eating plan that we have agreed we need to formulate—one that we can both follow.
                Peter: That’s right, sensible, and practical (Q1) — allowing us to indulge in some sweet foods on occasions.
                Mary: On rare occasions, and we’re going to cut out all the pizzas (Q2) and hamburgers.
                Peter: Well, not totally. I thought you said pizzas could be eaten once a week. You know how I like pizzas.
                Mary: No. I said once every two months. Once a week was ice cream, not pizza.
                Peter: Yeah, that’s because you like ice cream. I prefer pizza.
                Mary: Peter, if you want to lose weight, you need to be disciplined, in both what you eat, and what you do, which brings us to the issue of exercise.
                Peter: That’s right. So, jogging twice a week, and hiking on Saturdays, right?
                Mary: No, hiking is Sundays, allowing Saturdays for the light walking (Q3) exercise. I’ve investigated, and discovered there are a lot of walking trails around this suburb, with many beautiful places if you just look around.
                Peter: So what’s happening this Saturday? A walk around the city?
                Mary: That’s later in the month. This Saturday we’ll visit Pine Park (Q4).
                Peter: Hill Park is nicer, with great views, too,
                Mary: Yes, but we have to travel too far to reach Hill Park, so I ruled that out, and I love the smell of pines.
                Peter: And what about the weekday meals? Salads every night, I suppose?
                Mary: No, it’s important to vary the meals so that the food remains interesting and fun. The only common factor is the fruit juice (Q5), but otherwise we’ll have a variety of healthy fare, from salads, to fish, to lean meat.
                Peter: I'd rather have meat every night, but you’re the boss.
                Mary: If you want to lose weight, you’ll have to accept this program, okay?
                Peter: Okay.
                Peter: Now Mary, you said we could have a little treat in our diet plan three times a week: specifically, Tuesdays, Thursdays, and Sundays.
                Mary: Yes. A very small treat, but something to reward us for all the discipline shown. Such rewards will motivate us to continue the diet.
                Peter: So, on Tuesdays, what can I choose? (Q6)
                Mary: You have a choice between a small serving of chocolate, ice cream, or biscuits.
                Peter: Okay, well, I’ll go for the biscuits (Q6). I love those crunchy little things with my cup of tea. So do you, right?
                Mary: I do indeed, so I’ll have them, too, saving the ice cream for later.
                Peter: But I know how much you like ice cream, so why don’t you save it for the end of the week? That will give you the motivation to keep going, and you can have chocolate midweek?
                Mary: That’s a good idea, but I think the most important thing is for you and I to eat different things on those other two days.
                Peter: Well, if you think that way, I’ll eat the ice cream on Thursdays (Q7), not the chocolate. Okay?
                Mary: Well, if you’re having that, then I can’t have ice cream. I order to be different, I’ll have the chocolate (Q8).
                Peter: So, we can compare our different snacks, and maybe even share a little with each other.
                Mary: Exactly! And the variety and fun involved will take our minds of wanting more.
                Peter: Eating for fun! A good idea!
                Mary: And then you can have the chocolate on Sunday (Q9), right?
                Peter: But I like biscuits? Actually, I want biscuits again—to have with my cup of tea.
                Mary: But you have the biscuits on Monday, remember, and we can’t repeat.
                Peter: Ah come on! This isn’t fixed in concrete. I can have them again instead of chocolate. You might like variety, but I don’t. I’m a creature of habit.
                Mary: Well, the whole point of this was to taste different snacks, but if you want the same thing, okay. I, for one, am sticking to the original plan, with ice cream to finish the week, and not another dose of chocolate (Q10).
                """,
            [
                new(1, "Note-Completion",
                    "> Complete the sentences. Write NO MORE THAN TWO WORDS for each answer.\nPeter consumes far too much soft drink. (Example)\nPeter and Mary’s diet will be both sensible and [1].",
                    "Practical", "right, sensible, and practical",
                    "“Peter: That’s right, sensible, and practical (Q1) — allowing us to indulge in some sweet foods on occasions.”",
                    [], ["Practical"]),
                new(2, "Note-Completion",
                    "Every two months, they can eat [1].",
                    "pizza/pizzas", "to cut out all the pizzas",
                    "“Mary: On rare occasions, and we’re going to cut out all the pizzas (Q2) and hamburgers.”",
                    [], ["pizza/pizzas"]),
                new(3, "Note-Completion",
                    "On Saturdays, they will go [1].",
                    "walking/light walking", "for the light walking",
                    "“Mary: No, hiking is Sundays, allowing Saturdays for the light walking (Q3) exercise.”",
                    [], ["walking/light walking"]),
                new(4, "Note-Completion",
                    "This coming Saturday, they will go to [1].",
                    "Pine Park", "Saturday we’ll visit Pine Park",
                    "“This Saturday we’ll visit Pine Park (Q4).”",
                    [], ["Pine Park"]),
                new(5, "Note-Completion",
                    "In every meal, there will be [1].",
                    "Fruit juice", "factor is the fruit juice",
                    "“The only common factor is the fruit juice (Q5), but otherwise we’ll have a variety of healthy fare, from salads, to fish, to lean meat.”",
                    [], ["Fruit juice"]),
                new(6, "Multiple-Choice",
                    "> Choose the correct letter, C (Chocolate), I (Ice cream) or B (Biscuits).\n| | Peter’s opinion | Mary’s opinion |\n| Tuesdays | B | 6 ……… |\n| Thursdays | 7 ……… | 8 ……… |\n| Sundays | 9 ……… | 10 ……… |\nMary’s opinion: Tuesdays (6)",
                    "B", "Tuesdays, what can I choose?",
                    "“Peter: So, on Tuesdays, what can I choose? (Q6)”",
                    [new("C", "Chocolate", false), new("I", "Ice cream", false), new("B", "Biscuits", true)], []),
                new(7, "Multiple-Choice",
                    "Peter’s opinion: Thursdays (7)",
                    "I", "eat the ice cream on Thursdays",
                    "“Peter: Well, if you think that way, I’ll eat the ice cream on Thursdays (Q7), not the chocolate.”",
                    [new("C", "Chocolate", false), new("I", "Ice cream", true), new("B", "Biscuits", false)], []),
                new(8, "Multiple-Choice",
                    "Mary’s opinion: Thursdays (8)",
                    "C", "I’ll have the chocolate",
                    "“I order to be different, I’ll have the chocolate (Q8).”",
                    [new("C", "Chocolate", true), new("I", "Ice cream", false), new("B", "Biscuits", false)], []),
                new(9, "Multiple-Choice",
                    "Peter’s opinion: Sundays (9)",
                    "B", "have the chocolate on Sunday",
                    "“Mary: And then you can have the chocolate on Sunday (Q9), right?”",
                    [new("C", "Chocolate", false), new("I", "Ice cream", false), new("B", "Biscuits", true)], []),
                new(10, "Multiple-Choice",
                    "Mary’s opinion: Sundays (10)",
                    "I", "not another dose of chocolate",
                    "“I, for one, am sticking to the original plan, with ice cream to finish the week, and not another dose of chocolate (Q10).”",
                    [new("C", "Chocolate", false), new("I", "Ice cream", true), new("B", "Biscuits", false)], []),
            ]),
            new("Stanfield Childcare Centre",
                """
                You will hear a childcare worker telling some mothers about the advantages of her centre.
                Hello everyone, and welcome to the Stanfield Childcare Centre. Now I know you're all new mothers, and you like to cling to your children. You’ve certainly spent a lot of time raising them to the age of four and are perhaps reluctant to leave them here at our centre. Well, one of the first things you should understand is that here it is safe — very safe. Look around and you'll see that every room has padded (Q11) walls. Other centres have standard painted walls, but here, we have invested a lot to ensure your children will not hurt themselves when running around and possibly tripping over. This padding extends around all corners (Q12) — that is, the areas most likely to bruise and cut your active little child. So, you can rest assured that any accidents of a physical nature are not likely to happen here.
                Now, you don't want to dump your child at this centre and let them waste their lime. You want them to learn, and that’s one of the greatest assets of our establishment. Our staff are not only trained childcare workers, but all of them have a special skill (Q13), which they can imparl to your child, whether it be teaching the ABC, some basic mathematics, artistic skills, or physical education. We are particularly known for our pre-school literacy program and have a wealth of learning toys (Q14), specially designed to develop your child's potential.
                Of course, one concern many mothers have is that, in environments such as these, colds and flus and other viral nasties can be easily spread around. It’s a very legitimate concern, and one which we take seriously, and we pride ourselves on our precautions. For a start, unlike most centres which clean with standard detergents, we disinfect (Q15) every surface at the end of every day, using a special disinfectant wash. Some places just wipe surfaces daily with a damp cloth, but not us. And that’s just the start. We also physically check your children when they arrive every day, and if we feel your child is sick, we ask him or her to wear a face mask to ensure germs (Q16) are not transmitted. If your child is noticeably sick, then we ask you to take them back home to recover. This might sound a little unkind, but we hope parents can understand that these measures are for the benefit of all.
                Now, at Stanfield Childcare Centre we have excellent childcare officers, and let me briefly introduce them. We have Susan, Andrea, Bella, Cathy, Lisa, and Liz. They’re all fully trained and come with some individual assets which make them even better. Bella, for instance, knows children very well, having worked here for five years, and Cathy has her own family — two little girls — so she can talk to you with first-hand knowledge of what it’s really like to raise children (Q17). But getting back to Bella, she often relaxes here after work, spending long hours chatting to parents, as does Cathy in fact. But in terms of hours, nothing can compare to Andrea, who will sometimes spend the night here, staying in our overnight room (Q18). Why? Because this centre is very friendly, and simply a great place to be. Bella, for example, used to be quite shy herself but now is marvelous with the little kiddies, as outgoing as any of them. We let Cathy, though, deal with the particularly quiet and introverted children (Q19), since having her own family, she knows what can really bring them out.
                Of course, what better way to do this than with yummie homemade cakes, and Cathy often gets these from Bella, who can make some of the best in town (Q20). Yes, everyone here brings something special, which is why we’re one of the best childcare centres in the business.
                """,
            [
                new(11, "Note-Completion",
                    "> Complete the table. Write NO MORE THAN TWO WORDS for each answer.\n## Advantages of Stanfield Childcare Centre\n| | Detail | Another detail |\n| 1 | Walls are [1] | includes the [2] |\n| 2 | Teachers are able to teach a [3] | There are many special [4] |\n| 3 | They [5] surfaces daily | procedures to limit the spread of [6] |",
                    "Padded", "",
                    "Câu 11: “Look around and you'll see that every room has padded (Q11) walls.”\nCâu 12: “This padding extends around all corners (Q12) — that is, the areas most likely to bruise and cut your active little child.”\nCâu 13: “Our staff are not only trained childcare workers, but all of them have a special skill (Q13), which they can imparl to your child, whether it be teaching the ABC, some basic mathematics, artistic skills, or physical education.”\nCâu 14: “We are particularly known for our pre-school literacy program and have a wealth of learning toys (Q14), specially designed to develop your child's potential.”\nCâu 15: “For a start, unlike most centres which clean with standard detergents, we disinfect (Q15) every surface at the end of every day, using a special disinfectant wash.”\nCâu 16: “We also physically check your children when they arrive every day, and if we feel your child is sick, we ask him or her to wear a face mask to ensure germs (Q16) are not transmitted.”",
                    [], ["Padded", "Corners", "Special skill", "Learning toys", "Disinfect", "Germs"]),
                new(17, "Multiple-Choice",
                    "> Choose the correct letter, A, B or C. You may use a letter more than once.\nWhich childcare worker has her own children?",
                    "C", "really like to raise children",
                    "“Bella, for instance, knows children very well, having worked here for five years, and Cathy has her own family — two little girls — so she can talk to you with first-hand knowledge of what it’s really like to raise children (Q17).”",
                    [new("A", "Andrea", false), new("B", "Bella", false), new("C", "Cathy", true)], []),
                new(18, "Multiple-Choice",
                    "Which childcare worker often sleeps at the centre?",
                    "A", "staying in our overnight room",
                    "“But in terms of hours, nothing can compare to Andrea, who will sometimes spend the night here, staying in our overnight room (Q18).”",
                    [new("A", "Andrea", true), new("B", "Bella", false), new("C", "Cathy", false)], []),
                new(19, "Multiple-Choice",
                    "Which childcare worker is good with shy children?",
                    "C", "quiet and introverted children",
                    "“We let Cathy, though, deal with the particularly quiet and introverted children (Q19), since having her own family, she knows what can really bring them out.”",
                    [new("A", "Andrea", false), new("B", "Bella", false), new("C", "Cathy", true)], []),
                new(20, "Multiple-Choice",
                    "Which childcare worker is a good cook?",
                    "B", "make some of the best in town",
                    "“Of course, what better way to do this than with yummie homemade cakes, and Cathy often gets these from Bella, who can make some of the best in town (Q20).”",
                    [new("A", "Andrea", false), new("B", "Bella", true), new("C", "Cathy", false)], []),
            ]),
            new("Essay Writing",
                """
                You will hear a student, Eric, talking to his lecturer, Ms Harris, about essay writing.
                Eric: Hi, Ms Harris. Here we are, talking once again.
                Ms Harris: Well, I’m always willing to help out wherever possible. Is anything troubling you?
                Eric: Well, your advice last week about writing summaries was very useful, and I’m using these summaries a lot in order to prepare my final master’s thesis.
                Ms Harris: But you’re having problems, right?
                Eric: Yes, I have a few issues to discuss. Obviously I want a good essay, and I want to achieve high marks. But I’m not sure on the best way to start.
                Ms Harris: That’s an easy question. Start with a topic (Q21), but not one that I necessarily suggest, but one that you want to explore. You will always write better when doing so on a topic you are interested in, not one imposed upon you by others.
                Eric: Well, I’m interested in management theory.
                Ms Harris: Then pursue that. However, that alone is far too broad. Break it into various current (Q22) areas of discussion and relevance, then look more carefully at one of them — say, management and cultural differences, or management and motivation, or other aspects, such as the role of salary, group cohesion, or leadership.
                Eric: I would say I’m interested in group cohesion—that is, how people interact in the workplace.
                Ms Harris: Well, that’s a start, but you can’t then just write planlessly, without defining exactly what you intend to do within the area you’ve chosen. You’ll have to think of a thesis (Q23), and this statement could be of several types.
                Eric: Such as what?
                Ms Harris: Oh, you could argue a point, something that you believe in; or discuss an issue, looking at its various perspectives; or critique the opinions of others, pointing out the pitfalls and flaws. The thesis statement will make that very clear because it will say, in simple terms, what you intend to achieve in your essay.
                Eric: I see. And then I can just begin writing, right?
                Ms Harris: Wrong! [Uh?] If your essay is going to be clear, it needs to be logical and organised, and this means you’ll need an outline (Q24). This could be written as a flowchart, or spider graph — that is, a series of connected lines, but whatever shape the outline takes, there must be a sense of progress (Q25), in, more or less, a straight line, towards a goal.
                Eric: And then my essay will be good?
                Ms Harris: With such progression, definitely—as long as you do achieve everything that you set out to do, as specified in the beginning, okay?
                Eric: Well, Ms Harris, your advice about essay writing all sounds very useful: solid, and step by step, so I’ll certainly follow that. But can you tell me in more general terms, what constitutes the best essay?
                Ms Harris: Oh, there are many aspects (Q26) to consider, but one of the most important is certainly, original thinking. The best essays are written by people who think for themselves, and not just copy or imitate established views.
                Eric: I think I can do that.
                Ms Harris: But remember, you can’t just give a list of unsupported assertions. There needs to be support as well — a chain of logic linking each step in your argument. [Right] Yet that alone is not enough. Your argument may be logically sound, but is it practically so? For that, you need examples, from real-life (Q27), to illustrate your points or sub-points.
                Eric: I’ve got lots of examples from my course readings. I suppose I could use them.
                Ms Harris: But remember, whenever you use an example, or facts or figures that are not commonly known, you must give a reference. That’s an academic necessity (Q28), without which your writing will automatically fail.
                Eric: So, it’s necessary to give these. Right.
                Ms Harris: Absolutely—and with that, your essay will be fine, but always ensure that you format it clearly.
                Eric: What do you mean?
                Ms Harris: I mean the practical considerations, as written in the university style guide (Q29), such as leaving appropriate margins, using double spacing, Arial font, and so on. You see, your writing must look good, as well as be good.
                Eric: I can certainly do that.
                Ms Harris: And, finally, related to the previous point, you need to respect the number of words required. Your individual lecturers will give you a word-count figure, so follow what they say, making your essay neither too long, nor too short—perhaps 10% (Q30) either way should be acceptable. 15% was common when I was younger, but it’s a lot stricter now, and 20% would be pushing the boundaries just a little too far.
                Eric: I guess I can do all that. Thanks for your advice.
                """,
            [
                new(21, "Note-Completion",
                    "> Complete the flowchart. Write ONE WORD ONLY for each answer.\n## Foundation for Essay Writing\nDecide on [1] you like.",
                    "Topic", "Start with a topic",
                    "“Start with a topic (Q21), but not one that I necessarily suggest, but one that you want to explore.”",
                    [], ["Topic"]),
                new(22, "Note-Completion",
                    "↓\nFocus on [1] area of interest.",
                    "Current", "Break it into various current",
                    "“Break it into various current (Q22) areas of discussion and relevance, then look more carefully at one of them — say, management and cultural differences, or management and motivation, or other aspects, such as the role of salary, group cohesion, or leadership.”",
                    [], ["Current"]),
                new(23, "Note-Completion",
                    "↓\nWrite [1] statement.",
                    "Thesis", "have to think of a thesis",
                    "“You’ll have to think of a thesis (Q23), and this statement could be of several types.”",
                    [], ["Thesis"]),
                new(24, "Note-Completion",
                    "↓\nCreate [1].",
                    "Outline", "means you’ll need an outline",
                    "“] If your essay is going to be clear, it needs to be logical and organised, and this means you’ll need an outline (Q24).”",
                    [], ["Outline"]),
                new(25, "Note-Completion",
                    "↓\nEnsure this [1] clearly.",
                    "Progress", "must be a sense of progress",
                    "“This could be written as a flowchart, or spider graph — that is, a series of connected lines, but whatever shape the outline takes, there must be a sense of progress (Q25), in, more or less, a straight line, towards a goal.”",
                    [], ["Progress"]),
                new(26, "Note-Completion",
                    "> Complete the summary. Write NO MORE THAN TWO WORDS OR A NUMBER for each answer.\nThere are several [1] involved in producing a good essay. The writer must think independently and give [2] examples as support, each one with a reference (which is a [3]). The formatting must follow the [4] issued by the university, as well as the word count decided by the lecturer, although it can vary by [5].",
                    "Aspects", "",
                    "Câu 26: “Ms Harris: Oh, there are many aspects (Q26) to consider, but one of the most important is certainly, original thinking.”\nCâu 27: “For that, you need examples, from real-life (Q27), to illustrate your points or sub-points.”\nCâu 28: “That’s an academic necessity (Q28), without which your writing will automatically fail.”\nCâu 29: “Ms Harris: I mean the practical considerations, as written in the university style guide (Q29), such as leaving appropriate margins, using double spacing, Arial font, and so on.”\nCâu 30: “Your individual lecturers will give you a word-count figure, so follow what they say, making your essay neither too long, nor too short—perhaps 10% (Q30) either way should be acceptable.”",
                    [], ["Aspects", "Real-life", "Necessity", "Style guide", "10%/10 %/10 percent"]),
            ]),
            new("Geocentrism and Heliocentrism",
                """
                You will hear a lecturer discussing the history of people’s beliefs regarding whether the sun, or the Earth, is at the centre of the solar system.
                In the night sky, the stars appear to revolve around the Earth, rising in the east, and disappearing in the west. The Earth itself seems solid, fixed, and stable, and such common sense perception suggests that the Earth is the centre of the universe. This is known as ‘geo’ ‘centrism’, with geo meaning Earth, and all pre-modern civilisations drew this conclusion (Q31). We now know, of course, that the Earth revolves around the sun, and this is called ‘helio’ ‘centrism’, with helio meaning sun, but historically, it took quite a while for this to be deduced.
                As early as the third century BC, an ancient Greek astronomer, Aristarchus of Samos, proposed heliocentrism, but received little support from his peers. Similarly, throughout subsequent history, isolated individuals proposed this new idea, but again, no one was listening (Q32). Geocentrism just seemed too logical to refute. Geocentrism also fitted the views of the established Christian church, who could quote biblical passages such as ‘the world also shall be stable, that it be not moved’. Those who dared disagree were subject to accusations of heresy, often with dire punishments to follow.
                The trouble was, as the night sky was observed more closely, that simple revolution of the stars proved not so simple at all. In relation to the others stars, some steadily wandered in given directions, then sometimes reversed for months, and disappeared altogether. They were called planets, meaning ‘wanderers’. In addition, the position of the sun and moon altered slightly over the year, and comets, those mysterious glowing spots, would come and go. In order to predict the motion of the planets, and accurately serve the primary purpose of navigation for sailing ships, increasingly elaborate mathematical models were needed—a sure sign that something was not quite right (Q33).
                Heliocentrism, or the belief that the sun is the centre of the solar system, still needed a mathemalically-sound description before it could be scientifically accepted, and it was a Polish astronomer, Nicolaus Copernicus, who, in 1543, first published this. This event is sometimes referred to as the Copernican revolution (Q34). Copernicus himself certainly feared the consequences of his proof, knowing full well it might invoke the anger of the established church. Probably for this reason, he wailed until the last year of his life, when he was sick (Q35) and dying, to release his findings. In addition, the preface of the book, written by a respected member of the church, staled that the model was
                not necessarily correct. As a result of this, there was no ‘revolution" whatsoever—in fact, the book received scant attention (Q36) in the subsequent decades, apart from a few irate clergy men who angrily dismissed the whole scheme as irrelevant.
                Yet the following generations of astronomers did not always fare so well. The Italian scientist, Galileo, got into trouble, as did a fellow Italian, with the surname Bruno, Giordono Bruno (Q37). who was burnt at the stake, yet ultimately, nothing could slow the spread of heliocentrism across Europe. It formed the basis of lsaac Newton's great work on the motion of the planets — a work which implied that even the sun. around which the Earth circled, was itself in motion (Q38) around a common centre of gravity.
                No discourse about heliocentrism could finish without mentioning that, somewhat unbelievably, there still exists those today who choose to believe that the Earth is the centre of the universe. Modern geocentrism is usually the result of literal interpretations of the Bible (Q39), which is the cornerstone of these people's beliefs. They, therefore, also believe in creationism -- that is, that a God created everything, and while we may smile at this, it is sobering to consider that surveys have revealed that up to 10% of British people, 12% of Europeans. 20% (Q40) of the ESA, and 25% of the Middle East, still hold the belief that the sun revolves around the Earth. One can only wonder what Copernicus would have thought of this.
                """,
            [
                new(31, "Multiple-Choice",
                    "> Choose the correct letter, A, B or C.\nGeocentrism",
                    "A", "drew this conclusion",
                    "“This is known as ‘geo’ ‘centrism’, with geo meaning Earth, and all pre-modern civilisations drew this conclusion (Q31).”",
                    [new("A", "has a long history.", true), new("B", "is similar to heliocentrism.", false), new("C", "took some time to be deduced.", false)], []),
                new(32, "Multiple-Choice",
                    "Heliocentrism",
                    "B", "again, no one was listening",
                    "“Similarly, throughout subsequent history, isolated individuals proposed this new idea, but again, no one was listening (Q32).”",
                    [new("A", "was realised only recently.", false), new("B", "was not generally accepted.", true), new("C", "fitted the views of the church.", false)], []),
                new(33, "Multiple-Choice",
                    "The night sky",
                    "C", "something was not quite right",
                    "“In order to predict the motion of the planets, and accurately serve the primary purpose of navigation for sailing ships, increasingly elaborate mathematical models were needed—a sure sign that something was not quite right (Q33).”",
                    [new("A", "is relatively simple.", false), new("B", "remains basically the same.", false), new("C", "was once used for navigation.", true)], []),
                new(34, "Note-Completion",
                    "> Complete the notes. Write ONE WORD OR A NUMBER for each answer.\n## Nicolaus Copernicus\n- started the Copernican [1]",
                    "Revolution", "as the Copernican revolution",
                    "“This event is sometimes referred to as the Copernican revolution (Q34).”",
                    [], ["Revolution"]),
                new(35, "Note-Completion",
                    "- his book was published the year he was [1] and then passed away",
                    "Sick", "of his life, when he was sick",
                    "“Probably for this reason, he wailed until the last year of his life, when he was sick (Q35) and dying, to release his findings.”",
                    [], ["Sick"]),
                new(36, "Note-Completion",
                    "- this book generated little [1]",
                    "Attention", "book received scant attention",
                    "“As a result of this, there was no ‘revolution\" whatsoever—in fact, the book received scant attention (Q36) in the subsequent decades, apart from a few irate clergy men who angrily dismissed the whole scheme as irrelevant.”",
                    [], ["Attention"]),
                new(37, "Note-Completion",
                    "## Other scientists\n- Galileo was persecuted.\n- [1] was killed.",
                    "Bruno", "surname Bruno, Giordono Bruno",
                    "“The Italian scientist, Galileo, got into trouble, as did a fellow Italian, with the surname Bruno, Giordono Bruno (Q37).”",
                    [], ["Bruno"]),
                new(38, "Note-Completion",
                    "- even the sun was believed to be in [1]",
                    "Motion", "circled, was itself in motion",
                    "“around which the Earth circled, was itself in motion (Q38) around a common centre of gravity.”",
                    [], ["Motion"]),
                new(39, "Note-Completion",
                    "## Modern geocentrism\n- based on the [1]\n- Believers also support creationism.",
                    "Bible", "interpretations of the Bible",
                    "“Modern geocentrism is usually the result of literal interpretations of the Bible (Q39), which is the cornerstone of these people's beliefs.”",
                    [], ["Bible"]),
                new(40, "Note-Completion",
                    "- [1] of Americans believe in this.",
                    "20%/20 %/20 percent", "people, 12% of Europeans. 20%",
                    "“They, therefore, also believe in creationism -- that is, that a God created everything, and while we may smile at this, it is sobering to consider that surveys have revealed that up to 10% of British people, 12% of Europeans. 20% (Q40) of the ESA, and 25% of the Middle East, still hold the belief that the sun revolves around the Earth.”",
                    [], ["20%/20 %/20 percent"]),
            ]),
        ],
        // ----- Practice Test 03
        [
            new("Employment Agency Application",
                """
                You will hear a young student, Andrew, ringing an employment agency, enquiring about their services.
                Andrew: Hello. Is this the Triple A Employment agency? .
                Woman: Yes.
                Andrew: Hi. I rang before. My name’s Andrew. Andrew Peterson (Example). I rang you earlier and gave you my personal details. If you remember, I’m that student looking for work during the summer holidays.
                Woman: Oh, sure. Actually, I have your file right here. But... we still need to add some further information.
                Andrew: Yeah, that’s what they told me, and that’s why I’m ringing. What do you need to know?
                Woman: Well, we have to know your main level of education. It’s a degree, I suppose.
                Andrew: Yes, but I’m still doing it, in engineering (Q1). It’s quite interesting. Some of my friends are studying computing though, so I’m interested in that, also.
                Woman: Well, I’ll just write in your main degree subject. Engineering. We usually have a demand in computing though. Have you worked with computers before? Andrew: No. I just do some programming for fun at the university, but I almost got a job as a computer designer once. Actually, the only job I’ve ever had was as a car salesman (Q2), believe it or not.
                Woman: Well, at least you’ve had experience dealing with customers. What about hobbies though? Sometimes they can help develop useful skills.
                Andrew: Ummm ... in my free time I don’t do much — mostly study. I play chess (Q3) occasionally at the university chess club. That’s right next to the tennis courts, but I’m not interested in that.
                Woman: Chess helps develop analytical skills, so I’ll put that down. Of course, it’s your main skills that employers want to know about. What would you say they are?
                Andrew: Well, I’m in my third year now, studying electrical machines and generating systems, but I’d say electronics (Q4) is my best skill— much better than, say, my machine skills, which aren’t so good, actually.
                Woman: Okay ... machine skills are in demand, but so too are electronic ones, so we might be able to find you a part-time job in that field. But what sort of money do you expect to got?
                Andrew: Oh, anything really. I’d want the standard payment, let’s say. What’s normal? 1,000 a month? 1,500?
                Woman: I’ll just put $1,200 (Q5), okay?
                Andrew: That’s fine by me.
                Woman: When can you start? Say, within two days?
                Andrew: Easily! Actually, less. In fact, just give me a ring, and I’ll be able to start immediately (Q6), although I admit it’ll take me a few days to get used to getting up early in the morning.
                Woman: Okay! That’s just about it, unless you’d like to add anything else which may help with your application?
                Andrew: Ah, not really. I ride a motorbike, but that’s unimportant. I’m friendly, but every applicant claims that, right? I can speak another language.
                Woman: Ah, that might be useful, depending on the language. Is it Chinese? A Chinese speaker would go down well.
                Andrew: Spanish (Q7), I’ m afraid. You see, I grew up with some friends who came from South America.
                Woman: Okay, I’ll write that down, but I don’t think it will help that much, sorry to say.
                Andrew: Well, thanks for your help, and hopefully I’ll get a job soon, but can I just ask one more question? [Sure] What, basically, are employers looking for when they Interview someone?
                Woman: Oh, many things. Being hardworking, diligent, and focused on your job is good, but surprisingly, it often means you can’t see the bigger picture, or provide suggestions which help the company move forward. That requires thinking for yourself, outside the box as they say, and being free of the standard ways of approaching tasks (Q8). Employers certainly value that.
                Andrew: I guess experience must help, though?
                Woman: It depends. If it involved a routine job, one which didn’t exercise your mind, it might not mean that much at all. But since companies are basically composed of people, it is important to be able to get along with others (Q9). There’s no point in hiring someone whom the other employees don’t like, right? That just causes problems — in fact, I would say that being friendly and approachable ranks far more highly than your academic qualifications.
                Andrew: Okay, and that’s all assessed at the interview, right?
                Woman: Yes, and your qualifications, experience, and approach to the job, such as whether you can do different things, work overtime, or do long hours as needed. But those latter qualities are pretty much standard. What may be more important is based on the fact that things inevitably go wrong. Mistakes are made, and someone’s got to fix them (Q10) in a way that creates the least disturbance. People with demonstrated abilities to do this are certainly regarded highly.
                Andrew: I see. That’s very interesting
                """,
            [
                new(1, "Note-Completion",
                    "> Complete the form. Write NO MORE THAN TWO WORDS OR A NUMBER for each answer.\n## Client Details\nName: Andrew Peterson (Example)\n- Educational qualification: degree in [1]",
                    "engineering", "still doing it, in engineering",
                    "“Andrew: Yes, but I’m still doing it, in engineering (Q1).”",
                    [], ["engineering"]),
                new(2, "Note-Completion",
                    "- Previous job: [1]",
                    "car salesman", "ever had was as a car salesman",
                    "“Actually, the only job I’ve ever had was as a car salesman (Q2), believe it or not.”",
                    [], ["car salesman"]),
                new(3, "Note-Completion",
                    "- Hobbies: [1]",
                    "chess/playing chess/play chess", "I play chess",
                    "“I play chess (Q3) occasionally at the university chess club.”",
                    [], ["chess/playing chess/play chess"]),
                new(4, "Note-Completion",
                    "- Main skills: [1]",
                    "electronics", "but I’d say electronics",
                    "“Andrew: Well, I’m in my third year now, studying electrical machines and generating systems, but I’d say electronics (Q4) is my best skill— much better than, say, my machine skills, which aren’t so good, actually.”",
                    [], ["electronics"]),
                new(5, "Note-Completion",
                    "- Expected salary ($): [1]",
                    "1200/1,200", "Woman: I’ll just put $1,200",
                    "“Woman: I’ll just put $1,200 (Q5), okay?”",
                    [], ["1200/1,200"]),
                new(6, "Note-Completion",
                    "- Can start: [1]",
                    "immediately", "be able to start immediately",
                    "“In fact, just give me a ring, and I’ll be able to start immediately (Q6), although I admit it’ll take me a few days to get used to getting up early in the morning.”",
                    [], ["immediately"]),
                new(7, "Note-Completion",
                    "- Other languages: [1]",
                    "Spanish/speaks Spanish", "Andrew: Spanish",
                    "“Andrew: Spanish (Q7), I’ m afraid.”",
                    [], ["Spanish/speaks Spanish"]),
                new(8, "Multiple-Choice",
                    "> Choose THREE letters from the list, A-G.\nWhich THREE qualities do employers most value in their staff?",
                    "A,E,F", "",
                    "“That requires thinking for yourself, outside the box as they say, and being free of the standard ways of approaching tasks (Q8).”\n“But since companies are basically composed of people, it is important to be able to get along with others (Q9).”\n“Mistakes are made, and someone’s got to fix them (Q10) in a way that creates the least disturbance.”",
                    [new("A", "Problem-solving skills", true), new("B", "Diligence", false), new("C", "Experience", false), new("D", "Flexible hours", false), new("E", "Independent thinking", true), new("F", "Good personality", true), new("G", "Qualifications", false)], []),
            ]),
            new("Fit for Life Health Centre",
                """
                You will hear the manager of a fitness centre giving information about the centre to some new customers.
                Hello everyone, and welcome to the "Fit for Life" Health Centre — a place which, as the name suggests, is not just for short-term solutions, but rather, intends to put you on a sensible and achievable looting for the rest of your life. And that's how we’re different. For example, we could immediately put you on a harsh exercise program, expeeling you to work out every day, but such a plan would see you quickly lose interest. That’s why the initial step is a oneand-a-half-hour consultation (Q11), in which your lifestyle, current situation, and long-term goals, are all thoroughly analysed.
                Now, an important part of this consultation involves analysing what you eat. There's no point exercising here, and losing weight, then pulling it all back on, later. You will need to show self-control and discipline in your diet (Q12), and we'll work on that. Similarly, we’ll put you on an exercise regime suitable for your level of fitness, so that will involve a test (Q13), where we will take you through some activities, then measure your heart rate and blood pressure to determine how fit you are. This will be monitored during every subsequent consultation, along with your exercise schedule, and that occurs monthly (Q14), and not half-yearly, as with many other centres.
                As to our actual exercise machines and programs, you will have to decide whether it is muscle mass, stamina, or general fitness, that you want to develop. Think about which of these three (Q15) you want to target, and we'll design a specific program for you – but remember, bulging muscles aren’t necessarily suitable for everyone. Sometimes it's better to think in terms of two simple concepts: muscle definition and stamina; or, if you are female, being fit and healthy, in both mind and body.
                Now, if you’re going to work out at this gym. you’ll need to think about your reasons for exercising, so let's consider that in more detail. Muscle mass is certainly popular with the guys, probably seeking, to impress the girls, and with muscles comes the confidence to do that, right? Well, for that, you'll need our high-stress weight units (Q16), where pumping iron is all the rage. Moving, on to other benefits, one of the main ones is beating the tension of life, right, and the longer the exercise is, the greater the rewards in this respect. Thus, playing squash can certainly help, and so can swimming, but what’s much better, as every jogger will tell you, is their activity, so we have ample jogging machines (Q17), and they’re always popular. They can provide good fitness too, as can the yoga classes; however, again, let’s not forget playing squash (Q18), which, I would say, is the optimum way to improve your general wellbeing. Such an active, energetic game, plus the competitive element, drives you forward into high levels of health and fitness. These, of course, are the ultimate purposes of being here, but remember, the centre is full of like- minded people, all of whom are interesting to meet, and valuable sources of information.
                The yoga classes have a pre- and post-meeting session, so you’ll certainly meet others there, although they’ll all be yoga enthusiasts, which limits the range somewhat. But whether doing yoga, swimming, or exercising, everyone showers, right, so those facilities are where you’ll hear all sorts of interesting conversations, and really get to know people (Q19) —not like the front-desk area, which is mostly empty as patrons go immediately inside to do their exercise. Of course, the front desk can answer all your questions, and has information brochures, and such like, but for knowing more about a greater variety of subjects and community concerns, look at the notice board in the yoga studio (Q20), where there’s a huge array of papers, leaflets, and articles, all for you to read and consider.
                """,
            [
                new(11, "Note-Completion",
                    "> Answer the questions. Write ONE WORD ONLY for each answer.\nWhat does the centre provide first? [1]",
                    "consultations/consultation", "consultation",
                    "“That’s why the initial step is a oneand-a-half-hour consultation (Q11), in which your lifestyle, current situation, and long-term goals, are all thoroughly analysed.”",
                    [], ["consultations/consultation"]),
                new(12, "Note-Completion",
                    "What is important to control? [1]",
                    "diet", "and discipline in your diet",
                    "“You will need to show self-control and discipline in your diet (Q12), and we'll work on that.”",
                    [], ["diet"]),
                new(13, "Note-Completion",
                    "What will be used to assess members’ fitness level? [1]",
                    "test", "so that will involve a test",
                    "“Similarly, we’ll put you on an exercise regime suitable for your level of fitness, so that will involve a test (Q13), where we will take you through some activities, then measure your heart rate and blood pressure to determine how fit you are.”",
                    [], ["test"]),
                new(14, "Note-Completion",
                    "How often is the exercise schedule reviewed? [1]",
                    "monthly", "and that occurs monthly",
                    "“This will be monitored during every subsequent consultation, along with your exercise schedule, and that occurs monthly (Q14), and not half-yearly, as with many other centres.”",
                    [], ["monthly"]),
                new(15, "Note-Completion",
                    "How many exercise programs are available? [1]",
                    "three/3", "about which of these three",
                    "“Think about which of these three (Q15) you want to target, and we'll design a specific program for you – but remember, bulging muscles aren’t necessarily suitable for everyone.”",
                    [], ["three/3"]),
                new(16, "Multiple-Choice",
                    "> Write the correct letter, A-G.\nWhich place is best for developing confidence?",
                    "C", "our high-stress weight units",
                    "“Well, for that, you'll need our high-stress weight units (Q16), where pumping iron is all the rage.”",
                    [new("A", "jogging machines", false), new("B", "Yoga studio", false), new("C", "Weight units", true), new("D", "Front-desk area", false), new("E", "Squash courts", false), new("F", "Shower blocks", false), new("G", "Swimming pool", false)], []),
                new(17, "Multiple-Choice",
                    "Which place is best for reducing stress?",
                    "A", "we have ample jogging machines",
                    "“Thus, playing squash can certainly help, and so can swimming, but what’s much better, as every jogger will tell you, is their activity, so we have ample jogging machines (Q17), and they’re always popular.”",
                    [new("A", "jogging machines", true), new("B", "Yoga studio", false), new("C", "Weight units", false), new("D", "Front-desk area", false), new("E", "Squash courts", false), new("F", "Shower blocks", false), new("G", "Swimming pool", false)], []),
                new(18, "Multiple-Choice",
                    "Which place is best for building fitness?",
                    "E", "not forget playing squash",
                    "“They can provide good fitness too, as can the yoga classes; however, again, let’s not forget playing squash (Q18), which, I would say, is the optimum way to improve your general wellbeing.”",
                    [new("A", "jogging machines", false), new("B", "Yoga studio", false), new("C", "Weight units", false), new("D", "Front-desk area", false), new("E", "Squash courts", true), new("F", "Shower blocks", false), new("G", "Swimming pool", false)], []),
                new(19, "Multiple-Choice",
                    "Which place is best for meeting others?",
                    "F", "and really get to know people",
                    "“But whether doing yoga, swimming, or exercising, everyone showers, right, so those facilities are where you’ll hear all sorts of interesting conversations, and really get to know people (Q19) —not like the front-desk area, which is mostly empty as patrons go immediately inside to do their exercise.”",
                    [new("A", "jogging machines", false), new("B", "Yoga studio", false), new("C", "Weight units", false), new("D", "Front-desk area", false), new("E", "Squash courts", false), new("F", "Shower blocks", true), new("G", "Swimming pool", false)], []),
                new(20, "Multiple-Choice",
                    "Which place is best for finding information?",
                    "B", "board in the yoga studio",
                    "“Of course, the front desk can answer all your questions, and has information brochures, and such like, but for knowing more about a greater variety of subjects and community concerns, look at the notice board in the yoga studio (Q20), where there’s a huge array of papers, leaflets, and articles, all for you to read and consider.”",
                    [new("A", "jogging machines", false), new("B", "Yoga studio", true), new("C", "Weight units", false), new("D", "Front-desk area", false), new("E", "Squash courts", false), new("F", "Shower blocks", false), new("G", "Swimming pool", false)], []),
            ]),
            new("Promotion Candidates",
                """
                You will hear two faculty directors talking about which person in their university to promote.
                Dir. A: Okay, we’ve got to decide who to promote to Leading Education Officer.
                Dir. B: Someone from the arts faculty, I suppose.
                Dir. A: Well, it can be from any faculty, since the position requires more general skills: handling personnel, settling disputes, and motivating them (Q21) to focus on the task. It was the last position which involved computer knowledge, not this one.
                Dir. B: Surely computer knowledge would help. So too would knowledge in the arts.
                Dir. A: Sure, it would help, but the key criterion is being able to direct the staff appropriately.
                Dir. B: So, it doesn’t matter then from which faculty we select our candidates?
                Dir. A: Not really, but I’ve already looked at those from computing, and rejected them all.
                Dir. B: Why?
                Dir. A: They’ll all too new, lacking in sufficient experience, whereas these ones from the business faculty are longtimers, so we’ll take someone from there (Q22).
                Dir. B: I suppose you’re right. The arts faculty doesn’ t present much in the way of suitable candidates either.
                Dir. A: But we’ll still have to train the person—teach the ropes, as they say. And he or she will have to expect to do overtime (Q23), as needed.
                Dir. B: Of course. It can get so busy that, if we were open on the weekend, they’d have to work then as well.
                Dir. A: Just as well we’re a Monday to Friday university, right?
                Dir. B: Right! But are you sure these people will actually want the job? The salary isn’t such an improvement on their current ones.
                Dir. A: I know, but there are benefits. You get overtime rates, a nice place to put your car (Q24), as well as additional petrol money if you drive for company purposes, which they’ll probably be required to do.
                Dir. B: But those benefits are quite limited, especially given all the work and responsibility involved. People often don’t like that. They prefer the creative freedom of less-senior teaching positions.
                Dir. A: Yeah I know, but these candidates should realise that if they do this job well, there’ll be more promotions down the line (Q25). You know how everyone likes having their own office, right?
                Dir. B: Sure.
                Dir. A: Well, that would come after a few years, if they’re prepared to work hard and grow with the university.
                Dir. B: Yes, that should attract these people.
                Dir. A: Well, that’s enough talk about the job. What about the actual candidates? How many do we have?
                Dir. B: Ah, I’ve narrowed it down to four—ah, just using their first names, that’s Steven, Abdul, Lek, and Oscar. As you said, there’s quite a bit of experience between them, about 34 years in all.
                Dir. A: What’s the exact breakdown of figures?
                Dir. B: Abdul and Steven both have seven years (Q26), Lek has one more, and Oscar is the most experienced, at 12.
                Dir. A: But who’s the most qualified?
                Dir. B: Steven and Abdul have an MBA — sorry! Abdul’s got something called a M.B.P (Q27). — some foreign thing which translates as Master of Business Practice.
                Dir. A: I’m not sure what that is, but does he do the job well?
                Dir. B: Very well, apparently — better than Lek and Oscar, who hold a degree and some certificates, respectively. But we have to think about any drawbacks — y’know, possible issues with any of them. I asked their respective deans for feedback, and I found out that Steven, the younger one, drinks a bit.
                Dir. A: So, he has a problem with alcohol?
                Dir. B: No, he never drinks to excess, but at the bar he’s often expressed his intention of moving on, of teaching abroad.
                Dir. A: Ah, he’s not stable (Q28).
                Dir. B: Not stable at all, apparently. We’ll never know for how long he’ll hold the job.
                Dir. A: We need stable personnel, and people without family problems, or sick relatives, like the last guy we promoted. What about Abdul then? Will he do?
                Dir. B: He might do, except his English language ability is limited. It’s functional, but a bit broken, and meaning is sometimes lost. That’s not the problem with the next candidate, Lek, who has good language ability, but this job involves handling people, and his dean says Lek’s attitude is bad (Q29).
                Dir. A: In what way?
                Dir. B: His manners are okay, and he’s interested in his job, but he believes there should always be adequate leisure in life. He definitely won’t work overtime and complains a lot already about his job, but this last candidate, Oscar, is probably not the right one, either.
                Dir. A: Why not? Not another problem with language?
                Dir. B: His first language isn’t English, but he speaks it well enough. He’s stable, with a good attitude, but his age is the problem.
                Dir. A: Age is not a problem. That would be ageism, and I don’t believe in that.
                Dir. B: But with his age comes health problems (Q30) as well, and serious ones at that. Dir. A: Oh, that might be an issue then. Advertisements
                """,
            [
                new(21, "Multiple-Choice",
                    "> Choose the correct letter, A, B or C.\nThe position needs someone good at",
                    "B", "disputes, and motivating them",
                    "“A: Well, it can be from any faculty, since the position requires more general skills: handling personnel, settling disputes, and motivating them (Q21) to focus on the task.”",
                    [new("A", "Computers.", false), new("B", "Dealing with people.", true), new("C", "Arts.", false)], []),
                new(22, "Multiple-Choice",
                    "The directors will select someone from the faculty of",
                    "C", "we’ll take someone from there",
                    "“A: They’ll all too new, lacking in sufficient experience, whereas these ones from the business faculty are longtimers, so we’ll take someone from there (Q22).”",
                    [new("A", "Arts.", false), new("B", "Computing.", false), new("C", "Business.", true)], []),
                new(23, "Multiple-Choice",
                    "The position will require the person to",
                    "A", "have to expect to do overtime",
                    "“And he or she will have to expect to do overtime (Q23), as needed.”",
                    [new("A", "Work long hours.", true), new("B", "Train others.", false), new("C", "Do weekend work.", false)], []),
                new(24, "Multiple-Choice",
                    "The position will come with a",
                    "B", "a nice place to put your car",
                    "“You get overtime rates, a nice place to put your car (Q24), as well as additional petrol money if you drive for company purposes, which they’ll probably be required to do.”",
                    [new("A", "Car.", false), new("B", "Parking space.", true), new("C", "Much better salary.", false)], []),
                new(25, "Multiple-Choice",
                    "The best aspect of the job is it",
                    "C", "more promotions down the line",
                    "“A: Yeah I know, but these candidates should realise that if they do this job well, there’ll be more promotions down the line (Q25).”",
                    [new("A", "Gives more responsibility.", false), new("B", "Comes with a private office.", false), new("C", "Is a step to higher positions.", true)], []),
                new(26, "Note-Completion",
                    "> Complete the table. Write NO MORE THAN TWO WORDS OR A NUMBER for each answer.\n| Candidates | Steven | Abdul | Lek | Oscar |\n| Years of experience | [1] | 7 | 8 | 12 |\n| Qualification | MBA | [2] | degree | Certificates |\n| Possible concerns | [3] | limited English | [4] | [5] |",
                    "7", "",
                    "Câu 26: “B: Abdul and Steven both have seven years (Q26), Lek has one more, and Oscar is the most experienced, at 12.”\nCâu 27: “B.P (Q27).”\nCâu 28: “A: Ah, he’s not stable (Q28).”\nCâu 29: “That’s not the problem with the next candidate, Lek, who has good language ability, but this job involves handling people, and his dean says Lek’s attitude is bad (Q29).”\nCâu 30: “B: But with his age comes health problems (Q30) as well, and serious ones at that.”",
                    [], ["7", "MBP", "not stable", "bad attitude", "health problems"]),
            ]),
            new("Caves",
                """
                You will hear a lecturer talking about caves.
                If there is one natural feature which has long fascinated man, it is caves -- those natural underground spaces into which people can enter. No known cave in the world can exist without it being extensively explored, whether it be in remote areas, such as the Clearwater Cave in Borneo, or immensely long and difficult, such as Mammoth Cave in America, or perhaps the most challenging: those caves below the water table, full with water -- in which ease the exploration is known as cave diving. Whatever the ease, if the caves are known, as complex and difficult as they usually are (Q31), they will be explored.
                The formal name for the study of caves is speleology — and involves many disciplines, such as chemistry, geology, biology, and cartography, or the science of making accurate maps, since the largest caves can be hundreds of kilometers long and highly complicated. If the exploration is just for fun, the activity is known as caving, but with the difficulties and dangers involved, the average caver is often involved with one of these speleological sciences (Q32).
                As for the number of caves in the world, research suggests that only a fraction have been found and documented, mostly in the areas in which caving has long been a popular activity, such as in America, France, or Australia. China, for example, has huge areas of limestone bedrock—prime material for cave formation—and logically must contain among the largest number of caves in the world (Q33), yet only few are documented due to the lack of interest in caving there. Thus, as exploration continues, new caves will be discovered, and it is likely that the numbers could radically change in the future.
                With caves being such mysterious and intriguing places, the obvious question concerns how they form. The most common cause is the effect of slightly acidic water in a process called 'dissolution'. Here, water seeps into the ground, and down through rock masses. If this rock is soluble, the water dissolves some of it, and over time, the passage expands to become a cave, or cave system. The largest and most common of these involves limestone (Q34), although other materials are possible, including gypsum, marble, and even
                salt.
                Now, if the cave is formed at the same lime as the rock, it is called a primary cave, and the most common of these are lava tubes. When lava from volcanoes flows downhill, the topmost surface cools and solidifies (Q35) first, leaving the hotter lava to continue to flow beneath. If most of this eventually flows out, a hollow tube is left. The country Iceland, has some excellent caves of this type, and even far-flung Australia has a few. Finally, there are sea caves, formed from waves pounding into coastal cliffs, and eroding into fault lines (Q36), or softer rock. These caves are usually the shortest, about 50 meters at most, since the erosive action of the waves can only reach a certain distance.
                However, it is limestone eaves which will always be the most interesting. This is due to the presence of limestone formations. As the groundwater seeps downward through the ceiling of the caves, it encounters a different pressure and temperature, causing it to deposit a small amount of its dissolved calcium (Q37) carbonate. Over time, through the action of millions of drops, this deposition process results in ever- growing masses, known as stalactites of hanging from the ceiling), or stalagmites (if growing from the floor). Alternatively, the water may flow over a large surface of rock, forming flowstone (Q38), and with other sorts of processes, can result in beautiful milky-white formations of astonishing complexity.
                One of the best examples of this, as well as of what surprising discoveries may yet await, is the Lechuguilla Cave in New Mexico. In the 1950s, some cavers heard the sound of wind underneath some large boulders on the cave floor, a clear sign of a deeper passageway. It look until 1984 for a group of cavers to gain permission to start digging, and two years later, in 1986 (Q39) they broke through into a walkable passageway —unlocking, one of the longest cave systems in the world, the deepest in America, and some of the most beautiful formations ever found, Unusually, many of these were yellow with sulphur, suggesting that the caves were a result of hydrogen-sulfide from nearby oil deposits. This was forced through fracture lines, combining with existing groundwater to form sulfuric acid, dissolving the limestone from the bottom up (Q40), instead of the normal top-down seepage which characterises most limestone cave formation.
                """,
            [
                new(31, "Multiple-Choice",
                    "> Choose the correct letter, A, B or C.\nCaves are",
                    "C", "difficult as they usually are",
                    "“Whatever the ease, if the caves are known, as complex and difficult as they usually are (Q31), they will be explored.”",
                    [new("A", "Often ignored.", false), new("B", "Mostly in remote areas.", false), new("C", "Often difficult to explore.", true)], []),
                new(32, "Multiple-Choice",
                    "People who explore caves",
                    "C", "these speleological sciences",
                    "“If the exploration is just for fun, the activity is known as caving, but with the difficulties and dangers involved, the average caver is often involved with one of these speleological sciences (Q32).”",
                    [new("A", "Mostly need to know about cartography.", false), new("B", "Enjoy overcoming the difficulties.", false), new("C", "Usually know about cave sciences.", true)], []),
                new(33, "Multiple-Choice",
                    "China has",
                    "A", "number of caves in the world",
                    "“China, for example, has huge areas of limestone bedrock—prime material for cave formation—and logically must contain among the largest number of caves in the world (Q33), yet only few are documented due to the lack of interest in caving there.”",
                    [new("A", "Probably the most undiscovered caves.", true), new("B", "A growing number of cave explorers.", false), new("C", "Some of the best documented caves.", false)], []),
                new(34, "Note-Completion",
                    "> Complete the table and notes. Write NO MORE THAN TWO WORDS OR A NUMBER for each answer.\n## Three Main Reasons for Cave Formation\n| Dissolution | Volcanic lava tubes | Action of waves |\n| mainly involves [1] | topmost surface cools down and [2], hotter lava continues to flow beneath | waves pound into cliffs then erode into [3] or less rigid rocks |",
                    "limestone", "",
                    "Câu 34: “The largest and most common of these involves limestone (Q34), although other materials are possible, including gypsum, marble, and even”\nCâu 35: “When lava from volcanoes flows downhill, the topmost surface cools and solidifies (Q35) first, leaving the hotter lava to continue to flow beneath.”\nCâu 36: “Finally, there are sea caves, formed from waves pounding into coastal cliffs, and eroding into fault lines (Q36), or softer rock.”",
                    [], ["limestone", "solidifies", "fault lines"]),
                new(37, "Note-Completion",
                    "## Limestone caves\n- often have formations made of [1] carbonate",
                    "calcium", "of its dissolved calcium",
                    "“As the groundwater seeps downward through the ceiling of the caves, it encounters a different pressure and temperature, causing it to deposit a small amount of its dissolved calcium (Q37) carbonate.”",
                    [], ["calcium"]),
                new(38, "Note-Completion",
                    "- e.g. stalactites, stalagmites, and [1]",
                    "flowstone", "of rock, forming flowstone",
                    "“Alternatively, the water may flow over a large surface of rock, forming flowstone (Q38), and with other sorts of processes, can result in beautiful milky-white formations of astonishing complexity.”",
                    [], ["flowstone"]),
                new(39, "Note-Completion",
                    "## e.g. Lechuguilla\n- finally revealed in [1]",
                    "1986", "and two years later, in 1986",
                    "“It look until 1984 for a group of cavers to gain permission to start digging, and two years later, in 1986 (Q39) they broke through into a walkable passageway —unlocking, one of the longest cave systems in the world, the deepest in America, and some of the most beautiful formations ever found, Unusually, many of these were yellow with sulphur, suggesting that the caves were a result of hydrogen-sulfide from nearby oil deposits.”",
                    [], ["1986"]),
                new(40, "Note-Completion",
                    "- interestingly, formed from the [1]",
                    "bottom up", "limestone from the bottom up",
                    "“This was forced through fracture lines, combining with existing groundwater to form sulfuric acid, dissolving the limestone from the bottom up (Q40), instead of the normal top-down seepage which characterises most limestone cave formation.”",
                    [], ["bottom up"]),
            ]),
        ],
        // ----- Practice Test 04
        [
            new("Exercise Habits Survey",
                """
                You will hear a survey company representative ringing a person to obtain some information.
                Rep.: Hello?
                Person: Hello? Who is this?
                Rep.: Hello. I’m a representative of the Tallyho Survey Company, and I’d like to ask you a few questions regarding exercise (Example).
                Person: Oh, that’s an interesting subject.
                Rep.: Yes, we think so, too.
                Person: But I’m afraid I’m a bit busy at the moment.
                Rep.: Don’t worry. This will only take about four minutes at the most. It’s 10:25 (Q1) now, so it will all be over by 10:30.
                Person: Well ... alright, if it’s that short.
                Rep.: It will be. So, one of the first things I need to know is where you are — that is, which suburb or area of the city? The last client was in Blackburn, for example.
                Person: Blackburn. That’s close to me. I’m in Box Hill (Q2).
                Rep.: Another eastern suburb then. I have a friend in Box Hill, too. Interesting place. Now, I need your approximate age for this survey. Are you younger than 20, between 20 and 29, 30 and 39, and so on?
                Person: I’ll turn 40 in a few months, so that puts me in the 40 to 49 age group.
                Rep.: Well, that’s in a few months, so right now you’re in the 30 to 39 (Q3).
                Person: Oh, right. So put that then.
                Rep.: Okay. Now, I need to know your occupation. The last caller was a housewife, for example; the one before that a teacher.
                Person: I used to be a teacher, too, teaching cookery.
                Rep.: And now?
                Person: Now you can just put ‘domestic duties (Q4)’. Actually, I hope to begin a new job soon, as a cook, but that won’t be for some time yet. I have to wait for my husband’s restaurant to open.
                Rep.: Cook? That sounds interesting, but it’s ‘domestic duties’ for now. Okay, that just leaves some information about your family. This is not obligatory at all, so if you don’t want to answer, that’s fine.
                Person: What sort of information, exactly?
                Rep.: Oh, it’s very broad. Married, with children; single mother, that sort of thing. The last customer said she was a single mother.
                Person: I’m married, and not a mother. Put ‘married, no children (Q5)’.
                Rep.: I’m married with children, myself. But I’ll put in your details, and that finishes the profile, and just l eaves the actual survey itself, if you’re ready to proceed.
                Rep.: Alright, let’s begin the survey now, about your exercise habits.
                Person: I’m afraid I don’t exercise much at all.
                Rep.: Well, the main question is in what form you take your exercise, however little that may be — for example, in just cleaning. Do you clean the house?
                Person: My husband does the cleaning, actually, but I walk (Q6) to the supermarket and shops very often, up to four times a week.
                Rep.: I’ll put that then, unless there’s something else.
                Person: Nothing else, really. But I diet. I’m very strict about what I eat. Oh, and I do yoga, although that’s not very energetic—more a form of relaxation, and to tighten (Q7) my muscles.
                Rep.: They’re both important, of course, but what about sport? Do you undertake any sporting activities? This could be very infrequent. In the past, for example.
                Person: My husband plays basketball at the local school, and I sometimes watch. When he was younger he was in a basketball team, but I never participated.
                Rep.: Have you done anything at all?
                Person: I used to hike (Q8) in a nearby national park.
                Rep.: Well that’s a definite physical activity, so I’ll put that—but not basketball. Alright, that just leaves future exercise intentions. Do you plan, or expect to do, at some stage, any form of exercise?
                Person: I once dreamt of doing modern dance, but that’s never going to happen. Realistically, I’m thinking about going swimming (Q9), at the local aquatic centre, although my husband thinks we should just jog. I can’t see myself doing that, though—too tiring.
                Rep.: I can understand. I used to jog, too, and it really makes you sweat. I’d say swimming’s a much better option.
                Person: But I’ll be starting this job as a cook in my husband’s restaurant. I imagine I’ll be very tired doing all those late shifts. But if I have any energy(Q10) left over, I might go to the aquatic centre to release some stress.
                Rep.: Alright. Well, that’s the end of the survey. Thank you very much for your time.
                """,
            [
                new(1, "Note-Completion",
                    "> Complete the form. Write NO MORE THAN THREE WORDS OR NUMBERS for each answer.\n## Survey Form\nDealing with: exercise (Example)\n- Time contacted: [1]",
                    "10.25/10.25 am", "It’s 10:25",
                    "“It’s 10:25 (Q1) now, so it will all be over by 10:30.”",
                    [], ["10.25/10.25 am"]),
                new(2, "Note-Completion",
                    "- Suburb: [1]",
                    "Box Hill", "I’m in Box Hill",
                    "“I’m in Box Hill (Q2).”",
                    [], ["Box Hill"]),
                new(3, "Note-Completion",
                    "- Age group: [1]",
                    "30 to 39/30-39", "now you’re in the 30 to 39",
                    "“: Well, that’s in a few months, so right now you’re in the 30 to 39 (Q3).”",
                    [], ["30 to 39/30-39"]),
                new(4, "Note-Completion",
                    "- Occupation: [1]",
                    "domestic duties", "can just put ‘domestic duties",
                    "“Person: Now you can just put ‘domestic duties (Q4)’.”",
                    [], ["domestic duties"]),
                new(5, "Note-Completion",
                    "- Family: [1]",
                    "married, no children", "Put ‘married, no children",
                    "“Put ‘married, no children (Q5)’.”",
                    [], ["married, no children"]),
                new(6, "Note-Completion",
                    "> Complete the summary. Write ONE WORD ONLY for each answer.\nThe subject undertakes exercise by regularly [1]. She does yoga in order to relax and [2] her muscles. When she was younger, she would [3], and in the future, she may go [4], although that will depend on whether she has enough [5].",
                    "walking", "",
                    "Câu 6: “Person: My husband does the cleaning, actually, but I walk (Q6) to the supermarket and shops very often, up to four times a week.”\nCâu 7: “Oh, and I do yoga, although that’s not very energetic—more a form of relaxation, and to tighten (Q7) my muscles.”\nCâu 8: “Person: I used to hike (Q8) in a nearby national park.”\nCâu 9: “Realistically, I’m thinking about going swimming (Q9), at the local aquatic centre, although my husband thinks we should just jog.”\nCâu 10: “But if I have any energy(Q10) left over, I might go to the aquatic centre to release some stress.”",
                    [], ["walking", "tighten", "hike", "swimming", "energy"]),
            ]),
            new("Independent Learning Centre",
                """
                You will hear the director of a language-centre library explaining about its facilities to some new students.
                Welcome to the library, or the I.L.C.. which means Independent Learning Centre, and let me explain about some of its facilities. We're standing here at the entry gales, next to the borrowing desk. That's where you check out any books, but you are also advised to study in the library here, since most of our material cannot be borrowed. Thus, we have Seating along the middle of the library, and in that far corner in front of us. on the left, we have the Quiet Reading Section (Q11), for some serious reading activity.
                We used to have the computers there but then realised that that corner was very quiet, and thus better suited for the purpose it now has. The computers were instead shifled to a more central location, right beside us here, on the left (Q12). Again, somewhat confusingly, this area once housed the Newspaper and Magazine Section, but the people in the Quiet Reading Area had to walk loo far to collect this literature, so it was moved to right beside them, in the adjacent corner (Q13). So, feel free to read the newspapers there. But the reference books, those huge weighty dictionaries, atlases, and encyclopedias, were all situated at the opposite end of the building, against the wall (Q14). This was because they weren't generally that popular, and we wanted more space for the magazine racks, always a favourite with readers.
                Okay, as well as reading, you need to work on your listening skills, and for that you need the Audio Section. Again, such an activity needs a quiet area, so we put this in the last remaining corner, up there on your right, as you can see (Q15). There are CD players and headphones, so just borrow the listening packs, sit down there, and listen away.
                Right, that just leaves the main library. In other libraries, that's often right beside the Newspaper and Magazine Section, allowing freedom to choose from all genres of literature, but here, we've got them further apart. For the main library, just follow your nose, past the central settling there, and it’s there among all that shelving (Q16), upon which you’ll find an abundance of interesting hooks and listening packs to use.
                Now, I’d like to tell you a bit more about an excellent service offered in the I.L.C. here that we call the 'Special Sessions'. What can you do in them? For a start, many of you need practice in speaking English. and for that we hold a special Discussion Session, led by a teacher. That can be noisy, in fact, we hope that it is noisy, since that would mean many people are talking. It's in the Central Seating area, and it used to be from 10.30 to 1.30. but we found that the noise was disturbing the regular I.L.C patrons, so we shortened and moved this discussion to the morning, 9.00 am time slot (Q17), when fewer people tire in the centre. It goes for one and a half hours.
                Alright, what about Writing Skills? Well, we can help you there with another teacher. Now, writing is a fairly quiet activity, so that teacher stations him or herself in the Quiet Reading area from 1.30 until three (Q18). The 10.30-tomidday time slot cannot have a teacher for such writing skills, as they are all teaching in the morning. For this reason, of course, there cannot be an on-call teacher in the morning either, although many people would like one,
                particularly the 10.30-to-noon crowd, having just finished their early morning class. These students all have to wait until midday onwards, when, for three hours, a teacher will be stationed in the Audio Section (Q19), ready to deal with all those questions.
                Until recently, we had another teacher doing the 3-pm-to-6-pm time slot, in the Central Settling, but all the noise interfered with the late users of the I.L.C., so we had to cancel that. Also noisy can be the Language Exchange, where local students who want to learn your language will help you practise English. This is generally done in pairs, so the noise level is low enough not to need this exchange lo run at 9 am, but at a more congenial time of 10.30, among the Central Seating (Q20). That must finish by 1.30 though, tiller which quieter and more individual activities take place.
                """,
            [
                new(11, "Multiple-Choice",
                    "> Label the floor plan. Write the correct letter, A-F.\n> You are standing at the entry gate, in the middle of the bottom wall. A row of seating runs across the centre of the room.\n| Letter | Position on the plan |\n| A | Top left corner: chairs in a circle |\n| B | Middle of the top wall, behind the central seating: rows of shelves |\n| C | Top right corner: two long desks with chairs |\n| D | Bottom left corner: shelves around a square |\n| E | Bottom wall, just to the left of the entry gate: six desks |\n| F | Right-hand wall, above the WC |\nQuiet reading",
                    "A", "have the Quiet Reading Section",
                    "“on the left, we have the Quiet Reading Section (Q11), for some serious reading activity.”",
                    [new("A", "Area A", true), new("B", "Area B", false), new("C", "Area C", false), new("D", "Area D", false), new("E", "Area E", false), new("F", "Area F", false)], []),
                new(12, "Multiple-Choice",
                    "Computers",
                    "E", "beside us here, on the left",
                    "“The computers were instead shifled to a more central location, right beside us here, on the left (Q12).”",
                    [new("A", "Area A", false), new("B", "Area B", false), new("C", "Area C", false), new("D", "Area D", false), new("E", "Area E", true), new("F", "Area F", false)], []),
                new(13, "Multiple-Choice",
                    "Newspapers & magazines",
                    "D", "them, in the adjacent corner",
                    "“Again, somewhat confusingly, this area once housed the Newspaper and Magazine Section, but the people in the Quiet Reading Area had to walk loo far to collect this literature, so it was moved to right beside them, in the adjacent corner (Q13).”",
                    [new("A", "Area A", false), new("B", "Area B", false), new("C", "Area C", false), new("D", "Area D", true), new("E", "Area E", false), new("F", "Area F", false)], []),
                new(14, "Multiple-Choice",
                    "Reference books",
                    "F", "the building, against the wall",
                    "“But the reference books, those huge weighty dictionaries, atlases, and encyclopedias, were all situated at the opposite end of the building, against the wall (Q14).”",
                    [new("A", "Area A", false), new("B", "Area B", false), new("C", "Area C", false), new("D", "Area D", false), new("E", "Area E", false), new("F", "Area F", true)], []),
                new(15, "Multiple-Choice",
                    "Audio section",
                    "C", "on your right, as you can see",
                    "“Again, such an activity needs a quiet area, so we put this in the last remaining corner, up there on your right, as you can see (Q15).”",
                    [new("A", "Area A", false), new("B", "Area B", false), new("C", "Area C", true), new("D", "Area D", false), new("E", "Area E", false), new("F", "Area F", false)], []),
                new(16, "Multiple-Choice",
                    "Main library",
                    "B", "there among all that shelving",
                    "“For the main library, just follow your nose, past the central settling there, and it’s there among all that shelving (Q16), upon which you’ll find an abundance of interesting hooks and listening packs to use.”",
                    [new("A", "Area A", false), new("B", "Area B", true), new("C", "Area C", false), new("D", "Area D", false), new("E", "Area E", false), new("F", "Area F", false)], []),
                new(17, "Multiple-Choice",
                    "> Complete the timetable. Write the correct letter, A-J. ILC Special Sessions Timetable:\n| | 9.00 to 10.30 | 10.30 to noon | Noon to 1.30 | 1.30 to 3.00 | 3.00 to 4.30 | 4.30 to 6.00 |\n| Quiet reading | A | D | x | C | x | D |\n| Central seating | E | F | F | x | G | G |\n| Audio Section | x | H | I | I | J | x |\nTeacher-led discussion",
                    "E", "00 am time slot",
                    "“00 am time slot (Q17), when fewer people tire in the centre.”",
                    [new("A", "Session A", false), new("B", "Session B", false), new("C", "Session C", false), new("D", "Session D", false), new("E", "Session E", true), new("F", "Session F", false), new("G", "Session G", false), new("H", "Session H", false), new("I", "Session I", false), new("J", "Session J", false)], []),
                new(18, "Multiple-Choice",
                    "Writing skills",
                    "C", "30 until three",
                    "“30 until three (Q18).”",
                    [new("A", "Session A", false), new("B", "Session B", false), new("C", "Session C", true), new("D", "Session D", false), new("E", "Session E", false), new("F", "Session F", false), new("G", "Session G", false), new("H", "Session H", false), new("I", "Session I", false), new("J", "Session J", false)], []),
                new(19, "Multiple-Choice",
                    "On-call teacher",
                    "I", "stationed in the Audio Section",
                    "“These students all have to wait until midday onwards, when, for three hours, a teacher will be stationed in the Audio Section (Q19), ready to deal with all those questions.”",
                    [new("A", "Session A", false), new("B", "Session B", false), new("C", "Session C", false), new("D", "Session D", false), new("E", "Session E", false), new("F", "Session F", false), new("G", "Session G", false), new("H", "Session H", false), new("I", "Session I", true), new("J", "Session J", false)], []),
                new(20, "Multiple-Choice",
                    "Language exchange",
                    "F", "30, among the Central Seating",
                    "“30, among the Central Seating (Q20).”",
                    [new("A", "Session A", false), new("B", "Session B", false), new("C", "Session C", false), new("D", "Session D", false), new("E", "Session E", false), new("F", "Session F", true), new("G", "Session G", false), new("H", "Session H", false), new("I", "Session I", false), new("J", "Session J", false)], []),
            ]),
            new("Lecture Note-taking",
                """
                Dylan: Hi, Emily. What did you think of that lecture?
                Emily: A bit hard to follow, but I have some good lecture-listening note-taking strategies which really help, so I can review the lecturer’s message later.
                Dylan: Lecture-listening note-taking strategies? Review it later? That sounds interesting. I must admit, I struggle a bit to take down the gist of what I hear. Look at my notes.
                Emily: Well, I can see a basic problem immediately. You’re writing full words, such as ‘century’ when all you need is a ‘C’, And don’t write ‘increase’; just draw an ‘up’ arrow. And why write ‘thousand’ when a ‘th’ will do?
                Dylan: I see. Just use symbols (Q21). That’s not a bad idea at all.
                Emily: It’s the most basic strategy, allowing you to record information at a faster pace. These lecturers can talk faster than others, too, so you don’t want to waste any time. But you need to be very familiar with your set of symbols.
                Dylan: Why?
                Emily: Because you’ll have to look at these notes days, weeks, or even months afterwards, when you begin writing your essay, so you’ll need to be able to interpret (Q22) them at a later stage.
                Dylan: I think I can do this, even by looking at your notes. ‘Immed’ must mean immediately.
                Emily: But regarding the lecture as a whole, I knew the professor would be giving a set of specific recommendations, and comparing two alternative approaches, so I formatted my page in advance, adding the features consistent with the nature (Q23) of what I was going to hear.
                Dylan: Ah ... I think I need an example of what you mean.
                Emily: Well, look at my page. Before the lecture, I drew large headings (Q24) saying ‘recommendations’. You should always draw these, and I drew a table saying, ‘Approach 1’ and ‘Approach 2’. At the end I drew a flowchart, as obviously the final recommendation would be a step-by-step approach. Then I was prepared in advance to simply fill in the spaces.
                Dylan: Wow! Now that’s clever.
                Dylan: Your advice about note taking sounds great, but I still have one question, Emily. How are you able to design your page in advance? I mean, how can you predict the nature of the talk, and know which design is likely to work best?
                Emily: It’s rather obvious when you think about it. What’s your next lecture about?
                Dylan: Legal Studies (Q25).
                Emily: Well, that suggests to me that you’ll need a flowchart, since the judicial system has a very logical ‘do this first, do that second’ approach, which must be followed in that order—y’know, all the processes that happen in the courtroom, and the procedures (Q26) that must take place to ensure complete legality.
                Dylan: Sure. That’s the way law is, very linear and orderly, but what about Culture Studies? That’s just a mass of comparisons of different cultures.
                Emily: Which tells you that you will need a table, where, in tabular form, you can efficiently write down information.
                Dylan: But often the lecture’s not that simple. The professor throws in a really complex mix of ideas.
                Emily: Then use a spider graph—like the web a spider makes, where there’s a central idea around which you attach all the associated (Q27) thoughts, and ideas, and impressions.
                Dylan: I see. I think I understand. And that would be very quick, too; very efficient. I like that. But what about Management Theory? How would you approach that?
                Emily: The same as with Culture Studies. I’d use a network, which is basically the same as a spider graph, linking thoughts, although this time there are directions (Q28) involved. It is this element that makes it different—the fact that the thoughts go one way and not the other.
                Dylan: Okay ... has directions. It sounds logical. And what about the other subjects, such as Political Science? There’s no predictable order to that.
                Emily: Well, for that I’d just put my notes (Q29) in a line, that is, in linear, or straight-line fashion, and these notes would use symbols, of course, to save time.
                Dylan: Okay, that just leaves Mass Media.
                Emily: For that, I wouldn’t have any special design at all. As you say, sometimes it’s impossible to predict in what way lecturers will present their information, in which case the best you can do is pre-write headings (Q30), but not specific, just general, as in Main One, Main Two, Sub One, Two, and Three, and so on.
                Dylan: Okay.
                Emily: But always be prepared to adapt to the nature of the talk, using any one of the other methods if it becomes appropriate at the time. Advertisements
                """,
            [
                new(21, "Note-Completion",
                    "> Complete the summary. Write ONE WORD ONLY for each answer.\nOne of the basic strategies when listening to lectures is to use [1]. This saves time, but it is only effective if they can be [2] later. More generally, it is necessary to format the page in anticipation of the [3] of the lecture. As an example, one can draw [4], tables, and flowcharts, consistent with the way the subject matter is presented.",
                    "symbols", "",
                    "Câu 21: “Just use symbols (Q21).”\nCâu 22: “Emily: Because you’ll have to look at these notes days, weeks, or even months afterwards, when you begin writing your essay, so you’ll need to be able to interpret (Q22) them at a later stage.”\nCâu 23: “Emily: But regarding the lecture as a whole, I knew the professor would be giving a set of specific recommendations, and comparing two alternative approaches, so I formatted my page in advance, adding the features consistent with the nature (Q23) of what I was going to hear.”\nCâu 24: “Before the lecture, I drew large headings (Q24) saying ‘recommendations’.”",
                    [], ["symbols", "interpreted", "nature", "headings"]),
                new(25, "Note-Completion",
                    "> Complete the table. Write ONE WORD ONLY for each answer.\n| Subject | Recommended page design |\n| [1] Studies | flowchart, showing courtroom processes and [2] |\n| Culture Studies | table or spider graph, linking [3] thoughts etc. |\n| Management Theory | network (like spider graph but has [4]) |\n| Political Science | linear [5] |\n| Mass Media | just use [6] |",
                    "Legal", "",
                    "Câu 25: “Dylan: Legal Studies (Q25).”\nCâu 26: “Emily: Well, that suggests to me that you’ll need a flowchart, since the judicial system has a very logical ‘do this first, do that second’ approach, which must be followed in that order—y’know, all the processes that happen in the courtroom, and the procedures (Q26) that must take place to ensure complete legality.”\nCâu 27: “Emily: Then use a spider graph—like the web a spider makes, where there’s a central idea around which you attach all the associated (Q27) thoughts, and ideas, and impressions.”\nCâu 28: “I’d use a network, which is basically the same as a spider graph, linking thoughts, although this time there are directions (Q28) involved.”\nCâu 29: “Emily: Well, for that I’d just put my notes (Q29) in a line, that is, in linear, or straight-line fashion, and these notes would use symbols, of course, to save time.”\nCâu 30: “As you say, sometimes it’s impossible to predict in what way lecturers will present their information, in which case the best you can do is pre-write headings (Q30), but not specific, just general, as in Main One, Main Two, Sub One, Two, and Three, and so on.”",
                    [], ["Legal", "procedures", "associated", "directions", "notes", "headings"]),
            ]),
            new("Neutrinos",
                """
                You will hear a lecturer talking about an unusual atomic particle, called the neutrino.
                When considering the smallest unit of matter—the atom — most people know of electrons, protons, and neutrons, but almost none know of another particle, even though they are constantly emitted from the sun in the trillions, with 100 to 200 billion (Q31) of them regularly passing through your body every second. To repeat, that’s not thousands, not millions, but billions, every second. You don’t feel them because they are small, in fact, so tiny that we can barely detect their presence at all. These mysterious particles are called neutrinos.
                Despite such an abundance, detecting them is a huge undertaking, and there are many reasons for this. Firstly, the neutrino itself is so small that you need to eliminate absolutely all other particles around. To do this, you need what is called a clean room (Q32), one that has an extremely low level of dust, microbes, floating particles, or chemical vapours. You probably don’t know it, but the air around you right now has almost 40 million particles per cubic meter. In contrast, the cleanest of clean rooms has less than 10.
                The second problem is that you also need an environment with absolutely no background radiation (Q33). At the surface of the Earth, such radiation is all around, from the sun and sky, and from TVs and communication devices. The only way to screen out all that is to go underground, and I mean deep underground (Q34). For example, the Sudbury Neutrino Observatory in Canada uses an old nickel mine, one of the deepest in the world, and puts the Observatory in its lowest tunnel, more than two kilometers below the surface. At such
                depths, stray radiation is sufficiently screened out to allow neutrinos only to pass by.
                The final problem is that you need an elaborate detection system, and this apparatus is huge, and its installation in this deep underground cavity presents quite a headache. Holding such a weighty construction safe and secure requires complex (Q35) engineering work, such as rock-bolting and support structuring. This obviously requires great care, and takes a lot of effort.
                So, I've told you about the difficulty in delecting neutrinos. They are tiny, virtually weightless, have no electric charge, and hardly interact with anything at all. Yet we can detect them, and to see how, let’s consider the Sudbury installation once again. The detector there consists of a spherical container filled with heavy water (Q36). This rests inside another vessel tilled with normal water, which helps support the weight of the inner sphere, as well as providing further shielding from any stray radiation. At the edge of this inner sphere are about 10,000 electronic (Q37) detectors. These tire extremely sensitive, able to multiply a hundred million limes any electric current which occurs.
                So, as the neutrinos pass through this sphere of water, there is a very very very small chance that one of them may hit a water molecule. To increase the likelihood of this, two strategies are used. One. the larger the sphere of water, the belter, and the Sudbury lank holds not 10 tons, not 100 tons, but 1000 tons (Q38). Two, the water is special, consisting as it does of heavier molecules. So, what happens is this. If the neutrino hits the water molecule, the neutrino is absorbed, but the molecule itself splits apart, producing a tiny
                electric current (Q39). It is this which is delected, and analysed, giving key information about the neutrino.
                The final question is why do we care about these elusive particles? Well, just think -- they can pass right through the core of our sun at the speed of light without being affected or losing strength. No other form of radiantion can do that, meaning that the know ledge we get about neutrinos can help us to control (Q40) them. With this ability, we can probe the centre of our Earth, the inner layers of our sun. and the outer limits of our solar system, and that makes it all worth the effort.
                """,
            [
                new(31, "Note-Completion",
                    "> Complete the notes. Write NO MORE THAN TWO WORDS for each answer.\n## Neutrinos\n## are everywhere\n- 100 to 200 [1] pass through our bodies every second",
                    "billion", "with 100 to 200 billion",
                    "“When considering the smallest unit of matter—the atom — most people know of electrons, protons, and neutrons, but almost none know of another particle, even though they are constantly emitted from the sun in the trillions, with 100 to 200 billion (Q31) of them regularly passing through your body every second.”",
                    [], ["billion"]),
                new(32, "Note-Completion",
                    "## are difficult to detect because of\n- 1. the presence of other particles → usually need a [1]",
                    "clean room", "what is called a clean room",
                    "“To do this, you need what is called a clean room (Q32), one that has an extremely low level of dust, microbes, floating particles, or chemical vapours.”",
                    [], ["clean room"]),
                new(33, "Note-Completion",
                    "- 2. the surrounding [1]",
                    "radiation", "no background radiation",
                    "“The second problem is that you also need an environment with absolutely no background radiation (Q33).”",
                    [], ["radiation"]),
                new(34, "Note-Completion",
                    "→ detection location usually [1]",
                    "underground/deep underground", "and I mean deep underground",
                    "“The only way to screen out all that is to go underground, and I mean deep underground (Q34).”",
                    [], ["underground/deep underground"]),
                new(35, "Note-Completion",
                    "- 3. challenge of installing equipment → engineering is very [1]",
                    "complex", "and secure requires complex",
                    "“Holding such a weighty construction safe and secure requires complex (Q35) engineering work, such as rock-bolting and support structuring.”",
                    [], ["complex"]),
                new(36, "Note-Completion",
                    "> Complete the labels. Write NO MORE THAN TWO WORDS AND/OR NUMBERS for each answer.\n## Sudbury Installation\n- sphere, containing [1]\n- sensitive [2] detector\n- weight of water [3]\n## Neutrino Strikes Molecule\n- molecule splits, producing [4] for analysis\n- such knowledge can allow us to [5] neutrinos, useful for further investigation",
                    "heavy water", "",
                    "Câu 36: “The detector there consists of a spherical container filled with heavy water (Q36).”\nCâu 37: “At the edge of this inner sphere are about 10,000 electronic (Q37) detectors.”\nCâu 38: “the larger the sphere of water, the belter, and the Sudbury lank holds not 10 tons, not 100 tons, but 1000 tons (Q38).”\nCâu 39: “electric current (Q39).”\nCâu 40: “No other form of radiantion can do that, meaning that the know ledge we get about neutrinos can help us to control (Q40) them.”",
                    [], ["heavy water", "electronic", "1000 tons/1,000 tons", "electric current", "control"]),
            ]),
        ],
        // ----- Practice Test 05
        [
            new("Work Project Planning",
                """
                You will hear two colleagues, Marcus and Ella, discussing a work project.
                Marcus: Okay, Ella. As you know, the deadline for this project is the end of the month, so we’d better plan it well.
                Ella: Yes, I’ve already been thinking along those lines, and I’ve decided we should divide this project into three phases: the Pre-phase (Example), then Phase 1, and then Phase 2, with strict deadlines involved for each one.
                Marcus: Given that we have to finish this quickly, that sounds good. Tell me more.
                Ella: The Pre-phrase is the simplest. We just need to allocate a space or a place to do our planning, and this space will need to be quite big.
                Marcus: Sure, and we have to decide on the equipment (Q1) needed as well. Remember the last project, when we didn’t have enough projectors to present our ideas? We lost lots of time there.
                Ella: Yes, that was a bad start. That’s why, after the Pre-phase is finished, I’ve allocated a mere three days for Phase One.
                Marcus: That will involve drawing the plans. We’ll need Jenna to help us.
                Ella: And Marco.
                Marcus: Yes, but not Susan. Susan is just far too busy to participate, as much as I’d like her in the team.
                Ella: Let’s just take Fred (Q2) instead. He’ll do.
                Marcus: Sure. Fred’s not as experienced as Greg, but I agree, he’ll do fine for this job.
                Ella: Then it’s straight into Phase 2, collecting, collating, analysing, and preparing the final report.
                Marcus: Can we do that in five days?
                Ella: I think that’s optimistic, which is why I scheduled six (Q3).
                Marcus: That’s almost a week! Do we have that much time?
                Ella: We do, and with the right people, six days should see the job done.
                Marcus: Who are the people for this phase? Arthur and Rob, right?
                Ella: No, Arthur’s got other things to do, and Rob’s on leave, so Mike (Q4) alone will be the main man on this part. He’s done it before, so it should be fine. But he may need some help with the smaller tasks. Someone who is good with detail and procedures.
                Marcus: Hmmm. Peter’s not free at the moment, so I can arrange Leo (Q5) to chip in some time and advice. Leo’s very useful, particularly under pressure. And that’s everything sorted! Well done Ella. This report should certainly be ready in time.
                Marcus: Okay, Ella, you’ve done a good job with the basic timeframe of this project, but what about specifics?
                Ella: What sort of specifics?
                Marcus: Well, things like information gathering. Are we going to use questionnaires like we did last time?
                Ella: I was thinking of using the Internet to ask people to give their views, but you often get such silly responses when you do that. I’m of the view that the best way to find out things is to ask people directly (Q6), so that’s what we’ll do.
                Marcus: Okay, but that will take longer. We’ll probably even have to do some of the work at home.
                Ella: No, I don’t think so, as long as we stay back at work for some afterhours meetings (Q7).
                Marcus: Well, that’s better than coming in early. No one functions well in the morning. Also, the final report will need at least two appendices.
                Ella: Not only that, we’ll have to attach a small booklet to the end (Q8), containing printouts of the relevant parts from all the foreign websites we accessed.
                Marcus: That will take even more time. Are you sure we can meet this deadline?
                Ella: Yep, I’ve worked it all out, and I’m confident we can do it. Phase 1 should be finished by the 5th, leaving Phase 2 to begin about the 8th or 9th. Now, there’s a public holiday on the 10th, meaning that everything should be able to be submitted on the 15th (Q9), and after that, we can relax, and celebrate on the 25th when the Design Division gives us approval to go ahead.
                Marcus: Hah, you’re assuming that the Design Division will approve this, and that’s not guaranteed at all.
                Ella: Oh come on Marcus, be positive. You know this should be approved—in fact, I’m even planning the celebration when this is all over.
                Marcus: Oh yeah, what’s on the agenda, then?
                Ella: Well, we definitely don’t want a party in the office, do we? We’ll want to get away from this place, and we’re all too busy with our own lives and families to find a mutual time free for a dinner party, so I thought we’d just buy some nice expensive gifts (Q10) for everyone who participated. We can just give these to the people here in the office.
                Marcus: That sounds fine to me, but make sure they’re not too expensive. The Budget Department will never approve the cost.
                Ella: Don’t worry; I know how much I can get away with.
                Marcus: Alright. I’ll leave that with you.
                """,
            [
                new(1, "Note-Completion",
                    "> Complete the notes. Write NO MORE THAN TWO WORDS AND/OR NUMBERS for each answer.\n## Basic Details of Project\n| Pre-phase | involves selecting rooms & [1] |\n| Phase 1 | time needed: 3 days; staff involved: Jenna, Marco, & [2] |\n| Phase 2 | time needed: [3]; staff involved: [4], with assistance from [5] |",
                    "equipment", "",
                    "Câu 1: “Marcus: Sure, and we have to decide on the equipment (Q1) needed as well.”\nCâu 2: “Ella: Let’s just take Fred (Q2) instead.”\nCâu 3: “Ella: I think that’s optimistic, which is why I scheduled six (Q3).”\nCâu 4: “Ella: No, Arthur’s got other things to do, and Rob’s on leave, so Mike (Q4) alone will be the main man on this part.”\nCâu 5: “Peter’s not free at the moment, so I can arrange Leo (Q5) to chip in some time and advice.”",
                    [], ["equipment", "Fred", "6/6 days/six days/six", "Mike", "Leo"]),
                new(6, "Multiple-Choice",
                    "> Choose the correct letter, A, B or C.\nThe main form of data collection will be",
                    "C", "is to ask people directly",
                    "“I’m of the view that the best way to find out things is to ask people directly (Q6), so that’s what we’ll do.”",
                    [new("A", "questionnaires.", false), new("B", "Internet polling.", false), new("C", "face-to-face interviews.", true)], []),
                new(7, "Multiple-Choice",
                    "To finish in time, the staff will have to",
                    "A", "for some afterhours meetings",
                    "“Ella: No, I don’t think so, as long as we stay back at work for some afterhours meetings (Q7).”",
                    [new("A", "work late.", true), new("B", "come in early.", false), new("C", "take some work home.", false)], []),
                new(8, "Multiple-Choice",
                    "The final report will contain",
                    "C", "a small booklet to the end",
                    "“Ella: Not only that, we’ll have to attach a small booklet to the end (Q8), containing printouts of the relevant parts from all the foreign websites we accessed.”",
                    [new("A", "three appendices.", false), new("B", "material from the company website.", false), new("C", "a supplementary booklet.", true)], []),
                new(9, "Multiple-Choice",
                    "The final report will be handed in on the",
                    "B", "to be submitted on the 15th",
                    "“Now, there’s a public holiday on the 10th, meaning that everything should be able to be submitted on the 15th (Q9), and after that, we can relax, and celebrate on the 25th when the Design Division gives us approval to go ahead.”",
                    [new("A", "5th.", false), new("B", "15th.", true), new("C", "25th.", false)], []),
                new(10, "Multiple-Choice",
                    "At the end, there will be",
                    "C", "buy some nice expensive gifts",
                    "“We’ll want to get away from this place, and we’re all too busy with our own lives and families to find a mutual time free for a dinner party, so I thought we’d just buy some nice expensive gifts (Q10) for everyone who participated.”",
                    [new("A", "an office party.", false), new("B", "a restaurant dinner.", false), new("C", "presents for all involved.", true)], []),
            ]),
            new("Storm Damage Repairs",
                """
                You will hear a maintenance worker talking to a university officer about some recent storm damage to the main building.
                Worker: Hello there. I was asked to tell you about the extent of the damage to the main building, caused by the recent storm.
                Officer: Oh, that’s right. I take it that most of the damage is just to the main building?
                Worker: It is indeed, since the building is so old. However, luckily, the damage is minor, and all of it can be fixed in one day, given that we have five people in our team.
                Officer: What will you be doing first? I understand you start at 8 in the morning.
                Worker: That’s right, and we were going to remove the fallen tree, but we’ve been told there are exams that morning, and I’m sure the sound of those saws and other heavy equipment will disturb all the students, so instead we’ll fix that leaky roof (Q11). That’s a four-hour job, since it involves substantial repair, not like fixing broken windows, which can be done quite quickly.
                Officer: So you’ll fix the broken window after that, from midday?
                Worker: We could do that, but since we’ll be working in the ceiling, it’s more logical to get rid of those birds’ nests there (Q12). It’s a small job but will require crawling inside the ceiling cavity, which is not an easy exercise, so that will take about an hour. But this is good, since by that time the exams should be over, and we can address that tree which has been blown over (Q13), after our one-hour lunch break of course. It will be quite noisy dealing with that, but it will be finished by three o’clock. Some of our staff will then leave to fix things on another site — an office nearby needs a new window — but two of us, including myself, will remain here to paint over that discoloured patch of wall (Q14) in your office.
                Officer: Oh good, it looks so horrible at the moment.
                Worker: Well, we’ll certainly make it look good once again, and in the last hour of our working day, we’ll fix up that problem with the wiring (Q15). Apparently the power doesn’t go to one of the classrooms. Probably some water has gotten into the fuse box, so we’ll just change a few wires, and clean up the moisture, and it should be fine.
                Officer: I certainly appreciate all the effort you and your team are taking to fix things here, but I do have one request.
                Worker: And what is that?
                Officer: You said you’re going to paint the back wall in my office. Will it be the same colour as before?
                Worker: Yes, we’ll make it a nice white colour.
                Officer: Well that’s the point. I’d prefer it to be yellow (Q16), to match the furniture. The furniture is orange, actually, but I think yellow is a nice match.
                Can you do that?
                Worker: We can certainly do that. Yellow it is. Certainly a prettier colour than just plain white, or the blue in my kitchen at home for that matter. And we can leave the paint can with you, in case you need to do some touch-ups, or if the stain reappears. I’ll just leave it in the garden shed (Q17), the one next to the main classroom. And incidentally, about those birds in the ceiling. I was just investigating, and I heard the chirping of little baby birds in there, so there must be some young ones in a nest. I just thought you’d like to know that we can give them to a wildlife reserve (Q18). There’s one in the next suburb, so that should not be too much trouble.
                Officer: Or you could give them to one of our teachers. I have a colleague who can raise them.
                Worker: I would say the wildlife reserve is a better option, since the people there are used to dealing with animals, and as for that fallen tree, we’ll cut it up into small pieces and that can be firewood (Q19) in my house, so that won’t be wasted either—although the smoke will cause some pollution, but I have a special licence for my fireplace, so no one can object to that. I’ve noticed also that the university has a garden bin, for the smaller items — leaves and sticks and bark, and so on, so we can dispose of material in that, also. You do have some waste piles out the back, but a proper garden bin (Q20) means that the material will be recycled, and that’s better for the environment, so you can rest assured we will use that.
                """,
            [
                new(11, "Multiple-Choice",
                    "> Complete the repair schedule. Write the correct letter, A-F.\n| Time | Repair |\n| 8 am to noon | 11 ……… |\n| Noon to 2 pm | 12 ……… |\n| 2 pm to 3 pm | 13 ……… |\n| 3 pm to 4 pm | 14 ……… |\n| 4 pm to 5 pm | 15 ……… |\nSchedule of repairs: 11",
                    "E", "we’ll fix that leaky roof",
                    "“Worker: That’s right, and we were going to remove the fallen tree, but we’ve been told there are exams that morning, and I’m sure the sound of those saws and other heavy equipment will disturb all the students, so instead we’ll fix that leaky roof (Q11).”",
                    [new("A", "Birds in ceiling", false), new("B", "Broken windows", false), new("C", "Electrical fault", false), new("D", "Fallen tree", false), new("E", "Leaking roof", true), new("F", "Staining on walls", false)], []),
                new(12, "Multiple-Choice",
                    "Schedule of repairs: 12",
                    "A", "of those birds’ nests there",
                    "“Worker: We could do that, but since we’ll be working in the ceiling, it’s more logical to get rid of those birds’ nests there (Q12).”",
                    [new("A", "Birds in ceiling", true), new("B", "Broken windows", false), new("C", "Electrical fault", false), new("D", "Fallen tree", false), new("E", "Leaking roof", false), new("F", "Staining on walls", false)], []),
                new(13, "Multiple-Choice",
                    "Schedule of repairs: 13",
                    "D", "tree which has been blown over",
                    "“But this is good, since by that time the exams should be over, and we can address that tree which has been blown over (Q13), after our one-hour lunch break of course.”",
                    [new("A", "Birds in ceiling", false), new("B", "Broken windows", false), new("C", "Electrical fault", false), new("D", "Fallen tree", true), new("E", "Leaking roof", false), new("F", "Staining on walls", false)], []),
                new(14, "Multiple-Choice",
                    "Schedule of repairs: 14",
                    "F", "that discoloured patch of wall",
                    "“Some of our staff will then leave to fix things on another site — an office nearby needs a new window — but two of us, including myself, will remain here to paint over that discoloured patch of wall (Q14) in your office.”",
                    [new("A", "Birds in ceiling", false), new("B", "Broken windows", false), new("C", "Electrical fault", false), new("D", "Fallen tree", false), new("E", "Leaking roof", false), new("F", "Staining on walls", true)], []),
                new(15, "Multiple-Choice",
                    "Schedule of repairs: 15",
                    "C", "that problem with the wiring",
                    "“Worker: Well, we’ll certainly make it look good once again, and in the last hour of our working day, we’ll fix up that problem with the wiring (Q15).”",
                    [new("A", "Birds in ceiling", false), new("B", "Broken windows", false), new("C", "Electrical fault", true), new("D", "Fallen tree", false), new("E", "Leaking roof", false), new("F", "Staining on walls", false)], []),
                new(16, "Note-Completion",
                    "> Complete the sentences. Write NO MORE THAN TWO WORDS for each answer.\n## Additional Details Concerning Repairs\nThe stained walls will be painted [1].",
                    "yellow", "I’d prefer it to be yellow",
                    "“I’d prefer it to be yellow (Q16), to match the furniture.”",
                    [], ["yellow"]),
                new(17, "Note-Completion",
                    "Extra paint will be left in the [1].",
                    "garden shed", "leave it in the garden shed",
                    "“I’ll just leave it in the garden shed (Q17), the one next to the main classroom.”",
                    [], ["garden shed"]),
                new(18, "Note-Completion",
                    "The baby birds will be given to a [1].",
                    "wildlife reserve", "them to a wildlife reserve",
                    "“I just thought you’d like to know that we can give them to a wildlife reserve (Q18).”",
                    [], ["wildlife reserve"]),
                new(19, "Note-Completion",
                    "The fallen tree will be used as [1].",
                    "firewood", "and that can be firewood",
                    "“Worker: I would say the wildlife reserve is a better option, since the people there are used to dealing with animals, and as for that fallen tree, we’ll cut it up into small pieces and that can be firewood (Q19) in my house, so that won’t be wasted either—although the smoke will cause some pollution, but I have a special licence for my fireplace, so no one can object to that.”",
                    [], ["firewood"]),
                new(20, "Note-Completion",
                    "The smaller parts of the tree will be put in a [1].",
                    "garden bin", "back, but a proper garden bin",
                    "“You do have some waste piles out the back, but a proper garden bin (Q20) means that the material will be recycled, and that’s better for the environment, so you can rest assured we will use that.”",
                    [], ["garden bin"]),
            ]),
            new("University Course Textbooks",
                """
                You will hear three students, Steve, David, and Susan, discussing the different courses they attend.
                Susan: Well gentlemen, we’ve almost finished our second semester at this university. What do you think of all the courses we attend?
                David: On the whole, I’d say they’re quite good, apart from Social History, which I find to be a little too inexact.
                Steve: Yes, the lecturer’s style is also very very dull.
                Susan: I certainly agree with you there, although I would say that the textbook is more interesting. ‘Welfare State (Q21)’. The subtitle says, ‘An examination of social development in the 20th century.’
                David: Yes, ‘Welfare State’ is a good book, but look how many pages it has. 458!
                Steve: I agree. It’s just too long to be easily read. Far too long (Q22), although it’s certainly well written in parts.
                David: Yes, and if you compare it to the textbook for Cultural Studies—what’s it called?
                Susan: ‘Inner Views’, I think.
                David: No, that’s the book for Media Studies, and we finished that subject last semester. The book you’re thinking of is ‘In Perspective’ (Q23).
                Susan: Sorry, you’re right. ‘In Perspective’. And the subtitle says, ‘A comparison of social groups.’ Somewhat interesting, wouldn’t you say?
                David: Well, mildly so, as is the subject, dealing as it does with such a wide variety of issues, but the book itself certainly oversimplifies (Q24) a very complex subject.
                Steve: I agree. I also got annoyed at its constant oversimplification. Life is more complicated than what it suggests.
                Susan: Yes, but what you call ‘oversimplifying’ may well be considered ‘clarifying’. Look at this other textbook, ‘Government in Action’. Some may say that it also oversimplifies, but it must do so in order to present a coherent picture of an equally complex subject.
                David: ‘Government in Action’? Which subject...?
                Susan: It’s the textbook for ‘Political Theory’ (Q25).
                Steve: Oh, I hate politics. That’s why I don’t like the ‘Active Leadership’ subject, either. And most of the stuff in that ‘Political Theory’ textbook is based on the American system. You see, it’s written by Americans, so it’s not even relevant (Q26) to us here.
                David: I’d agree with you there — it’s not relevant to us at all, since our government uses the Westminster system.
                Susan: Yes, I suppose that is a problem.
                Susan: Well, it seems we all have certain criticisms about the textbooks we’re using, but at the same time, we all like some elements, at least, of the subjects we’re studying. What’s your favourite subject, David?
                David: I’m not sure. I like Political Theory, but...
                Steve: Cultural Studies is by far the best (Q27), even better than Political
                Theory, which I also like, but just not as much.
                David: Why do you say that, Steve? I was thinking, perhaps, Social History is worth considering as best.
                Steve: Social History is good, but I made my choice because the subject is relevant to this modern society.
                David: But so is Social History, and I like the historical element, which the other subjects lack (Q28). Even Political Theory examines history only briefly, and in a very narrow way, so I’d say Social History is the most rewarding for me. What about you, Susan?
                Susan: I think Social History is certainly very good, but Political Theory is, in fact, the best (Q29), since basically, every human system boils down to politics. So, despite a certain irrelevancy in the details, the basic message remains as relevant as ever.
                David: Oh Susan, you can’t be serious. Let’s ask Olive, again. She’s over there.
                Olive! Which subject do you think is the best?
                Olive: Ah, a difficult question. I’m very interested in culture, so Cultural Studies is certainly my cup of tea, but I’m politically active also, and hope to pursue this as a career, so Political Theory would be the one I’d pick (Q30).
                David: I don’t believe it. Even with that irrelevant textbook?
                Susan: Don’t listen to him, Olive; you have a right to your own opinion. Advertisements
                """,
            [
                new(21, "Note-Completion",
                    "> Complete the table. Write NO MORE THAN TWO WORDS for each answer.\n| Subject | Textbook used | Criticism of this book |\n| Social History | [1] | It is [2] |\n| Cultural Studies | [3] | It [4] |\n| [5] | Government in Action | It is [6] |",
                    "Welfare State", "",
                    "Câu 21: “‘Welfare State (Q21)’.”\nCâu 22: “Far too long (Q22), although it’s certainly well written in parts.”\nCâu 23: “The book you’re thinking of is ‘In Perspective’ (Q23).”\nCâu 24: “David: Well, mildly so, as is the subject, dealing as it does with such a wide variety of issues, but the book itself certainly oversimplifies (Q24) a very complex subject.”\nCâu 25: “Susan: It’s the textbook for ‘Political Theory’ (Q25).”\nCâu 26: “You see, it’s written by Americans, so it’s not even relevant (Q26) to us here.”",
                    [], ["Welfare State", "too long", "in perspective", "oversimplifies", "Political Theory", "not relevant"]),
                new(27, "Multiple-Choice",
                    "> Choose the correct letter, S, C or P. You may use a letter more than once.\nWhat is Steve’s favourite subject?",
                    "C", "Studies is by far the best",
                    "“Steve: Cultural Studies is by far the best (Q27), even better than Political”",
                    [new("S", "Social History", false), new("C", "Cultural Studies", true), new("P", "Political Theory", false)], []),
                new(28, "Multiple-Choice",
                    "What is David’s favourite subject?",
                    "S", "which the other subjects lack",
                    "“David: But so is Social History, and I like the historical element, which the other subjects lack (Q28).”",
                    [new("S", "Social History", true), new("C", "Cultural Studies", false), new("P", "Political Theory", false)], []),
                new(29, "Multiple-Choice",
                    "What is Susan’s favourite subject?",
                    "P", "Theory is, in fact, the best",
                    "“Susan: I think Social History is certainly very good, but Political Theory is, in fact, the best (Q29), since basically, every human system boils down to politics.”",
                    [new("S", "Social History", false), new("C", "Cultural Studies", false), new("P", "Political Theory", true)], []),
                new(30, "Multiple-Choice",
                    "What is Olive’s favourite subject?",
                    "P", "would be the one I’d pick",
                    "“I’m very interested in culture, so Cultural Studies is certainly my cup of tea, but I’m politically active also, and hope to pursue this as a career, so Political Theory would be the one I’d pick (Q30).”",
                    [new("S", "Social History", false), new("C", "Cultural Studies", false), new("P", "Political Theory", true)], []),
            ]),
            new("Rural Exodus",
                """
                You will hear a lecturer talking about the movement of population towards cities.
                If you consider the farms of old — the type your father or grandfather grew up on, they were small and labour-intensive, requiring lots of workers. In addition, they often had a diversity of products, be that animal or vegetable — say, cows and sheep, or oranges and lemons, with some peaches, and a few chickens on the side, for the production of eggs. The many workers involved raised their families, who needed products and support services, such as medical clinics and schools, so the small country towns had mercantile activity, store fronts, and community participation (Q31), with all ages present and a distinct town culture.
                And how it has changed! Travel to any small country town in virtually any developed country, and you will often see that these places arc now somewhat forlorn and deserted, lacking life and vigour. Many of the residents have long since moved towards the big cities, so the country areas have become depopulated, and their downtowns empty. This phenomenon is so predictable and widespread that it even has a name - rural flight, or rural exodus - and it has produced some fairly predictable problems (Q32).
                As for the causes of rural exodus, the most obvious is the industrialisation of agriculture. This comes in two aspects, one of them being monocultural farming practices (Q33). What this means is that it is now more efficient to have one product, and focus on its needs almost exclusively. So, for example, animal husbandry will usually involve a single type of animal, say pigs, but with huge factory farming techniques, or, in other words, the second aspect: economies of scale (Q34). This means instead of 200 pigs, there’ll be 2000, tightly fitted into small pens or cages, with high density waste disposal and automatic feeding systems (Q35). Yet despite this huge size, it can all be controlled by just a dozen farm workers pushing the right button. You might not like it, but in a competitive market, the cheaper the overheads, the better, and one can’t argue with market economics. It’s simply the way of the modern world, and it has changed the face of rural districts, mostly for the worst.
                We can talk at length about the problem of rural exodus, but what about solutions? Well, there is certainly some cause for hope, since many are now feeling the negatives of increasing urbanisation, negatives which the countryside generally does not have. Thus, tourism, for example, is certainly one avenue of revenue and revitalisation. The most important consideration here is that the local residents themselves participate (Q36) in developing such initiatives and deciding what happens, since outsiders, be they state government or city-based planners, do not fully understand the local settings, the possibilities which may be on offer, or the town culture, since even small rural areas can be highly distinctive from neighbouring ones. For example, the Daylesford area has developed a tourist industry based on the natural springs (Q37) there, putting forward the angle that this water is relaxing and revitalising for the health. There has been the development of spas, saunas, and small-scale accommodation within its picturesque hillsides.
                And another solution is to utilise the predominant local product (Q38). This takes advantage of the fact that many city-people are developing a dislike for factory-produced and packaged foodstuffs. They are becoming interested in products that can be sold directly to them, at a cheaper price, while preserving all the freshness from the tree or animal. It is important here that the country area is not only characterised (Q39) by a specific product, but markets this idea well. For example, many areas of country Victoria have developed widespread grape-growing and winemaking facilities, and encourage wine tasting tourism—now a thriving industry, with an international patronage. Similarly, Harcourt is famous for apples, Shepparton for mature cheeses (Q40), and Mildura for its citrus products. Such strategies, done well, give hope that rural areas can revitalise somewhat, and once again be lively and interesting places to live in.
                """,
            [
                new(31, "Multiple-Choice",
                    "> Choose the correct letter, A, B or C.\nOriginally, country",
                    "C", "and community participation",
                    "“The many workers involved raised their families, who needed products and support services, such as medical clinics and schools, so the small country towns had mercantile activity, store fronts, and community participation (Q31), with all ages present and a distinct town culture.”",
                    [new("A", "required fewer workers.", false), new("B", "had lots of animals.", false), new("C", "were more interesting places.", true)], []),
                new(32, "Multiple-Choice",
                    "Now, the problems there",
                    "C", "fairly predictable problems",
                    "“This phenomenon is so predictable and widespread that it even has a name - rural flight, or rural exodus - and it has produced some fairly predictable problems (Q32).”",
                    [new("A", "can be solved.", false), new("B", "are numerous.", false), new("C", "are expected.", true)], []),
                new(33, "Multiple-Choice",
                    "> Choose THREE answers from the list, A-F.\nWhich THREE factors are typical of modern farming?",
                    "B,C,E", "",
                    "“This comes in two aspects, one of them being monocultural farming practices (Q33).”\n“So, for example, animal husbandry will usually involve a single type of animal, say pigs, but with huge factory farming techniques, or, in other words, the second aspect: economies of scale (Q34).”\n“This means instead of 200 pigs, there’ll be 2000, tightly fitted into small pens or cages, with high density waste disposal and automatic feeding systems (Q35).”",
                    [new("A", "Many overheads", false), new("B", "More machines", true), new("C", "Fewer types of products", true), new("D", "More frequent feeding", false), new("E", "Greater numbers of products", true), new("F", "More factories", false)], []),
                new(36, "Note-Completion",
                    "> Complete the table. Write NO MORE THAN TWO WORDS for each answer.\n| Possible solution | Important factor | Examples |\n| tourism | Locals must [1] | Daylesford area uses its [2] |\n| using the [3] | is [4] by its distinctive product; must market the idea effectively | Shepparton is known for its [5] |",
                    "participate", "",
                    "Câu 36: “The most important consideration here is that the local residents themselves participate (Q36) in developing such initiatives and deciding what happens, since outsiders, be they state government or city-based planners, do not fully understand the local settings, the possibilities which may be on offer, or the town culture, since even small rural areas can be highly distinctive from neighbouring ones.”\nCâu 37: “For example, the Daylesford area has developed a tourist industry based on the natural springs (Q37) there, putting forward the angle that this water is relaxing and revitalising for the health.”\nCâu 38: “And another solution is to utilise the predominant local product (Q38).”\nCâu 39: “It is important here that the country area is not only characterised (Q39) by a specific product, but markets this idea well.”\nCâu 40: “Similarly, Harcourt is famous for apples, Shepparton for mature cheeses (Q40), and Mildura for its citrus products.”",
                    [], ["participate", "natural springs", "local product", "characterised/characterized", "mature cheese/mature cheeses"]),
            ]),
        ],
    ];
}
