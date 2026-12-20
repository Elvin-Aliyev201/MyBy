using FluentValidation;
using HPS.Modules.Orders.Application.Contracts;

namespace HPS.Modules.Orders.Application.Features.Orders.Commands.BulkUpdateOrderStatus;

public sealed class BulkUpdateOrderStatusCommandValidator : AbstractValidator<BulkUpdateOrderStatusCommand>
{
    private const int MaxBatchSize = 100;

    public BulkUpdateOrderStatusCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.OrderIds)
            .NotEmpty()
            .Must(ids => ids.Count <= MaxBatchSize)
            .WithMessage($"A maximum of {MaxBatchSize} orders can be updated at once.");

        RuleFor(x => x.Status)
            .IsInEnum();
    }
}
