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

    public ReadingQuestionController(iReadingQuestionService ReadingQuestionService)
    {
        readingQuestionService = ReadingQuestionService;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int exerciseId)
    {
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
            var result = await readingQuestionService.AddAsync(exerciseId, readingQuestionDTO);
        

        return Ok(result);
    }

    [HttpGet("{questionId:int}")]
    public async Task<IActionResult> GetById(int exerciseId, int questionId)
    {
        var result = await readingQuestionService.GetByIdAsync(exerciseId, questionId);
        return Ok(result.HideAnswersFor(User));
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

            var result = await readingQuestionService.UpdateAsync(questionId, readingQuestionDTO);
        

        return Ok(result);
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