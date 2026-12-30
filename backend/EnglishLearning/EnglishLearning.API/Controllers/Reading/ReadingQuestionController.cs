using EnglishLearning.API.Services;
using EnglishLearning.BLL.DTOs;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;
[ApiController]
[Route("/api/reading-exercises/{exerciseId}/reading-questions")]
[Authorize(Policy = PremiumAccessPolicies.Reading)]
public class ReadingQuestionController: ControllerBase
{
    public readonly iReadingQuestionService readingQuestionService;

    private readonly IReadingTestService _tests;

    public ReadingQuestionController(iReadingQuestionService ReadingQuestionService, IReadingTestService tests)
    {
        _tests = tests;
        readingQuestionService = ReadingQuestionService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int exerciseId)
    {
        if (!await _tests.CanViewExerciseAsync(User, exerciseId)) return NotFound();
        var result = await readingQuestionService.GetAllAsync(exerciseId);
        return Ok(result.Select(q => q.HideAnswersFor(User)));  
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync(int exerciseId,[FromBody] ReadingQuestionDTO readingQuestionDTO)
    {
        
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            try
            {
                return Ok(await readingQuestionService.AddAsync(exerciseId, readingQuestionDTO));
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

    [HttpGet("{questionId:int}")]
    public async Task<IActionResult> GetById(int exerciseId, int questionId)
    {
        if (!await _tests.CanViewExerciseAsync(User, exerciseId)) return NotFound();
        var result = await readingQuestionService.GetByIdAsync(exerciseId, questionId);
        return result == null ? NotFound() : Ok(result.HideAnswersFor(User));
    }

    [HttpPut("{questionId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync(int questionId,
        [FromBody]ReadingQuestionDTO readingQuestionDTO)
    {
        
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            try
            {
                var result = await readingQuestionService.UpdateAsync(questionId, readingQuestionDTO);
                return result == null ? NotFound() : Ok(result);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
    }

    [HttpDelete("{questionId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int questionId)
    {
        var result = await readingQuestionService.DeleteAsync(questionId);
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }
}