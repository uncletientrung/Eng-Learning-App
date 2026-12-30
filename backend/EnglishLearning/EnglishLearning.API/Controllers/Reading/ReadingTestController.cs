using System.ComponentModel.DataAnnotations;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Data;
using Microsoft.AspNetCore.Authorization;
using EnglishLearning.DAL.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;
[ApiController]
[Route("api/reading-tests")]
[Authorize(Policy = PremiumAccessPolicies.Reading)]
public class ReadingTestController : ControllerBase
{
    public readonly IReadingTestService _readingTestService;
    public ReadingTestController(IReadingTestService readingTestService)
    {
        _readingTestService = readingTestService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var results = await _readingTestService.GetAllAsync();
        var isAdmin = User.IsInRole("ADMIN");
        return Ok(results.Where(t => isAdmin || t.IsActive).Select(t => t.HideAnswersFor(User)));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (!await _readingTestService.CanViewTestAsync(User, id)) return NotFound();
        var results = await _readingTestService.GetByIdAsync(id);
        if (results == null) return NotFound();
        return Ok(results.HideAnswersFor(User));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync([FromBody] ReadingTestDTO request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }
        var result = await _readingTestService.AddAsync(request);
        return Created("", result);
    }
    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync( int id, [FromBody] ReadingTestDTO request)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }
        var result = await _readingTestService.UpdateAsync(id, request);
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> SetStatus(int id, [FromBody] UpdateReadingTestStatusRequest request)
    {
        return await _readingTestService.SetStatusAsync(id, request.IsActive!.Value)
            ? NoContent()
            : NotFound(new { message = "Không tìm thấy đề Reading." });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int id)
    {
        var result = await _readingTestService.DeleteAsync(id);
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }

    public sealed class UpdateReadingTestStatusRequest
    {
        [Required]
        public bool? IsActive { get; set; }
    }
}
