using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Commands.DeleteAttributeDefinition;

public sealed class DeleteAttributeDefinitionCommandValidator : AbstractValidator<DeleteAttributeDefinitionCommand>
{
    public DeleteAttributeDefinitionCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.AttributeDefinitionId)
            .NotEmpty();
    }
}
