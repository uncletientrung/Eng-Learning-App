using System.Security.Claims;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/admin/payments")]
[Authorize(Roles = "ADMIN")]
public sealed class AdminPaymentsController : ControllerBase
{
    private readonly IPaymentService _service;

    public AdminPaymentsController(IPaymentService service)
    {
        _service = service;
    }

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders(
        [FromQuery] string? status,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _service.GetAdminOrdersAsync(status, cancellationToken));
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("users/{userId:int}/orders")]
    public async Task<IActionResult> GetUserOrders(
        int userId,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await _service.GetUserOrdersForAdminAsync(userId, cancellationToken));
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpDelete("orders/{orderId:int}")]
    public async Task<IActionResult> HideOrder(int orderId, CancellationToken cancellationToken)
    {
        try
        {
            var result = await _service.HideOrderAsync(orderId, cancellationToken);
            return result switch
            {
                PaymentOrderHideResult.Hidden => NoContent(),
                PaymentOrderHideResult.NotFound => NotFound(new { message = "Không tìm thấy đơn thanh toán." }),
                PaymentOrderHideResult.StillPending => Conflict(new { message = "Đơn đang chờ xác nhận, hãy xác nhận hoặc từ chối trước khi xóa." }),
                _ => StatusCode(StatusCodes.Status500InternalServerError)
            };
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPatch("orders/{orderId:int}/review")]
    public async Task<IActionResult> ReviewOrder(
        int orderId,
        [FromBody] ReviewPaymentOrderRequestDto request,
        CancellationToken cancellationToken)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var reviewerUserId) ||
            reviewerUserId <= 0)
        {
            return Unauthorized();
        }

        try
        {
            var result = await _service.ReviewOrderAsync(
                orderId,
                request,
                reviewerUserId,
                cancellationToken);
            return result switch
            {
                PaymentOrderReviewResult.Updated => NoContent(),
                PaymentOrderReviewResult.NotFound => NotFound(new { message = "Không tìm thấy đơn thanh toán." }),
                PaymentOrderReviewResult.Expired => StatusCode(StatusCodes.Status410Gone, new { message = "Đơn thanh toán đã hết hạn sau 10 phút và đã bị xóa." }),
                PaymentOrderReviewResult.UserNotFound => NotFound(new { message = "Không tìm thấy người dùng của đơn thanh toán." }),
                PaymentOrderReviewResult.AlreadyReviewed => Conflict(new { message = "Đơn thanh toán đã được xử lý." }),
                _ => StatusCode(StatusCodes.Status500InternalServerError)
            };
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }
}
