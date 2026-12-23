using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Entities;

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Commands.CreateOrderReturn;

public sealed class CreateOrderReturnCommandValidator : AbstractValidator<CreateOrderReturnCommand>
{
    public CreateOrderReturnCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.OrderId)
            .NotEmpty();

        RuleFor(x => x.Reason)
            .NotEmpty()
            .MaximumLength(OrderReturn.ReasonMaxLength);

        RuleFor(x => x.Items)
            .NotEmpty();

        RuleForEach(x => x.Items)
            .ChildRules(item =>
            {
                item.RuleFor(i => i.OrderItemId)
                    .NotEmpty();

                item.RuleFor(i => i.Quantity)
                    .GreaterThan(0);
            });
    }
}
