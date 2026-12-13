using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class AdminPackageServiceTests
{
    private readonly Mock<ILearningPackageRepository> _repository = new();
    private readonly AdminPackageService _service;

    public AdminPackageServiceTests() => _service = new AdminPackageService(_repository.Object);

    private static SavePackageRequestDto Request() => new()
    {
        Code = "test_1m",
        Name = "Gói thử",
        Description = "Mô tả",
        Amount = 99000,
        DurationDays = 30,
        IncludedSkills = ["writing", "SPEAKING"],
        Features = ["Quyền lợi", "  "]
    };

    [Fact]
    public async Task Create_NormalizesCodeSkillsAndType()
    {
        var result = await _service.CreateAsync(Request(), default);

        Assert.Equal("TEST_1M", result.Code);
        Assert.Equal(LearningPackageTypes.MultipleSkills, result.PackageType);
        Assert.Equal(["SPEAKING", "WRITING"], result.IncludedSkills);
        Assert.Single(result.Features);
    }

    [Theory]
    [InlineData(0, 30, "SPEAKING")]
    [InlineData(1000.5, 30, "SPEAKING")]
    [InlineData(1000, 0, "SPEAKING")]
    [InlineData(1000, 30, "COOKING")]
    public async Task Create_RejectsInvalidValues(decimal amount, int days, string skill)
    {
        var request = Request();
        request.Amount = amount;
        request.DurationDays = days;
        request.IncludedSkills = [skill];

        await Assert.ThrowsAsync<ArgumentException>(() => _service.CreateAsync(request, default));
        _repository.Verify(r => r.AddAsync(It.IsAny<LearningPackage>(), It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task Delete_PackageInUse_IsBlocked()
    {
        _repository.Setup(r => r.GetPackageForUpdateAsync(1, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new LearningPackage { Id = 1, Code = "SOLD" });
        _repository.Setup(r => r.IsPackageInUseAsync("SOLD", It.IsAny<CancellationToken>())).ReturnsAsync(true);

        await Assert.ThrowsAsync<InvalidOperationException>(() => _service.DeleteAsync(1, default));
        _repository.Verify(r => r.DeleteAsync(It.IsAny<LearningPackage>(), It.IsAny<CancellationToken>()), Times.Never);
    }
}

public sealed class AdminPaymentOrderDtoTests
{
    // API trả JSON camelCase không phân biệt hoa thường: hai tên như UserName/Username sẽ gây lỗi 500.
    [Fact]
    public void CanBeSerializedWithWebDefaults() =>
        Assert.Contains("\"userName\"", System.Text.Json.JsonSerializer.Serialize(
            new AdminPaymentOrderDto(),
            new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web)));
}
