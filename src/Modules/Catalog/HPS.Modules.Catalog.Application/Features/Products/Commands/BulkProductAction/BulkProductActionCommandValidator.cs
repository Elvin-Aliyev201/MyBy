using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Products.Common;

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.BulkProductAction;

public sealed class BulkProductActionCommandValidator : AbstractValidator<BulkProductActionCommand>
{
    public BulkProductActionCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.ProductIds)
            .NotNull()
            .NotEmpty()
            .Must(ids => ids.Count <= ProductBulkActions.MaxBulkProductIds)
            .WithMessage($"A maximum of {ProductBulkActions.MaxBulkProductIds} product IDs can be processed in a single bulk action.");

        RuleForEach(x => x.ProductIds)
            .NotEmpty();

        RuleFor(x => x.Action)
            .NotEmpty()
            .Must(ProductBulkActions.IsSupported)
            .WithMessage("Action must be one of: SetStatus, AdjustPricePercent, SetCategory, SetStock, AdjustStockDelta.");

        RuleFor(x => x.Status)
            .NotNull()
            .IsInEnum()
            .When(x => string.Equals(x.Action?.Trim(), ProductBulkActions.SetStatus, StringComparison.OrdinalIgnoreCase));

        RuleFor(x => x.Percent)
            .NotNull()
            .InclusiveBetween(ProductBulkActions.MinPricePercentAdjustment, ProductBulkActions.MaxPricePercentAdjustment)
            .When(x => string.Equals(x.Action?.Trim(), ProductBulkActions.AdjustPricePercent, StringComparison.OrdinalIgnoreCase));

        RuleFor(x => x.CategoryId)
            .NotNull()
            .Must(id => id != Guid.Empty)
            .WithMessage("CategoryId must not be empty.")
            .When(x => string.Equals(x.Action?.Trim(), ProductBulkActions.SetCategory, StringComparison.OrdinalIgnoreCase));

        RuleFor(x => x.StockQuantity)
            .NotNull()
            .GreaterThanOrEqualTo(0)
            .When(x => string.Equals(x.Action?.Trim(), ProductBulkActions.SetStock, StringComparison.OrdinalIgnoreCase));

        RuleFor(x => x.StockDelta)
            .NotNull()
            .When(x => string.Equals(x.Action?.Trim(), ProductBulkActions.AdjustStockDelta, StringComparison.OrdinalIgnoreCase));
    }
}
