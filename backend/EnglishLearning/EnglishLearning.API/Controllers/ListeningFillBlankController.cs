using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/listening-questions/{questionId:int}/listening-fill-blank")]
[Authorize(Policy = PremiumAccessPolicies.Listening)]
public class ListeningFillBlankController : ControllerBase
{
    private readonly IListeningFillBlankService _service;

    public ListeningFillBlankController(IListeningFillBlankService service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetAll([FromRoute] int questionId)
    {
        var result = await _service.GetAllAsync(questionId);
        return Ok(result);
    }

    [HttpGet("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetById(int questionId, int id)
    {
        var result = await _service.GetById(id);
        if (result == null || result.QuestionId != questionId) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Add(int questionId, [FromBody] ListeningFillBlankDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        request.QuestionId = questionId;
        var result = await _service.AddAsync(request);
        return CreatedAtAction(nameof(GetById), new { questionId, id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Update(int questionId, int id, [FromBody] ListeningFillBlankDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var existing = await _service.GetById(id);
        if (existing == null || existing.QuestionId != questionId) return NotFound();
        request.QuestionId = questionId;
        var result = await _service.UpdateAsync(id, request);
        if (result == null) return NotFound();
        return Ok(result);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Delete(int questionId, int id)
    {
        var existing = await _service.GetById(id);
        if (existing == null || existing.QuestionId != questionId) return NotFound();
        var result = await _service.DeleteAsync(id);
        if (result == null) return NotFound();
        return Ok(result);
    }
}
