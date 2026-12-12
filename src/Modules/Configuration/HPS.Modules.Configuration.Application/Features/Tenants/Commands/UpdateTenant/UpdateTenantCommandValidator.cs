using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;
using HPS.Modules.Configuration.Application.Features.Common;

namespace HPS.Modules.Configuration.Application.Features.Tenants.Commands.UpdateTenant;

public sealed class UpdateTenantCommandValidator : AbstractValidator<UpdateTenantCommand>
{
    public UpdateTenantCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();

        RuleFor(x => x.Name)
            .NotEmpty()
            .MinimumLength(ConfigurationApplicationConstants.NameMinLength)
            .MaximumLength(ConfigurationApplicationConstants.NameMaxLength);
    }
}
