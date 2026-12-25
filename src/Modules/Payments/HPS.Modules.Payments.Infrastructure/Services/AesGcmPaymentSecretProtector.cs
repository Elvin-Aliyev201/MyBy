using System.Security.Cryptography;
using System.Text;
using HPS.Modules.Payments.Application.Abstractions;
using Microsoft.Extensions.Configuration;

namespace HPS.Modules.Payments.Infrastructure.Services;

internal sealed class AesGcmPaymentSecretProtector : IPaymentSecretProtector
{
    private const string Prefix = "enc:v1:";
    private const string EncryptionKeySetting = "Payments:EncryptionKey";
    private const string FallbackKeySetting = "Jwt:Key";
    private const string DefaultKeyMaterial = "HPS.Payments.DefaultSecretProtectionKey.v1";
    private const int NonceSize = 12;
    private const int TagSize = 16;

    private readonly byte[] _key;

    public AesGcmPaymentSecretProtector(IConfiguration configuration)
    {
        var configured = configuration[EncryptionKeySetting] ?? configuration[FallbackKeySetting];
        _key = DeriveKey(configured);
    }

    public string? Protect(string? plaintext)
    {
        if (string.IsNullOrWhiteSpace(plaintext))
        {
            return null;
        }

        var trimmed = plaintext.Trim();
        if (trimmed.StartsWith(Prefix, StringComparison.Ordinal))
        {
            return trimmed;
        }

        var plaintextBytes = Encoding.UTF8.GetBytes(trimmed);
        var nonce = new byte[NonceSize];
        RandomNumberGenerator.Fill(nonce);

        var cipherBytes = new byte[plaintextBytes.Length];
        var tag = new byte[TagSize];

        using var aes = new AesGcm(_key, TagSize);
        aes.Encrypt(nonce, plaintextBytes, cipherBytes, tag);

        var payload = new byte[NonceSize + TagSize + cipherBytes.Length];
        Buffer.BlockCopy(nonce, 0, payload, 0, NonceSize);
        Buffer.BlockCopy(tag, 0, payload, NonceSize, TagSize);
        Buffer.BlockCopy(cipherBytes, 0, payload, NonceSize + TagSize, cipherBytes.Length);

        return string.Concat(Prefix, Convert.ToBase64String(payload));
    }

    public string? Unprotect(string? protectedValue)
    {
        if (string.IsNullOrWhiteSpace(protectedValue))
        {
            return null;
        }

        if (!protectedValue.StartsWith(Prefix, StringComparison.Ordinal))
        {
            return protectedValue;
        }

        var encoded = protectedValue[Prefix.Length..];
        var payload = Convert.FromBase64String(encoded);
        if (payload.Length < NonceSize + TagSize)
        {
            throw new CryptographicException("Protected payment secret payload is invalid.");
        }

        var nonce = payload.AsSpan(0, NonceSize);
        var tag = payload.AsSpan(NonceSize, TagSize);
        var cipherBytes = payload.AsSpan(NonceSize + TagSize);
        var plaintextBytes = new byte[cipherBytes.Length];

        using var aes = new AesGcm(_key, TagSize);
        aes.Decrypt(nonce, cipherBytes, tag, plaintextBytes);

        return Encoding.UTF8.GetString(plaintextBytes);
    }

    public string? Mask(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return null;
        }

        string? plain;
        try
        {
            plain = Unprotect(value);
        }
        catch (CryptographicException)
        {
            return "••••••••";
        }
        catch (FormatException)
        {
            return "••••••••";
        }

        if (string.IsNullOrEmpty(plain))
        {
            return null;
        }

        if (plain.Length <= 4)
        {
            return "••••";
        }

        return string.Concat("••••••••", plain[^4..]);
    }

    private static byte[] DeriveKey(string? configured)
    {
        if (!string.IsNullOrWhiteSpace(configured))
        {
            try
            {
                var decoded = Convert.FromBase64String(configured.Trim());
                if (decoded.Length == 32)
                {
                    return decoded;
                }
            }
            catch (FormatException)
            {
            }

            return SHA256.HashData(Encoding.UTF8.GetBytes(configured.Trim()));
        }

        return SHA256.HashData(Encoding.UTF8.GetBytes(DefaultKeyMaterial));
    }
}
