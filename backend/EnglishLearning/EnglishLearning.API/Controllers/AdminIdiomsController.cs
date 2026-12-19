using System.ComponentModel.DataAnnotations;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN")]
[Route("api/admin/idioms")]
public sealed class AdminIdiomsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get([FromQuery] int page = 1, [FromQuery] int pageSize = 10, [FromQuery] string search = "", [FromQuery] int? topicId = null, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);
        var query = from idiom in db.Idioms.AsNoTracking()
                    join topic in db.Topics.AsNoTracking() on idiom.TopicId equals topic.Id
                    where topic.ModuleType == "IDIOM"
                    select new { idiom, topic.Name };
        if (!string.IsNullOrWhiteSpace(search)) query = query.Where(x => x.idiom.IdiomText.Contains(search.Trim()) || x.idiom.MeaningVi.Contains(search.Trim()) || x.idiom.MeaningEn.Contains(search.Trim()));
        if (topicId.HasValue) query = query.Where(x => x.idiom.TopicId == topicId.Value);
        var total = await query.CountAsync(ct);
        var items = await query.OrderBy(x => x.idiom.Id).Skip((page - 1) * pageSize).Take(pageSize)
            .Select(x => new { id = x.idiom.Id, text = x.idiom.IdiomText, topicId = x.idiom.TopicId, topicName = x.Name, isActive = x.idiom.IsActive, phonetic = x.idiom.Phonetic, meaningEn = x.idiom.MeaningEn, meaningVi = x.idiom.MeaningVi, exampleEn = x.idiom.example_en, exampleVi = x.idiom.example_vi })
            .ToListAsync(ct);
        return Ok(new { items, page, pageSize, totalCount = total });
    }

    [HttpGet("topics")]
    public async Task<IActionResult> GetTopics(CancellationToken ct) => Ok(await db.Topics.AsNoTracking()
        .Where(t => t.ModuleType == "IDIOM").OrderBy(t => t.Name)
        .Select(t => new { id = t.Id, name = t.Name, isActive = t.IsActive, idiomCount = db.Idioms.Count(i => i.TopicId == t.Id) }).ToListAsync(ct));

    [HttpGet("topics/{topicId:int}")]
    public async Task<IActionResult> GetTopicIdioms(int topicId, CancellationToken ct)
    {
        if (!await db.Topics.AnyAsync(t => t.Id == topicId && t.ModuleType == "IDIOM", ct)) return NotFound(new { message = "Không tìm thấy chủ đề thành ngữ." });
        var idioms = await db.Idioms.AsNoTracking().Where(i => i.TopicId == topicId)
            .OrderByDescending(i => i.CreatedAt).ThenByDescending(i => i.Id)
            .Select(i => new { id = i.Id, text = i.IdiomText, topicId = i.TopicId, isActive = i.IsActive, createdAt = i.CreatedAt, phonetic = i.Phonetic, meaningEn = i.MeaningEn, meaningVi = i.MeaningVi, exampleEn = i.example_en, exampleVi = i.example_vi }).ToListAsync(ct);
        return Ok(idioms);
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, UpdateIdiomStatusRequest request, CancellationToken ct)
    {
        var idiom = await db.Idioms.FindAsync([id], ct);
        if (idiom is null) return NotFound(new { message = "Không tìm thấy thành ngữ." });
        idiom.IsActive = request.IsActive;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPost]
    public async Task<IActionResult> Create(SaveIdiomRequest request, CancellationToken ct) => await Save(null, request, ct);

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, SaveIdiomRequest request, CancellationToken ct) => await Save(id, request, ct);

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        // Cập nhật thẳng trong DB: dữ liệu cũ có created_at = 0000-00-00 nên không đọc lên thành entity được.
        // Gán lại created_at vì cột này tự đổi khi cập nhật.
        var deleted = await db.Idioms.Where(idiom => idiom.Id == id).ExecuteUpdateAsync(setters => setters
            .SetProperty(idiom => idiom.DeletedAt, DateTime.UtcNow)
            .SetProperty(idiom => idiom.CreatedAt, idiom => idiom.CreatedAt), ct);
        return deleted > 0 ? NoContent() : NotFound(new { message = "Không tìm thấy thành ngữ." });
    }

    private async Task<IActionResult> Save(int? id, SaveIdiomRequest request, CancellationToken ct)
    {
        if (!await db.Topics.AnyAsync(t => t.Id == request.TopicId && t.ModuleType == "IDIOM", ct)) return BadRequest(new { message = "Vui lòng chọn một chủ đề thành ngữ hợp lệ." });
        var idiom = id.HasValue ? await db.Idioms.FindAsync([id.Value], ct) : new Idiom();
        if (idiom is null) return NotFound(new { message = "Không tìm thấy thành ngữ." });
        idiom.IdiomText = request.Text.Trim(); idiom.TopicId = request.TopicId;
        idiom.FirstLetter = request.Text.Trim()[0].ToString().ToUpperInvariant();
        idiom.Phonetic = BlankToNull(request.Phonetic); idiom.MeaningEn = request.MeaningEn.Trim(); idiom.MeaningVi = request.MeaningVi.Trim();
        idiom.example_en = BlankToNull(request.ExampleEn); idiom.example_vi = BlankToNull(request.ExampleVi);
        if (!id.HasValue) { idiom.CreatedAt = DateTime.UtcNow; db.Idioms.Add(idiom); }
        await db.SaveChangesAsync(ct);
        return Ok(new { id = idiom.Id });
    }

    private static string? BlankToNull(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    public sealed class SaveIdiomRequest
    {
        [Required, StringLength(255)] public string Text { get; set; } = "";
        [Range(1, int.MaxValue)] public int TopicId { get; set; }
        [StringLength(255)] public string? Phonetic { get; set; }
        [Required] public string MeaningEn { get; set; } = "";
        [Required] public string MeaningVi { get; set; } = "";
        public string? ExampleEn { get; set; }
        public string? ExampleVi { get; set; }
    }

    public sealed class UpdateIdiomStatusRequest
    {
        public bool IsActive { get; set; }
    }
}
