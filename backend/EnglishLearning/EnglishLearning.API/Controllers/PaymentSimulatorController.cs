using System.Security.Claims;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/payments/simulator/orders/{orderId:int}")]
public sealed class PaymentSimulatorController : ControllerBase
{
    private readonly IPaymentService _service;
    private readonly PaymentSimulator _simulator;

    public PaymentSimulatorController(IPaymentService service, PaymentSimulator simulator)
    {
        _service = service;
        _simulator = simulator;
    }

    [HttpGet]
    [Authorize]
    public async Task<IActionResult> Get(int orderId, CancellationToken cancellationToken)
    {
        if (!_simulator.IsEnabled || !TryGetUserId(out var userId) ||
            await FindOrderAsync(orderId, userId, cancellationToken) is null)
            return NotFound();

        var requestBaseUrl = $"{Request.Scheme}://{Request.Host}";
        return Ok(new { qrUrl = _simulator.BuildScanUrl(requestBaseUrl, orderId, userId) });
    }

    /// <summary>Trang mở trên điện thoại sau khi quét QR.</summary>
    [HttpGet("scan")]
    [AllowAnonymous]
    public async Task<IActionResult> Scan(
        int orderId,
        [FromQuery(Name = "user")] int userId,
        [FromQuery] string? token,
        CancellationToken cancellationToken)
    {
        if (!_simulator.IsEnabled || !_simulator.IsValidToken(token, orderId, userId))
            return NotFound();

        var order = await FindOrderAsync(orderId, userId, cancellationToken);
        if (order is null)
            return Page(PaymentSimulatorPages.Expired());
        return Page(order.Status == PaymentOrder.PaidStatus
            ? PaymentSimulatorPages.Paid(order)
            : PaymentSimulatorPages.Confirm(order));
    }

    [HttpPost("scan")]
    [AllowAnonymous]
    public async Task<IActionResult> ConfirmScan(
        int orderId,
        [FromQuery(Name = "user")] int userId,
        [FromQuery] string? token,
        CancellationToken cancellationToken)
    {
        if (!_simulator.IsEnabled || !_simulator.IsValidToken(token, orderId, userId))
            return NotFound();

        var order = await PayAsync(orderId, userId, cancellationToken);
        return Page(order is null ? PaymentSimulatorPages.Expired() : PaymentSimulatorPages.Paid(order));
    }

    /// <summary>Trả về đơn đã thanh toán, hoặc null khi đơn không còn thanh toán được.</summary>
    private async Task<PaymentOrderDto?> PayAsync(int orderId, int userId, CancellationToken cancellationToken)
    {
        var order = await FindOrderAsync(orderId, userId, cancellationToken);
        if (order is null || order.Status == PaymentOrder.PaidStatus)
            return order;

        var result = await _service.ReviewOrderAsync(
            orderId,
            new ReviewPaymentOrderRequestDto { Status = PaymentOrder.PaidStatus, Note = "Thanh toán giả lập" },
            userId,
            cancellationToken);
        return result is PaymentOrderReviewResult.Updated or PaymentOrderReviewResult.AlreadyReviewed ? order : null;
    }

    // Chỉ đơn của chính người mua và không thuộc cổng thanh toán thật.
    private async Task<PaymentOrderDto?> FindOrderAsync(int orderId, int userId, CancellationToken cancellationToken)
    {
        if (userId <= 0)
            return null;
        var overview = await _service.GetMyOverviewAsync(userId, cancellationToken);
        return overview?.Orders.FirstOrDefault(order =>
            order.Id == orderId &&
            order.PaymentProvider == PaymentOrder.ManualProvider &&
            order.Status != PaymentOrder.RejectedStatus);
    }

    private ContentResult Page(string html) => Content(html, "text/html; charset=utf-8");

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId) && userId > 0;
}
