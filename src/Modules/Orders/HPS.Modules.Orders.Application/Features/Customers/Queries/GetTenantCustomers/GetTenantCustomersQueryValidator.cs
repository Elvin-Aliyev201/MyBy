using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Customers.Queries.GetTenantCustomers;

public sealed class GetTenantCustomersQueryValidator : AbstractValidator<GetTenantCustomersQuery>
{
    public GetTenantCustomersQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();
    }
}
