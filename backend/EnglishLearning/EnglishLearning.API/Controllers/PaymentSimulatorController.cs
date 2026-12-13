using System.Security.Claims;
using System.Text.Encodings.Web;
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
            return Page("<h1>Đơn đã hết hạn</h1>");
        if (order.Status == PaymentOrder.PaidStatus)
            return Page("<h1>Đơn đã thanh toán</h1>");

        var planName = HtmlEncoder.Default.Encode(order.PlanName);
        var transferContent = HtmlEncoder.Default.Encode(order.TransferContent);
        return Page(
            $"<p>VNPAY giả lập, không trừ tiền thật</p><h1>{planName}</h1><h2>{order.Amount:N0}đ</h2><p>Nội dung: <b>{transferContent}</b></p>" +
            "<form method=\"post\"><button>Xác nhận thanh toán</button></form>");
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

        return Page(await PayAsync(orderId, userId, cancellationToken)
            ? "<h1>Thanh toán thành công</h1><p>Quay lại máy tính để xem gói đã kích hoạt.</p>"
            : "<h1>Đơn đã hết hạn</h1>");
    }

    private async Task<bool> PayAsync(int orderId, int userId, CancellationToken cancellationToken)
    {
        var order = await FindOrderAsync(orderId, userId, cancellationToken);
        if (order is null)
            return false;
        if (order.Status == PaymentOrder.PaidStatus)
            return true;

        var result = await _service.ReviewOrderAsync(
            orderId,
            new ReviewPaymentOrderRequestDto { Status = PaymentOrder.PaidStatus, Note = "Thanh toán giả lập" },
            userId,
            cancellationToken);
        return result is PaymentOrderReviewResult.Updated or PaymentOrderReviewResult.AlreadyReviewed;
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

    private ContentResult Page(string body) => Content(
        "<!doctype html><html lang=\"vi\"><meta charset=\"utf-8\">" +
        "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Thanh toán giả lập</title>" +
        "<body style=\"font-family:sans-serif;text-align:center;padding:40px 16px\">" +
        "<style>button{font-size:18px;font-weight:700;padding:14px 28px;background:#ffe08a;border:2px solid #111;border-radius:12px}</style>" +
        body + "</body></html>",
        "text/html; charset=utf-8");

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId) && userId > 0;
}
