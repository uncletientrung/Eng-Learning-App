using System.ComponentModel.DataAnnotations;
using EnglishLearning.API.Services;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN")]
[Route("api/admin/idioms/topics")]
public sealed class AdminIdiomsController(
    IAdminIdiomService service,
    TopicImageStorage imageStorage,
    ILogger<AdminIdiomsController> logger) : ControllerBase
{
    [HttpGet]
    public Task<IActionResult> GetTopics([FromQuery] AdminIdiomQuery query, CancellationToken ct) =>
        ExecuteAsync(async () => Ok(await service.GetTopicsAsync(query, ct)));

    [HttpGet("{id:int}")]
    public Task<IActionResult> GetTopic(int id, CancellationToken ct) =>
        ExecuteAsync(async () => Ok(await service.GetTopicAsync(id, ct)));

    [HttpGet("{id:int}/idioms")]
    public Task<IActionResult> GetIdioms(int id, [FromQuery] AdminIdiomQuery query, CancellationToken ct) =>
        ExecuteAsync(async () => Ok(await service.GetIdiomsAsync(id, query, ct)));

    [HttpGet("{id:int}/idioms/{idiomId:int}")]
    public Task<IActionResult> GetIdiom(int id, int idiomId, CancellationToken ct) =>
        ExecuteAsync(async () => Ok(await service.GetIdiomAsync(id, idiomId, ct)));

    [HttpPost]
    public Task<IActionResult> CreateTopic(AdminIdiomTopicRequest request, CancellationToken ct) => ExecuteAsync(async () =>
    {
        var result = await service.SaveTopicAsync(null, request, ct);
        return CreatedAtAction(nameof(GetTopic), new { id = result.Id }, result);
    });

    [HttpPut("{id:int}")]
    public Task<IActionResult> UpdateTopic(int id, AdminIdiomTopicRequest request, CancellationToken ct) =>
        ExecuteAsync(async () => Ok(await service.SaveTopicAsync(id, request, ct)));

    [HttpPost("with-image")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public Task<IActionResult> CreateTopicWithImage([FromForm] SaveTopicWithImageRequest request, CancellationToken ct) =>
        ExecuteAsync(async () =>
        {
            var result = await SaveTopicWithImageAsync(null, request, ct);
            return CreatedAtAction(nameof(GetTopic), new { id = result.Id }, result);
        });

    [HttpPut("{id:int}/with-image")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public Task<IActionResult> UpdateTopicWithImage(int id, [FromForm] SaveTopicWithImageRequest request, CancellationToken ct) =>
        ExecuteAsync(async () => Ok(await SaveTopicWithImageAsync(id, request, ct)));

    [HttpDelete("{id:int}")]
    public Task<IActionResult> DeleteTopic(int id, CancellationToken ct) => ExecuteAsync(async () =>
    {
        await service.DeleteTopicAsync(id, ct);
        return NoContent();
    });

    [HttpPatch("{id:int}/status")]
    public Task<IActionResult> SetTopicStatus(int id, AdminIdiomStatusRequest request, CancellationToken ct) => ExecuteAsync(async () =>
    {
        await service.SetTopicStatusAsync(id, request.IsActive!.Value, ct);
        return NoContent();
    });

    [HttpPost("{id:int}/idioms")]
    public Task<IActionResult> CreateIdiom(int id, AdminIdiomRequest request, CancellationToken ct) => ExecuteAsync(async () =>
    {
        var result = await service.SaveIdiomAsync(id, null, request, ct);
        return CreatedAtAction(nameof(GetIdiom), new { id, idiomId = result.Id }, result);
    });

    [HttpPut("{id:int}/idioms/{idiomId:int}")]
    public Task<IActionResult> UpdateIdiom(int id, int idiomId, AdminIdiomRequest request, CancellationToken ct) =>
        ExecuteAsync(async () => Ok(await service.SaveIdiomAsync(id, idiomId, request, ct)));

    [HttpDelete("{id:int}/idioms/{idiomId:int}")]
    public Task<IActionResult> DeleteIdiom(int id, int idiomId, CancellationToken ct) => ExecuteAsync(async () =>
    {
        await service.DeleteIdiomAsync(id, idiomId, ct);
        return NoContent();
    });

    [HttpPatch("{id:int}/idioms/{idiomId:int}/status")]
    public Task<IActionResult> SetIdiomStatus(int id, int idiomId, AdminIdiomStatusRequest request, CancellationToken ct) => ExecuteAsync(async () =>
    {
        await service.SetIdiomStatusAsync(id, idiomId, request.IsActive!.Value, ct);
        return NoContent();
    });

    private async Task<AdminIdiomTopicDto> SaveTopicWithImageAsync(int? id, SaveTopicWithImageRequest request, CancellationToken ct)
    {
        if (id.HasValue)
            await service.GetTopicAsync(id.Value, ct);

        var imageUrl = await imageStorage.SaveAsync(request.Image, ct);
        try
        {
            return await service.SaveTopicAsync(id, new AdminIdiomTopicRequest
            {
                Name = request.Name,
                Description = request.Description,
                ImageURL = imageUrl
            }, ct);
        }
        catch
        {
            try { imageStorage.DeleteGeneratedImage(imageUrl); }
            catch (Exception ex) when (ex is IOException or UnauthorizedAccessException)
            {
                logger.LogWarning(ex, "Unable to remove image {ImageUrl} after idiom topic save failed.", imageUrl);
            }
            throw;
        }
    }

    private async Task<IActionResult> ExecuteAsync(Func<Task<IActionResult>> action)
    {
        try { return await action(); }
        catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
        catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
        catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
        catch (DbUpdateException) { return Conflict(new { message = "Dữ liệu đang được sử dụng hoặc đã thay đổi. Vui lòng tải lại và thử lại." }); }
    }

    public sealed class SaveTopicWithImageRequest
    {
        [Required, StringLength(255)]
        public string Name { get; set; } = "";
        [StringLength(10000)]
        public string? Description { get; set; }
        [Required]
        public IFormFile Image { get; set; } = null!;
    }
}
