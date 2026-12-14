using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.UpdateTenant;

public sealed class UpdateTenantCommandValidator : AbstractValidator<UpdateTenantCommand>
{
    private const int BrandingUrlMaxLength = 512;
    private const string RelativeUploadsPrefix = "/uploads/";

    public UpdateTenantCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();

        RuleFor(x => x.Name)
            .NotEmpty()
            .MinimumLength(ConfigurationApplicationConstants.NameMinLength)
            .MaximumLength(ConfigurationApplicationConstants.NameMaxLength);

        RuleFor(x => x.LogoUrl)
            .MaximumLength(BrandingUrlMaxLength)
            .When(x => x.LogoUrl is not null);

        RuleFor(x => x.LogoUrl)
            .Must(BeSafeMediaUrl)
            .WithMessage("Logo URL must be a valid http/https URL or a relative /uploads/ path.")
            .When(x => !string.IsNullOrWhiteSpace(x.LogoUrl));

        RuleFor(x => x.FaviconUrl)
            .MaximumLength(BrandingUrlMaxLength)
            .When(x => x.FaviconUrl is not null);

        RuleFor(x => x.FaviconUrl)
            .Must(BeSafeMediaUrl)
            .WithMessage("Favicon URL must be a valid http/https URL or a relative /uploads/ path.")
            .When(x => !string.IsNullOrWhiteSpace(x.FaviconUrl));
    }

    private static bool BeSafeMediaUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url))
        {
            return true;
        }

        var trimmed = url.Trim();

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
