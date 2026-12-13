using System.Data;
using EnglishLearning.DAL.Data;
using EnglishLearning.DAL.Entities;
using EnglishLearning.DAL.Interfaces;
using EnglishLearning.DAL.ReadModels;
using Microsoft.EntityFrameworkCore;

namespace EnglishLearning.DAL.Repositories;

public sealed class PaymentOrderRepository : IPaymentOrderRepository
{
    private readonly AppDbContext _context;

    public PaymentOrderRepository(AppDbContext context)
    {
        _context = context;
    }

    public Task<int> DeleteExpiredPendingOrdersAsync(
        DateTime nowUtc,
        CancellationToken cancellationToken)
    {
        var expiresBeforeUtc = nowUtc.AddMinutes(-PaymentOrder.PaymentWindowMinutes);
        return _context.PaymentOrders
            .Where(order =>
                order.Status == PaymentOrder.PendingStatus &&
                order.CreatedAtUtc <= expiresBeforeUtc)
            .ExecuteDeleteAsync(cancellationToken);
    }

    public Task<string?> GetUserRoleAsync(int userId, CancellationToken cancellationToken) =>
        _context.Users
            .AsNoTracking()
            .Where(user => user.Id == userId)
            .Select(user => user.Role)
            .SingleOrDefaultAsync(cancellationToken);

    public async Task<PaymentOrder> CreateOrderAsync(
        PaymentOrder order,
        CancellationToken cancellationToken)
    {
        await DeleteExpiredPendingOrdersAsync(DateTime.UtcNow, cancellationToken);
        await _context.PaymentOrders.AddAsync(order, cancellationToken);
        await _context.SaveChangesAsync(cancellationToken);
        return order;
    }

    public async Task UpdateCheckoutUrlAsync(
        int orderId,
        string checkoutUrl,
        CancellationToken cancellationToken)
    {
        var order = await _context.PaymentOrders
            .SingleOrDefaultAsync(candidate => candidate.Id == orderId, cancellationToken);
        if (order is null ||
            order.PaymentProvider != PaymentOrder.VnpayProvider ||
            order.Status != PaymentOrder.PendingStatus)
        {
            throw new InvalidOperationException("Đơn VNPay không còn ở trạng thái chờ thanh toán.");
        }

        order.CheckoutUrl = checkoutUrl;
        await _context.SaveChangesAsync(cancellationToken);
    }

    public async Task<UserPaymentOverviewDto?> GetUserOverviewAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        await DeleteExpiredPendingOrdersAsync(DateTime.UtcNow, cancellationToken);

        var user = await _context.Users
            .AsNoTracking()
            .Where(candidate => candidate.Id == userId)
            .Select(candidate => new { candidate.Role })
            .SingleOrDefaultAsync(cancellationToken);

        if (user is null)
            return null;

        var isAdmin = string.Equals(user.Role, "ADMIN", StringComparison.OrdinalIgnoreCase);
        return new UserPaymentOverviewDto
        {
            IsAdmin = isAdmin,
            IsPremium = isAdmin,
            Orders = await GetUserOrdersAsync(userId, cancellationToken)
        };
    }

    public Task<List<PaidPackageOrder>> GetPaidOrdersAsync(
        int userId,
        CancellationToken cancellationToken) =>
        _context.PaymentOrders
            .AsNoTracking()
            .Where(order =>
                order.UserId == userId &&
                order.Status == PaymentOrder.PaidStatus &&
                order.PaidAtUtc != null)
            .Select(order => new PaidPackageOrder(
                order.UserId,
                order.PlanCode,
                order.PlanName,
                order.DurationDays,
                order.PaidAtUtc!.Value))
            .ToListAsync(cancellationToken);

    public async Task<List<PaymentOrderDto>> GetUserOrdersAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        await DeleteExpiredPendingOrdersAsync(DateTime.UtcNow, cancellationToken);
        return await _context.PaymentOrders
            .AsNoTracking()
            .Where(order => order.UserId == userId)
            .OrderByDescending(order => order.CreatedAtUtc)
            .Take(100)
            .Select(order => new PaymentOrderDto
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
            })
            .ToListAsync(cancellationToken);
    }

    public async Task<List<AdminPaymentOrderDto>> GetAdminOrdersAsync(
        string? status,
        CancellationToken cancellationToken)
    {
        await DeleteExpiredPendingOrdersAsync(DateTime.UtcNow, cancellationToken);
        return await ProjectAdminOrders(_context.PaymentOrders.AsNoTracking(), status)
            .OrderByDescending(order => order.CreatedAtUtc)
            .Take(200)
            .ToListAsync(cancellationToken);
    }

    public async Task<List<AdminPaymentOrderDto>> GetUserOrdersForAdminAsync(
        int userId,
        CancellationToken cancellationToken)
    {
        await DeleteExpiredPendingOrdersAsync(DateTime.UtcNow, cancellationToken);
        return await ProjectAdminOrders(
                _context.PaymentOrders.AsNoTracking().Where(order => order.UserId == userId),
                null)
            .OrderByDescending(order => order.CreatedAtUtc)
            .Take(200)
            .ToListAsync(cancellationToken);
    }

    public async Task<PaymentOrderHideResult> HideOrderAsync(
        int orderId,
        CancellationToken cancellationToken)
    {
        var order = await _context.PaymentOrders
            .SingleOrDefaultAsync(candidate => candidate.Id == orderId && !candidate.IsHidden, cancellationToken);
        if (order is null)
            return PaymentOrderHideResult.NotFound;
        // Đơn đang chờ vẫn có thể được thanh toán nên phải xử lý xong mới được xóa.
        if (order.Status == PaymentOrder.PendingStatus)
            return PaymentOrderHideResult.StillPending;

        order.IsHidden = true;
        await _context.SaveChangesAsync(cancellationToken);
        return PaymentOrderHideResult.Hidden;
    }

    public async Task<PaymentOrderReviewResult> ReviewOrderAsync(
        int orderId,
        string status,
        int reviewerUserId,
        string? note,
        DateTime reviewedAtUtc,
        CancellationToken cancellationToken)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(
            IsolationLevel.ReadCommitted,
            cancellationToken);

        var order = await _context.PaymentOrders
            .FromSqlInterpolated(
                $"SELECT * FROM `payment_orders` WHERE `Id` = {orderId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

        if (order is null)
            return PaymentOrderReviewResult.NotFound;
        if (order.Status != PaymentOrder.PendingStatus)
            return PaymentOrderReviewResult.AlreadyReviewed;
        if (order.CreatedAtUtc <= reviewedAtUtc.AddMinutes(-PaymentOrder.PaymentWindowMinutes))
        {
            _context.PaymentOrders.Remove(order);
            await _context.SaveChangesAsync(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
            return PaymentOrderReviewResult.Expired;
        }

        User? user = null;
        if (status == PaymentOrder.PaidStatus)
        {
            user = await _context.Users
                .FromSqlInterpolated(
                    $"SELECT * FROM `user` WHERE `Id` = {order.UserId} FOR UPDATE")
                .SingleOrDefaultAsync(cancellationToken);
            if (user is null)
                return PaymentOrderReviewResult.UserNotFound;

            var startAtUtc = user.PremiumExpiresAtUtc is { } expiresAtUtc &&
                expiresAtUtc > reviewedAtUtc
                    ? expiresAtUtc
                    : reviewedAtUtc;
            user.PremiumPlanCode = order.PlanCode;
            user.PremiumExpiresAtUtc = startAtUtc.AddDays(order.DurationDays);
        }

        order.Status = status;
        order.ReviewedByUserId = reviewerUserId;
        order.ReviewNote = note;
        if (status == PaymentOrder.PaidStatus)
            order.PaidAtUtc = reviewedAtUtc;

        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return PaymentOrderReviewResult.Updated;
    }

    public async Task<ExternalPaymentConfirmationResult> ConfirmVnpayPaymentAsync(
        long orderCode,
        decimal amount,
        string reference,
        DateTime paidAtUtc,
        CancellationToken cancellationToken)
    {
        if (orderCode <= 0 || orderCode > int.MaxValue)
            return ExternalPaymentConfirmationResult.NotFound;

        await using var transaction = await _context.Database.BeginTransactionAsync(
            IsolationLevel.ReadCommitted,
            cancellationToken);

        var orderId = (int)orderCode;
        var order = await _context.PaymentOrders
            .FromSqlInterpolated(
                $"SELECT * FROM `payment_orders` WHERE `Id` = {orderId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);

        if (order is null)
            return ExternalPaymentConfirmationResult.NotFound;
        if (order.Status == PaymentOrder.PaidStatus)
            return ExternalPaymentConfirmationResult.AlreadyProcessed;
        if (order.Status != PaymentOrder.PendingStatus)
            return ExternalPaymentConfirmationResult.NotPending;
        if (order.CreatedAtUtc <= paidAtUtc.AddMinutes(-PaymentOrder.PaymentWindowMinutes))
            return ExternalPaymentConfirmationResult.Expired;
        if (order.PaymentProvider != PaymentOrder.VnpayProvider)
            return ExternalPaymentConfirmationResult.ProviderMismatch;
        if (order.Amount != amount)
            return ExternalPaymentConfirmationResult.AmountMismatch;

        var referenceExists = await _context.PaymentOrders
            .AnyAsync(
                candidate =>
                    candidate.Id != orderId &&
                    candidate.ProviderTransactionReference == reference,
                cancellationToken);
        if (referenceExists)
            return ExternalPaymentConfirmationResult.DuplicateReference;

        var user = await _context.Users
            .FromSqlInterpolated(
                $"SELECT * FROM `user` WHERE `Id` = {order.UserId} FOR UPDATE")
            .SingleOrDefaultAsync(cancellationToken);
        if (user is null)
            return ExternalPaymentConfirmationResult.NotFound;

        var startAtUtc = user.PremiumExpiresAtUtc is { } expiresAtUtc &&
            expiresAtUtc > paidAtUtc
                ? expiresAtUtc
                : paidAtUtc;
        user.PremiumPlanCode = order.PlanCode;
        user.PremiumExpiresAtUtc = startAtUtc.AddDays(order.DurationDays);

        order.Status = PaymentOrder.PaidStatus;
        order.PaidAtUtc = paidAtUtc;
        order.ProviderTransactionReference = reference;

        await _context.SaveChangesAsync(cancellationToken);
        await transaction.CommitAsync(cancellationToken);
        return ExternalPaymentConfirmationResult.Updated;
    }

    private static IQueryable<AdminPaymentOrderDto> ProjectAdminOrders(
        IQueryable<PaymentOrder> orders,
        string? status)
    {
        orders = orders.Where(order => !order.IsHidden);
        if (status is not null)
            orders = orders.Where(order => order.Status == status);

        return orders.Select(order => new AdminPaymentOrderDto
        {
            Id = order.Id,
            UserId = order.UserId,
            UserName = order.User.Name,
            Email = order.User.Email,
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
        });
    }
}
