using EnglishLearning.DAL.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Authorize(Roles = "ADMIN")]
[Route("api/admin/grammar")]
public sealed class AdminGrammarController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Get(CancellationToken ct)
    {
        var categories = await db.GrammarCategories.AsNoTracking().OrderBy(x => x.DisplayOrder)
            .Select(x => new { id = x.Id, parentId = x.ParentId, name = x.Name, description = x.Description, displayOrder = x.DisplayOrder, isActive = x.IsActive })
            .ToListAsync(ct);
        var lessons = await db.GrammarSections.AsNoTracking().OrderBy(x => x.DisplayOrder)
            .Select(x => new { id = x.Id, categoryId = x.CategoryId, title = x.Title, content = x.Content, displayOrder = x.DisplayOrder, isActive = x.IsActive })
            .ToListAsync(ct);
        return Ok(new { categories, lessons });
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory(CategoryCreate request, CancellationToken ct)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        if (name.Length == 0 || name.Length > 255)
            return BadRequest(new { message = "Tên nhóm/chủ đề là bắt buộc và tối đa 255 ký tự." });
        if (request.DisplayOrder < 0)
            return BadRequest(new { message = "Thứ tự hiển thị không được âm." });
        if (request.ParentId.HasValue)
        {
            var parent = await db.GrammarCategories.AsNoTracking()
                .SingleOrDefaultAsync(category => category.Id == request.ParentId.Value, ct);
            if (parent is null || parent.ParentId.HasValue)
                return BadRequest(new { message = "Chủ đề con phải thuộc một nhóm cấp cao nhất hợp lệ." });
        }

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var siblings = await db.GrammarCategories
            .Where(category => category.ParentId == request.ParentId && category.DisplayOrder >= request.DisplayOrder)
            .ToListAsync(ct);
        foreach (var sibling in siblings) sibling.DisplayOrder++;
        var category = new EnglishLearning.DAL.Entities.GrammarCategory
        {
            ParentId = request.ParentId,
            Name = name,
            Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim(),
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow
        };
        db.GrammarCategories.Add(category);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Ok(new { id = category.Id });
    }

    [HttpPost("lessons")]
    public async Task<IActionResult> CreateLesson(LessonCreate request, CancellationToken ct)
    {
        var title = request.Title?.Trim() ?? string.Empty;
        if (title.Length == 0 || title.Length > 255)
            return BadRequest(new { message = "Tên bài học là bắt buộc và tối đa 255 ký tự." });
        if (request.DisplayOrder < 0)
            return BadRequest(new { message = "Thứ tự hiển thị không được âm." });
        if (!await db.GrammarCategories.AnyAsync(category => category.Id == request.CategoryId && category.ParentId != null, ct))
            return BadRequest(new { message = "Bài học phải thuộc một chủ đề con hợp lệ." });

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var siblings = await db.GrammarSections
            .Where(lesson => lesson.CategoryId == request.CategoryId && lesson.DisplayOrder >= request.DisplayOrder)
            .ToListAsync(ct);
        foreach (var sibling in siblings) sibling.DisplayOrder++;
        var lesson = new EnglishLearning.DAL.Entities.GrammarSection
        {
            CategoryId = request.CategoryId,
            Title = title,
            Content = request.Content ?? string.Empty,
            DisplayOrder = request.DisplayOrder,
            IsActive = request.IsActive
        };
        db.GrammarSections.Add(lesson);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Ok(new { id = lesson.Id });
    }

    [HttpPut("categories/{id:int}")]
    public async Task<IActionResult> UpdateCategory(int id, CategoryUpdate request, CancellationToken ct)
    {
        if (request.DisplayOrder < 0) return BadRequest(new { message = "Thứ tự hiển thị không được âm." });
        var item = await db.GrammarCategories.FindAsync([id], ct);
        if (item is null) return NotFound();
        // Bật/tắt hiển thị ở danh sách không gửi tên: giữ nguyên tên và mô tả cũ.
        if (request.Name is not null)
        {
            var name = request.Name.Trim();
            if (name.Length == 0 || name.Length > 255)
                return BadRequest(new { message = "Tên nhóm/chủ đề là bắt buộc và tối đa 255 ký tự." });
            item.Name = name;
            item.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
        }

        if (request.DisplayOrder != item.DisplayOrder)
        {
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            var oldOrder = item.DisplayOrder;
            var siblings = db.GrammarCategories.Where(sibling => sibling.ParentId == item.ParentId && sibling.Id != id);
            var affected = await (request.DisplayOrder < oldOrder
                ? siblings.Where(sibling => sibling.DisplayOrder >= request.DisplayOrder && sibling.DisplayOrder < oldOrder)
                : siblings.Where(sibling => sibling.DisplayOrder > oldOrder && sibling.DisplayOrder <= request.DisplayOrder))
                .ToListAsync(ct);
            var adjustment = request.DisplayOrder < oldOrder ? 1 : -1;
            foreach (var sibling in affected) sibling.DisplayOrder += adjustment;
            item.DisplayOrder = request.DisplayOrder;
            item.IsActive = request.IsActive;
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return NoContent();
        }
        item.IsActive = request.IsActive;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpPut("lessons/{id:int}")]
    public async Task<IActionResult> UpdateLesson(int id, LessonUpdate request, CancellationToken ct)
    {
        var item = await db.GrammarSections.FindAsync([id], ct);
        if (item is null) return NotFound();
        if (string.IsNullOrWhiteSpace(request.Title) || request.Title.Trim().Length > 255)
            return BadRequest(new { message = "Tên bài học là bắt buộc và tối đa 255 ký tự." });
        if (request.DisplayOrder < 0) return BadRequest(new { message = "Thứ tự hiển thị không được âm." });
        if (request.DisplayOrder != item.DisplayOrder)
        {
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            var oldOrder = item.DisplayOrder;
            var siblings = db.GrammarSections.Where(sibling => sibling.CategoryId == item.CategoryId && sibling.Id != id);
            var affected = await (request.DisplayOrder < oldOrder
                ? siblings.Where(sibling => sibling.DisplayOrder >= request.DisplayOrder && sibling.DisplayOrder < oldOrder)
                : siblings.Where(sibling => sibling.DisplayOrder > oldOrder && sibling.DisplayOrder <= request.DisplayOrder))
                .ToListAsync(ct);
            var adjustment = request.DisplayOrder < oldOrder ? 1 : -1;
            foreach (var sibling in affected) sibling.DisplayOrder += adjustment;
            item.DisplayOrder = request.DisplayOrder;
            item.Title = request.Title.Trim();
            item.Content = request.Content ?? string.Empty;
            item.IsActive = request.IsActive;
            await db.SaveChangesAsync(ct);
            await transaction.CommitAsync(ct);
            return NoContent();
        }
        item.Title = request.Title.Trim();
        item.Content = request.Content ?? string.Empty;
        item.IsActive = request.IsActive;
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    [HttpDelete("categories/{id:int}")]
    public async Task<IActionResult> DeleteCategory(int id, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var categories = await db.GrammarCategories.ToListAsync(ct);
        var target = categories.SingleOrDefault(category => category.Id == id);
        if (target is null) return NotFound();
        var parentId = target.ParentId;
        var oldOrder = target.DisplayOrder;

        var categoryIds = new HashSet<int> { id };
        var foundDescendant = true;
        while (foundDescendant)
        {
            foundDescendant = false;
            foreach (var category in categories)
            {
                if (category.ParentId.HasValue &&
                    categoryIds.Contains(category.ParentId.Value) &&
                    categoryIds.Add(category.Id))
                    foundDescendant = true;
            }
        }

        var lessons = await db.GrammarSections
            .Where(lesson => categoryIds.Contains(lesson.CategoryId))
            .ToListAsync(ct);
        db.SoftDelete(lessons);
        db.SoftDelete(categories.Where(category => categoryIds.Contains(category.Id)));
        foreach (var sibling in categories.Where(category =>
                     !categoryIds.Contains(category.Id) &&
                     category.ParentId == parentId &&
                     category.DisplayOrder > oldOrder))
            sibling.DisplayOrder--;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return NoContent();
    }

    [HttpDelete("lessons/{id:int}")]
    public async Task<IActionResult> DeleteLesson(int id, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var lesson = await db.GrammarSections.FindAsync([id], ct);
        if (lesson is null) return NotFound();
        var categoryId = lesson.CategoryId;
        var oldOrder = lesson.DisplayOrder;
        db.SoftDelete(lesson);
        var laterLessons = await db.GrammarSections
            .Where(sibling => sibling.CategoryId == categoryId && sibling.DisplayOrder > oldOrder)
            .ToListAsync(ct);
        foreach (var sibling in laterLessons) sibling.DisplayOrder--;
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return NoContent();
    }

    public sealed record CategoryCreate(int? ParentId, string Name, string? Description, int DisplayOrder, bool IsActive);
    public sealed record CategoryUpdate(int DisplayOrder, bool IsActive, string? Name = null, string? Description = null);
    public sealed record LessonCreate(int CategoryId, string Title, string? Content, int DisplayOrder, bool IsActive);
    public sealed record LessonUpdate(string Title, string? Content, int DisplayOrder, bool IsActive);
}
