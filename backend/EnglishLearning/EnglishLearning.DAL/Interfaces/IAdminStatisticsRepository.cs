using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.DAL.Interfaces;

public interface IAdminStatisticsRepository
{
    /// <summary>Đơn đã thanh toán trong khoảng [fromUtc, toUtc), kể cả đơn admin đã ẩn.</summary>
    Task<List<PaidOrderRecord>> GetPaidOrdersAsync(
        DateTime fromUtc,
        DateTime toUtc,
        CancellationToken cancellationToken);
}
