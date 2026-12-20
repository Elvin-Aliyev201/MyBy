using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Cart.Queries.GetAbandonedCarts;

public sealed class GetAbandonedCartsQueryValidator : AbstractValidator<GetAbandonedCartsQuery>
{
    public GetAbandonedCartsQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.Page)
            .InclusiveBetween(1, OrdersApplicationConstants.MaxPage);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, OrdersApplicationConstants.MaxPageSize);
    }
}
