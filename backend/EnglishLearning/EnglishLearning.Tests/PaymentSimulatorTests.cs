using EnglishLearning.API.Controllers;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Moq;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class PaymentSimulatorTests
{
    private readonly Mock<IPaymentService> _service = new();

    private static PaymentSimulator Create(string environment)
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Payments:Simulator:Enabled"] = "true" })
            .Build();
        return new PaymentSimulator(configuration, Mock.Of<IHostEnvironment>(e => e.EnvironmentName == environment));
    }

    private void SetupOrder(string provider) =>
        _service.Setup(s => s.GetMyOverviewAsync(7, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new UserPaymentOverviewDto
            {
                Orders = [new PaymentOrderDto { Id = 5, PaymentProvider = provider, Status = PaymentOrder.PendingStatus }]
            });

    private static string TokenFrom(PaymentSimulator simulator) =>
        simulator.BuildScanUrl("http://localhost", 5, 7).Split("token=")[1];

    private void VerifyReviewed(Times times) =>
        _service.Verify(s => s.ReviewOrderAsync(
            5, It.IsAny<ReviewPaymentOrderRequestDto>(), 7, It.IsAny<CancellationToken>()), times);

    [Fact]
    public void Simulator_IsDisabledOutsideDevelopment() =>
        Assert.False(Create("Production").IsEnabled);

    [Fact]
    public async Task ConfirmScan_ValidToken_PaysOrder()
    {
        var simulator = Create("Development");
        SetupOrder(PaymentOrder.ManualProvider);
        _service.Setup(s => s.ReviewOrderAsync(5, It.IsAny<ReviewPaymentOrderRequestDto>(), 7, It.IsAny<CancellationToken>()))
            .ReturnsAsync(PaymentOrderReviewResult.Updated);

        await new PaymentSimulatorController(_service.Object, simulator)
            .ConfirmScan(5, 7, TokenFrom(simulator), default);

        VerifyReviewed(Times.Once());
    }

    [Fact]
    public async Task ConfirmScan_TokenForAnotherOrder_IsRejected()
    {
        var simulator = Create("Development");

        var result = await new PaymentSimulatorController(_service.Object, simulator)
            .ConfirmScan(6, 7, TokenFrom(simulator), default);

        Assert.IsType<NotFoundResult>(result);
        VerifyReviewed(Times.Never());
    }

    [Fact]
    public async Task ConfirmScan_VnpayOrder_IsNotPaid()
    {
        var simulator = Create("Development");
        SetupOrder(PaymentOrder.VnpayProvider);

        await new PaymentSimulatorController(_service.Object, simulator)
            .ConfirmScan(5, 7, TokenFrom(simulator), default);

        VerifyReviewed(Times.Never());
    }
}
