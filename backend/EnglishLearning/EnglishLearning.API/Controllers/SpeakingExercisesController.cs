using System.Security.Claims;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/speaking-exercises")]
[Authorize(Policy = PremiumAccessPolicies.Speaking)]
public class SpeakingExercisesController : ControllerBase
{
    private readonly ISpeakingExerciseService _service;

    public SpeakingExercisesController(
        ISpeakingExerciseService service)
    {
        _service = service;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var exercises = await _service.GetAllAsync();

        return Ok(exercises);
    }

    [HttpGet("with-questions")]
    public async Task<IActionResult> GetAllWithQuestions()
    {
        var exercises = await _service.GetAllWithQuestionsAsync();

        return Ok(exercises);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        if (id > 0 && !User.IsInRole("ADMIN") &&
            !(int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var userId) &&
              await _service.CanLearnerViewAsync(id, userId)))
        {
            return NotFound();
        }

        var exercise = await _service.GetByIdAsync(id);

        if (exercise == null)
        {
            return NotFound();
        }

        return Ok(exercise);
    }
}