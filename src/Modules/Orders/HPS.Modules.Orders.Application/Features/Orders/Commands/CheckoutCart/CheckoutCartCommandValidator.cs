using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Orders.Commands.CheckoutCart;

public sealed class CheckoutCartCommandValidator : AbstractValidator<CheckoutCartCommand>
{
    public CheckoutCartCommandValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.StoreSlugMaxLength);

        RuleFor(x => x.SessionToken)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.SessionTokenMaxLength);

        RuleFor(x => x.CustomerName)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerNameMaxLength);

        RuleFor(x => x.CustomerPhone)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.CustomerPhoneMaxLength);

        RuleFor(x => x.CustomerEmail)
            .MaximumLength(OrdersApplicationConstants.CustomerEmailMaxLength)
            .EmailAddress()
            .When(x => !string.IsNullOrWhiteSpace(x.CustomerEmail));

        RuleFor(x => x.ShippingAddress)
            .NotEmpty()
            .MaximumLength(OrdersApplicationConstants.ShippingAddressMaxLength);

        RuleFor(x => x.Notes)
            .MaximumLength(OrdersApplicationConstants.NotesMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.Notes));

        RuleFor(x => x.PaymentMethod)
            .IsInEnum();

        RuleFor(x => x.CouponCode)
            .MaximumLength(OrdersApplicationConstants.CouponCodeMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.CouponCode));

        RuleFor(x => x.ShippingMethodId)
            .MaximumLength(OrdersApplicationConstants.ShippingMethodIdMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.ShippingMethodId));

        RuleFor(x => x.CustomerSessionToken)
            .MaximumLength(OrdersApplicationConstants.SessionTokenMaxLength)
            .When(x => !string.IsNullOrWhiteSpace(x.CustomerSessionToken));
    }
}
