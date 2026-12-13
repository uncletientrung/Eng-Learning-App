using System.Security.Claims;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.API.Services;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json.Serialization;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/payments")]
public sealed class PaymentsController : ControllerBase
{
    private readonly IPaymentService _service;
    private readonly IVnpayPaymentGateway _vnpayGateway;
    private readonly ILogger<PaymentsController> _logger;

    public PaymentsController(
        IPaymentService service,
        IVnpayPaymentGateway vnpayGateway,
        ILogger<PaymentsController> logger)
    {
        _service = service;
        _vnpayGateway = vnpayGateway;
        _logger = logger;
    }

    [HttpGet("plans")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPlans(CancellationToken cancellationToken) =>
        Ok(await _service.GetPlansAsync(cancellationToken));

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> GetMyOverview(CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        var overview = await _service.GetMyOverviewAsync(userId, cancellationToken);
        return overview is null
            ? NotFound(new { message = "Không tìm thấy người dùng." })
            : Ok(overview);
    }

    [HttpPost("orders")]
    [Authorize]
    public async Task<IActionResult> CreateOrder(
        [FromBody] CreatePaymentOrderRequestDto request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized();

        try
        {
            var order = await _service.CreateOrderAsync(userId, request, cancellationToken);
            return order is null
                ? NotFound(new { message = "Không tìm thấy người dùng." })
                : StatusCode(StatusCodes.Status201Created, order);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpGet("vnpay/ipn")]
    [AllowAnonymous]
    public async Task<IActionResult> ReceiveVnpayIpn(CancellationToken cancellationToken)
    {
        if (!_vnpayGateway.IsEnabled)
            return StatusCode(StatusCodes.Status503ServiceUnavailable);

        VnpayPaymentNotification notification;
        try
        {
            notification = _vnpayGateway.VerifyNotification(Request.Query);
        }
        catch (VnpaySignatureException exception)
        {
            _logger.LogWarning("VNPay IPN signature verification failed: {Message}", exception.Message);
            return Ok(new VnpayIpnResponse("97", "Invalid signature"));
        }
        catch (FormatException exception)
        {
            _logger.LogWarning("Ignoring malformed VNPay IPN: {Message}", exception.Message);
            return Ok(new VnpayIpnResponse("99", "Invalid parameters"));
        }

        if (notification.ResponseCode != "00" ||
            notification.TransactionStatus != "00" ||
            string.IsNullOrWhiteSpace(notification.TransactionReference))
        {
            _logger.LogInformation(
                "Acknowledging unsuccessful VNPay transaction for order {OrderCode}.",
                notification.OrderCode);
            return Ok(new VnpayIpnResponse("00", "Confirm Success"));
        }

        var result = await _service.ConfirmVnpayPaymentAsync(
            notification.OrderCode,
            notification.AmountInVnd,
            notification.TransactionReference,
            cancellationToken);

        if (result is not (
            ExternalPaymentConfirmationResult.Updated or
            ExternalPaymentConfirmationResult.AlreadyProcessed))
        {
            _logger.LogWarning(
                "VNPay IPN for order {OrderCode} was not applied: {Result}.",
                notification.OrderCode,
                result);
        }

        return result switch
        {
            ExternalPaymentConfirmationResult.Updated =>
                Ok(new VnpayIpnResponse("00", "Confirm Success")),
            ExternalPaymentConfirmationResult.AlreadyProcessed or
            ExternalPaymentConfirmationResult.NotPending or
            ExternalPaymentConfirmationResult.DuplicateReference =>
                Ok(new VnpayIpnResponse("02", "Order already confirmed")),
            ExternalPaymentConfirmationResult.AmountMismatch =>
                Ok(new VnpayIpnResponse("04", "Invalid amount")),
            ExternalPaymentConfirmationResult.NotFound or
            ExternalPaymentConfirmationResult.Expired or
            ExternalPaymentConfirmationResult.ProviderMismatch =>
                Ok(new VnpayIpnResponse("01", "Order not found")),
            _ => Ok(new VnpayIpnResponse("99", "Unknown error"))
        };
    }

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId) &&
        userId > 0;

    private sealed record VnpayIpnResponse(
        [property: JsonPropertyName("RspCode")] string ResponseCode,
        [property: JsonPropertyName("Message")] string Message);
}
