using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.RegisterStoreCustomer;

public sealed class RegisterStoreCustomerCommandValidator : AbstractValidator<RegisterStoreCustomerCommand>
{
    public RegisterStoreCustomerCommandValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.FullName)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerNameMaxLength);

        RuleFor(x => x.Email)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerEmailMaxLength)
            .EmailAddress();

        RuleFor(x => x.Phone)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerPhoneMaxLength);

        RuleFor(x => x.Password)
            .NotEmpty()
            .MinimumLength(OrdersApplicationConstants.CustomerPasswordMinLength)
            .MaximumLength(OrdersApplicationConstants.CustomerPasswordMaxLength);

        RuleFor(x => x.DefaultAddress)
            .MaximumLength(OrdersApplicationConstants.ShippingAddressMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.DefaultAddress));
    }
}
