using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetTenantOrderById;

public sealed class GetTenantOrderByIdQueryValidator : AbstractValidator<GetTenantOrderByIdQuery>
{
    public GetTenantOrderByIdQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.OrderId)
            .NotEmpty();
    }
}
