using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/users/{userId:int}/listening-attempts")]
public class UserListeningAttemptController : ControllerBase
{
    private readonly IUserListeningAttemptService _service;

    public UserListeningAttemptController(IUserListeningAttemptService service)
    {
        _service = service;
    }

    [HttpGet("/api/listening-attempts")]
    public async Task<IActionResult> GetAll()
    {
        var result = await _service.GetAllAsync();
        return Ok(result);
    }

    [HttpGet]
    public async Task<IActionResult> GetByUserID(int userId)
    {
        var result = await _service.GetByUserID(userId);
        return Ok(result);
    }

    [HttpGet("{attemptId:int}")]
    public async Task<IActionResult> GetById(int userId, int attemptId)
    {
        var result = await _service.GetByIdAsync(attemptId);
        if (result == null || result.UserId != userId) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> AddAsync([FromBody] UserListeningAttemptDTO request,CancellationToken cancellationToken)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var claim = User.FindFirstValue(
            ClaimTypes.NameIdentifier
        );

        if (!int.TryParse(claim, out var userId))
        {
            return Unauthorized();
        }
        request.Id = 0;
        request.UserId = userId;
        var result = await _service.AddAsync(request);
        return Ok(result);
    }

    [HttpDelete("{attemptId:int}")]
    public async Task<IActionResult> DeleteAsync(int userId, int attemptId)
    {
        var existing = await _service.GetByIdAsync(attemptId);
        if (existing == null || existing.UserId != userId) return NotFound();
        var result = await _service.DeleteAsync(attemptId);
        if (result == null) return NotFound();
        return Ok(result);
    }
    [HttpGet("/api/listening-attempts/{attemptid:int}")]
    public async Task<IActionResult> GetByIdAdmin(int attemptid)
    {
        var result = await _service.GetByIdAsync(attemptid);
        return Ok(result);
    }
}
