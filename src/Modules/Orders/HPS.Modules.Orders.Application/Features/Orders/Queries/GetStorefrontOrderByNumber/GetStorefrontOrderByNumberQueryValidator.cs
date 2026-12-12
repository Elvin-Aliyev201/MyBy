using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Orders.Queries.GetStorefrontOrderByNumber;

public sealed class GetStorefrontOrderByNumberQueryValidator : AbstractValidator<GetStorefrontOrderByNumberQuery>
{
    public GetStorefrontOrderByNumberQueryValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.OrderNumber)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.OrderNumberMaxLength);

        RuleFor(x => x.CustomerPhone)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerPhoneMaxLength);
    }
}
