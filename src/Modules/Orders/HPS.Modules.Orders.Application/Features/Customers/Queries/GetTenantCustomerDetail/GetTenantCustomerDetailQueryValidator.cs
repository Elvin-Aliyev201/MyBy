using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Customers.Queries.GetTenantCustomerDetail;

public sealed class GetTenantCustomerDetailQueryValidator : AbstractValidator<GetTenantCustomerDetailQuery>
{
    public GetTenantCustomerDetailQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CustomerId)
            .NotEmpty();
    }
}
