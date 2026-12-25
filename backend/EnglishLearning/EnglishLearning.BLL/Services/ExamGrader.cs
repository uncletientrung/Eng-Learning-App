using System.Text.Json;
using System.Text.RegularExpressions;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Services;

public readonly record struct QuestionScore(int Points, int MaxPoints, bool IsBlank = false)
{
    public bool IsCorrect => Points == MaxPoints;
}

/// <summary>Chấm câu hỏi Reading và Listening. Mỗi ô trống hoặc mỗi đáp án đúng là một điểm, như bài thi thật.</summary>
public static class ExamGrader
{
    public static QuestionScore Grade(ReadingQuestion question, string? userAnswer) => Grade(
        question.ReadingQuestionOptions.Select(o => (o.OptionKey, o.OptionText, o.IsCorrect)).ToList(),
        (question.FillinBlanksAnswers ?? []).OrderBy(b => b.BlankNumber).Select(b => b.CorrectAnswer).ToList(),
        userAnswer, keyFirst: false);

    public static QuestionScore Grade(ListeningQuestion question, string? userAnswer) => Grade(
        question.ListeningQuestionOptions.Select(o => (o.OptionKey, o.OptionText, o.IsCorrect)).ToList(),
        (question.FillinBlanksAnswers ?? []).OrderBy(b => b.BlankNumber).Select(b => b.CorrectAnswer).ToList(),
        userAnswer, keyFirst: true);

    /// <summary>
    /// Điểm từng câu của một bài đã lưu. Bài cũ tính câu chọn nhiều đáp án một điểm, nên khi tổng
    /// không khớp thì giữ cách tính cũ để bảng chi tiết không lệch với tổng điểm đã lưu.
    /// </summary>
    public static List<QuestionScore> ScoreSaved(
        int totalQuestions, IReadOnlyCollection<(QuestionScore Score, bool IsCorrect)> answers)
    {
        var isOldAttempt = answers.Sum(a => a.Score.MaxPoints) != totalQuestions;
        return answers.Select(a =>
        {
            var max = isOldAttempt && !a.Score.IsBlank ? 1 : a.Score.MaxPoints;
            // Kết quả đúng/sai đã lưu là chuẩn, kể cả khi admin sửa đáp án về sau.
            return new QuestionScore(a.IsCorrect ? max : Math.Min(a.Score.Points, max - 1), max);
        }).ToList();
    }

    /// <summary>Band IELTS của bài nộp. Luyện từng phần (PART_n) không có band, chỉ có số câu đúng.</summary>
    public static decimal? GetReadingBand(string? mode, int correct, int total) =>
        IsPartPractice(mode) ? null : IeltsBand.FromReading(correct, total);

    /// <inheritdoc cref="GetReadingBand"/>
    public static decimal? GetListeningBand(string? mode, int correct, int total) =>
        IsPartPractice(mode) ? null : IeltsBand.FromListening(correct, total);

    private static bool IsPartPractice(string? mode) => mode?.StartsWith("PART_", StringComparison.Ordinal) == true;

    /// <summary>Không cho đề vượt 40 câu. Đề cũ đã vượt thì vẫn sửa được, miễn không thêm câu.</summary>
    public static void EnsureTestLimit((int Others, int Current) count, int questions)
    {
        const int limit = IeltsBand.FullTestQuestions;
        if (count.Others + questions <= limit || questions <= count.Current) return;
        throw new ArgumentException(
            $"Mỗi đề có tối đa {limit} câu. Các câu khác trong đề đã chiếm {count.Others} câu, câu này tính là {questions} câu.");
    }

    /// <summary>
    /// Số câu phải từ 1 đến 40 và không trùng câu khác trong đề. <paramref name="numbers"/> là số câu đang có
    /// theo id câu hỏi. Câu cũ giữ nguyên số thì vẫn sửa được nội dung.
    /// </summary>
    public static void EnsureQuestionNumber(IReadOnlyDictionary<int, byte> numbers, int questionId, byte number)
    {
        if (numbers.TryGetValue(questionId, out var current) && current == number) return;
        if (number is < 1 or > IeltsBand.FullTestQuestions)
            throw new ArgumentException($"Số câu phải từ 1 đến {IeltsBand.FullTestQuestions}.");
        if (numbers.Any(other => other.Key != questionId && other.Value == number))
            throw new ArgumentException($"Đề này đã có câu {number}. Hãy chọn số câu khác.");
    }

    public static void EnsureBlankAnswers(IEnumerable<string?>? answers)
    {
        if (answers == null || !answers.Any() || answers.Any(string.IsNullOrWhiteSpace))
            throw new ArgumentException("Vui lòng nhập đáp án đúng cho ô trống.");
    }

    public static void EnsureOptions(IEnumerable<(string? Text, bool IsCorrect)>? options)
    {
        if (options == null || !options.Any() || options.Any(o => string.IsNullOrWhiteSpace(o.Text)))
            throw new ArgumentException("Vui lòng nhập nội dung cho tất cả lựa chọn.");
        if (!options.Any(o => o.IsCorrect))
            throw new ArgumentException("Vui lòng chọn ít nhất một đáp án đúng.");
    }

    private static QuestionScore Grade(
        List<(string Key, string Text, bool IsCorrect)> options, List<string> blanks, string? userAnswer, bool keyFirst)
    {
        var answers = ParseAnswers(userAnswer);
        if (blanks.Count > 0)
            return new QuestionScore(
                blanks.Where((correct, i) => i < answers.Count && IsBlankCorrect(answers[i], correct)).Count(),
                blanks.Count, IsBlank: true);

        var max = Math.Max(1, options.Count(o => o.IsCorrect));
        // Reading lưu nội dung lựa chọn, Listening lưu chữ cái: tìm theo dạng đó trước.
        var picked = answers.Select(Normalize).Where(a => a != "").Select(answer =>
        {
            var byKey = options.FindIndex(o => Normalize(o.Key) == answer);
            var byText = options.FindIndex(o => Normalize(o.Text) == answer);
            return keyFirst ? (byKey >= 0 ? byKey : byText) : (byText >= 0 ? byText : byKey);
        }).Distinct().ToList();
        // Chọn nhiều hơn số đáp án cho phép thì không được điểm.
        if (picked.Count > max) return new QuestionScore(0, max);
        return new QuestionScore(picked.Count(i => i >= 0 && options[i].IsCorrect), max);
    }

    // Đáp án có nhiều cách viết được ngăn bằng dấu "/", ví dụ "discs/disks": đúng một cách là được.
    private static bool IsBlankCorrect(string submitted, string correctAnswer)
    {
        var value = Normalize(submitted);
        return value != "" && correctAnswer.Split('/').Append(correctAnswer).Any(a => Normalize(a) == value);
    }

    private static List<string> ParseAnswers(string? userAnswer)
    {
        if (string.IsNullOrWhiteSpace(userAnswer)) return [];
        if (userAnswer.TrimStart().StartsWith('['))
        {
            try
            {
                using var json = JsonDocument.Parse(userAnswer);
                return json.RootElement.EnumerateArray().Select(e => e.ToString()).ToList();
            }
            catch (JsonException) { /* Người học gõ dấu "[" trong đáp án chữ. */ }
        }
        return [userAnswer];
    }

    private static string Normalize(string? value) =>
        Regex.Replace((value ?? "").Trim(), @"\s+", " ").ToLowerInvariant();
}
