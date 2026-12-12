namespace EnglishLearning.BLL.Services;

public static class PremiumSkillCodes
{
    public const string Speaking = "SPEAKING";
    public const string Writing = "WRITING";
    public const string Translation = "TRANSLATION";
    public const string Reading = "READING";
    public const string Listening = "LISTENING";

    public static IReadOnlyList<string> All { get; } =
    [
        Speaking,
        Writing,
        Translation,
        Reading,
        Listening
    ];
}
