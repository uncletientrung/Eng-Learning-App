using System.Security.Claims;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/payments")]
public sealed class PaymentsController : ControllerBase
{
    private readonly IPaymentService _service;

    public PaymentsController(IPaymentService service)
    {
        _service = service;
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

    private bool TryGetUserId(out int userId) =>
        int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out userId) &&
        userId > 0;
}
