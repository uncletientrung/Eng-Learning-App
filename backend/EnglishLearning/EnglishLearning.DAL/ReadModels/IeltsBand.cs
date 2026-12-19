namespace EnglishLearning.DAL.ReadModels;

public static class IeltsBand
{
    /// <summary>Số câu của một đề Reading hoặc Listening đầy đủ.</summary>
    public const int FullTestQuestions = 40;

    // Bảng quy đổi IELTS Academic Reading và Listening. Dưới band 4.0 không có bảng công bố nên dùng mức ước lượng.
    private static readonly (int Correct, decimal Band)[] ReadingSteps =
    [
        (39, 9.0m), (37, 8.5m), (35, 8.0m), (33, 7.5m), (30, 7.0m), (27, 6.5m),
        (23, 6.0m), (20, 5.5m), (16, 5.0m), (13, 4.5m), (10, 4.0m), (8, 3.5m),
        (6, 3.0m), (4, 2.5m), (3, 2.0m), (2, 1.5m), (1, 1.0m)
    ];

    private static readonly (int Correct, decimal Band)[] ListeningSteps =
    [
        (39, 9.0m), (37, 8.5m), (35, 8.0m), (32, 7.5m), (30, 7.0m), (26, 6.5m),
        (23, 6.0m), (18, 5.5m), (16, 5.0m), (13, 4.5m), (11, 4.0m), (8, 3.5m),
        (6, 3.0m), (4, 2.5m), (3, 2.0m), (2, 1.5m), (1, 1.0m)
    ];

    /// <summary>Quy đổi số câu đúng (tính theo thang 40 câu) sang band IELTS.</summary>
    public static decimal FromReading(int correct, int total) => FromCorrectAnswers(ReadingSteps, correct, total);

    /// <inheritdoc cref="FromReading"/>
    public static decimal FromListening(int correct, int total) => FromCorrectAnswers(ListeningSteps, correct, total);

    private static decimal FromCorrectAnswers((int Correct, decimal Band)[] steps, int correct, int total)
    {
        if (total <= 0) return 0;
        var scaled = (int)Math.Round(correct * 40m / total, MidpointRounding.AwayFromZero);
        return steps.FirstOrDefault(step => scaled >= step.Correct).Band;
    }

    /// <summary>Trung bình các band, làm tròn một chữ số; không có bài nào được chấm thì trả về null.</summary>
    public static decimal? Average(IEnumerable<decimal> bands)
    {
        var scored = bands.ToList();
        return scored.Count == 0 ? null : Math.Round(scored.Average(), 1, MidpointRounding.AwayFromZero);
    }
}
