using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/reading-tests/{testid}/reading-exercises")]
[Authorize(Policy = PremiumAccessPolicies.Reading)]
public class ReadingExerciseController : ControllerBase
{
    public readonly IReadingExerciseService _readingExerciseService;

    private readonly IReadingTestService _tests;

    public ReadingExerciseController(IReadingExerciseService readingExerciseService, IReadingTestService tests)
    {
        _tests = tests;
        _readingExerciseService = readingExerciseService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int testid)
    {
        if (!await _tests.CanViewTestAsync(User, testid)) return NotFound();
        var results = await _readingExerciseService.GetAllAsync(testid);
        return Ok(results.Select(e => e.HideAnswersFor(User)));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById( int id)
    {
        if (!await _tests.CanViewExerciseAsync(User, id)) return NotFound();
        var results = await _readingExerciseService.GetByIdAsync(id);
        return results == null ? NotFound() : Ok(results.HideAnswersFor(User));
    }

    [HttpPost()]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync(int testid, [FromBody] ReadingExerciseDTO readingExercise)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }
        if (await _tests.GetByIdAsync(testid) == null)
        {
            return NotFound(new { message = "Không tìm thấy đề Reading." });
        }
        readingExercise.ReadingTestId = testid;
        try
        {
            var result = await _readingExerciseService.AddAsync(readingExercise);
            return Created("", result);
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync(int id, [FromBody] ReadingExerciseDTO readingExercise)
    {
        if (!ModelState.IsValid)
        {
            return BadRequest(ModelState);
        }
        try
        {
            var result = await _readingExerciseService.UpdateAsync(id, readingExercise);
            if (result == null)
            {
                return NotFound();
            }
            return Ok(result);
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int id)
    {
        var result = await _readingExerciseService.DeleteAsync(id);
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }
}
