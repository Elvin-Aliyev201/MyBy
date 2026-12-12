using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Attributes.Common;
using HPS.Modules.Catalog.Application.Features.Common;
using HPS.Modules.Catalog.Domain.Enums;

namespace HPS.Modules.Catalog.Application.Features.Attributes.Commands.CreateAttributeDefinition;

public sealed class CreateAttributeDefinitionCommandValidator : AbstractValidator<CreateAttributeDefinitionCommand>
{
    public CreateAttributeDefinitionCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.Key)
            .NotEmpty()
            .Matches(CatalogApplicationConstants.AttributeKeyPattern)
            .WithMessage("Key must start with a lowercase letter and contain 2 to 49 lowercase alphanumeric or underscore characters.");

        RuleFor(x => x.DisplayName)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.DisplayNameMaxLength);

        RuleFor(x => x.DataType)
            .IsInEnum();

        RuleFor(x => x.Unit)
            .MaximumLength(CatalogApplicationConstants.UnitMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.Unit));

        RuleFor(x => x.CategoryScope)
            .Must(AttributeDefinitionHelper.HasValidCategoryScope)
            .WithMessage("CategoryScope entries cannot be empty.");

        When(x => x.DataType is CatalogAttributeDataType.Select or CatalogAttributeDataType.MultiSelect, () =>
        {
            RuleFor(x => x.Options)
                .NotNull()
                .Must(AttributeDefinitionHelper.HasValidAndUniqueOptions)
                .WithMessage("Select and MultiSelect attributes require at least 2 options with unique non-empty values and labels.");
        });

        When(x => x.DataType == CatalogAttributeDataType.Range, () =>
        {
            RuleFor(x => x.RangeBounds)
                .NotNull()
                .WithMessage("RangeBounds are required for Range attributes.");

            RuleFor(x => x.RangeBounds!.Min)
                .LessThan(x => x.RangeBounds!.Max)
                .When(x => x.RangeBounds is not null)
                .WithMessage("RangeBounds Min must be less than Max.");

            RuleFor(x => x.RangeBounds!.Step)
                .GreaterThan(0)
                .When(x => x.RangeBounds is not null)
                .WithMessage("RangeBounds Step must be greater than 0.");
        });
    }
}
