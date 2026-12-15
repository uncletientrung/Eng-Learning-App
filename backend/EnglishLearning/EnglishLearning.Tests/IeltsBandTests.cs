using EnglishLearning.DAL.ReadModels;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class IeltsBandTests
{
    [Theory]
    [InlineData(40, 40, 9.0)]
    [InlineData(30, 40, 7.0)]
    [InlineData(7, 10, 6.5)]
    [InlineData(0, 40, 0)]
    [InlineData(0, 0, 0)]
    public void FromCorrectAnswers_UsesFortyQuestionScale(int correct, int total, double band) =>
        Assert.Equal((decimal)band, IeltsBand.FromCorrectAnswers(correct, total));

    [Fact]
    public void Average_IsNullWithoutScoredAttempts()
    {
        Assert.Null(IeltsBand.Average([]));
        Assert.Equal(6.3m, IeltsBand.Average([6.0m, 6.5m]));
    }
}
