using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Route("api/admin/translation")]
[Authorize(Roles = "ADMIN")]
public sealed class AdminTranslationController(IAdminTranslationService service) : ControllerBase
{
    [HttpGet("parents")]
    public async Task<IActionResult> GetParents(CancellationToken cancellationToken) =>
        Ok(await service.GetParentsAsync(cancellationToken));

    [HttpPost("parents")]
    public async Task<IActionResult> CreateParent(
        [FromBody] AdminTranslationParentRequestDto request,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await service.CreateParentAsync(request, cancellationToken));
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("parents/{id:int}")]
    public async Task<IActionResult> UpdateParent(
        int id,
        [FromBody] AdminTranslationParentRequestDto request,
        CancellationToken cancellationToken)
    {
        try
        {
            var parent = await service.UpdateParentAsync(id, request, cancellationToken);
            return parent is null
                ? NotFound(new { message = "Không tìm thấy nhóm bài dịch." })
                : Ok(parent);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpDelete("parents/{id:int}")]
    public async Task<IActionResult> DeleteParent(int id, CancellationToken cancellationToken)
    {
        try
        {
            await service.DeleteParentAsync(id, cancellationToken);
            return NoContent();
        }
        catch (KeyNotFoundException exception)
        {
            return NotFound(new { message = exception.Message });
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpGet("exercises/{id:int}")]
    public async Task<IActionResult> GetExercise(int id, CancellationToken cancellationToken)
    {
        try
        {
            var exercise = await service.GetExerciseAsync(id, cancellationToken);
            return exercise is null
                ? NotFound(new { message = "Không tìm thấy bài dịch." })
                : Ok(exercise);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPost("exercises")]
    public async Task<IActionResult> CreateExercise(
        [FromBody] AdminTranslationExerciseRequestDto request,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await service.CreateExerciseAsync(request, cancellationToken));
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("exercises/{id:int}")]
    public async Task<IActionResult> UpdateExercise(
        int id,
        [FromBody] AdminTranslationExerciseRequestDto request,
        CancellationToken cancellationToken)
    {
        try
        {
            var exercise = await service.UpdateExerciseAsync(id, request, cancellationToken);
            return exercise is null
                ? NotFound(new { message = "Không tìm thấy bài dịch." })
                : Ok(exercise);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpPatch("exercises/{id:int}/status")]
    public async Task<IActionResult> SetExerciseStatus(
        int id,
        [FromBody] UpdateTranslationStatusRequest request,
        CancellationToken cancellationToken)
    {
        try
        {
            return await service.SetExerciseStatusAsync(id, request.Status, cancellationToken)
                ? NoContent()
                : NotFound(new { message = "Không tìm thấy bài dịch." });
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpDelete("exercises/{id:int}")]
    public async Task<IActionResult> DeleteExercise(int id, CancellationToken cancellationToken)
    {
        try
        {
            await service.DeleteExerciseAsync(id, cancellationToken);
            return NoContent();
        }
        catch (KeyNotFoundException exception)
        {
            return NotFound(new { message = exception.Message });
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
        catch (InvalidOperationException exception)
        {
            return Conflict(new { message = exception.Message });
        }
    }

    [HttpGet("submissions")]
    public async Task<IActionResult> GetSubmissions(
        [FromQuery] AdminTranslationSubmissionQueryDto query,
        CancellationToken cancellationToken)
    {
        try
        {
            return Ok(await service.GetSubmissionsAsync(query, cancellationToken));
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpGet("submissions/{id:int}")]
    public async Task<IActionResult> GetSubmission(int id, CancellationToken cancellationToken)
    {
        try
        {
            var submission = await service.GetSubmissionAsync(id, cancellationToken);
            return submission is null
                ? NotFound(new { message = "Không tìm thấy bài nộp." })
                : Ok(submission);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    [HttpPut("submissions/{id:int}")]
    public async Task<IActionResult> UpdateSubmission(
        int id,
        [FromBody] AdminTranslationSubmissionUpdateDto request,
        CancellationToken cancellationToken)
    {
        try
        {
            var updated = await service.UpdateSubmissionAsync(id, request, cancellationToken);
            return updated is null
                ? NotFound(new { message = "Không tìm thấy bài nộp." })
                : Ok(updated);
        }
        catch (ArgumentException exception)
        {
            return BadRequest(new { message = exception.Message });
        }
    }

    public sealed class UpdateTranslationStatusRequest
    {
        public string Status { get; set; } = "";
    }
}
