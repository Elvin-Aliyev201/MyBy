using FluentValidation;

namespace HPS.Modules.Identity.Application.Features.Auth.Common;

internal static class AuthValidationRules
{
    public const int EmailMaxLength = 256;
    public const int FullNameMaxLength = 150;
    public const int PasswordMinLength = 8;
    public const int PasswordMaxLength = 128;
    public const int IpAddressMaxLength = 64;

    public static IRuleBuilderOptions<T, string> ApplyEmailRules<T>(
        this IRuleBuilder<T, string> ruleBuilder)
    {
        return ruleBuilder
            .NotEmpty()
            .MaximumLength(EmailMaxLength)
            .EmailAddress();
    }

    public static IRuleBuilderOptions<T, string> ApplyStrongPasswordRules<T>(
        this IRuleBuilder<T, string> ruleBuilder)
    {
        return ruleBuilder
            .NotEmpty()
            .MinimumLength(PasswordMinLength)
            .MaximumLength(PasswordMaxLength)
            .Matches("[A-Z]").WithMessage("Password must contain at least one uppercase letter.")
            .Matches("[a-z]").WithMessage("Password must contain at least one lowercase letter.")
            .Matches("[0-9]").WithMessage("Password must contain at least one digit.");
    }

    public static IRuleBuilderOptions<T, string?> ApplyOptionalIpAddressRules<T>(
        this IRuleBuilder<T, string?> ruleBuilder)
    {
        return ruleBuilder.MaximumLength(IpAddressMaxLength);
    }
}
