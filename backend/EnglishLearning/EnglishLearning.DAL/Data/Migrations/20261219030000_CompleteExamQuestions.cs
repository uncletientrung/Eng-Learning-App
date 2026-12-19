using System.Linq;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace EnglishLearning.DAL.Data.Migrations
{
    /// <summary>
    /// Soạn thêm câu hỏi để 8 đề Cambridge 19 đủ 40 câu, và cho phép bài luyện từng phần không có điểm band.
    /// Database mới không cần phần câu hỏi: seeder đã tạo đủ 40 câu.
    /// </summary>
    public partial class CompleteExamQuestions : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            foreach (var table in new[] { "user_reading_attempts", "user_listening_attempts" })
            {
                migrationBuilder.AlterColumn<decimal>(
                    name: "Score",
                    table: table,
                    type: "decimal(3,1)",
                    nullable: true,
                    oldClrType: typeof(decimal),
                    oldType: "decimal(3,1)");
            }

            // started_at tự đổi khi cập nhật nên luôn gán lại giá trị cũ.
            foreach (var (table, test, exercises, testId) in new[]
                     {
                         ("user_reading_attempts", "readingtest_id", "reading_exercises", "ReadingTest_id"),
                         ("user_listening_attempts", "listeningtest_id", "listening_exercises", "ListeningTest_id"),
                     })
            {
                // Bài nộp trước khi có cột mode: một phần có nhiều nhất 14 câu, cả đề có ít nhất 27 câu.
                migrationBuilder.Sql($"""
                    UPDATE `{table}` a SET a.`Score` = NULL, a.`started_at` = a.`started_at`
                    WHERE a.`Status` = 'SUBMITTED'
                      AND (a.`mode` LIKE 'PART%'
                           OR (a.`mode` IS NULL AND a.`total_questions` <= 14
                               AND (SELECT COUNT(*) FROM `{exercises}` e WHERE e.`{testId}` = a.`{test}`) > 1));
                    """);
            }

            // Tính lại điểm mọi bài cả đề theo bảng riêng của từng kỹ năng, cùng bảng với IeltsBand.
            // Bài Reading cũ còn lưu nhầm số câu đúng vào cột điểm.
            foreach (var (table, bands) in new[]
                     {
                         ("user_reading_attempts", ReadingBands),
                         ("user_listening_attempts", ListeningBands),
                     })
            {
                migrationBuilder.Sql($"""
                    UPDATE `{table}` a
                    JOIN (SELECT `Id`, ROUND(`correct_answers_num` * 40 / `total_questions`) AS s
                          FROM `{table}` WHERE `total_questions` > 0) x ON x.`Id` = a.`Id`
                    SET a.`Score` = CASE {bands} ELSE 0 END, a.`started_at` = a.`started_at`
                    WHERE a.`Status` = 'SUBMITTED' AND a.`Score` IS NOT NULL;
                    """);
            }

            foreach (var test in ReadingTests) CompleteTest(migrationBuilder, "reading", "Reading", test);
            foreach (var test in ListeningTests) CompleteTest(migrationBuilder, "listening", "Listening", test);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Giữ lại câu hỏi đã thêm vì có thể đã có bài làm của học viên.
            foreach (var table in new[] { "user_reading_attempts", "user_listening_attempts" })
            {
                migrationBuilder.Sql($"UPDATE `{table}` SET `Score` = 0, `started_at` = `started_at` WHERE `Score` IS NULL;");
                migrationBuilder.AlterColumn<decimal>(
                    name: "Score",
                    table: table,
                    type: "decimal(3,1)",
                    nullable: false,
                    defaultValue: 0m,
                    oldClrType: typeof(decimal),
                    oldType: "decimal(3,1)",
                    oldNullable: true);
            }
        }

        private static void CompleteTest(MigrationBuilder migrationBuilder, string prefix, string skill, TestTopUp test)
        {
            // Chỉ bổ sung khi đề còn đúng các số câu ban đầu. Đề admin đã sửa thì @test là NULL và mọi lệnh sau bỏ qua.
            migrationBuilder.Sql($"""
                SET @test = (
                    SELECT t.`Id` FROM `{skill}_Test` t
                    JOIN `{prefix}_exercises` e ON e.`{skill}Test_id` = t.`Id` AND e.`deleted_at` IS NULL
                    JOIN `{prefix}_questions` q ON q.`exercise_id` = e.`Id` AND q.`deleted_at` IS NULL
                    WHERE t.`{skill}_Test_title` = {Text(test.Title)} AND t.`deleted_at` IS NULL
                    GROUP BY t.`Id`
                    HAVING GROUP_CONCAT(CONCAT(e.`Passage`, ':', q.`question_number`)
                        ORDER BY e.`Passage`, q.`question_number`) = {Text(test.CurrentNumbers)}
                    ORDER BY t.`Id` LIMIT 1);
                """);

            foreach (var part in test.Renumber.GroupBy(x => x.Part))
            {
                var cases = string.Join(" ", part.Select(x => $"WHEN {x.Old} THEN {x.New}"));
                migrationBuilder.Sql($"""
                    UPDATE `{prefix}_questions` q JOIN `{prefix}_exercises` e ON e.`Id` = q.`exercise_id`
                    SET q.`question_number` = CASE q.`question_number` {cases} ELSE q.`question_number` END
                    WHERE e.`{skill}Test_id` = @test AND e.`Passage` = '{part.Key}'
                      AND e.`deleted_at` IS NULL AND q.`deleted_at` IS NULL;
                    """);
            }

            foreach (var q in test.Questions)
            {
                var isBlank = q.Options.Length == 0;
                var (extraColumns, extraValues) = skill == "Listening"
                    ? (", `correct_answer`, `script`", $", {Text(q.Answer)}, {Text(q.Script)}")
                    : ("", "");
                migrationBuilder.Sql($"""
                    INSERT INTO `{prefix}_questions`
                        (`exercise_id`, `question_number`, `question_type`, `question_text`, `Explanation`{extraColumns})
                    SELECT e.`Id`, {q.Number}, {Text(q.Type)}, {Text(q.QuestionText)}, {Text(q.Explanation)}{extraValues}
                    FROM `{prefix}_exercises` e
                    WHERE e.`{skill}Test_id` = @test AND e.`Passage` = '{q.Part}' AND e.`deleted_at` IS NULL;
                    """);

                // Số câu không trùng trong một đề nên đủ để tìm lại câu vừa thêm.
                var source = $"""
                    FROM `{prefix}_questions` q JOIN `{prefix}_exercises` e ON e.`Id` = q.`exercise_id`
                    """;
                var where = $"""
                    WHERE e.`{skill}Test_id` = @test AND e.`deleted_at` IS NULL
                      AND q.`deleted_at` IS NULL AND q.`question_number` = {q.Number}
                    """;
                if (isBlank)
                {
                    migrationBuilder.Sql($"""
                        INSERT INTO `{prefix}_fill_blank_answers` (`question_id`, `blank_number`, `correct_answer`)
                        SELECT q.`Id`, 1, {Text(q.Answer)} {source} {where};
                        """);
                    continue;
                }

                var options = string.Join(" UNION ALL ", q.Options.Select((o, i) =>
                    $"SELECT {i} AS n, {Text(o.Key)} AS k, {Text(o.Text)} AS t, {(o.Key == q.Answer ? 1 : 0)} AS c"));
                migrationBuilder.Sql($"""
                    INSERT INTO `{prefix}_question_options` (`question_id`, `option_key`, `option_text`, `is_correct`)
                    SELECT q.`Id`, o.k, o.t, o.c {source} CROSS JOIN ({options}) o {where}
                    ORDER BY o.n;
                    """);
            }
        }

        private const string ReadingBands = """
            WHEN s >= 39 THEN 9.0 WHEN s >= 37 THEN 8.5 WHEN s >= 35 THEN 8.0 WHEN s >= 33 THEN 7.5 WHEN s >= 30 THEN 7.0 WHEN s >= 27 THEN 6.5
            WHEN s >= 23 THEN 6.0 WHEN s >= 20 THEN 5.5 WHEN s >= 16 THEN 5.0 WHEN s >= 13 THEN 4.5 WHEN s >= 10 THEN 4.0 WHEN s >= 8 THEN 3.5
            WHEN s >= 6 THEN 3.0 WHEN s >= 4 THEN 2.5 WHEN s >= 3 THEN 2.0 WHEN s >= 2 THEN 1.5 WHEN s >= 1 THEN 1.0
            """;

        private const string ListeningBands = """
            WHEN s >= 39 THEN 9.0 WHEN s >= 37 THEN 8.5 WHEN s >= 35 THEN 8.0 WHEN s >= 32 THEN 7.5 WHEN s >= 30 THEN 7.0 WHEN s >= 26 THEN 6.5
            WHEN s >= 23 THEN 6.0 WHEN s >= 18 THEN 5.5 WHEN s >= 16 THEN 5.0 WHEN s >= 13 THEN 4.5 WHEN s >= 11 THEN 4.0 WHEN s >= 8 THEN 3.5
            WHEN s >= 6 THEN 3.0 WHEN s >= 4 THEN 2.5 WHEN s >= 3 THEN 2.0 WHEN s >= 2 THEN 1.5 WHEN s >= 1 THEN 1.0
            """;

        private static string Text(string value) =>
            "'" + value.Replace("\\", "\\\\").Replace("'", "''") + "'";

        private sealed record TestTopUp(
            string Title,
            string CurrentNumbers,
            (string Part, int Old, int New)[] Renumber,
            NewQuestion[] Questions);

        private sealed record NewQuestion(
            string Part, int Number, string Type, string QuestionText, string Answer,
            string Explanation, string Script, (string Key, string Text)[] Options);

        private static readonly TestTopUp[] ReadingTests =
        [
            new("Cambridge 19 - Reading Test 1", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,1:11,1:12,1:13,2:14,2:16,2:18,2:19,2:20,3:21,3:22,3:23,3:24,3:25,3:26,3:27,3:28",
                [("3", 21, 27), ("3", 22, 28), ("3", 23, 29), ("3", 24, 30), ("3", 25, 31), ("3", 26, 32), ("3", 27, 33), ("3", 28, 34)],
                [
                    new("2", 21, "True-False", "Ancient states were successful in stopping piracy long before the time of Pompey.", "FALSE",
                        "Despite all efforts and the might of various ancient states, piracy could not be stopped.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 22, "True-False", "Piracy in the Mediterranean probably existed before the earliest surviving record of it.", "TRUE",
                        "It is first recorded during the reign of Amenhotep III, but it is reasonable to assume it predated this powerful civilisation.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 23, "True-False", "Merchant ships often carried armed guards to protect their goods from pirates.", "NOT GIVEN",
                        "The passage describes how slow merchant ships had to surrender but says nothing about armed guards.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 24, "True-False", "Governments sometimes made use of pirates when they were at war.", "TRUE",
                        "It was not unknown for governments to resort to pirates' services, especially during wartime.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 25, "True-False", "The king of Alashiya admitted that his people had links with the Lukka.", "FALSE",
                        "The king of Alashiya rejected Akhenaten's claims of a connection with the Lukka.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 26, "True-False", "Some pirates were given the chance to become farmers after Pompey's campaign.", "TRUE",
                        "Many more were offered land in fertile areas located far from the sea, and Rome got productive farmers.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("3", 35, "Yes-No", "Dealing with misinformation that has already been widely seen can demand considerable resources.", "YES",
                        "Countering misinformation once it has enjoyed wide exposure can be a resource-intensive effort.", "",
                        [("YES", "YES"), ("NO", "NO"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("3", 36, "Yes-No", "Most people can tell the difference between invented news stories and factual ones while reading.", "NO",
                        "People do not distinguish between demonstrably false stories and those based in fact when scanning and processing written information.", "",
                        [("YES", "YES"), ("NO", "NO"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("3", 37, "Fill-in-Blank", "Spinoza argued that people accept all new information automatically, and only later verify or ____ it.", "reject",
                        "People accept all encountered information by default and then subsequently verify or reject it through a separate cognitive process.", "",
                        []),
                    new("3", 38, "Fill-in-Blank", "The teams of Asp and Gilbert found that people seem to encode all new information as if it were ____, even if only for a moment.", "true",
                        "People appear to encode all new information as if it were true, even if only momentarily.", "",
                        []),
                    new("3", 39, "Fill-in-Blank", "The mental resources people need for ____ are located in a different part of the brain from those used in perceiving information.", "skepticism",
                        "Mental resources for skepticism physically reside in a different part of the brain than the resources used in perceiving and encoding.", "",
                        []),
                    new("3", 40, "Fill-in-Blank", "In the USA, the 'Bad Ad' program allows people to ____ advertising which seems to break FDA guidelines.", "report",
                        "Through the 'Bad Ad' program, people can report advertising in apparent violation of FDA guidelines on drug risks.", "",
                        []),
                ]),
            new("Cambridge 19 - Reading Test 2", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,1:11,1:12,1:13,2:14,2:15,2:16,2:17,2:18,2:20,3:22,3:23,3:24,3:25,3:26,3:27,3:28,3:29",
                [("3", 22, 27), ("3", 23, 28), ("3", 24, 29), ("3", 25, 30), ("3", 26, 31), ("3", 27, 32), ("3", 28, 33), ("3", 29, 34)],
                [
                    new("2", 22, "True-False", "Emma Raducanu had been playing badly in the tournament before she withdrew.", "FALSE",
                        "The young player had been doing well in the tournament.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 23, "True-False", "People are more likely to respond positively to stress when they feel they have the resources to handle a situation.", "TRUE",
                        "The more resources a person feels they have in handling the situation, the more positive their stress response.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 24, "True-False", "Threat states are more common in individual sports than in team sports.", "NOT GIVEN",
                        "The passage does not compare individual sports with team sports.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 25, "True-False", "During a challenge state, an athlete's blood vessels become narrower.", "FALSE",
                        "During a challenge state, adrenaline expands the blood vessels; it is in a threat state that they become tighter.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 26, "True-False", "Introducing competition into training sessions can help athletes learn to cope with stress.", "TRUE",
                        "Recreating competitive pressure during training can also help athletes learn how to deal with stress.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("3", 35, "Fill-in-Blank", "Mirzakhani became interested in maths after her brother told her about a famous problem from a ____.", "magazine",
                        "He shared a famous maths problem from a magazine that fascinated her.", "",
                        []),
                    new("3", 36, "Fill-in-Blank", "Mirzakhani compared doing mathematics to being on a long ____ with no path to follow.", "hike",
                        "Doing mathematics for me is like being on a long hike with no trail and no end in sight.", "",
                        []),
                    new("3", 37, "Fill-in-Blank", "Zurich Polytechnic accepted Einstein because he had done well in maths and ____.", "physics",
                        "They let him in because of high physics and maths scores.", "",
                        []),
                    new("3", 38, "Fill-in-Blank", "Research shows that new neural ____ can be formed in the brain, so intelligence is not fixed.", "pathways",
                        "Brains are flexible, new neural pathways can be created, and IQ isn't fixed.", "",
                        []),
                    new("3", 39, "Fill-in-Blank", "Ericsson found that random students who were trained in ____ techniques could do better than people thought to have a natural gift.", "memory",
                        "Random students, trained in memory techniques for the study, went on to outperform others thought to have innately superior memories.", "",
                        []),
                    new("3", 40, "Fill-in-Blank", "According to Bloom, the parents of very high achievers had strong work ____ themselves.", "ethics",
                        "Their parents all emerged as having strong work ethics themselves.", "",
                        []),
                ]),
            new("Cambridge 19 - Reading Test 3", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,1:11,1:12,1:13,2:14,2:15,2:16,2:17,2:18,3:19,3:20,3:21,3:22,3:23,3:24,3:25,3:26,3:27,3:28",
                [("3", 19, 27), ("3", 20, 28), ("3", 21, 29), ("3", 22, 30), ("3", 23, 31), ("3", 24, 32), ("3", 25, 33), ("3", 26, 34), ("3", 27, 35), ("3", 28, 36)],
                [
                    new("2", 19, "True-False", "More than three-quarters of the world's wetlands have been lost since 1990.", "FALSE",
                        "According to the WWFN, half of the world's wetlands have disappeared since 1990.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 20, "True-False", "Some communities consider wetlands to be important for religious reasons.", "TRUE",
                        "They are of considerable religious, historical and archaeological value to many communities around the world.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 21, "True-False", "Wetlands International receives most of its funding from governments.", "NOT GIVEN",
                        "The passage does not say how Wetlands International is funded.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 22, "True-False", "Wetlands can protect coastal areas from the effects of extreme weather.", "TRUE",
                        "They are used as buffers that protect coastal areas from sea-level rise and extreme weather events such as hurricanes and flooding.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 23, "True-False", "Pieter van Eijk believes that the success of climate change projects depends mainly on money.", "FALSE",
                        "'Implementing climate change projects isn't so much about money,' he says.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 24, "Multiple-Choice", "What point does Dave Tickner make about the damage done to wetlands?", "B",
                        "Tickner believes that more subtle impacts can be even more devastating: sediment run-off, fertilisers and over-extraction of water can be pretty invisible.", "",
                        [("A", "It is usually the result of one dramatic event."), ("B", "Some of its most serious causes are hard to see."), ("C", "It has been exaggerated by the organisations responsible."), ("D", "Its effects are limited to a small number of rivers.")]),
                    new("2", 25, "Multiple-Choice", "What does Tickner say about the people whose activities harm wetlands?", "C",
                        "He has never met anybody who wanted to damage a wetland; the effects simply come from people trying to make a living.", "",
                        [("A", "They should be made to pay for the damage."), ("B", "They refuse to discuss the problem with scientists."), ("C", "They do not set out to cause harm."), ("D", "They rarely live close to the wetlands.")]),
                    new("2", 26, "Multiple-Choice", "According to Matthew McCartney, people in developing countries will only protect wetlands if they", "A",
                        "People in a developing country will only protect wetlands if they value and profit from them.", "",
                        [("A", "benefit from them."), ("B", "are trained by foreign experts."), ("C", "understand climate change."), ("D", "are required to do so by law.")]),
                    new("3", 37, "Fill-in-Blank", "At Karlsruhe Institute of Technology, students can read a translation of a lecture on their phones or ____.", "laptops",
                        "The system generates text that students can read on their laptops or phones.", "",
                        []),
                    new("3", 38, "Fill-in-Blank", "For a conversation using the Pilot system, both speakers need to wear translator ____.", "earpieces",
                        "Both speakers need to have devices called Pilots (translator earpieces) in their ears.", "",
                        []),
                    new("3", 39, "Fill-in-Blank", "Some people are worried about the amount of private speech data which is stored in the ____.", "cloud",
                        "A translation system needs to address apprehensions about the amount of private speech data accumulating in the cloud.", "",
                        []),
                    new("3", 40, "Fill-in-Blank", "Artificial translators that understand etiquette might help to preserve local ____.", "customs",
                        "They might help to preserve local customs, slowing the spread of habits associated with international English.", "",
                        []),
                ]),
            new("Cambridge 19 - Reading Test 4", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,1:11,1:12,1:13,2:14,2:15,2:16,3:17,3:18,3:19,3:20,3:21,3:22,3:23,3:24,3:25,3:26,3:27,3:28,3:29",
                [("3", 17, 27), ("3", 18, 28), ("3", 19, 29), ("3", 20, 30), ("3", 21, 31), ("3", 22, 32), ("3", 23, 33), ("3", 24, 34), ("3", 25, 35), ("3", 26, 36), ("3", 27, 37), ("3", 28, 38), ("3", 29, 39)],
                [
                    new("2", 17, "True-False", "The bacteria studied by Professor Upton came from a sponge living more than 700 metres below the surface.", "TRUE",
                        "The sponge bacteria were found living more than 700 metres under the sea at the Rockall Trough.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 18, "True-False", "Upton expects a newly discovered antibiotic to become a medicine within a year.", "FALSE",
                        "Upton estimates it could take up to a decade for a newly discovered antibiotic to become a medicine.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 19, "True-False", "The 'Dumbo' octopus has already been used in medical research.", "NOT GIVEN",
                        "The octopus is mentioned as a rare species that has been spotted; its use in research is not mentioned.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 20, "True-False", "There is more cobalt on land than in the deep sea.", "FALSE",
                        "The deep sea contains more nickel, cobalt and rare earth metals than all land reserves combined.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 21, "True-False", "Scientists have studied the surface of Mars in more detail than the deep seabed.", "TRUE",
                        "The surface of the Moon, Mars and even Venus have all been mapped and studied in much greater detail.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 22, "True-False", "Nautilus is already mining hydrothermal vents near Canada.", "NOT GIVEN",
                        "Nautilus is described as a Canadian exploration company, but the passage does not say that it is mining vents.", "",
                        [("TRUE", "TRUE"), ("FALSE", "FALSE"), ("NOT GIVEN", "NOT GIVEN")]),
                    new("2", 23, "Multiple-Choice", "According to Hunter, Aguon and Singh, deep-sea mining is similar to earlier rushes for resources because it", "C",
                        "It shares a general disregard for environmental and social impacts, and the marginalisation of indigenous peoples and their rights.", "",
                        [("A", "has been less profitable than expected."), ("B", "is controlled by a small number of companies."), ("C", "ignores the effects on local people and the environment."), ("D", "is protected by strict international regulations.")]),
                    new("2", 24, "Multiple-Choice", "What does the paper in Marine Policy say about deep-sea mining?", "A",
                        "Extraction methods would produce large sediment plumes and involve the discharge of waste back into the ocean, significantly disturbing seafloor environments.", "",
                        [("A", "It would disturb the seafloor and release waste into the sea."), ("B", "It would have little effect on the global climate."), ("C", "It should be limited to the area around hydrothermal vents."), ("D", "It would be less harmful if new machines were developed.")]),
                    new("2", 25, "Multiple-Choice", "What view does Mike Johnston express?", "B",
                        "It makes sense to explore this untapped potential instead of continually looking at the fast depleting land resources of the planet.", "",
                        [("A", "Society should learn to use fewer metals."), ("B", "It is sensible to explore the oceans because resources on land are running out."), ("C", "The oceans have already been explored more than the land."), ("D", "Mining on land has caused no lasting damage.")]),
                    new("2", 26, "Multiple-Choice", "Verena Tunnicliffe believes that", "D",
                        "She argues that active vents must be off-limits for mining and that strict controls must be in place elsewhere.", "",
                        [("A", "biotechnology is a greater threat to the oceans than mining."), ("B", "enough is now known about ecosystems in the deep sea."), ("C", "controls on mining are only needed at active vents."), ("D", "mining should not be allowed at active vents.")]),
                    new("3", 40, "Yes-No", "The arrival of farming was linked to a change in the way some groups of people thought.", "YES",
                        "I believe that the advent of farming was connected to a psychological change that occurred in some groups of people.", "",
                        [("YES", "YES"), ("NO", "NO"), ("NOT GIVEN", "NOT GIVEN")]),
                ]),
        ];

        private static readonly TestTopUp[] ListeningTests =
        [
            new("Cambridge 19 - Listening Test 1", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,2:11,2:12,2:13,2:14,2:15,3:16,3:17,4:18,4:19,4:20,4:21,4:22,4:23,4:24,4:25,4:26,4:27",
                [("3", 16, 21), ("3", 17, 23), ("4", 18, 31), ("4", 19, 32), ("4", 20, 33), ("4", 21, 34), ("4", 22, 35), ("4", 23, 36), ("4", 24, 37), ("4", 25, 38), ("4", 26, 39), ("4", 27, 40)],
                [
                    new("2", 16, "Multiple-Choice", "Where is the farm shop at Farley House?", "B",
                        "There’s an excellent farm shop in the grounds where our visitors can buy local produce – it’s in the old stables, which is the first building you come to.", "in the old stables",
                        [("A", "next to the car park"), ("B", "in the old stables"), ("C", "inside the main house")]),
                    new("2", 17, "Multiple-Choice", "Visitors who find it difficult to use steps are advised to", "A",
                        "The main entrance to the house has a lot of steps so you might want to use the disabled entry. This is on the far side of the house from the car park.", "use the disabled entry",
                        [("A", "use an entrance on the far side of the house."), ("B", "ask for help at the main entrance."), ("C", "wait for the others in the café.")]),
                    new("2", 18, "Multiple-Choice", "What does the speaker say about the adventure playground?", "C",
                        "Children will probably be most interested in the adventure playground. That’s at the northern end of the larger lake, in a bend on the path that leads to the lake.", "end of the larger lake",
                        [("A", "It has only just opened."), ("B", "It is in the woods."), ("C", "It is close to a lake.")]),
                    new("2", 19, "Multiple-Choice", "What does the speaker say about the kitchen gardens?", "B",
                        "The kitchen gardens are rectangular and surrounded by a wall. They’re to the north-east of the house, quite near the smaller lake. They’re still in use and have a great collection of fruit and vegetables.", "surrounded by a wall",
                        [("A", "They are no longer in use."), ("B", "They have a wall around them."), ("C", "They are a long way from the house.")]),
                    new("2", 20, "Multiple-Choice", "According to the speaker, the Temple of the Four Winds is worth visiting because of", "C",
                        "The Temple of the Four Winds is a bit more of a walk – but it’s worth it. There are great views over the whole area.", "great views",
                        [("A", "its unusual history."), ("B", "the plants that grow there."), ("C", "the views from it.")]),
                    new("3", 25, "Multiple-Choice", "What does Marie say about the trend towards local products?", "A",
                        "MARIE:   Oh – things like more focus on local products? That seems so obvious, but the shops are still full of imported foods.", "full of imported foods",
                        [("A", "Shops still sell a lot of food from abroad."), ("B", "Local products cost too much."), ("C", "Most consumers already buy local products.")]),
                    new("3", 26, "Multiple-Choice", "What do Colin and Marie agree about food packaging?", "C",
                        "COLIN:   One thing everyone’s aware of is the need for a reduction in unnecessary packaging – but just about everything you buy in supermarkets is still covered in plastic. The government needs to do something about it.\nMARIE:   Absolutely. It’s got to change.", "It’s got to change",
                        [("A", "Supermarkets have reduced it successfully."), ("B", "Most people are not aware of the problem."), ("C", "The present situation needs to change.")]),
                    new("3", 27, "Multiple-Choice", "What does Marie say about gluten-free and lactose-free food?", "B",
                        "MARIE:   For people with allergies or food intolerances? I don’t know. Lots of people I know have been buying that type of food for years now.", "for years now",
                        [("A", "Only people with allergies buy it."), ("B", "People have been buying it for a long time."), ("C", "It is becoming more difficult to find.")]),
                    new("3", 28, "Multiple-Choice", "What was wrong with the spice mix that Colin bought?", "A",
                        "COLIN:   Yeah – I bought a ready-made spice mix for chicken which was supposed to be used by a chef I’d seen on television, and it didn’t actually taste of anything.", "didn’t taste of anything",
                        [("A", "It had no flavour."), ("B", "It was too expensive."), ("C", "It was not made by the chef on the label.")]),
                    new("3", 29, "Multiple-Choice", "What does Marie say about ‘ghost kitchens’?", "C",
                        "MARIE:   Well, they might have the name of a restaurant, but actually they’re a cooking facility just for delivery meals – the public don’t ever go there. But people aren’t aware of that – it’s all kept very quiet.", "people aren’t aware",
                        [("A", "They are only open at night."), ("B", "They belong to famous chefs."), ("C", "The public do not know about them.")]),
                    new("3", 30, "Multiple-Choice", "What worries the students about using mushrooms to treat health problems?", "B",
                        "MARIE:   Hmm. They might be taking a big risk there.\nCOLIN:   Yes, it’s hard to know which varieties are safe to eat.", "taking a big risk",
                        [("A", "They are difficult to grow."), ("B", "Some of them may not be safe."), ("C", "They take a long time to work.")]),
                ]),
            new("Cambridge 19 - Listening Test 2", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,2:11,2:12,2:13,2:14,2:15,2:16,2:17,2:18,3:19,3:20,3:21,3:22,3:23,3:24,4:25,4:26,4:27,4:28,4:29,4:30,4:31,4:32,4:33,4:34",
                [("2", 18, 19), ("3", 19, 21), ("3", 20, 22), ("3", 21, 23), ("3", 22, 24), ("3", 23, 29), ("3", 24, 30), ("4", 25, 31), ("4", 26, 32), ("4", 27, 33), ("4", 28, 34), ("4", 29, 35), ("4", 30, 36), ("4", 31, 37), ("4", 32, 38), ("4", 33, 39), ("4", 34, 40)],
                [
                    new("3", 25, "Multiple-Choice", "Why were the ladies’ high-heeled shoes rejected for recycling?", "A",
                        "DON:   It looked like someone had only worn them once, but in a very wet field so the heels were too stained with mud and grass to re-sell them.", "stained with mud and grass",
                        [("A", "The heels were too dirty."), ("B", "The colour had faded."), ("C", "They were made of cheap material.")]),
                    new("3", 26, "Multiple-Choice", "What was the problem with the leather ankle boots?", "C",
                        "DON:   Apparently, the heels were worn – but that wasn’t the problem. One of the shoes was a much lighter shade than the other one – it had obviously been left in the sun.", "a much lighter shade",
                        [("A", "The heels were badly worn."), ("B", "They were different sizes."), ("C", "One was a different shade from the other.")]),
                    new("3", 27, "Multiple-Choice", "Why could the red baby shoes not be re-sold?", "B",
                        "DON:   Oh yes – we’re told to tie shoes together when we put them in a recycling bin, but people often don’t bother.\nBELLA:   You’d think it would have been easy to find the other, but it wasn’t.", "easy to find the other",
                        [("A", "They had been worn too much."), ("B", "One of the pair was missing."), ("C", "They were tied together too tightly.")]),
                    new("3", 28, "Multiple-Choice", "What was wrong with the trainers?", "A",
                        "BELLA:   Yeah – weren’t they split?\nDON:   Not exactly. One of the soles was so worn under the foot that you could put your finger through it.", "one of the soles was worn",
                        [("A", "One of the soles was almost worn through."), ("B", "The sides had split."), ("C", "They were too old-fashioned.")]),
                ]),
            new("Cambridge 19 - Listening Test 3", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,2:11,2:12,3:13,3:14,3:15,3:16,3:17,4:18,4:19,4:20,4:21,4:22,4:23,4:24,4:25,4:26,4:27",
                [("2", 11, 17), ("2", 12, 19), ("3", 13, 21), ("3", 14, 22), ("3", 15, 23), ("3", 16, 24), ("3", 17, 25), ("4", 18, 31), ("4", 19, 32), ("4", 20, 33), ("4", 21, 34), ("4", 22, 35), ("4", 23, 36), ("4", 24, 37), ("4", 25, 38), ("4", 26, 39), ("4", 27, 40)],
                [
                    new("2", 11, "Multiple-Choice", "The ‘Superheroes’ event is intended for children who", "B",
                        "JENNY:   This is a chance for deaf children to share their reading experiences with author Madeleine Gordon, who is herself hearing impaired.", "a chance for deaf children",
                        [("A", "would like to become authors."), ("B", "are deaf."), ("C", "do not enjoy reading.")]),
                    new("2", 12, "Multiple-Choice", "In the ‘Just do it’ workshop, children will be able to", "C",
                        "JENNY:   He’ll take participants on a magical journey to faraway lands with an opportunity for aspiring actors to do some role play.", "do some role play",
                        [("A", "learn how to illustrate a book."), ("B", "talk about journeys they have made."), ("C", "take part in role play.")]),
                    new("2", 13, "Multiple-Choice", "In ‘Count on me’, teenagers will be asked to", "A",
                        "JENNY:   It looks at some of the friendships described in popular books and asks participants to compare these with their own experiences.", "compare with own experiences",
                        [("A", "compare friendships in books with their own."), ("B", "write a story about a friend."), ("C", "recommend a book to a friend.")]),
                    new("2", 14, "Multiple-Choice", "What will children write about in the ‘Speak up’ workshop?", "B",
                        "JENNY:   This is a creative writing workshop encouraging children to describe situations where young people experience loneliness.", "experience loneliness",
                        [("A", "family holidays"), ("B", "feeling lonely"), ("C", "learning to speak in public")]),
                    new("2", 15, "Multiple-Choice", "What will children do in the ‘Jump for joy’ event?", "A",
                        "JENNY:   Nina will get children to celebrate the word ‘joy’ by writing a poem.", "writing a poem",
                        [("A", "write a poem"), ("B", "learn a traditional dance"), ("C", "design a medal")]),
                    new("2", 16, "Multiple-Choice", "Why should people book early for the ‘Sticks and stones’ event?", "C",
                        "JENNY:   This will be a musical event where children will have the chance to play steel drums. This is bound to be very popular, so please book as soon as possible.", "bound to be very popular",
                        [("A", "There are only a few steel drums."), ("B", "It will take place in a small room."), ("C", "A lot of people will want to attend.")]),
                    new("3", 26, "Multiple-Choice", "Jake says that the mice used in the experiment should all be", "A",
                        "JAKE:   I’d say about 12. And all young ones, not a mixture of old and young.", "all young ones",
                        [("A", "young."), ("B", "male."), ("C", "the same weight.")]),
                    new("3", 27, "Multiple-Choice", "How will Clare tell the two groups of mice apart?", "B",
                        "JAKE:   You could use food colouring, that wouldn’t hurt them.\nCLARE:   Perfect.", "use food colouring",
                        [("A", "by putting a tag on each mouse"), ("B", "by using food colouring"), ("C", "by choosing mice of different colours")]),
                    new("3", 28, "Multiple-Choice", "What will the mice in Group A be given to eat?", "C",
                        "CLARE:   Then each group would go into a separate cage, and one group, let’s call them group A, would be the control group. So they’d just have ordinary mouse food.", "just ordinary mouse food",
                        [("A", "cereal with sugar"), ("B", "mouse food with extra sugar"), ("C", "ordinary mouse food only")]),
                    new("3", 29, "Multiple-Choice", "How often does Jake think the mice should be weighed?", "B",
                        "JAKE:   Hmm. Then you’d need to weigh the mice, I should think once a week.", "once a week",
                        [("A", "every day"), ("B", "once a week"), ("C", "only at the end of the experiment")]),
                    new("3", 30, "Multiple-Choice", "What does Jake say about the weighing chamber?", "A",
                        "JAKE:   So you need something called a weighing chamber to stop the mice from running away. It sounds complicated, but actually you can just use a plastic box with holes in the top.", "just use a plastic box",
                        [("A", "A simple plastic box can be used."), ("B", "It must be bought from a special shop."), ("C", "It may frighten the mice.")]),
                ]),
            new("Cambridge 19 - Listening Test 4", "1:1,1:2,1:3,1:4,1:5,1:6,1:7,1:8,1:9,1:10,2:11,2:12,2:13,2:14,3:15,3:16,3:17,3:18,3:19,4:20,4:21,4:22,4:23,4:24,4:25,4:26,4:27,4:28,4:29",
                [("2", 12, 13), ("2", 13, 19), ("2", 14, 20), ("3", 15, 21), ("3", 16, 22), ("3", 17, 23), ("3", 18, 24), ("3", 19, 25), ("4", 20, 31), ("4", 21, 32), ("4", 22, 33), ("4", 23, 34), ("4", 24, 35), ("4", 25, 36), ("4", 26, 37), ("4", 27, 38), ("4", 28, 39), ("4", 29, 40)],
                [
                    new("2", 15, "Multiple-Choice", "Before she joined the club, Ceri was worried that she would", "A",
                        "She was worried about being left behind and being the slowest runner.", "being the slowest runner",
                        [("A", "be slower than everyone else."), ("B", "be older than everyone else."), ("C", "get injured.")]),
                    new("2", 16, "Multiple-Choice", "James first came to the club because", "C",
                        "James had always hated the idea of running but a friend encouraged him to come along for a taster session and he hasn’t looked back.", "a friend encouraged him",
                        [("A", "he had a stressful job."), ("B", "he had always enjoyed running."), ("C", "a friend persuaded him to try it.")]),
                    new("2", 17, "Multiple-Choice", "How has running helped Leo?", "B",
                        "But after experiencing a lot of stress at work he came along to us and gave it a go. Now he says he feels much more relaxed and he looks forward to his weekly run.", "feels much more relaxed",
                        [("A", "He has more free time."), ("B", "He feels less stressed."), ("C", "He sleeps better at night.")]),
                    new("2", 18, "Multiple-Choice", "When did Mark decide to take up running?", "A",
                        "He’s never considered himself to be a sporty person and it was only when he retired that he decided to take up the challenge of trying to run 5 kilometres.", "when he retired",
                        [("A", "after he stopped working"), ("B", "after he had been ill"), ("C", "after watching a race")]),
                    new("3", 26, "Multiple-Choice", "Where does Jane’s grandfather keep his rare books?", "B",
                        "JANE:   Yeah. But he likes people to know that he has them. So, he puts them out in the shop but makes sure you need a ladder to get them.", "you need a ladder",
                        [("A", "in the attic"), ("B", "in the shop, but out of easy reach"), ("C", "in a locked cupboard")]),
                    new("3", 27, "Multiple-Choice", "What can parents do in the children’s area of the shop?", "A",
                        "JANE:   Not exactly – he’s got a dedicated area on the ground floor with cushions so that parents can enter with their toddlers, go there and spend some time reading to them.", "spend time reading to them",
                        [("A", "read to their children"), ("B", "leave their pushchairs"), ("C", "buy drinks and snacks")]),
                    new("3", 28, "Multiple-Choice", "What does Jane’s grandfather do with books he does not want?", "C",
                        "JANE:   He hardly ever throws anything away – he just leaves unwanted books by the front door for customers to take.", "for customers to take",
                        [("A", "He stores them behind the shop."), ("B", "He sells them at a lower price."), ("C", "He lets customers have them.")]),
                    new("3", 29, "Multiple-Choice", "Books that people or institutions have ordered are kept", "B",
                        "JANE:   Yeah – and books people or institutions have requested, they all go at the far end.\nJANE:   He thinks it’s best to keep these out of the main shopping area as they’re boxed and new.", "out of main shopping area",
                        [("A", "by the front door."), ("B", "away from the main shopping area."), ("C", "on the first floor.")]),
                    new("3", 30, "Multiple-Choice", "Why were the coursebooks moved downstairs?", "A",
                        "JANE:   He used to keep these books on the first floor, but now there’s a new university in my hometown, he’s moved them downstairs to attract the students.", "to attract the students",
                        [("A", "to attract students from the new university"), ("B", "to make room for a café on the first floor"), ("C", "to protect them from damage")]),
                ]),
        ];
    }
}
