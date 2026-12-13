using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Interfaces;

/// <summary>Quản lý gói học. Lỗi dữ liệu ném ArgumentException, xung đột ném InvalidOperationException.</summary>
public interface IAdminPackageService
{
    Task<List<AdminPackageDto>> GetAllAsync(CancellationToken cancellationToken);
    Task<AdminPackageDto> CreateAsync(SavePackageRequestDto request, CancellationToken cancellationToken);
    Task<bool> UpdateAsync(int id, SavePackageRequestDto request, CancellationToken cancellationToken);
    Task<bool> SetActiveAsync(int id, bool isActive, CancellationToken cancellationToken);
    Task<bool> DeleteAsync(int id, CancellationToken cancellationToken);
}
