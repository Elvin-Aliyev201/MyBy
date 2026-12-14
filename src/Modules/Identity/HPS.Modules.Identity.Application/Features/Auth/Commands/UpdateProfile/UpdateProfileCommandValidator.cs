using FluentValidation;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.UpdateProfile;

public sealed class UpdateProfileCommandValidator : AbstractValidator<UpdateProfileCommand>
{
    private const int AvatarUrlMaxLength = 512;
    private const string RelativeUploadsPrefix = "/uploads/";

    public UpdateProfileCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();

        RuleFor(x => x.FullName)
            .NotEmpty()
            .MaximumLength(AuthValidationRules.FullNameMaxLength);

        RuleFor(x => x.AvatarUrl)
            .MaximumLength(AvatarUrlMaxLength)
            .When(x => x.AvatarUrl is not null);

        RuleFor(x => x.AvatarUrl)
            .Must(BeSafeAvatarUrl)
            .WithMessage("Avatar URL must be a valid http/https URL or a relative /uploads/ path.")
            .When(x => !string.IsNullOrWhiteSpace(x.AvatarUrl));
    }

    private static bool BeSafeAvatarUrl(string? avatarUrl)
    {
        if (string.IsNullOrWhiteSpace(avatarUrl))
        {
            return true;
        }

        var trimmed = avatarUrl.Trim();

        if (trimmed.Contains('<') ||
            trimmed.Contains('>') ||
            trimmed.Contains("javascript:", StringComparison.OrdinalIgnoreCase))
        {
            return false;
        }

        if (trimmed.StartsWith(RelativeUploadsPrefix, StringComparison.OrdinalIgnoreCase))
        {
            return trimmed.Length > RelativeUploadsPrefix.Length &&
                   !HasDoubleSlash(trimmed) &&
                   !trimmed.Contains('\\') &&
                   !trimmed.Contains("..", StringComparison.Ordinal);
        }

        return Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) &&
               (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
    }

    private static bool HasDoubleSlash(string value)
    {
        for (var i = 0; i < value.Length - 1; i++)
        {
            if (value[i] == '/' && value[i + 1] == '/')
            {
                return true;
            }
        }

        return false;
    }
}
