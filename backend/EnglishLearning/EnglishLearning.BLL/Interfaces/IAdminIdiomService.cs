using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Interfaces;

public interface IAdminIdiomService
{
    Task<AdminPageDto<AdminIdiomTopicDto>> GetTopicsAsync(AdminIdiomQuery query, CancellationToken ct);
    Task<AdminIdiomTopicDto> GetTopicAsync(int id, CancellationToken ct);
    Task<AdminPageDto<AdminIdiomDto>> GetIdiomsAsync(int topicId, AdminIdiomQuery query, CancellationToken ct);
    Task<AdminIdiomDto> GetIdiomAsync(int topicId, int idiomId, CancellationToken ct);
    Task<AdminIdiomTopicDto> SaveTopicAsync(int? id, AdminIdiomTopicRequest request, CancellationToken ct);
    Task<AdminIdiomDto> SaveIdiomAsync(int topicId, int? idiomId, AdminIdiomRequest request, CancellationToken ct);
    Task SetTopicStatusAsync(int id, bool isActive, CancellationToken ct);
    Task SetIdiomStatusAsync(int topicId, int idiomId, bool isActive, CancellationToken ct);
    Task DeleteTopicAsync(int id, CancellationToken ct);
    Task DeleteIdiomAsync(int topicId, int idiomId, CancellationToken ct);
}
