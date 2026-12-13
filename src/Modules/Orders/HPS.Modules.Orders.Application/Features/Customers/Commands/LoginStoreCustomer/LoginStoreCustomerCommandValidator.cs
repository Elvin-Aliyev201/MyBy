using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.LoginStoreCustomer;

public sealed class LoginStoreCustomerCommandValidator : AbstractValidator<LoginStoreCustomerCommand>
{
    public LoginStoreCustomerCommandValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.Email)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerEmailMaxLength)
            .EmailAddress();

        RuleFor(x => x.Password)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerPasswordMaxLength);
    }
}
