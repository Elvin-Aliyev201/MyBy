using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetOrderInvoicePdf;

public sealed class GetOrderInvoicePdfQueryValidator : AbstractValidator<GetOrderInvoicePdfQuery>
{
    public GetOrderInvoicePdfQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.OrderId)
            .NotEmpty();
    }
}
