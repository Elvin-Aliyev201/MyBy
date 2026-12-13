using System.Security.Cryptography;
using System.Text;

namespace HPS.Modules.Orders.Application.Features.Common;

public static class CustomerSessionTokenGenerator
{
    private const int TokenByteLength = 32;

    public static string Generate()
    {
        var bytes = RandomNumberGenerator.GetBytes(TokenByteLength);
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }

    public static string HashToken(string rawToken)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(rawToken);
        var bytes = Encoding.UTF8.GetBytes(rawToken.Trim());
        var hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}
