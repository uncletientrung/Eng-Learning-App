using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public sealed class LearningPackageRepository(AppDbContext context) : ILearningPackageRepository
{
    public Task<List<LearningPackage>> GetActivePackagesAsync(CancellationToken cancellationToken) =>
        context.LearningPackages
            .AsNoTracking()
            .Where(package => package.IsActive)
            .OrderBy(package => package.DisplayOrder)
            .ThenBy(package => package.Id)
            .ToListAsync(cancellationToken);

    public Task<LearningPackage?> GetActivePackageByCodeAsync(
        string code,
        CancellationToken cancellationToken) =>
        context.LearningPackages
            .AsNoTracking()
            .SingleOrDefaultAsync(
                package => package.Code == code && package.IsActive,
                cancellationToken);

    public Task<LearningPackage?> GetPackageByCodeAsync(
        string code,
        CancellationToken cancellationToken) =>
        context.LearningPackages
            .AsNoTracking()
            .SingleOrDefaultAsync(package => package.Code == code, cancellationToken);

    public Task<List<LearningPackage>> GetAllPackagesAsync(CancellationToken cancellationToken) =>
        context.LearningPackages
            .AsNoTracking()
            .OrderBy(package => package.DisplayOrder)
            .ThenBy(package => package.Id)
            .ToListAsync(cancellationToken);

    public Task<LearningPackage?> GetPackageForUpdateAsync(int id, CancellationToken cancellationToken) =>
        context.LearningPackages.SingleOrDefaultAsync(package => package.Id == id, cancellationToken);

    public Task<Dictionary<string, int>> GetSoldCountsAsync(CancellationToken cancellationToken) =>
        context.PaymentOrders
            .Where(order => order.Status == PaymentOrder.PaidStatus)
            .GroupBy(order => order.PlanCode)
            .Select(group => new { Code = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.Code, item => item.Count, cancellationToken);

    public async Task<bool> IsPackageInUseAsync(string code, CancellationToken cancellationToken) =>
        await context.PaymentOrders.AnyAsync(order => order.PlanCode == code, cancellationToken) ||
        await context.Users.AnyAsync(user => user.PremiumPlanCode == code, cancellationToken);

    public async Task AddAsync(LearningPackage package, CancellationToken cancellationToken)
    {
        context.LearningPackages.Add(package);
        await context.SaveChangesAsync(cancellationToken);
    }

    public async Task DeleteAsync(LearningPackage package, CancellationToken cancellationToken)
    {
        context.LearningPackages.Remove(package);
        await context.SaveChangesAsync(cancellationToken);
    }

    public Task SaveChangesAsync(CancellationToken cancellationToken) =>
        context.SaveChangesAsync(cancellationToken);
}
