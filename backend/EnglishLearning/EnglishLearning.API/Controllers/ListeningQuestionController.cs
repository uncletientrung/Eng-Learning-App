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
[Route("api/listening-exercises/{exerciseId:int}/listening-questions")]
[Authorize(Policy = PremiumAccessPolicies.Listening)]
public class ListeningQuestionController : ControllerBase
{
    private readonly IListeningQuestionService _service;
    private readonly IListeningTestService _tests;

    public ListeningQuestionController(IListeningQuestionService service, IListeningTestService tests)
    {
        _service = service;
        _tests = tests;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int exerciseId)
    {
        if (!await _tests.CanViewExerciseAsync(User, exerciseId)) return NotFound();
        var result = await _service.GetAllAsync(exerciseId);
        return Ok(result.Select(q => q.HideAnswersFor(User)));
    }

    [HttpGet("{questionId:int}")]
    public async Task<IActionResult> GetById(int exerciseId, int questionId)
    {
        try
        {
            if (!await _tests.CanViewExerciseAsync(User, exerciseId)) return NotFound();
            var result = await _service.GetByIdAsync(questionId, exerciseId);
            if (result == null || result.ExerciseId != exerciseId) return NotFound();
            return Ok(result.HideAnswersFor(User));
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync(int exerciseId, [FromBody] ListeningQuestionDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        request.ExerciseId = exerciseId;
        try
        {
            var result = await _service.AddAsync(exerciseId, request);
            return Ok(result);
        }
        catch (KeyNotFoundException ex)
        {
            return NotFound(new { message = ex.Message });
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpPut("{questionId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync(int exerciseId, int questionId, [FromBody] ListeningQuestionDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        try
        {
            var existing = await _service.GetByIdAsync(questionId, exerciseId);
            if (existing == null || existing.ExerciseId != exerciseId) return NotFound();
            request.ExerciseId = exerciseId;
            request.Id = questionId;
            var result = await _service.UpdateAsync(questionId, request);
            if (result == null) return NotFound();
            return Ok(result);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
        catch (ArgumentException ex)
        {
            return BadRequest(ex.Message);
        }
    }

    [HttpDelete("{questionId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int exerciseId, int questionId)
    {
        try
        {
            var existing = await _service.GetByIdAsync(questionId, exerciseId);
            if (existing == null || existing.ExerciseId != exerciseId) return NotFound();
            var result = await _service.DeleteAsync(questionId);
            if (result == null) return NotFound();
            return Ok(result);
        }
        catch (KeyNotFoundException)
        {
            return NotFound();
        }
    }
}
