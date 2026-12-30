using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Threading.Tasks;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/listening-tests")]
[Authorize(Policy = PremiumAccessPolicies.Listening)]
public class ListeningTestController : ControllerBase
{
    private readonly IListeningTestService _service;

    public ListeningTestController(IListeningTestService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var result = await _service.GetAllAsync();
        var isAdmin = User.IsInRole("ADMIN");
        return Ok(result.Where(t => isAdmin || t.IsActive).Select(t => t.HideAnswersFor(User)));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (!await _service.CanViewTestAsync(User, id)) return NotFound();
        var result = await _service.GetByIdAsync(id);
        if (result == null) return NotFound();
        return Ok(result.HideAnswersFor(User));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync([FromBody] ListeningTestDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await _service.AddAsync(request);
        return CreatedAtAction(nameof(GetById), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync(int id, [FromBody] ListeningTestDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var result = await _service.UpdateAsync(id, request);
        if (result == null) return NotFound();
        return Ok(result);
    }

    [HttpPatch("{id:int}/status")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> SetStatus(int id, [FromBody] UpdateListeningTestStatusRequest request)
    {
        return await _service.SetStatusAsync(id, request.IsActive!.Value)
            ? NoContent()
            : NotFound(new { message = "Không tìm thấy đề Listening." });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int id)
    {
        var result = await _service.DeleteAsync(id);
        if (result == null) return NotFound();
        return Ok(result);
    }

    public sealed class UpdateListeningTestStatusRequest
    {
        [Required]
        public bool? IsActive { get; set; }
    }
}
