using EnglishLearning.BLL.Services;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class PaymentServiceTests
{
    private readonly Mock<IPaymentOrderRepository> _repository = new();
    private readonly PaymentService _service;

    public PaymentServiceTests()
    {
        _service = new PaymentService(_repository.Object);
    }

    [Fact]
    public async Task CreateOrderAsync_UsesServerCatalogForAmountAndTransferCode()
    {
        _repository
            .Setup(repository => repository.GetUserRoleAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync("USER");
        PaymentOrder? createdOrder = null;
        _repository
            .Setup(repository => repository.CreateOrderAsync(
                It.IsAny<PaymentOrder>(),
                It.IsAny<CancellationToken>()))
            .Callback<PaymentOrder, CancellationToken>((order, _) => createdOrder = order)
            .ReturnsAsync((PaymentOrder order, CancellationToken _) => order);

        var result = await _service.CreateOrderAsync(
            12,
            new CreatePaymentOrderRequestDto { PlanCode = " all_skills_1m " },
            CancellationToken.None);

        Assert.NotNull(result);
        Assert.NotNull(createdOrder);
        Assert.Equal(299000m, result.Amount);
        Assert.Equal("ALL_SKILLS_1M", createdOrder.PlanCode);
        Assert.Equal(30, createdOrder.DurationDays);
        Assert.Equal(PaymentOrder.PendingStatus, createdOrder.Status);
        Assert.StartsWith("EL", createdOrder.TransferContent);
        Assert.Equal(18, createdOrder.TransferContent.Length);
        Assert.Equal(
            TimeSpan.FromMinutes(10),
            result.ExpiresAtUtc - result.CreatedAtUtc);
    }

    [Fact]
    public async Task CreateOrderAsync_RejectsAdminWithoutCreatingOrder()
    {
        _repository
            .Setup(repository => repository.GetUserRoleAsync(5, It.IsAny<CancellationToken>()))
            .ReturnsAsync("ADMIN");

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _service.CreateOrderAsync(
                5,
                new CreatePaymentOrderRequestDto { PlanCode = "ALL_SKILLS_1M" },
                CancellationToken.None));

        _repository.Verify(repository => repository.CreateOrderAsync(
            It.IsAny<PaymentOrder>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Fact]
    public async Task CreateOrderAsync_RejectsUnknownPlanCode()
    {
        await Assert.ThrowsAsync<ArgumentException>(() =>
            _service.CreateOrderAsync(
                12,
                new CreatePaymentOrderRequestDto { PlanCode = "CUSTOM_PRICE" },
                CancellationToken.None));

        _repository.Verify(repository => repository.GetUserRoleAsync(
            It.IsAny<int>(),
            It.IsAny<CancellationToken>()), Times.Never);
    }

    [Theory]
    [InlineData("WRITING_1M", "WRITING", true)]
    [InlineData("WRITING_1M", "TRANSLATION", true)]
    [InlineData("WRITING_1M", "SPEAKING", false)]
    [InlineData("READING_LISTENING_1M", "READING", true)]
    [InlineData("READING_LISTENING_1M", "LISTENING", true)]
    [InlineData("READING_LISTENING_1M", "WRITING", false)]
    [InlineData("ALL_SKILLS_3M", "SPEAKING", true)]
    public void PlanCatalog_GrantsOnlyIncludedSkills(
        string planCode,
        string skillCode,
        bool expected)
    {
        Assert.Equal(expected, PaymentPlanCatalog.HasSkillAccess(planCode, skillCode));
    }

    [Fact]
    public async Task GetMyOverviewAsync_ReturnsPlanSkillsAndAdminFullAccess()
    {
        _repository
            .Setup(repository => repository.GetUserOverviewAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserPaymentOverviewDto
            {
                IsPremium = true,
                PremiumPlanCode = "WRITING_1M"
            });
        _repository
            .Setup(repository => repository.GetUserOverviewAsync(5, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserPaymentOverviewDto { IsAdmin = true, IsPremium = true });

        var writingOverview = await _service.GetMyOverviewAsync(12, CancellationToken.None);
        var adminOverview = await _service.GetMyOverviewAsync(5, CancellationToken.None);

        Assert.NotNull(writingOverview);
        Assert.Equal(
            new[] { PremiumSkillCodes.Writing, PremiumSkillCodes.Translation },
            writingOverview.AllowedSkills);
        Assert.NotNull(adminOverview);
        Assert.Equal(PremiumSkillCodes.All, adminOverview.AllowedSkills);
    }

    [Fact]
    public async Task GetMyOverviewAsync_MarksPersistedPaymentTimesAsUtc()
    {
        var createdAt = new DateTime(2026, 12, 11, 17, 32, 0, DateTimeKind.Unspecified);
        _repository
            .Setup(repository => repository.GetUserOverviewAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserPaymentOverviewDto
            {
                PremiumExpiresAtUtc = createdAt.AddDays(30),
                Orders =
                [
                    new PaymentOrderDto
                    {
                        CreatedAtUtc = createdAt,
                        ExpiresAtUtc = createdAt.AddMinutes(10),
                        PaidAtUtc = createdAt.AddMinutes(5)
                    }
                ]
            });

        var overview = await _service.GetMyOverviewAsync(12, CancellationToken.None);

        Assert.NotNull(overview);
        Assert.Equal(DateTimeKind.Utc, overview.PremiumExpiresAtUtc?.Kind);
        Assert.Equal(DateTimeKind.Utc, overview.Orders[0].CreatedAtUtc.Kind);
        Assert.Equal(DateTimeKind.Utc, overview.Orders[0].ExpiresAtUtc.Kind);
        Assert.Equal(DateTimeKind.Utc, overview.Orders[0].PaidAtUtc?.Kind);
    }

    [Fact]
    public async Task GetMyOverviewAsync_DoesNotGrantSkillsWhenPremiumIsInactive()
    {
        _repository
            .Setup(repository => repository.GetUserOverviewAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserPaymentOverviewDto
            {
                IsPremium = false,
                PremiumPlanCode = "ALL_SKILLS_3M"
            });

        var overview = await _service.GetMyOverviewAsync(12, CancellationToken.None);

        Assert.NotNull(overview);
        Assert.Empty(overview.AllowedSkills);
    }
}
