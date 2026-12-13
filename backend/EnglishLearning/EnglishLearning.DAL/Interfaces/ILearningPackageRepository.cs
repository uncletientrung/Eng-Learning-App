using EnglishLearning.DAL.Entities;

namespace EnglishLearning.DAL.Interfaces;

public interface ILearningPackageRepository
{
    Task<List<LearningPackage>> GetActivePackagesAsync(CancellationToken cancellationToken);
    Task<LearningPackage?> GetActivePackageByCodeAsync(string code, CancellationToken cancellationToken);
    Task<LearningPackage?> GetPackageByCodeAsync(string code, CancellationToken cancellationToken);
    Task<List<LearningPackage>> GetAllPackagesAsync(CancellationToken cancellationToken);
    /// <summary>Trả về entity đang được theo dõi để sửa rồi gọi SaveChangesAsync.</summary>
    Task<LearningPackage?> GetPackageForUpdateAsync(int id, CancellationToken cancellationToken);
    Task<Dictionary<string, int>> GetSoldCountsAsync(CancellationToken cancellationToken);
    Task<bool> IsPackageInUseAsync(string code, CancellationToken cancellationToken);
    Task AddAsync(LearningPackage package, CancellationToken cancellationToken);
    Task DeleteAsync(LearningPackage package, CancellationToken cancellationToken);
    Task SaveChangesAsync(CancellationToken cancellationToken);
}
