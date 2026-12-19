using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.API.Controllers;

[ApiController]
[Authorize(Policy = "VocabularyUser")]
[Route("api/idioms")]
public sealed class IdiomsController(AppDbContext db) : ControllerBase
{
    private static readonly int[] ReviewDays = [0, 3, 7, 15, 30, 60, 90, 180];
    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    private static int RememberedDelay(int level) =>
        level < ReviewDays.Length ? ReviewDays[level] : 365 * (level - 7);

    private static object ProgressResult(UserIdiomProgress progress, Idiom idiom, string topicName) => new
    {
        idiom = new
        {
            id = idiom.Id,
            topicId = idiom.TopicId,
            text = idiom.IdiomText,
            phonetic = idiom.Phonetic,
            meaningEn = idiom.MeaningEn,
            meaningVi = idiom.MeaningVi,
            exampleEn = idiom.example_en,
            exampleVi = idiom.example_vi
        },
        topicName,
        progress.Status,
        progress.Level,
        lastReviewedAt = DateOnly.FromDateTime(progress.LastReviewedAt),
        nextReviewAt = DateOnly.FromDateTime(progress.NextReviewAt),
        rememberedDelayDays = RememberedDelay(Math.Min(127, progress.Level + 1))
    };

    [HttpGet("progress")]
    public async Task<IActionResult> GetProgress(CancellationToken ct)
    {
        var entries = await db.UserIdiomProgresses.AsNoTracking()
            .Include(progress => progress.Idiom)
            .Where(progress => progress.UserId == UserId && progress.Idiom.IsActive &&
                db.Topics.Any(topic => topic.Id == progress.Idiom.TopicId && topic.IsActive && topic.ModuleType == "IDIOM"))
            .OrderBy(progress => progress.Id)
            .ToListAsync(ct);
        var topicNames = await db.Topics.AsNoTracking()
            .Where(topic => topic.IsActive && topic.ModuleType == "IDIOM")
            .ToDictionaryAsync(topic => topic.Id, topic => topic.Name, ct);
        return Ok(entries.Select(entry => ProgressResult(entry, entry.Idiom, topicNames[entry.Idiom.TopicId])));
    }

    [HttpPut("{idiomId:int}/progress")]
    public async Task<IActionResult> ReviewIdiom(int idiomId, ReviewIdiomRequest request, CancellationToken ct)
    {
        if (request.Status is < 1 or > 3) return BadRequest(new { message = "Mức nhớ không hợp lệ." });
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var users = await db.Users.FromSqlInterpolated(
            $"SELECT * FROM `user` WHERE Id = {UserId} FOR UPDATE").ToListAsync(ct);
        var user = users.SingleOrDefault();
        if (user is null) return NotFound(new { message = "Không tìm thấy người dùng." });
        var idioms = await db.Idioms.FromSqlInterpolated(
            $"SELECT * FROM idioms WHERE Id = {idiomId} AND deleted_at IS NULL FOR UPDATE")
            .IgnoreQueryFilters().ToListAsync(ct); // Bộ lọc chung sẽ bọc câu SQL này thành subquery.
        var idiom = idioms.SingleOrDefault();
        if (idiom is null || !idiom.IsActive || !await db.Topics.AnyAsync(topic =>
                topic.Id == idiom.TopicId && topic.ModuleType == "IDIOM" && topic.IsActive, ct))
            return NotFound(new { message = "Không tìm thấy thành ngữ." });

        var progress = await db.UserIdiomProgresses.FirstOrDefaultAsync(entry =>
            entry.UserId == UserId && entry.IdiomId == idiomId, ct);
        if (progress is null)
        {
            progress = new UserIdiomProgress { UserId = UserId, IdiomId = idiomId, Idiom = idiom };
            db.UserIdiomProgresses.Add(progress);
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow.AddHours(7));
        var todayDate = today.ToDateTime(TimeOnly.MinValue);
        progress.Level = request.Status switch
        {
            1 => 0,
            2 => progress.Level,
            _ => (byte)Math.Min(127, progress.Level + 1),
        };
        var days = request.Status == 1 ? 0 : request.Status == 2 ? 1 : RememberedDelay(progress.Level);
        progress.Status = request.Status;
        progress.LastReviewedAt = todayDate;
        progress.NextReviewAt = today.AddDays(days).ToDateTime(TimeOnly.MinValue);
        await db.SaveChangesAsync(ct);
        if ((user.LastStudyDate is null || user.LastStudyDate < today) &&
            !await db.Idioms.Where(item => item.TopicId == idiom.TopicId && item.IsActive).AnyAsync(item =>
                !db.UserIdiomProgresses.Any(entry => entry.UserId == UserId && entry.IdiomId == item.Id &&
                    entry.LastReviewedAt == todayDate), ct))
        {
            user.CurrentStreak = user.LastStudyDate == today.AddDays(-1)
                ? user.CurrentStreak + 1 : 1;
            user.LastStudyDate = today;
            await db.SaveChangesAsync(ct);
        }
        var topicName = await db.Topics.AsNoTracking().Where(topic => topic.Id == idiom.TopicId)
            .Select(topic => topic.Name).SingleAsync(ct);
        var result = ProgressResult(progress, idiom, topicName);
        await transaction.CommitAsync(ct);
        return Ok(result);
    }

    [HttpGet("topics")]
    public async Task<IActionResult> GetTopics(CancellationToken ct)
    {
        var topics = await (
            from idiom in db.Idioms.AsNoTracking().Where(item => item.IsActive)
            join topic in db.Topics.AsNoTracking().Where(t => t.IsActive) on idiom.TopicId equals topic.Id
            group idiom by new { topic.Id, topic.Name, topic.Description, topic.ImageURL } into idiomGroup
            select new
            {
                id = idiomGroup.Key.Id,
                title = idiomGroup.Key.Name,
                description = idiomGroup.Key.Description,
                imageURL = idiomGroup.Key.ImageURL,
                count = idiomGroup.Count()
            }).ToListAsync(ct);
        return Ok(topics);
    }

    [HttpGet("topics/{topicId:int}")]
    public async Task<IActionResult> GetByTopic(int topicId, CancellationToken ct)
    {
        if (!await db.Topics.AsNoTracking().AnyAsync(topic => topic.Id == topicId && topic.ModuleType == "IDIOM" && topic.IsActive, ct))
            return NotFound(new { message = "Không tìm thấy chủ đề thành ngữ." });
        var idioms = await db.Idioms.AsNoTracking().Where(idiom => idiom.TopicId == topicId && idiom.IsActive)
            .OrderBy(idiom => idiom.Id)
            .Select(idiom => new
            {
                id = idiom.Id,
                topicId = idiom.TopicId,
                text = idiom.IdiomText,
                phonetic = idiom.Phonetic,
                meaningEn = idiom.MeaningEn,
                meaningVi = idiom.MeaningVi,
                exampleEn = idiom.example_en,
                exampleVi = idiom.example_vi
            }).ToListAsync(ct);
        return Ok(idioms);
    }

    public sealed class ReviewIdiomRequest
    {
        [System.ComponentModel.DataAnnotations.Range(1, 3)]
        public byte Status { get; set; }
    }
}
