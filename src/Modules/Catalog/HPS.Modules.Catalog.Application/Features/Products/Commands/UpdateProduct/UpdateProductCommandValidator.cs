using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.UpdateProduct;

public sealed class UpdateProductCommandValidator : AbstractValidator<UpdateProductCommand>
{
    public UpdateProductCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.ProductId)
            .NotEmpty();

        RuleFor(x => x.CategoryId)
            .NotEmpty();

        RuleFor(x => x.Sku)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SkuMaxLength);

        RuleFor(x => x.Title)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.TitleMaxLength);

        RuleFor(x => x.Slug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength)
            .Matches(CatalogApplicationConstants.SlugPattern)
            .WithMessage("Slug must contain only lowercase alphanumeric characters and single hyphens.");

        RuleFor(x => x.Price)
            .GreaterThanOrEqualTo(0)
            .PrecisionScale(18, 2, false);

        RuleFor(x => x.CompareAtPrice)
            .GreaterThanOrEqualTo(0)
            .PrecisionScale(18, 2, false)
            .When(x => x.CompareAtPrice.HasValue);

        RuleFor(x => x.StockQuantity)
            .GreaterThanOrEqualTo(0);

        RuleFor(x => x.Currency)
            .NotEmpty()
            .Matches(CatalogApplicationConstants.CurrencyPattern)
            .WithMessage("Currency must be a 3-letter uppercase ISO code.");

        RuleFor(x => x.Attributes)
            .NotNull();
    }
}
