using EnglishLearning.DAL.Interfaces;

namespace EnglishLearning.API.Services;

public sealed class PaymentOrderExpiryWorker(
    IServiceScopeFactory scopeFactory,
    ILogger<PaymentOrderExpiryWorker> logger) : BackgroundService
{
    private static readonly TimeSpan CleanupInterval = TimeSpan.FromSeconds(30);

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(CleanupInterval);
        do
        {
            try
            {
                await using var scope = scopeFactory.CreateAsyncScope();
                var repository = scope.ServiceProvider
                    .GetRequiredService<IPaymentOrderRepository>();
                var deletedCount = await repository.DeleteExpiredPendingOrdersAsync(
                    DateTime.UtcNow,
                    stoppingToken);

                if (deletedCount > 0)
                    logger.LogInformation(
                        "Deleted {DeletedCount} expired pending payment orders.",
                        deletedCount);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                return;
            }
            catch (Exception exception)
            {
                logger.LogError(exception, "Failed to delete expired pending payment orders.");
            }
        } while (await timer.WaitForNextTickAsync(stoppingToken));
    }
}
