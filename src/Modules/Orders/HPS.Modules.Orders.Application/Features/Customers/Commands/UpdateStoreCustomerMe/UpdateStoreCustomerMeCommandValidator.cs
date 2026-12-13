using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.UpdateStoreCustomerMe;

public sealed class UpdateStoreCustomerMeCommandValidator : AbstractValidator<UpdateStoreCustomerMeCommand>
{
    public UpdateStoreCustomerMeCommandValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.SessionToken)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.SessionTokenMaxLength);

        RuleFor(x => x.FullName)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerNameMaxLength);

        RuleFor(x => x.Phone)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerPhoneMaxLength);

        RuleFor(x => x.DefaultAddress)
            .MaximumLength(OrdersApplicationConstants.ShippingAddressMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.DefaultAddress));
    }
}
