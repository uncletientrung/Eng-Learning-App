using EnglishLearning.BLL.DTOs;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/reading-questions/{questionId}/reading-question-options")]
[Authorize(Policy = PremiumAccessPolicies.Reading)]
public class ReadingQuestionOptionController: ControllerBase
{
    private readonly IReadingQuestionOptionService _readingQuestionOptionService;

    public ReadingQuestionOptionController(IReadingQuestionOptionService readingQuestionOptionService)
    {
        _readingQuestionOptionService = readingQuestionOptionService;
    }
    [HttpGet]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetAllAsync(int questionId)
    {
        var result = await _readingQuestionOptionService.GetAllAsync(questionId);
        return Ok(result);
    }

    [HttpGet("{optionid:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetByIdAsync(int optionid)
    {
        var result = await _readingQuestionOptionService.GetById(optionid);
        return result == null ? NotFound() : Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync([FromBody] List<ReadingQuestionOptionDTO> readingQuestionOptionDTO)
    {
        foreach (var item in readingQuestionOptionDTO)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var result = await _readingQuestionOptionService.AddAsync(item);
        }

        return Ok();
    }

    [HttpPut("{optionid:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync(int optionid,
        [FromBody] List<ReadingQuestionOptionDTO> readingQuestionOptionDTO)
    {
        foreach (var item in readingQuestionOptionDTO)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }
            var result = await _readingQuestionOptionService.UpdateAsync(optionid, item);
        }
        return Ok();
    }

    [HttpDelete("{optionid:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int optionid)
    {
        var result = await _readingQuestionOptionService.DeleteAsync(optionid);
        if (result == null)
        {
            return NotFound();
        }
        return Ok(result);
    }
}