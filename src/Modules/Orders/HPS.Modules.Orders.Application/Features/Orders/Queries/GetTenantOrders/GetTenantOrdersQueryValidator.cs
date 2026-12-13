using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetTenantOrders;

public sealed class GetTenantOrdersQueryValidator : AbstractValidator<GetTenantOrdersQuery>
{
    public GetTenantOrdersQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.Status)
            .IsInEnum()
            .When(x => x.Status.HasValue);

        RuleFor(x => x.Page)
            .InclusiveBetween(1, OrdersApplicationConstants.MaxPage);

        RuleFor(x => x.PageSize)
            .InclusiveBetween(1, OrdersApplicationConstants.MaxPageSize);
    }
}
