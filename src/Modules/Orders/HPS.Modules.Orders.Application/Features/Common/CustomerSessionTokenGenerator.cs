using System.Security.Cryptography;

namespace HPS.Modules.Orders.Application.Features.Common;

internal static class CustomerSessionTokenGenerator
{
    private const int TokenByteLength = 32;

    public static string Generate()
    {
        var bytes = RandomNumberGenerator.GetBytes(TokenByteLength);
        return Convert.ToHexString(bytes).ToLowerInvariant();
    }
}
