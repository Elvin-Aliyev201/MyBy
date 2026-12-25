namespace HPS.Modules.Payments.Application.Abstractions;

public interface IPaymentSecretProtector
{
    string? Protect(string? plaintext);
    string? Unprotect(string? protectedValue);
    string? Mask(string? value);
}
