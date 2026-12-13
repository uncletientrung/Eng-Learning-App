using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using System.Text.Json;

namespace EnglishLearning.BLL.Services;

public sealed class PaymentService : IPaymentService
{
    private readonly IPaymentOrderRepository _repository;
    private readonly ILearningPackageRepository _packageRepository;
    private readonly IPaymentCheckoutProvider _checkoutProvider;

    public PaymentService(
        IPaymentOrderRepository repository,
        ILearningPackageRepository packageRepository,
        IPaymentCheckoutProvider checkoutProvider)
    {
        _repository = repository;
        _packageRepository = packageRepository;
        _checkoutProvider = checkoutProvider;
    }

    public async Task<IReadOnlyList<PaymentPlanDto>> GetPlansAsync(
        CancellationToken cancellationToken)
    {
        var packages = await _packageRepository.GetActivePackagesAsync(cancellationToken);
        return packages.Select(ToPlanDto).ToArray();
    }

    public async Task<bool> HasSkillAccessAsync(
        int userId,
        string skillCode,
        CancellationToken cancellationToken)
    {
        if (userId <= 0 || string.IsNullOrWhiteSpace(skillCode))
            return false;

        var packages = await GetActivePackagesAsync(userId, cancellationToken);
        return packages.Any(package => package.IncludedSkills
            .Contains(skillCode.Trim(), StringComparer.OrdinalIgnoreCase));
    }

    public async Task<PaymentOrderDto?> CreateOrderAsync(
        int userId,
        CreatePaymentOrderRequestDto request,
        CancellationToken cancellationToken)
    {
        if (userId <= 0)
            throw new ArgumentException("ID người dùng không hợp lệ.");

        var planCode = request.PlanCode?.Trim();
        if (string.IsNullOrWhiteSpace(planCode))
            throw new ArgumentException("Gói thanh toán không hợp lệ.");
        var plan = await _packageRepository.GetActivePackageByCodeAsync(
            planCode,
            cancellationToken);
        if (plan is null)
            throw new ArgumentException("Gói thanh toán không hợp lệ.");

        var role = await _repository.GetUserRoleAsync(userId, cancellationToken);
        if (role is null)
            return null;
        if (string.Equals(role, "ADMIN", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Tài khoản Admin có toàn quyền và không cần mua gói.");

        var order = await _repository.CreateOrderAsync(
            new PaymentOrder
            {
                UserId = userId,
                PlanCode = plan.Code,
                PlanName = plan.Name,
                DurationDays = plan.DurationDays,
                Amount = plan.Amount,
                TransferContent = $"EL{Guid.NewGuid():N}"[..18].ToUpperInvariant(),
                Status = PaymentOrder.PendingStatus,
                PaymentProvider = _checkoutProvider.ProviderName,
                CreatedAtUtc = DateTime.UtcNow
            },
            cancellationToken);

        var checkout = await _checkoutProvider.CreateCheckoutAsync(order, cancellationToken);
        if (checkout is not null)
        {
            await _repository.UpdateCheckoutUrlAsync(
                order.Id,
                checkout.CheckoutUrl,
                cancellationToken);
            order.CheckoutUrl = checkout.CheckoutUrl;
        }

        return ToDto(order);
    }

    public async Task<UserPaymentOverviewDto?> GetMyOverviewAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        if (userId <= 0)
            throw new ArgumentException("ID người dùng không hợp lệ.");

        var overview = await _repository.GetUserOverviewAsync(userId, cancellationToken);
        if (overview is null)
            return null;

        foreach (var order in overview.Orders)
            MarkOrderDatesAsUtc(order);

        overview.ActivePackages = await GetActivePackagesAsync(userId, cancellationToken);
        overview.IsPremium = overview.IsAdmin || overview.ActivePackages.Count > 0;
        overview.AllowedSkills = overview.IsAdmin
            ? PremiumSkillCodes.All
            : PremiumSkillCodes.All
                .Where(skill => overview.ActivePackages.Any(package =>
                    package.IncludedSkills.Contains(skill, StringComparer.OrdinalIgnoreCase)))
                .ToArray();
        return overview;
    }

    private async Task<List<ActivePackageDto>> GetActivePackagesAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        var paidOrders = await _repository.GetPaidOrdersAsync(userId, cancellationToken);
        var packages = ActivePackages.From(paidOrders ?? [], DateTime.UtcNow);
        foreach (var active in packages)
        {
            var package = await _packageRepository.GetPackageByCodeAsync(active.PlanCode, cancellationToken);
            active.IncludedSkills = package is null ? [] : DeserializeArray(package.IncludedSkillsJson);
        }
        return packages;
    }

    public async Task<List<AdminPaymentOrderDto>> GetAdminOrdersAsync(
        string? status,
        CancellationToken cancellationToken)
    {
        var normalizedStatus = string.IsNullOrWhiteSpace(status)
            ? null
            : status.Trim().ToUpperInvariant();
        if (normalizedStatus is not (null or PaymentOrder.PendingStatus or PaymentOrder.PaidStatus or PaymentOrder.RejectedStatus))
            throw new ArgumentException("Trạng thái đơn thanh toán không hợp lệ.");

        var orders = await _repository.GetAdminOrdersAsync(normalizedStatus, cancellationToken);
        foreach (var order in orders)
            MarkOrderDatesAsUtc(order);
        return orders;
    }

    public async Task<List<AdminPaymentOrderDto>> GetUserOrdersForAdminAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        if (userId <= 0)
            throw new ArgumentException("ID người dùng không hợp lệ.");
        var orders = await _repository.GetUserOrdersForAdminAsync(userId, cancellationToken);
        foreach (var order in orders)
            MarkOrderDatesAsUtc(order);
        return orders;
    }

    public Task<PaymentOrderHideResult> HideOrderAsync(
        int orderId,
        CancellationToken cancellationToken)
    {
        if (orderId <= 0)
            throw new ArgumentException("ID đơn thanh toán không hợp lệ.");
        return _repository.HideOrderAsync(orderId, cancellationToken);
    }

    public async Task<PaymentOrderReviewResult> ReviewOrderAsync(
        int orderId,
        ReviewPaymentOrderRequestDto request,
        int reviewerUserId,
        CancellationToken cancellationToken)
    {
        if (orderId <= 0 || reviewerUserId <= 0)
            throw new ArgumentException("ID đơn thanh toán không hợp lệ.");

        var status = request.Status?.Trim().ToUpperInvariant();
        if (status is not (PaymentOrder.PaidStatus or PaymentOrder.RejectedStatus))
            throw new ArgumentException("Trạng thái duyệt phải là PAID hoặc REJECTED.");

        var note = string.IsNullOrWhiteSpace(request.Note) ? null : request.Note.Trim();
        if (note?.Length > 500)
            throw new ArgumentException("Ghi chú đối soát tối đa 500 ký tự.");

        return await _repository.ReviewOrderAsync(
            orderId,
            status,
            reviewerUserId,
            note,
            DateTime.UtcNow,
            cancellationToken);
    }

    public Task<ExternalPaymentConfirmationResult> ConfirmVnpayPaymentAsync(
        long orderCode,
        long amount,
        string reference,
        CancellationToken cancellationToken)
    {
        if (orderCode <= 0 || amount <= 0 ||
            string.IsNullOrWhiteSpace(reference))
        {
            throw new ArgumentException("Thông tin xác nhận thanh toán không hợp lệ.");
        }

        return _repository.ConfirmVnpayPaymentAsync(
            orderCode,
            amount,
            reference,
            DateTime.UtcNow,
            cancellationToken);
    }

    private static PaymentOrderDto ToDto(PaymentOrder order)
    {
        var dto = new PaymentOrderDto
        {
            Id = order.Id,
            PlanCode = order.PlanCode,
            PlanName = order.PlanName,
            Amount = order.Amount,
            DurationDays = order.DurationDays,
            TransferContent = order.TransferContent,
            Status = order.Status,
            PaymentProvider = order.PaymentProvider,
            CheckoutUrl = order.CheckoutUrl,
            CreatedAtUtc = order.CreatedAtUtc,
            ExpiresAtUtc = order.CreatedAtUtc.AddMinutes(PaymentOrder.PaymentWindowMinutes),
            PaidAtUtc = order.PaidAtUtc,
            ReviewNote = order.ReviewNote
        };
        MarkOrderDatesAsUtc(dto);
        return dto;
    }

    private static void MarkOrderDatesAsUtc(PaymentOrderDto order)
    {
        order.CreatedAtUtc = MarkAsUtc(order.CreatedAtUtc);
        order.ExpiresAtUtc = MarkAsUtc(order.ExpiresAtUtc);
        order.PaidAtUtc = MarkAsUtc(order.PaidAtUtc);
    }

    private static DateTime MarkAsUtc(DateTime value) =>
        DateTime.SpecifyKind(value, DateTimeKind.Utc);

    private static DateTime? MarkAsUtc(DateTime? value) =>
        value.HasValue ? MarkAsUtc(value.Value) : null;

    private static PaymentPlanDto ToPlanDto(LearningPackage package) => new()
    {
        Code = package.Code,
        Name = package.Name,
        Description = package.Description,
        PackageType = package.PackageType,
        DisplayBadge = package.DisplayBadge,
        Amount = package.Amount,
        DurationDays = package.DurationDays,
        IncludedSkills = DeserializeArray(package.IncludedSkillsJson),
        Features = DeserializeArray(package.FeaturesJson),
        DisplayOrder = package.DisplayOrder
    };

    private static IReadOnlyList<string> DeserializeArray(string json) =>
        JsonSerializer.Deserialize<string[]>(json) ?? [];
}
