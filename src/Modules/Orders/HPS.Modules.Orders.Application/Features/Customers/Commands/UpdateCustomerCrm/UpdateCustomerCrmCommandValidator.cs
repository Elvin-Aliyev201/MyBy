using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.UpdateCustomerCrm;

public sealed class UpdateCustomerCrmCommandValidator : AbstractValidator<UpdateCustomerCrmCommand>
{
    public UpdateCustomerCrmCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CustomerId)
            .NotEmpty();

        RuleFor(x => x.Tags)
            .NotNull()
            .Must(tags => tags.Count <= OrdersApplicationConstants.CustomerCrmMaxTags)
            .WithMessage($"A customer can have at most {OrdersApplicationConstants.CustomerCrmMaxTags} tags.");

        RuleForEach(x => x.Tags)
            .MaximumLength(OrdersApplicationConstants.CustomerCrmTagMaxLength)
            .When(x => x.Tags is not null);

        RuleFor(x => x.AdminNotes)
            .MaximumLength(OrdersApplicationConstants.CustomerAdminNotesMaxLength)
            .When(x => x.AdminNotes is not null);
    }
}
