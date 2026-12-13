using System.Globalization;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Text;
using EnglishLearning.BLL.Interfaces;
using EnglishLearning.DAL.Entities;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Primitives;

namespace EnglishLearning.API.Services;

public sealed class VnpayPaymentGateway : IPaymentCheckoutProvider, IVnpayPaymentGateway
{
    private const string SandboxPaymentUrl = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
    private const decimal MaximumAmountVnd = 9_999_999_999m;

    private readonly string? _tmnCode;
    private readonly string? _hashSecret;
    private readonly string? _returnUrl;
    private readonly IHttpContextAccessor _httpContextAccessor;

    public VnpayPaymentGateway(
        IConfiguration configuration,
        IHttpContextAccessor httpContextAccessor)
    {
        _httpContextAccessor = httpContextAccessor;
        var provider = configuration["Payments:Provider"]?.Trim().ToUpperInvariant();
        if (string.IsNullOrEmpty(provider))
            provider = PaymentOrder.ManualProvider;
        if (provider is not (PaymentOrder.ManualProvider or PaymentOrder.VnpayProvider))
        {
            throw new InvalidOperationException(
                "Payments:Provider phải là MANUAL hoặc VNPAY.");
        }

        ProviderName = provider;
        if (provider == PaymentOrder.ManualProvider)
            return;

        _tmnCode = Required(configuration, "Vnpay:TmnCode");
        _hashSecret = Required(configuration, "Vnpay:HashSecret");
        _returnUrl = RequiredAbsoluteUrl(configuration, "Vnpay:ReturnUrl");
        _ = RequiredAbsoluteUrl(configuration, "Vnpay:IpnUrl", requirePublicHttps: true);
    }

    public string ProviderName { get; }
    public bool IsEnabled => _hashSecret is not null;

    public Task<PaymentCheckoutDetails?> CreateCheckoutAsync(
        PaymentOrder order,
        CancellationToken cancellationToken)
    {
        cancellationToken.ThrowIfCancellationRequested();
        if (!IsEnabled)
            return Task.FromResult<PaymentCheckoutDetails?>(null);

        if (order.Id <= 0 ||
            order.Amount <= 0 ||
            decimal.Truncate(order.Amount) != order.Amount ||
            order.Amount > MaximumAmountVnd)
        {
            throw new InvalidOperationException(
                "Số tiền hoặc mã đơn không hợp lệ để tạo thanh toán VNPay.");
        }

        var clientIp = GetClientIpAddress();
        var nowVn = DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(7));
        var expiresAtUtc = DateTime.SpecifyKind(order.CreatedAtUtc, DateTimeKind.Utc)
            .AddMinutes(PaymentOrder.PaymentWindowMinutes);
        var expiresAtVn = new DateTimeOffset(expiresAtUtc).ToOffset(TimeSpan.FromHours(7));

        var parameters = new SortedDictionary<string, string>(StringComparer.Ordinal)
        {
            ["vnp_Amount"] = (decimal.ToInt64(order.Amount) * 100)
                .ToString(CultureInfo.InvariantCulture),
            ["vnp_Command"] = "pay",
            ["vnp_CreateDate"] = nowVn.ToString("yyyyMMddHHmmss", CultureInfo.InvariantCulture),
            ["vnp_CurrCode"] = "VND",
            ["vnp_ExpireDate"] = expiresAtVn.ToString("yyyyMMddHHmmss", CultureInfo.InvariantCulture),
            ["vnp_IpAddr"] = clientIp,
            ["vnp_Locale"] = "vn",
            ["vnp_OrderInfo"] = $"Thanh toan goi hoc {order.Id}",
            ["vnp_OrderType"] = "other",
            ["vnp_ReturnUrl"] = _returnUrl!,
            ["vnp_TmnCode"] = _tmnCode!,
            ["vnp_TxnRef"] = order.Id.ToString(CultureInfo.InvariantCulture),
            ["vnp_Version"] = "2.1.0"
        };

        var hashData = EncodeParameters(parameters);
        var signature = ComputeSignature(hashData, _hashSecret!);
        var checkoutUrl = $"{SandboxPaymentUrl}?{hashData}&vnp_SecureHash={signature}";
        return Task.FromResult<PaymentCheckoutDetails?>(new PaymentCheckoutDetails(checkoutUrl));
    }

    public VnpayPaymentNotification VerifyNotification(IQueryCollection query)
    {
        if (!IsEnabled)
            throw new InvalidOperationException("VNPay chưa được bật.");

        var signedHash = GetSingleValue(query, "vnp_SecureHash");
        var signedData = new SortedDictionary<string, string>(StringComparer.Ordinal);
        foreach (var parameter in query)
        {
            if (!parameter.Key.StartsWith("vnp_", StringComparison.Ordinal) ||
                parameter.Key is "vnp_SecureHash" or "vnp_SecureHashType")
                continue;
            if (parameter.Value.Count != 1)
                throw new FormatException($"Tham số {parameter.Key} không hợp lệ.");

            var value = parameter.Value[0];
            if (!string.IsNullOrEmpty(value))
                signedData.Add(parameter.Key, value);
        }

        var expectedHash = ComputeSignature(EncodeParameters(signedData), _hashSecret!);
        if (!TryDecodeHash(signedHash, out var actualBytes) ||
            !CryptographicOperations.FixedTimeEquals(
                Convert.FromHexString(expectedHash),
                actualBytes))
        {
            throw new VnpaySignatureException("Chữ ký VNPay không hợp lệ.");
        }

        if (!string.Equals(
            GetSingleValue(query, "vnp_TmnCode"),
            _tmnCode,
            StringComparison.Ordinal))
        {
            throw new VnpaySignatureException("Mã merchant VNPay không khớp.");
        }

        var orderCode = ParsePositiveLong(GetSingleValue(query, "vnp_TxnRef"), "vnp_TxnRef");
        var amountInMinorUnits = ParsePositiveLong(GetSingleValue(query, "vnp_Amount"), "vnp_Amount");
        if (amountInMinorUnits % 100 != 0)
            throw new FormatException("Số tiền VNPay không hợp lệ.");

        return new VnpayPaymentNotification(
            orderCode,
            amountInMinorUnits / 100,
            GetSingleValue(query, "vnp_ResponseCode"),
            GetSingleValue(query, "vnp_TransactionStatus"),
            GetSingleValue(query, "vnp_TransactionNo"));
    }

    private string GetClientIpAddress()
    {
        var ipAddress = _httpContextAccessor.HttpContext?.Connection.RemoteIpAddress;
        if (ipAddress is null)
            throw new InvalidOperationException("Không thể xác định địa chỉ IP của người thanh toán.");

        if (IPAddress.IsLoopback(ipAddress))
            return IPAddress.Loopback.ToString();
        if (ipAddress.IsIPv4MappedToIPv6)
            return ipAddress.MapToIPv4().ToString();
        if (ipAddress.AddressFamily is not (AddressFamily.InterNetwork or AddressFamily.InterNetworkV6))
            throw new InvalidOperationException("Địa chỉ IP của người thanh toán không hợp lệ.");

        return ipAddress.ToString();
    }

    private static string EncodeParameters(IEnumerable<KeyValuePair<string, string>> parameters) =>
        string.Join(
            "&",
            parameters.Select(parameter =>
                $"{WebUtility.UrlEncode(parameter.Key)}={WebUtility.UrlEncode(parameter.Value)}"));

    private static string ComputeSignature(string data, string secret)
    {
        var hash = HMACSHA512.HashData(
            Encoding.UTF8.GetBytes(secret),
            Encoding.UTF8.GetBytes(data));
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    private static bool TryDecodeHash(string hash, out byte[] bytes)
    {
        try
        {
            bytes = Convert.FromHexString(hash);
            return true;
        }
        catch (FormatException)
        {
            bytes = [];
            return false;
        }
    }

    private static string GetSingleValue(IQueryCollection query, string key)
    {
        if (!query.TryGetValue(key, out StringValues values) ||
            values.Count != 1 ||
            string.IsNullOrWhiteSpace(values[0]))
        {
            throw new FormatException($"Thiếu hoặc sai tham số {key}.");
        }

        return values[0]!;
    }

    private static long ParsePositiveLong(string value, string parameterName)
    {
        if (!long.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var parsed) ||
            parsed <= 0)
        {
            throw new FormatException($"Tham số {parameterName} không hợp lệ.");
        }

        return parsed;
    }

    private static string Required(IConfiguration configuration, string key) =>
        !string.IsNullOrWhiteSpace(configuration[key])
            ? configuration[key]!
            : throw new InvalidOperationException(
                $"Thiếu cấu hình {key}. Hãy đặt bằng User Secrets hoặc biến môi trường.");

    private static string RequiredAbsoluteUrl(
        IConfiguration configuration,
        string key,
        bool requirePublicHttps = false)
    {
        var value = Required(configuration, key);
        if (!Uri.TryCreate(value, UriKind.Absolute, out var uri) ||
            (uri.Scheme != Uri.UriSchemeHttps && uri.Scheme != Uri.UriSchemeHttp) ||
            (requirePublicHttps &&
             (uri.Scheme != Uri.UriSchemeHttps ||
              string.Equals(uri.Host, "localhost", StringComparison.OrdinalIgnoreCase) ||
              IPAddress.TryParse(uri.Host, out var ipAddress) && IPAddress.IsLoopback(ipAddress))))
        {
            throw new InvalidOperationException(
                $"{key} phải là URL tuyệt đối{(requirePublicHttps ? " HTTPS công khai" : "")}.");
        }

        return uri.ToString();
    }
}
