using EnglishLearning.BLL.Services;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class PaymentServiceTests
{
    private readonly Mock<IPaymentOrderRepository> _repository = new();
    private readonly Mock<ILearningPackageRepository> _packageRepository = new();
    private readonly Mock<IPaymentCheckoutProvider> _checkoutProvider = new();
    private readonly PaymentService _service;

    public PaymentServiceTests()
    {
        _checkoutProvider
            .SetupGet(provider => provider.ProviderName)
            .Returns(PaymentOrder.ManualProvider);
        _service = new PaymentService(
            _repository.Object,
            _packageRepository.Object,
            _checkoutProvider.Object);
    }

    [Fact]
    public async Task GetPlansAsync_ReturnsPackageDetailsFromDatabase()
    {
        _packageRepository
            .Setup(repository => repository.GetActivePackagesAsync(It.IsAny<CancellationToken>()))
            .ReturnsAsync(
            [
                new LearningPackage
                {
                    Code = "CUSTOM_PACKAGE",
                    Name = "Gói tùy chỉnh",
                    Description = "Mô tả gói",
                    PackageType = LearningPackageTypes.MultipleSkills,
                    DisplayBadge = LearningPackageBadges.Popular,
                    Amount = 123000,
                    DurationDays = 45,
                    IncludedSkillsJson = """["READING","LISTENING"]""",
                    FeaturesJson = """["Lợi ích tùy chỉnh"]""",
                    DisplayOrder = 7
                }
            ]);

        var plans = await _service.GetPlansAsync(CancellationToken.None);
        var plan = Assert.Single(plans);

        Assert.Equal("CUSTOM_PACKAGE", plan.Code);
        Assert.Equal("MULTI_SKILL", plan.PackageType);
        Assert.Equal("POPULAR", plan.DisplayBadge);
        Assert.Equal(123000m, plan.Amount);
        Assert.Equal(45, plan.DurationDays);
        Assert.Equal(new[] { "READING", "LISTENING" }, plan.IncludedSkills);
        Assert.Equal(new[] { "Lợi ích tùy chỉnh" }, plan.Features);
    }

    [Fact]
    public async Task CreateOrderAsync_UsesServerCatalogForAmountAndTransferCode()
    {
        _repository
            .Setup(repository => repository.GetUserRoleAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync("USER");
        _packageRepository
            .Setup(repository => repository.GetActivePackageByCodeAsync(
                "all_skills_1m",
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new LearningPackage
            {
                Code = "ALL_SKILLS_1M",
                Name = "ĐỦ 4 KỸ NĂNG · 1 THÁNG",
                Amount = 299000,
                DurationDays = 30,
                PackageType = LearningPackageTypes.MultipleSkills,
                IncludedSkillsJson = """["SPEAKING","WRITING","TRANSLATION","READING","LISTENING"]"""
            });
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
        Assert.Equal(PaymentOrder.ManualProvider, createdOrder.PaymentProvider);
        Assert.StartsWith("EL", createdOrder.TransferContent);
        Assert.Equal(18, createdOrder.TransferContent.Length);
        Assert.Equal(
            TimeSpan.FromMinutes(10),
            result.ExpiresAtUtc - result.CreatedAtUtc);
    }

    [Fact]
    public async Task CreateOrderAsync_PersistsVnpayCheckoutUrl()
    {
        _checkoutProvider
            .SetupGet(provider => provider.ProviderName)
            .Returns(PaymentOrder.VnpayProvider);
        _checkoutProvider
            .Setup(provider => provider.CreateCheckoutAsync(
                It.IsAny<PaymentOrder>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new PaymentCheckoutDetails(
                "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?sample=123"));
        _repository
            .Setup(repository => repository.GetUserRoleAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync("USER");
        _packageRepository
            .Setup(repository => repository.GetActivePackageByCodeAsync(
                "ALL_SKILLS_1M",
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new LearningPackage
            {
                Code = "ALL_SKILLS_1M",
                Name = "Gói đủ kỹ năng",
                Amount = 299000,
                DurationDays = 30
            });
        _repository
            .Setup(repository => repository.CreateOrderAsync(
                It.IsAny<PaymentOrder>(),
                It.IsAny<CancellationToken>()))
            .ReturnsAsync((PaymentOrder order, CancellationToken _) =>
            {
                order.Id = 42;
                return order;
            });

        var result = await _service.CreateOrderAsync(
            12,
            new CreatePaymentOrderRequestDto { PlanCode = "ALL_SKILLS_1M" },
            CancellationToken.None);

        Assert.NotNull(result);
        Assert.Equal(PaymentOrder.VnpayProvider, result.PaymentProvider);
        Assert.Equal(
            "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?sample=123",
            result.CheckoutUrl);
        _repository.Verify(repository => repository.UpdateCheckoutUrlAsync(
            42,
            "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html?sample=123",
            It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task CreateOrderAsync_RejectsAdminWithoutCreatingOrder()
    {
        _packageRepository
            .Setup(repository => repository.GetActivePackageByCodeAsync(
                "ALL_SKILLS_1M",
                It.IsAny<CancellationToken>()))
            .ReturnsAsync(new LearningPackage
            {
                Code = "ALL_SKILLS_1M",
                Name = "ĐỦ 4 KỸ NĂNG · 1 THÁNG",
                Amount = 299000,
                DurationDays = 30
            });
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
    public async Task HasSkillAccessAsync_UsesPackageSkillsStoredInDatabase(
        string planCode,
        string skillCode,
        bool expected)
    {
        SetupPaidOrders(12, planCode switch
        {
            "WRITING_1M" => """["WRITING","TRANSLATION"]""",
            "READING_LISTENING_1M" => """["READING","LISTENING"]""",
            _ => AllSkills
        });

        Assert.Equal(
            expected,
            await _service.HasSkillAccessAsync(12, skillCode, CancellationToken.None));
    }

    [Fact]
    public async Task GetMyOverviewAsync_ReturnsPlanSkillsAndAdminFullAccess()
    {
        _repository
            .Setup(repository => repository.GetUserOverviewAsync(12, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserPaymentOverviewDto());
        SetupPaidOrders(12, """["WRITING","TRANSLATION"]""");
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
                IsPremium = false
            });

        var overview = await _service.GetMyOverviewAsync(12, CancellationToken.None);

        Assert.NotNull(overview);
        Assert.Empty(overview.AllowedSkills);
    }

    private const string SpeakingOnly = """["SPEAKING"]""";
    private const string AllSkills = """["SPEAKING","WRITING","TRANSLATION","READING","LISTENING"]""";

    [Fact]
    public void ActiveSkills_AddDaysOfEveryPackageContainingTheSkill()
    {
        var now = new DateTime(2026, 12, 14, 0, 0, 0, DateTimeKind.Utc);

        // Thứ tự truyền vào không ảnh hưởng kết quả.
        var skills = ActiveSkills.From(
            [
                new PaidPackageOrder(1, 30, now.AddDays(-5), AllSkills),
                new PaidPackageOrder(1, 30, now.AddDays(-10), SpeakingOnly)
            ],
            now);

        Assert.Equal(5, skills.Count);
        Assert.Equal("SPEAKING", skills[^1].SkillCode);
        Assert.Equal(now.AddDays(50), skills[^1].ExpiresAtUtc);
        Assert.All(skills.SkipLast(1), skill => Assert.Equal(now.AddDays(25), skill.ExpiresAtUtc));
    }

    [Fact]
    public void ActiveSkills_RestartAfterExpiryAndDropExpiredSkills()
    {
        var now = new DateTime(2026, 12, 14, 0, 0, 0, DateTimeKind.Utc);

        var skills = ActiveSkills.From(
            [
                new PaidPackageOrder(1, 30, now.AddDays(-60), AllSkills),
                new PaidPackageOrder(1, 30, now.AddDays(-1), SpeakingOnly)
            ],
            now);

        var skill = Assert.Single(skills);
        Assert.Equal("SPEAKING", skill.SkillCode);
        Assert.Equal(now.AddDays(29), skill.ExpiresAtUtc);
    }

    private void SetupPaidOrders(int userId, params string[] includedSkillsJson) =>
        _repository
            .Setup(repository => repository.GetPaidOrdersAsync(userId, It.IsAny<CancellationToken>()))
            .ReturnsAsync(includedSkillsJson
                .Select(json => new PaidPackageOrder(userId, 30, DateTime.UtcNow, json))
                .ToList());
}
