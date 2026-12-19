using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.DAL.Interfaces;

public interface IAdminIdiomRepository
{
    Task<AdminPageDto<AdminIdiomTopicDto>> GetTopicsAsync(AdminIdiomQuery query, CancellationToken ct);
    Task<AdminIdiomTopicDto?> GetTopicAsync(int id, CancellationToken ct);
    Task<AdminPageDto<AdminIdiomDto>?> GetIdiomsAsync(int topicId, AdminIdiomQuery query, CancellationToken ct);
    Task<AdminIdiomDto?> GetIdiomAsync(int topicId, int idiomId, CancellationToken ct);
    Task<AdminIdiomTopicDto> SaveTopicAsync(int? id, Topic values, CancellationToken ct);
    Task<AdminIdiomDto> SaveIdiomAsync(int topicId, int? idiomId, Idiom values, CancellationToken ct);
    Task<bool> SetTopicStatusAsync(int id, bool isActive, CancellationToken ct);
    Task<bool> SetIdiomStatusAsync(int topicId, int idiomId, bool isActive, CancellationToken ct);
    Task DeleteTopicAsync(int id, CancellationToken ct);
    Task DeleteIdiomAsync(int topicId, int idiomId, CancellationToken ct);
}
