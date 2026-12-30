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
[Route("api/listening-tests/{testId:int}/listening-exercises")]
[Authorize(Policy = PremiumAccessPolicies.Listening)]
public class ListeningExerciseController : ControllerBase
{
    private readonly IListeningExerciseService _service;
    private readonly IListeningTestService _tests;

    public ListeningExerciseController(IListeningExerciseService service, IListeningTestService tests)
    {
        _service = service;
        _tests = tests;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int testId)
    {
        if (!await _tests.CanViewTestAsync(User, testId)) return NotFound();
        var result = await _service.GetAllAsync(testId);
        return Ok(result.Select(e => e.HideAnswersFor(User)));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int testId, int id)
    {
        if (!await _tests.CanViewTestAsync(User, testId)) return NotFound();
        var result = await _service.GetByIdAsync(id);
        if (result == null || result.ListeningTestId != testId) return NotFound();
        return Ok(result.HideAnswersFor(User));
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync(int testId, [FromBody] ListeningExerciseDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        if (await _tests.GetByIdAsync(testId) == null)
            return NotFound(new { message = "Không tìm thấy đề Listening." });
        request.ListeningTestId = testId;
        try
        {
            var result = await _service.AddAsync(request);
            return CreatedAtAction(nameof(GetById), new { testId, id = result.Id }, result);
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync(int testId, int id, [FromBody] ListeningExerciseDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var existing = await _service.GetByIdAsync(id);
        if (existing == null || existing.ListeningTestId != testId) return NotFound();
        request.ListeningTestId = testId;
        try
        {
            var result = await _service.UpdateAsync(id, request);
            if (result == null) return NotFound();
            return Ok(result);
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpDelete("{exerciseId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int testId, int exerciseId)
    {
        var existing = await _service.GetByIdAsync(exerciseId);
        if (existing == null || existing.ListeningTestId != testId) return NotFound();
        var result = await _service.DeleteAsync(exerciseId);
        if (result == null) return NotFound();
        return Ok(result);
    }
}
