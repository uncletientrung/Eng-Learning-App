using System.Text.Json;
using System.Text.RegularExpressions;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;

namespace EnglishLearning.BLL.Services;

public sealed partial class AdminPackageService(ILearningPackageRepository repository) : IAdminPackageService
{
    public async Task<List<AdminPackageDto>> GetAllAsync(CancellationToken cancellationToken)
    {
        var packages = await repository.GetAllPackagesAsync(cancellationToken);
        var soldCounts = await repository.GetSoldCountsAsync(cancellationToken);
        return packages.Select(package => ToDto(package, soldCounts.GetValueOrDefault(package.Code))).ToList();
    }

    public async Task<AdminPackageDto> CreateAsync(
        SavePackageRequestDto request,
        CancellationToken cancellationToken)
    {
        var code = request.Code?.Trim().ToUpperInvariant() ?? "";
        if (!CodePattern().IsMatch(code))
            throw new ArgumentException("Mã gói gồm 3-64 ký tự: chữ không dấu, số hoặc dấu gạch dưới.");

        var package = new LearningPackage { Code = code, CreatedAtUtc = DateTime.UtcNow };
        Apply(package, request);

        if (await repository.GetPackageByCodeAsync(code, cancellationToken) is not null)
            throw new InvalidOperationException("Mã gói đã tồn tại.");

        await repository.AddAsync(package, cancellationToken);
        return ToDto(package, 0);
    }

    public async Task<bool> UpdateAsync(
        int id,
        SavePackageRequestDto request,
        CancellationToken cancellationToken)
    {
        var package = await repository.GetPackageForUpdateAsync(id, cancellationToken);
        if (package is null)
            return false;

        Apply(package, request);
        await repository.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> SetActiveAsync(int id, bool isActive, CancellationToken cancellationToken)
    {
        var package = await repository.GetPackageForUpdateAsync(id, cancellationToken);
        if (package is null)
            return false;

        package.IsActive = isActive;
        package.UpdatedAtUtc = DateTime.UtcNow;
        await repository.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var package = await repository.GetPackageForUpdateAsync(id, cancellationToken);
        if (package is null)
            return false;
        if (await repository.IsPackageInUseAsync(package.Code, cancellationToken))
            throw new InvalidOperationException("Gói đã có đơn hàng hoặc người đang dùng. Hãy ẩn gói thay vì xóa.");

        await repository.DeleteAsync(package, cancellationToken);
        return true;
    }

    // Kiểm tra toàn bộ trước khi gán, để entity không bị sửa dở khi dữ liệu sai.
    private static void Apply(LearningPackage package, SavePackageRequestDto request)
    {
        var name = request.Name?.Trim() ?? "";
        var description = request.Description?.Trim() ?? "";
        var badge = request.DisplayBadge?.Trim().ToUpperInvariant() ?? LearningPackageBadges.Standard;
        var requestedSkills = (request.IncludedSkills ?? [])
            .Select(skill => skill.Trim().ToUpperInvariant())
            .ToHashSet();
        var features = (request.Features ?? [])
            .Select(feature => feature.Trim())
            .Where(feature => feature.Length > 0)
            .ToArray();

        if (name.Length is 0 or > 255)
            throw new ArgumentException("Tên gói bắt buộc và tối đa 255 ký tự.");
        if (description.Length is 0 or > 1000)
            throw new ArgumentException("Mô tả bắt buộc và tối đa 1000 ký tự.");
        if (badge is not (LearningPackageBadges.Standard or LearningPackageBadges.Popular or LearningPackageBadges.BestValue))
            throw new ArgumentException("Nhãn hiển thị không hợp lệ.");
        if (request.Amount <= 0 || request.Amount > 9_999_999_999m || decimal.Truncate(request.Amount) != request.Amount)
            throw new ArgumentException("Giá phải là số nguyên lớn hơn 0.");
        if (request.DurationDays is < 1 or > 3650)
            throw new ArgumentException("Thời hạn từ 1 đến 3650 ngày.");
        if (request.DisplayOrder is < 0 or > 9999)
            throw new ArgumentException("Thứ tự hiển thị từ 0 đến 9999.");
        if (requestedSkills.Count == 0 || !requestedSkills.IsSubsetOf(PremiumSkillCodes.All))
            throw new ArgumentException("Chọn ít nhất một kỹ năng hợp lệ.");
        if (features.Length > 20 || features.Any(feature => feature.Length > 200))
            throw new ArgumentException("Tối đa 20 quyền lợi, mỗi dòng tối đa 200 ký tự.");

        var skills = PremiumSkillCodes.All.Where(requestedSkills.Contains).ToArray();
        package.Name = name;
        package.Description = description;
        package.DisplayBadge = badge;
        package.Amount = request.Amount;
        package.DurationDays = request.DurationDays;
        package.DisplayOrder = request.DisplayOrder;
        package.IsActive = request.IsActive;
        package.PackageType = skills.Length == 1
            ? LearningPackageTypes.SingleSkill
            : LearningPackageTypes.MultipleSkills;
        package.IncludedSkillsJson = JsonSerializer.Serialize(skills);
        package.FeaturesJson = JsonSerializer.Serialize(features);
        package.UpdatedAtUtc = DateTime.UtcNow;
    }

    private static AdminPackageDto ToDto(LearningPackage package, int soldCount) => new()
    {
        Id = package.Id,
        Code = package.Code,
        Name = package.Name,
        Description = package.Description,
        PackageType = package.PackageType,
        DisplayBadge = package.DisplayBadge,
        Amount = package.Amount,
        DurationDays = package.DurationDays,
        IncludedSkills = JsonSerializer.Deserialize<string[]>(package.IncludedSkillsJson) ?? [],
        Features = JsonSerializer.Deserialize<string[]>(package.FeaturesJson) ?? [],
        IsActive = package.IsActive,
        DisplayOrder = package.DisplayOrder,
        SoldCount = soldCount
    };

    [GeneratedRegex("^[A-Z0-9_]{3,64}$")]
    private static partial Regex CodePattern();
}
