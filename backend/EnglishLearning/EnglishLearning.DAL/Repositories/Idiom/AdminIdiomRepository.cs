using System.Data;
using System.Linq.Expressions;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public sealed class AdminIdiomRepository(AppDbContext db) : IAdminIdiomRepository
{
    private const string TopicMissing = "Không tìm thấy chủ đề thành ngữ.";
    private const string IdiomMissing = "Không tìm thấy thành ngữ trong chủ đề này.";

    private static readonly Expression<Func<Idiom, AdminIdiomDto>> ToDto = i => new AdminIdiomDto(
        i.Id, i.TopicId, i.IdiomText, i.Phonetic, i.MeaningEn, i.MeaningVi, i.example_en, i.example_vi, i.IsActive);

    private IQueryable<Topic> Topics => db.Topics.Where(t => t.ModuleType == "IDIOM" && t.CreateByUserId == null);
    private IQueryable<Idiom> TopicIdioms(int topicId) => db.Idioms
        .Where(i => i.TopicId == topicId && i.Topic.ModuleType == "IDIOM" && i.Topic.CreateByUserId == null);

    public async Task<AdminPageDto<AdminIdiomTopicDto>> GetTopicsAsync(AdminIdiomQuery query, CancellationToken ct)
    {
        var topics = Topics.AsNoTracking();
        if (!string.IsNullOrWhiteSpace(query.Search))
            topics = topics.Where(t => t.Name.Contains(query.Search) || (t.Description != null && t.Description.Contains(query.Search)));
        if (query.IsActive.HasValue)
            topics = topics.Where(t => t.IsActive == query.IsActive.Value);
        var total = await topics.CountAsync(ct);
        var page = ClampPage(query.Page, query.PageSize, total);
        var descending = query.SortDirection == "desc";
        var ordered = query.SortBy switch
        {
            "name" => Order(topics, t => t.Name, descending),
            "description" => Order(topics, t => t.Description, descending),
            "idiomCount" => Order(topics, t => db.Idioms.Count(i => i.TopicId == t.Id), descending),
            _ => Order(topics, t => t.Id, descending)
        };
        var items = await ordered.ThenByDescending(t => t.Id).Skip((page - 1) * query.PageSize).Take(query.PageSize)
            .Select(t => new AdminIdiomTopicDto(t.Id, t.Name, t.Description, db.Idioms.Count(i => i.TopicId == t.Id), t.ImageURL, t.IsActive))
            .ToListAsync(ct);
        return new() { Items = items, Page = page, PageSize = query.PageSize, TotalCount = total };
    }

    public Task<AdminIdiomTopicDto?> GetTopicAsync(int id, CancellationToken ct) => Topics.AsNoTracking()
        .Where(t => t.Id == id)
        .Select(t => new AdminIdiomTopicDto(t.Id, t.Name, t.Description, db.Idioms.Count(i => i.TopicId == t.Id), t.ImageURL, t.IsActive))
        .SingleOrDefaultAsync(ct);

    public async Task<AdminPageDto<AdminIdiomDto>?> GetIdiomsAsync(int topicId, AdminIdiomQuery query, CancellationToken ct)
    {
        if (!await Topics.AnyAsync(t => t.Id == topicId, ct)) return null;
        var idioms = TopicIdioms(topicId).AsNoTracking();
        if (!string.IsNullOrWhiteSpace(query.Search))
            idioms = idioms.Where(i => i.IdiomText.Contains(query.Search) || i.MeaningVi.Contains(query.Search) || i.MeaningEn.Contains(query.Search)
                || (i.Phonetic != null && i.Phonetic.Contains(query.Search))
                || (i.example_en != null && i.example_en.Contains(query.Search))
                || (i.example_vi != null && i.example_vi.Contains(query.Search)));
        if (query.IsActive.HasValue)
            idioms = idioms.Where(i => i.IsActive == query.IsActive.Value);
        var total = await idioms.CountAsync(ct);
        var page = ClampPage(query.Page, query.PageSize, total);
        var descending = query.SortDirection == "desc";
        var ordered = query.SortBy switch
        {
            "text" => Order(idioms, i => i.IdiomText, descending),
            "phonetic" => Order(idioms, i => i.Phonetic, descending),
            "meaningVi" => Order(idioms, i => i.MeaningVi, descending),
            "exampleEn" => Order(idioms, i => i.example_en, descending),
            _ => Order(idioms, i => i.Id, descending)
        };
        var items = await ordered.ThenByDescending(i => i.Id).Skip((page - 1) * query.PageSize).Take(query.PageSize)
            .Select(ToDto).ToListAsync(ct);
        return new() { Items = items, Page = page, PageSize = query.PageSize, TotalCount = total };
    }

    public Task<AdminIdiomDto?> GetIdiomAsync(int topicId, int idiomId, CancellationToken ct) => TopicIdioms(topicId).AsNoTracking()
        .Where(i => i.Id == idiomId).Select(ToDto).SingleOrDefaultAsync(ct);

    public async Task<AdminIdiomTopicDto> SaveTopicAsync(int? id, Topic values, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var existingId = id.GetValueOrDefault();
        var topic = id.HasValue
            ? await Topics.SingleOrDefaultAsync(t => t.Id == existingId, ct) ?? throw new KeyNotFoundException(TopicMissing)
            : values;
        if (await Topics.AnyAsync(t => t.Id != existingId && t.Name == values.Name, ct))
            throw new InvalidOperationException("Tên chủ đề này đã tồn tại.");
        topic.Name = values.Name;
        topic.Description = values.Description;
        topic.ImageURL = values.ImageURL;
        if (!id.HasValue) db.Topics.Add(topic);
        await db.SaveChangesAsync(ct);
        var count = await db.Idioms.CountAsync(i => i.TopicId == topic.Id, ct);
        await transaction.CommitAsync(ct);
        return new(topic.Id, topic.Name, topic.Description, count, topic.ImageURL, topic.IsActive);
    }

    public async Task<AdminIdiomDto> SaveIdiomAsync(int topicId, int? idiomId, Idiom values, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var existingId = idiomId.GetValueOrDefault();
        if (!await Topics.AnyAsync(t => t.Id == topicId, ct)) throw new KeyNotFoundException(TopicMissing);
        var idiom = idiomId.HasValue
            ? await TopicIdioms(topicId).SingleOrDefaultAsync(i => i.Id == existingId, ct) ?? throw new KeyNotFoundException(IdiomMissing)
            : values;
        if (await TopicIdioms(topicId).AnyAsync(i => i.Id != existingId && i.IdiomText == values.IdiomText && i.MeaningVi == values.MeaningVi, ct))
            throw new InvalidOperationException("Thành ngữ và nghĩa này đã có trong chủ đề.");
        idiom.TopicId = topicId;
        idiom.IdiomText = values.IdiomText;
        idiom.FirstLetter = values.FirstLetter;
        idiom.Phonetic = values.Phonetic;
        idiom.MeaningEn = values.MeaningEn;
        idiom.MeaningVi = values.MeaningVi;
        idiom.example_en = values.example_en;
        idiom.example_vi = values.example_vi;
        if (!idiomId.HasValue) db.Idioms.Add(idiom);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return new(idiom.Id, topicId, idiom.IdiomText, idiom.Phonetic, idiom.MeaningEn, idiom.MeaningVi, idiom.example_en, idiom.example_vi, idiom.IsActive);
    }

    public async Task<bool> SetTopicStatusAsync(int id, bool isActive, CancellationToken ct) =>
        await Topics.Where(t => t.Id == id)
            .ExecuteUpdateAsync(setters => setters.SetProperty(t => t.IsActive, isActive), ct) > 0;

    public async Task<bool> SetIdiomStatusAsync(int topicId, int idiomId, bool isActive, CancellationToken ct) =>
        await TopicIdioms(topicId).Where(i => i.Id == idiomId)
            .ExecuteUpdateAsync(setters => setters.SetProperty(i => i.IsActive, isActive), ct) > 0;

    public async Task DeleteTopicAsync(int id, CancellationToken ct)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
        var topic = await Topics.SingleOrDefaultAsync(t => t.Id == id, ct) ?? throw new KeyNotFoundException(TopicMissing);
        db.SoftDelete(await TopicIdioms(id).ToListAsync(ct));
        db.SoftDelete(topic);
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }

    public async Task DeleteIdiomAsync(int topicId, int idiomId, CancellationToken ct)
    {
        var idiom = await TopicIdioms(topicId).SingleOrDefaultAsync(i => i.Id == idiomId, ct)
            ?? throw new KeyNotFoundException(IdiomMissing);
        db.SoftDelete(idiom);
        await db.SaveChangesAsync(ct);
    }

    private static int ClampPage(int page, int size, int total) => Math.Min(page, Math.Max(1, (int)Math.Ceiling((double)total / size)));
    private static IOrderedQueryable<T> Order<T, TKey>(IQueryable<T> source, Expression<Func<T, TKey>> key, bool descending) =>
        descending ? source.OrderByDescending(key) : source.OrderBy(key);
}
