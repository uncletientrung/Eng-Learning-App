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
}
