using EnglishLearning.DAL.Entities;

namespace EnglishLearning.BLL.Interfaces;

public interface IPaymentCheckoutProvider
{
    string ProviderName { get; }

    Task<PaymentCheckoutDetails?> CreateCheckoutAsync(
        PaymentOrder order,
        CancellationToken cancellationToken);
}

public sealed record PaymentCheckoutDetails(string CheckoutUrl);
