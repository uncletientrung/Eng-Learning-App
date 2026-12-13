using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public sealed class AdminStatisticsRepository(AppDbContext context) : IAdminStatisticsRepository
{
    public Task<List<PaidOrderRecord>> GetPaidOrdersAsync(
        DateTime fromUtc,
        DateTime toUtc,
        CancellationToken cancellationToken) =>
        context.PaymentOrders
            .AsNoTracking()
            .Where(order =>
                order.Status == PaymentOrder.PaidStatus &&
                order.PaidAtUtc >= fromUtc &&
                order.PaidAtUtc < toUtc)
            .Select(order => new PaidOrderRecord(
                order.PaidAtUtc!.Value,
                order.Amount,
                order.UserId,
                order.User.Name,
                order.User.Email,
                order.PlanCode,
                order.PlanName))
            .ToListAsync(cancellationToken);
}
