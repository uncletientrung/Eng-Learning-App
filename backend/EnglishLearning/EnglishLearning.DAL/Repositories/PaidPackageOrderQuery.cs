using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.ReadModels;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

internal static class PaidPackageOrderQuery
{
    /// <summary>Đơn đã thanh toán kèm kỹ năng của gói. Bỏ trống userId thì lấy của mọi người dùng.</summary>
    public static Task<List<PaidPackageOrder>> GetPaidPackageOrdersAsync(
        this AppDbContext context,
        int? userId,
        CancellationToken cancellationToken) =>
        (from order in context.PaymentOrders.AsNoTracking()
         join package in context.LearningPackages on order.PlanCode equals package.Code
         where order.Status == PaymentOrder.PaidStatus &&
             order.PaidAtUtc != null &&
             (userId == null || order.UserId == userId)
         select new PaidPackageOrder(
             order.UserId,
             order.DurationDays,
             order.PaidAtUtc!.Value,
             package.IncludedSkillsJson))
        .ToListAsync(cancellationToken);
}
