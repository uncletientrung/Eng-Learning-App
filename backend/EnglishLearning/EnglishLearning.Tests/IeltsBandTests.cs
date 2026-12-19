using EnglishLearning.DAL.ReadModels;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class IeltsBandTests
{
    [Theory]
    [InlineData(0, 40, 0)]
    [InlineData(20, 20, 9)]
    [InlineData(0, 0, 0)]
    [InlineData(39, 40, 9.0)]
    [InlineData(40, 40, 9.0)]
    [InlineData(37, 40, 8.5)]
    [InlineData(38, 40, 8.5)]
    [InlineData(35, 40, 8.0)]
    [InlineData(36, 40, 8.0)]
    [InlineData(33, 40, 7.5)]
    [InlineData(34, 40, 7.5)]
    [InlineData(30, 40, 7.0)]
    [InlineData(32, 40, 7.0)]
    [InlineData(27, 40, 6.5)]
    [InlineData(29, 40, 6.5)]
    [InlineData(23, 40, 6.0)]
    [InlineData(26, 40, 6.0)]
    [InlineData(20, 40, 5.5)]
    [InlineData(22, 40, 5.5)]
    [InlineData(16, 40, 5.0)]
    [InlineData(19, 40, 5.0)]
    [InlineData(13, 40, 4.5)]
    [InlineData(15, 40, 4.5)]
    [InlineData(10, 40, 4.0)]
    [InlineData(12, 40, 4.0)]
    [InlineData(8, 40, 3.5)]
    [InlineData(9, 40, 3.5)]
    [InlineData(6, 40, 3.0)]
    [InlineData(7, 40, 3.0)]
    [InlineData(4, 40, 2.5)]
    [InlineData(5, 40, 2.5)]
    [InlineData(3, 40, 2.0)]
    [InlineData(2, 40, 1.5)]
    [InlineData(1, 40, 1.0)]
    public void FromReading_UsesTheOfficialTable(int correct, int total, double band) =>
        Assert.Equal((decimal)band, IeltsBand.FromReading(correct, total));

    [Theory]
    [InlineData(0, 40, 0)]
    [InlineData(20, 20, 9)]
    [InlineData(0, 0, 0)]
    [InlineData(39, 40, 9.0)]
    [InlineData(40, 40, 9.0)]
    [InlineData(37, 40, 8.5)]
    [InlineData(38, 40, 8.5)]
    [InlineData(35, 40, 8.0)]
    [InlineData(36, 40, 8.0)]
    [InlineData(32, 40, 7.5)]
    [InlineData(34, 40, 7.5)]
    [InlineData(30, 40, 7.0)]
    [InlineData(31, 40, 7.0)]
    [InlineData(26, 40, 6.5)]
    [InlineData(29, 40, 6.5)]
    [InlineData(23, 40, 6.0)]
    [InlineData(25, 40, 6.0)]
    [InlineData(18, 40, 5.5)]
    [InlineData(22, 40, 5.5)]
    [InlineData(16, 40, 5.0)]
    [InlineData(17, 40, 5.0)]
    [InlineData(13, 40, 4.5)]
    [InlineData(15, 40, 4.5)]
    [InlineData(11, 40, 4.0)]
    [InlineData(12, 40, 4.0)]
    [InlineData(8, 40, 3.5)]
    [InlineData(10, 40, 3.5)]
    [InlineData(6, 40, 3.0)]
    [InlineData(7, 40, 3.0)]
    [InlineData(4, 40, 2.5)]
    [InlineData(5, 40, 2.5)]
    [InlineData(3, 40, 2.0)]
    [InlineData(2, 40, 1.5)]
    [InlineData(1, 40, 1.0)]
    public void FromListening_UsesTheOfficialTable(int correct, int total, double band) =>
        Assert.Equal((decimal)band, IeltsBand.FromListening(correct, total));

    [Fact]
    public void Average_IsNullWithoutScoredAttempts()
    {
        Assert.Null(IeltsBand.Average([]));
        Assert.Equal(6.3m, IeltsBand.Average([6.0m, 6.5m]));
    }
}
