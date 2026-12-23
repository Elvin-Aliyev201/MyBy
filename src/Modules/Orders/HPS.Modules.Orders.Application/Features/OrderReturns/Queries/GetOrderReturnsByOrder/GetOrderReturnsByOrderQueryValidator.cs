using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Queries.GetOrderReturnsByOrder;

public sealed class GetOrderReturnsByOrderQueryValidator : AbstractValidator<GetOrderReturnsByOrderQuery>
{
    public GetOrderReturnsByOrderQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.OrderId)
            .NotEmpty();
    }
}
