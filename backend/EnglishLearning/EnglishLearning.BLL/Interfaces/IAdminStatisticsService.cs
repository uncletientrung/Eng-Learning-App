using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Interfaces;

public interface IAdminStatisticsService
{
    Task<AdminStatisticsDto> GetAsync(
        string? period,
        int? year,
        int? month,
        CancellationToken cancellationToken);
}
