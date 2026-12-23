using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;

namespace HPS.Modules.Catalog.Application.Features.Reviews.Commands.SetProductReviewApproval;

public sealed class SetProductReviewApprovalCommandValidator : AbstractValidator<SetProductReviewApprovalCommand>
{
    public SetProductReviewApprovalCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.ReviewId)
            .NotEmpty();
    }
}
