using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.LogoutStoreCustomer;

public sealed class LogoutStoreCustomerCommandValidator : AbstractValidator<LogoutStoreCustomerCommand>
{
    public LogoutStoreCustomerCommandValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.SessionToken)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.SessionTokenMaxLength);
    }
}
