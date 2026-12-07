using System.Security.Claims;
using EnglishLearning.BLL.DTOs.WritingGrading;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Net;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/writing-grading")]
[Authorize(Policy = PremiumAccessPolicies.Writing)]
public class WritingGradingController : ControllerBase
{
    private readonly IWritingGradingService _service;
    private readonly ILogger<WritingGradingController> _logger;

    public WritingGradingController(
        IWritingGradingService service,
        ILogger<WritingGradingController> logger)
    {
        _service = service;
        _logger = logger;
    }

    [HttpPost]
    public async Task<IActionResult> Grade(
        [FromBody] WritingGradingRequestDto request,
        CancellationToken cancellationToken)
    {
        // ID người dùng lấy từ claims do hệ thống xác thực cung cấp.
        var userIdClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!int.TryParse(userIdClaim, out var userId))
            return Unauthorized(new
            {
                message = "Không xác định được người dùng."
            });

        try
        {
            var result = await _service.GradeAsync(userId, request, cancellationToken);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            _logger.LogWarning("Gemini grading request timed out.");

            return StatusCode(504, new
            {
                message = "Gemini xử lý quá thời gian chờ. Bài chưa được chấm hoặc lưu; vui lòng thử lại sau."
            });
        }
        catch (HttpRequestException ex)
        {
            if (ex.StatusCode is HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden)
            {
                _logger.LogError(
                    "Gemini rejected the configured API key with HTTP {StatusCode}.",
                    (int)ex.StatusCode.Value);

                return StatusCode(502, new
                {
                    message = "Gemini từ chối API key (HTTP " +
                        $"{(int)ex.StatusCode.Value}). Hãy kiểm tra Gemini:ApiKey."
                });
            }

            if (ex.StatusCode == HttpStatusCode.TooManyRequests)
            {
                _logger.LogWarning(
                    "Gemini quota or rate limit reached (HTTP {StatusCode}).",
                    (int)ex.StatusCode.Value);

                return StatusCode(502, new
                {
                    message = "Gemini đã hết quota hoặc đang giới hạn yêu cầu (HTTP 429)."
                });
            }

            if (ex.StatusCode == HttpStatusCode.ServiceUnavailable)
            {
                _logger.LogWarning(
                    "Gemini is temporarily unavailable after retrying. Provider response: {ProviderResponse}",
                    ex.Message);

                return StatusCode(503, new
                {
                    message = "Gemini hiện đang quá tải hoặc tạm thời không khả dụng. " +
                        "Hệ thống đã tự thử lại; vui lòng đợi một chút rồi thử lại."
                });
            }

            if (ex.StatusCode == HttpStatusCode.BadRequest)
            {
                _logger.LogError(
                    "Gemini rejected the grading request with HTTP {StatusCode}.",
                    (int)ex.StatusCode.Value);

                return StatusCode(502, new
                {
                    message = "Gemini từ chối request (HTTP 400). Hãy kiểm tra tên model và cấu hình request."
                });
            }

            if (ex.StatusCode == HttpStatusCode.NotFound)
            {
                _logger.LogError(
                    "Gemini model or API endpoint was not found: {ProviderError}",
                    ex.Message);

                return StatusCode(502, new
                {
                    message = "Gemini trả về 404: " + ex.Message +
                        " Kiểm tra Gemini:Model có hỗ trợ generateContent."
                });
            }

            _logger.LogError(
                "Gemini request failed with HTTP {StatusCode}.",
                ex.StatusCode is null ? null : (int)ex.StatusCode.Value);

            return StatusCode(502, new
            {
                message = ex.StatusCode is null
                    ? "Không thể kết nối tới Gemini. Hãy kiểm tra mạng, DNS hoặc firewall backend."
                    : $"Gemini trả về lỗi HTTP {(int)ex.StatusCode.Value}."
            });
        }
        catch (System.Text.Json.JsonException)
        {
            return StatusCode(502, new
            {
                message = "Dịch vụ chấm bài trả về dữ liệu không hợp lệ."
            });
        }
        catch (InvalidOperationException)
        {
            return StatusCode(502, new
            {
                message = "Không thể xử lý kết quả chấm bài."
            });
        }
    }

    [HttpGet("history")]
    public async Task<IActionResult> GetHistory(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Không xác định được người dùng." });

        var history = await _service.GetHistoryAsync(userId, cancellationToken);
        return Ok(history);
    }

    [HttpGet("history/{attemptId:int}")]
    public async Task<IActionResult> GetHistoryAttempt(
        int attemptId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Không xác định được người dùng." });

        var attempt = await _service.GetHistoryAttemptAsync(
            userId,
            attemptId,
            cancellationToken);

        return attempt == null
            ? NotFound(new { message = "Không tìm thấy lượt làm Writing." })
            : Ok(attempt);
    }

    [HttpGet("unattempted-exercise-ids")]
    public async Task<IActionResult> GetUnattemptedExerciseIds(
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Không xác định được người dùng." });

        var exerciseIds = await _service.GetUnattemptedExerciseIdsAsync(
            userId,
            cancellationToken);
        return Ok(exerciseIds);
    }

    [HttpDelete("history/{attemptId:int}")]
    public async Task<IActionResult> DeleteHistoryAttempt(
        int attemptId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Không xác định được người dùng." });

        var deleted = await _service.DeleteHistoryAttemptAsync(
            userId,
            attemptId,
            cancellationToken);

        return deleted
            ? NoContent()
            : NotFound(new { message = "Không tìm thấy lượt làm Writing." });
    }

    [HttpGet("exercises/{exerciseId:int}/in-progress")]
    public async Task<IActionResult> GetInProgressAttempt(
        int exerciseId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Không xác định được người dùng." });

        try
        {
            var attempt = await _service.GetInProgressAttemptAsync(
                userId,
                exerciseId,
                cancellationToken);
            return attempt == null ? NoContent() : Ok(attempt);
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPut("exercises/{exerciseId:int}/in-progress")]
    public async Task<IActionResult> SaveInProgressAttempt(
        int exerciseId,
        [FromBody] SaveWritingAttemptRequestDto request,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Không xác định được người dùng." });

        try
        {
            await _service.SaveInProgressAttemptAsync(
                userId,
                exerciseId,
                request.UserResponse,
                cancellationToken);
            return NoContent();
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("exercises/{exerciseId:int}/restart")]
    public async Task<IActionResult> RestartExercise(
        int exerciseId,
        CancellationToken cancellationToken)
    {
        if (!TryGetUserId(out var userId))
            return Unauthorized(new { message = "Không xác định được người dùng." });

        try
        {
            await _service.DeleteInProgressAttemptAsync(
                userId,
                exerciseId,
                cancellationToken);
            return NoContent();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
    }

    private bool TryGetUserId(out int userId)
    {
        return int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out userId);
    }
}