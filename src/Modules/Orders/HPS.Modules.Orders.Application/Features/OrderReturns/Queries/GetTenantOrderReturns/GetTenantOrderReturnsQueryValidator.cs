using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Queries.GetTenantOrderReturns;

public sealed class GetTenantOrderReturnsQueryValidator : AbstractValidator<GetTenantOrderReturnsQuery>
{
    public GetTenantOrderReturnsQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.Status)
            .IsInEnum()
            .When(x => x.Status.HasValue);
    }
}
