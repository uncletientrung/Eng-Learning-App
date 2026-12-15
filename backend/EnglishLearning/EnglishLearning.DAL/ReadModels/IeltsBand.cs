namespace EnglishLearning.DAL.ReadModels;

public static class IeltsBand
{
    // Cùng bảng quy đổi với trang kết quả Reading và Listening.
    private static readonly (int Correct, decimal Band)[] Steps =
    [
        (39, 9.0m), (37, 8.5m), (35, 8.0m), (33, 7.5m), (30, 7.0m), (27, 6.5m),
        (23, 6.0m), (19, 5.5m), (15, 5.0m), (13, 4.5m), (10, 4.0m), (8, 3.5m),
        (6, 3.0m), (4, 2.5m), (3, 2.0m), (2, 1.5m), (1, 1.0m)
    ];

    /// <summary>Quy đổi số câu đúng (tính theo thang 40 câu) sang band IELTS.</summary>
    public static decimal FromCorrectAnswers(int correct, int total)
    {
        if (total <= 0) return 0;
        var scaled = (int)Math.Round(correct * 40m / total, MidpointRounding.AwayFromZero);
        return Steps.FirstOrDefault(step => scaled >= step.Correct).Band;
    }

    /// <summary>Trung bình các band, làm tròn một chữ số; không có bài nào được chấm thì trả về null.</summary>
    public static decimal? Average(IEnumerable<decimal> bands)
    {
        var scored = bands.ToList();
        return scored.Count == 0 ? null : Math.Round(scored.Average(), 1, MidpointRounding.AwayFromZero);
    }
}
