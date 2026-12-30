using EnglishLearning.BLL.DTOs;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("/api/users/{userid}/reading-attempts")]
[Authorize(Policy = PremiumAccessPolicies.Reading)]
public class UserReadingAttemptController : ControllerBase
{
    private readonly IUserReadingAttemptService _userReadingAttemptService;

    private readonly IReadingTestService _testService;

    public UserReadingAttemptController(
        IUserReadingAttemptService userReadingAttemptService, IReadingTestService testService)
    {
        _testService = testService;
        _userReadingAttemptService = userReadingAttemptService;
    }

    [HttpGet("/api/reading-attempts")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetAll()
    {
        var result = await _userReadingAttemptService.GetAllAsync();
        return Ok(result);
    }

    [HttpGet]
    public async Task<IActionResult> GetByUserID(int userId)
    {
        if (!CanAccess(userId)) return Forbid();
        var result = await _userReadingAttemptService.GetByUserID(userId);
        return Ok(result);
    }
    [HttpGet("{attemptid:int}")]
    public async Task<IActionResult> GetById(int attemptid)
    {
        var result = await _userReadingAttemptService.GetByIdAsync(attemptid);
        // Trả 404 cả khi bài thuộc người khác để không lộ id nào đang tồn tại.
        if (result == null || !CanAccess(result.UserId)) return NotFound();
        // Kết quả có kèm đáp án đúng, bài đang làm dở thì chưa được xem.
        if (result.Status == "IN_PROGRESS" && !User.IsInRole("ADMIN")) return NotFound();
        return Ok(result);
    }

    [HttpGet("/api/reading-attempts/tests/{testId:int}/in-progress")]
    public Task<IActionResult> GetInProgress(int testId, [FromQuery] string mode) => ForLearner(async userId =>
    {
        var attempt = await _userReadingAttemptService.GetInProgressAttemptAsync(userId, testId, mode);
        return attempt == null ? NoContent() : Ok(attempt);
    });

    [HttpPut("/api/reading-attempts/tests/{testId:int}/in-progress")]
    public Task<IActionResult> SaveInProgress(
        int testId, [FromQuery] string mode, [FromBody] SaveReadingAttemptRequestDTO request) => ForLearner(async userId =>
    {
        if (!await _testService.CanViewTestAsync(User, testId))
            return NotFound(new { message = "Không tìm thấy đề Reading." });
        await _userReadingAttemptService.SaveInProgressAttemptAsync(userId, testId, mode, request);
        return NoContent();
    });

    [HttpPost("/api/reading-attempts/tests/{testId:int}/restart")]
    public Task<IActionResult> Restart(int testId, [FromQuery] string mode) => ForLearner(async userId =>
    {
        await _userReadingAttemptService.DeleteInProgressAttemptAsync(userId, testId, mode);
        return NoContent();
    });

    [HttpPost]
    public async Task<IActionResult> AddAsync([FromBody] UserReadingAttemptDTO userReadingAttemptDTO)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) || userId <= 0)
            return Unauthorized();
        userReadingAttemptDTO.UserId = userId;
        try
        {
            var result = await _userReadingAttemptService.AddAsync(userReadingAttemptDTO);
            return Ok(result);
        }
        catch (Exception err)
        {
            return BadRequest(new { message = err.Message });
        }
    }

    [HttpDelete("{testid}")]
    public async Task<IActionResult> DeleteAsync(int testid)
    {
        var existing = await _userReadingAttemptService.GetByIdAsync(testid);
        if (existing == null || !CanAccess(existing.UserId)) return NotFound();
        var result = await _userReadingAttemptService.DeleteAsync(testid);
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }

    [HttpGet("/api/reading-attempts/{attemptid:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetByIdAdmin(int attemptid)
    {
        var result = await _userReadingAttemptService.GetByIdAsync(attemptid);
        if (result == null) return NotFound();
        return Ok(result);
    }

    private async Task<IActionResult> ForLearner(Func<int, Task<IActionResult>> action)
    {
        if (!int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) || userId <= 0)
            return Unauthorized(new { message = "Không xác định được người dùng." });
        try
        {
            return await action(userId);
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

    private bool CanAccess(int ownerId) =>
        User.IsInRole("ADMIN") ||
        (int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) && userId == ownerId);
}