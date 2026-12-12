using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.CreateTenant;

public sealed class CreateTenantCommandValidator : AbstractValidator<CreateTenantCommand>
{
    public CreateTenantCommandValidator()
    {
        RuleFor(x => x.Slug)
            .NotEmpty()
            .MinimumLength(ConfigurationApplicationConstants.SlugMinLength)
            .MaximumLength(ConfigurationApplicationConstants.SlugMaxLength)
            .Matches(ConfigurationApplicationConstants.SlugPattern)
            .WithMessage("Slug must contain only lowercase alphanumeric characters and single hyphens.");

        RuleFor(x => x.Name)
            .NotEmpty()
            .MinimumLength(ConfigurationApplicationConstants.NameMinLength)
            .MaximumLength(ConfigurationApplicationConstants.NameMaxLength);
    }
}
