using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Products.Queries.GetProducts;

public sealed class GetProductsQueryValidator : AbstractValidator<GetProductsQuery>
{
    public GetProductsQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.Search)
            .MaximumLength(CatalogApplicationConstants.MaxSearchTermLength)
            .When(x => x.Search is not null);

        RuleFor(x => x.Page)
            .InclusiveBetween(1, CatalogApplicationConstants.MaxPage);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, CatalogApplicationConstants.MaxPageSize);
    }
}
