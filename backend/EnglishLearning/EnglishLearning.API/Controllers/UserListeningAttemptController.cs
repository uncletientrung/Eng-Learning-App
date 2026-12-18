using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/users/{userId:int}/listening-attempts")]
[Authorize(Policy = PremiumAccessPolicies.Listening)]
public class UserListeningAttemptController : ControllerBase
{
    private readonly IUserListeningAttemptService _service;

    public UserListeningAttemptController(IUserListeningAttemptService service)
    {
        _service = service;
    }

    [HttpGet("/api/listening-attempts")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetAll()
    {
        var result = await _service.GetAllAsync();
        return Ok(result);
    }

    [HttpGet]
    public async Task<IActionResult> GetByUserID(int userId)
    {
        if (!CanAccess(userId)) return Forbid();
        var result = await _service.GetByUserID(userId);
        return Ok(result);
    }

    [HttpGet("{attemptId:int}")]
    public async Task<IActionResult> GetById(int userId, int attemptId)
    {
        var result = await _service.GetByIdAsync(attemptId);
        // Trả 404 cả khi bài thuộc người khác để không lộ id nào đang tồn tại.
        if (result == null || result.UserId != userId || !CanAccess(result.UserId)) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> AddAsync([FromBody] UserListeningAttemptDTO request,CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var claim = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(claim, out var userId) || userId <= 0)
        {
            return Unauthorized();
        }
        request.Id = 0;
        request.UserId = userId;
        try
        {
            return Ok(await _service.AddAsync(request));
        }
        catch (ArgumentException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpDelete("{attemptId:int}")]
    public async Task<IActionResult> DeleteAsync(int userId, int attemptId)
    {
        var existing = await _service.GetByIdAsync(attemptId);
        if (existing == null || existing.UserId != userId || !CanAccess(existing.UserId)) return NotFound();
        var result = await _service.DeleteAsync(attemptId);
        if (result == null) return NotFound();
        return Ok(result);
    }

    [HttpGet("/api/listening-attempts/{attemptid:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetByIdAdmin(int attemptid)
    {
        var result = await _service.GetByIdAsync(attemptid);
        if (result == null) return NotFound();
        return Ok(result);
    }

    private bool CanAccess(int ownerId) =>
        User.IsInRole("ADMIN") ||
        (int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) && userId == ownerId);
}
