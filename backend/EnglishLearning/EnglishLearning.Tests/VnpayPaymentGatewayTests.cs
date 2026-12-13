using System.Net;
using System.Security.Cryptography;
using System.Text;
using EnglishLearning.API.Services;
using EnglishLearning.DAL.Entities;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Primitives;
using Xunit;

namespace EnglishLearning.Tests;

public sealed class VnpayPaymentGatewayTests
{
    private const string HashSecret = "sandbox-test-secret";
    private const string TmnCode = "TEST1234";

    [Fact]
    public async Task CreateCheckoutAsync_BuildsSignedSandboxPaymentUrl()
    {
        var gateway = CreateGateway();

        var checkout = await gateway.CreateCheckoutAsync(
            new PaymentOrder
            {
                Id = 42,
                Amount = 299000,
                PlanName = "Goi hoc thu nghiem",
                CreatedAtUtc = DateTime.UtcNow
            },
            CancellationToken.None);

        Assert.NotNull(checkout);
        var uri = new Uri(checkout.CheckoutUrl);
        Assert.Equal("sandbox.vnpayment.vn", uri.Host);
        Assert.Equal("/paymentv2/vpcpay.html", uri.AbsolutePath);

        var parameters = QueryHelpers.ParseQuery(uri.Query);
        Assert.Equal("29900000", parameters["vnp_Amount"]);
        Assert.Equal("42", parameters["vnp_TxnRef"]);
        Assert.Equal(TmnCode, parameters["vnp_TmnCode"]);
        Assert.Equal("127.0.0.1", parameters["vnp_IpAddr"]);

        var signedData = string.Join(
            "&",
            parameters
                .Where(parameter => parameter.Key != "vnp_SecureHash")
                .OrderBy(parameter => parameter.Key, StringComparer.Ordinal)
                .Select(parameter =>
                    $"{WebUtility.UrlEncode(parameter.Key)}={WebUtility.UrlEncode(parameter.Value.ToString())}"));
        Assert.Equal(
            Sign(signedData),
            parameters["vnp_SecureHash"].ToString());
    }

    [Fact]
    public void VerifyNotification_RejectsTamperedAmount()
    {
        var gateway = CreateGateway();
        var parameters = new Dictionary<string, StringValues>
        {
            ["vnp_Amount"] = "29900000",
            ["vnp_ResponseCode"] = "00",
            ["vnp_TmnCode"] = TmnCode,
            ["vnp_TransactionNo"] = "123456",
            ["vnp_TransactionStatus"] = "00",
            ["vnp_TxnRef"] = "42"
        };
        parameters["vnp_SecureHash"] = Sign(ToHashData(parameters));
        parameters["vnp_Amount"] = "100";

        Assert.Throws<VnpaySignatureException>(
            () => gateway.VerifyNotification(new QueryCollection(parameters)));
    }

    [Fact]
    public void VerifyNotification_ConvertsMinorUnitsToVnd()
    {
        var gateway = CreateGateway();
        var parameters = new Dictionary<string, StringValues>
        {
            ["vnp_Amount"] = "29900000",
            ["vnp_ResponseCode"] = "00",
            ["vnp_TmnCode"] = TmnCode,
            ["vnp_TransactionNo"] = "123456",
            ["vnp_TransactionStatus"] = "00",
            ["vnp_TxnRef"] = "42"
        };
        parameters["vnp_SecureHash"] = Sign(ToHashData(parameters));

        var notification = gateway.VerifyNotification(new QueryCollection(parameters));

        Assert.Equal(42, notification.OrderCode);
        Assert.Equal(299000, notification.AmountInVnd);
        Assert.Equal("123456", notification.TransactionReference);
    }

    private static VnpayPaymentGateway CreateGateway()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Payments:Provider"] = PaymentOrder.VnpayProvider,
                ["Vnpay:TmnCode"] = TmnCode,
                ["Vnpay:HashSecret"] = HashSecret,
                ["Vnpay:ReturnUrl"] = "http://localhost:5173/premium?provider=vnpay",
                ["Vnpay:IpnUrl"] = "https://example.test/api/payments/vnpay/ipn"
            })
            .Build();
        var context = new DefaultHttpContext();
        context.Connection.RemoteIpAddress = IPAddress.IPv6Loopback;

        return new VnpayPaymentGateway(
            configuration,
            new HttpContextAccessor { HttpContext = context });
    }

    private static string ToHashData(
        IEnumerable<KeyValuePair<string, StringValues>> parameters) =>
        string.Join(
            "&",
            parameters
                .Where(parameter => parameter.Key != "vnp_SecureHash")
                .OrderBy(parameter => parameter.Key, StringComparer.Ordinal)
                .Select(parameter =>
                    $"{WebUtility.UrlEncode(parameter.Key)}={WebUtility.UrlEncode(parameter.Value.ToString())}"));

    private static string Sign(string data)
    {
        using var hmac = new HMACSHA512(Encoding.UTF8.GetBytes(HashSecret));
        return Convert.ToHexString(hmac.ComputeHash(Encoding.UTF8.GetBytes(data)))
            .ToLowerInvariant();
    }
}
