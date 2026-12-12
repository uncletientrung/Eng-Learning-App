using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface ILearningPackageRepository
{
    Task<List<LearningPackage>> GetActivePackagesAsync(CancellationToken cancellationToken);
    Task<LearningPackage?> GetActivePackageByCodeAsync(string code, CancellationToken cancellationToken);
    Task<LearningPackage?> GetPackageByCodeAsync(string code, CancellationToken cancellationToken);
}
