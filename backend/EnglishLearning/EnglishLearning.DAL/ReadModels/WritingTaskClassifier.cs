using System.Text.RegularExpressions;

namespace EnglishLearning.DAL.ReadModels;

public static class WritingTaskClassifier
{
    private static readonly HashSet<string> TaskOne = new(StringComparer.Ordinal)
    {
        "BAR_CHART", "LINE_GRAPH", "MAP", "MIXED_GRAPH",
        "PIE_CHART", "PROCESS", "TABLE"
    };

    private static readonly HashSet<string> TaskTwo = new(StringComparer.Ordinal)
    {
        "DISCUSS_BOTH_VIEWS", "OPINION_ESSAY",
        "ADVANTAGES_AND_DISADVANTAGES", "PROBLEM_AND_SOLUTION", "TWO_PART_QUESTION"
    };

    public static string? GetTask(string? writingType, string? topicName)
    {
        var type = Normalize(writingType);
        var key = type.Length > 0 ? type : Normalize(topicName);
        if (type is "TASK_1" or "TASK1" || TaskOne.Contains(key)) return "TASK_1";
        if (type is "TASK_2" or "TASK2" || TaskTwo.Contains(key)) return "TASK_2";
        return null;
    }

    public static bool HasType(string? writingType) => Normalize(writingType).Length > 0;

    private static string Normalize(string? value) =>
        Regex.Replace((value ?? "").Trim().ToUpperInvariant().Replace("&", "AND"),
            "[^A-Z0-9]+", "_").Trim('_');
}
