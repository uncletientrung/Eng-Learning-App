using System.Security.Cryptography;
using System.Text;

namespace EnglishLearning.API.Services;

/// <summary>
/// Thanh toán QR giả lập để thử luồng mua gói. Chỉ bật được ở môi trường Development
/// vì người mua tự xác nhận đơn của mình mà không có tiền thật.
/// </summary>
public sealed class PaymentSimulator
{
    // Sinh lại mỗi lần chạy: link QR cũ hết hiệu lực khi khởi động lại backend.
    private readonly byte[] _key = RandomNumberGenerator.GetBytes(32);
    private readonly string? _publicBaseUrl;

    public PaymentSimulator(IConfiguration configuration, IHostEnvironment environment)
    {
        IsEnabled = environment.IsDevelopment() &&
            string.Equals(configuration["Payments:Simulator:Enabled"], "true", StringComparison.OrdinalIgnoreCase);
        _publicBaseUrl = configuration["Payments:Simulator:PublicBaseUrl"]?.TrimEnd('/');
    }

    public bool IsEnabled { get; }

    public string BuildScanUrl(string requestBaseUrl, int orderId, int userId)
    {
        var baseUrl = string.IsNullOrWhiteSpace(_publicBaseUrl) ? requestBaseUrl : _publicBaseUrl;
        return $"{baseUrl}/api/payments/simulator/orders/{orderId}/scan?user={userId}&token={CreateToken(orderId, userId)}";
    }

    public bool IsValidToken(string? token, int orderId, int userId) =>
        token is not null &&
        CryptographicOperations.FixedTimeEquals(
            Encoding.ASCII.GetBytes(CreateToken(orderId, userId)),
            Encoding.ASCII.GetBytes(token));

    private string CreateToken(int orderId, int userId) =>
        Convert.ToHexString(HMACSHA256.HashData(_key, Encoding.ASCII.GetBytes($"{orderId}:{userId}")));
}
