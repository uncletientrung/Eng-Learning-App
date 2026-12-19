using EnglishLearning.DAL.Entities;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Data.Seeders;

public static class WritingExerciseSeeder
{
    // Chỉ thêm đề mẫu khi bảng đang trống, kể cả trên database đã có user.
    public static async Task SeedAsync(
        AppDbContext context,
        IReadOnlyDictionary<int, int> topicIds,
        CancellationToken cancellationToken = default)
    {
        if (await context.WritingExercises.IgnoreQueryFilters().AnyAsync(cancellationToken))
            return;

        var now = DateTime.UtcNow;
        // Danh sách đề sắp xếp theo CreatedAt giảm dần, nên lùi thời gian để giữ đúng thứ tự bên dưới.
        context.WritingExercises.AddRange(Exercises.Select((seed, index) => new WritingExercise
        {
            TopicId = topicIds[seed.TopicId],
            Title = seed.Title,
            WritingType = seed.WritingType,
            QuestionText = seed.QuestionText,
            ImageUrl = seed.ImageUrl,
            Instruction = seed.Instruction,
            Status = "PUBLISHED",
            CreatedAt = now.AddMinutes(-index)
        }));

        await context.SaveChangesAsync(cancellationToken);
    }

    // TopicId là SourceId trong TopicSeeder, không phải khóa chính trong database.
    // ImageUrl là tên file trong frontend/public/assets/writing.
    private sealed record SeedExercise(
        int TopicId, string Title, string WritingType, string QuestionText,
        string? ImageUrl = null, string? Instruction = null);

    // Instruction phải giữ các tiêu đề "1. Giải thích đề" ... "Sample 8.0" vì WritingGuide.jsx
    // tách nội dung theo chúng. AI chấm bài không nhận ảnh, nên số liệu của biểu đồ cũng phải
    // có đủ trong phần này.
    private static readonly SeedExercise[] Exercises =
    [
        new(12, "Causes and Solutions for Traffic Congestion", "TASK_2",
            "Traffic congestion in cities around the world is increasing. What are the causes of this? What solutions can be suggested?",
            "writing_1.jpg"),
        new(2, "Pie Chart: Percentage of volunteers by organisation type (2008 and 2014)", "TASK_1",
            "The charts below show the percentage of volunteers by organizations in 2008 and 2014. Summarise the information by selecting and reporting the main features and make comparisons where relevant.",
            "writing_2.jpg",
            """
            HƯỚNG DẪN VIẾT BÀI
            Volunteers by Organizations
            1. Giải thích đề
            Hai biểu đồ tròn cho thấy tỷ lệ người tình nguyện trong sáu lĩnh vực (Environmental, Art, Sport, Health Care, Educational, Others) vào năm 2008 và 2014.

            → Dạng: pie charts – so sánh 2 mốc thời gian

            2. Introduction (paraphrase)
            Giữ: participation / different organisations / two years.

            Mẫu: The pie charts illustrate the proportions of volunteers working in six different sectors in 2008 and 2014.

            3. Overview (ý chính)
            Environmental và Sport tăng đáng kể, trở thành hai nhóm lớn nhất vào 2014
            Educational giảm rõ rệt
            Art và Others giảm nhẹ
            Health Care tăng nhẹ, gần như ổn định
            4. Chia BODY
            BODY 1 – Nhóm tăng
            Environmental: 21% → 29% → tăng mạnh nhất, trở thành lớn nhất
            Sport: 15% → 25% → tăng đáng kể
            Health Care: 7% → 8% → tăng nhẹ
            BODY 2 – Nhóm giảm
            Educational: 24% → 17% → giảm rõ rệt
            Art: 18% → 12% → giảm
            Others: 15% → 9% → giảm
            5. Gợi ý từ vựng
            account for
            make up
            increase significantly
            decline noticeably
            rise steadily
            remain relatively stable
            overtake
            Sample 8.0
            The two pie charts compare the proportions of volunteers working in six different sectors in 2008 and 2014.

            Overall, environmental and sports-related volunteering increased over the period, while participation in educational activities, art, and "other" categories declined. The most notable change was the rise of environmental work, which became the largest sector by 2014.

            In 2008, educational volunteering accounted for the largest share at 24%, followed by environmental work at 21% and art at 18%. Sport and "other" activities each represented 15%, while health care was the least common sector at just 7%.

            By 2014, environmental volunteering had grown significantly to 29%, overtaking all other categories. Sport also increased markedly to 25%, becoming the second most popular sector. In contrast, art saw a noticeable decline to 12%, and educational activities fell to 17%. Health care rose slightly from 7% to 8%, whereas the proportion of volunteers in other activities dropped considerably to 9%.
            """)
    ];
}
