using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Domain.Entities;

namespace HPS.Modules.Orders.Application.Features.OrderReturns.Commands.UpdateOrderReturnStatus;

public sealed class UpdateOrderReturnStatusCommandValidator : AbstractValidator<UpdateOrderReturnStatusCommand>
{
    public UpdateOrderReturnStatusCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.ReturnId)
            .NotEmpty();

        RuleFor(x => x.Status)
            .IsInEnum();

        RuleFor(x => x.AdminNotes)
            .MaximumLength(OrderReturn.AdminNotesMaxLength)
            .When(x => x.AdminNotes is not null);
    }
}
