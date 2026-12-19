using System.ComponentModel.DataAnnotations;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Services;

public sealed class AdminIdiomService(IAdminIdiomRepository repository) : IAdminIdiomService
{
    private const string TopicMissing = "Không tìm thấy chủ đề thành ngữ.";
    private const string IdiomMissing = "Không tìm thấy thành ngữ trong chủ đề này.";

    public Task<AdminPageDto<AdminIdiomTopicDto>> GetTopicsAsync(AdminIdiomQuery query, CancellationToken ct)
    {
        ValidateQuery(query, ["id", "name", "description", "idiomCount"]);
        return repository.GetTopicsAsync(query, ct);
    }

    public async Task<AdminIdiomTopicDto> GetTopicAsync(int id, CancellationToken ct) =>
        await repository.GetTopicAsync(id, ct) ?? throw new KeyNotFoundException(TopicMissing);

    public async Task<AdminPageDto<AdminIdiomDto>> GetIdiomsAsync(int topicId, AdminIdiomQuery query, CancellationToken ct)
    {
        ValidateQuery(query, ["id", "text", "phonetic", "meaningVi", "exampleEn"]);
        return await repository.GetIdiomsAsync(topicId, query, ct) ?? throw new KeyNotFoundException(TopicMissing);
    }

    public async Task<AdminIdiomDto> GetIdiomAsync(int topicId, int idiomId, CancellationToken ct) =>
        await repository.GetIdiomAsync(topicId, idiomId, ct) ?? throw new KeyNotFoundException(IdiomMissing);

    public Task<AdminIdiomTopicDto> SaveTopicAsync(int? id, AdminIdiomTopicRequest request, CancellationToken ct)
    {
        Validate(request);
        var imageUrl = BlankToNull(request.ImageURL);
        if (imageUrl is not null && !AdminVocabularyService.IsValidImageUrl(imageUrl))
            throw new ArgumentException("Ảnh phải là đường dẫn bắt đầu bằng \"/\" hoặc URL https, tối đa 255 ký tự.");
        return repository.SaveTopicAsync(id, new Topic
        {
            Name = Normalize(request.Name), Description = BlankToNull(request.Description), ImageURL = imageUrl,
            ModuleType = "IDIOM", CreateBy = "ADMIN", CreateByUserId = null
        }, ct);
    }

    public Task<AdminIdiomDto> SaveIdiomAsync(int topicId, int? idiomId, AdminIdiomRequest request, CancellationToken ct)
    {
        Validate(request);
        var text = Normalize(request.Text);
        return repository.SaveIdiomAsync(topicId, idiomId, new Idiom
        {
            IdiomText = text, FirstLetter = text[..1].ToLowerInvariant(), Phonetic = BlankToNull(request.Phonetic),
            MeaningEn = request.MeaningEn.Trim(), MeaningVi = request.MeaningVi.Trim(),
            example_en = BlankToNull(request.ExampleEn), example_vi = BlankToNull(request.ExampleVi)
        }, ct);
    }

    public async Task SetTopicStatusAsync(int id, bool isActive, CancellationToken ct)
    {
        if (!await repository.SetTopicStatusAsync(id, isActive, ct)) throw new KeyNotFoundException(TopicMissing);
    }

    public async Task SetIdiomStatusAsync(int topicId, int idiomId, bool isActive, CancellationToken ct)
    {
        if (!await repository.SetIdiomStatusAsync(topicId, idiomId, isActive, ct)) throw new KeyNotFoundException(IdiomMissing);
    }

    public Task DeleteTopicAsync(int id, CancellationToken ct) => repository.DeleteTopicAsync(id, ct);
    public Task DeleteIdiomAsync(int topicId, int idiomId, CancellationToken ct) => repository.DeleteIdiomAsync(topicId, idiomId, ct);

    private static void ValidateQuery(AdminIdiomQuery query, string[] sortColumns)
    {
        Validate(query);
        if (!sortColumns.Contains(query.SortBy))
            throw new ArgumentException("Cột sắp xếp không hợp lệ cho danh sách này.");
        query.Search = query.Search?.Trim();
    }

    private static void Validate(object value)
    {
        var errors = new List<ValidationResult>();
        if (!Validator.TryValidateObject(value, new ValidationContext(value), errors, true))
            throw new ArgumentException(string.Join(" ", errors.Select(e => e.ErrorMessage)));
    }

    private static string? BlankToNull(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static string Normalize(string value) => string.Join(' ', value.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries));
}
