using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.ProductVariants.Commands.UpdateProductVariant;

public sealed class UpdateProductVariantCommandValidator : AbstractValidator<UpdateProductVariantCommand>
{
    public UpdateProductVariantCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.ProductId)
            .NotEmpty();

        RuleFor(x => x.VariantId)
            .NotEmpty();

        RuleFor(x => x.Sku)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SkuMaxLength);

        RuleFor(x => x.Name)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.VariantNameMaxLength);

        RuleFor(x => x.Price)
            .GreaterThanOrEqualTo(0)
            .PrecisionScale(18, 2, false);

        RuleFor(x => x.CompareAtPrice)
            .GreaterThanOrEqualTo(0)
            .PrecisionScale(18, 2, false)
            .When(x => x.CompareAtPrice.HasValue);

        RuleFor(x => x.StockQuantity)
            .GreaterThanOrEqualTo(0);

        RuleFor(x => x.SwatchHex)
            .MaximumLength(CatalogApplicationConstants.SwatchHexMaxLength)
            .Matches(CatalogApplicationConstants.SwatchHexPattern)
            .When(x => !string.IsNullOrWhiteSpace(x.SwatchHex));

        RuleFor(x => x.ImageUrl)
            .MaximumLength(CatalogApplicationConstants.VariantImageUrlMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.ImageUrl));

        RuleFor(x => x.CostPrice)
            .GreaterThanOrEqualTo(0)
            .PrecisionScale(18, 2, false)
            .When(x => x.CostPrice.HasValue);
    }
}
