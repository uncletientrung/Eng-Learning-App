namespace EnglishLearning.API.Services;

public interface IVnpayPaymentGateway
{
    bool IsEnabled { get; }
    VnpayPaymentNotification VerifyNotification(IQueryCollection query);
}

public sealed record VnpayPaymentNotification(
    long OrderCode,
    long AmountInVnd,
    string ResponseCode,
    string TransactionStatus,
    string TransactionReference);

public sealed class VnpaySignatureException(string message) : Exception(message);
