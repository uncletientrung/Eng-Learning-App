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
[Route("api/listening-questions/{questionId:int}/listening-question-options")]
[Authorize(Policy = PremiumAccessPolicies.Listening)]
public class ListeningQuestionOptionController : ControllerBase
{
    private readonly IListeningQuestionOptionService _service;

    public ListeningQuestionOptionController(IListeningQuestionOptionService service)
    {
        _service = service;
    }

    [HttpGet]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetAllAsync(int questionId)
    {
        var result = await _service.GetAllAsync(questionId);
        return Ok(result);
    }

    [HttpGet("{optionId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> GetByIdAsync(int questionId, int optionId)
    {
        var result = await _service.GetById(optionId);
        if (result == null || result.QuestionId != questionId) return NotFound();
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> AddAsync(int questionId, [FromBody] List<ListeningQuestionOptionDTO> request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        if (request.Count == 0) return BadRequest("At least one option is required.");
        var results = new List<ListeningQuestionOptionDTO>();
        foreach (var item in request)
        {
            item.QuestionId = questionId;
            item.Id = 0;
            results.Add(await _service.AddAsync(item));
        }
        return Ok(results);
    }

    [HttpPut("{optionId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> UpdateAsync(int questionId, int optionId, [FromBody] ListeningQuestionOptionDTO request)
    {
        if (!ModelState.IsValid) return BadRequest(ModelState);
        var existing = await _service.GetById(optionId);
        if (existing == null || existing.QuestionId != questionId) return NotFound();
        request.Id = optionId;
        request.QuestionId = questionId;
        var result = await _service.UpdateAsync(optionId, request);
        if (result == null) return NotFound();
        return Ok(result);
    }

    [HttpDelete("{optionId:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> DeleteAsync(int questionId, int optionId)
    {
        var existing = await _service.GetById(optionId);
        if (existing == null || existing.QuestionId != questionId) return NotFound();
        var result = await _service.DeleteAsync(optionId);
        if (result == null) return NotFound();
        return Ok(result);
    }
}
