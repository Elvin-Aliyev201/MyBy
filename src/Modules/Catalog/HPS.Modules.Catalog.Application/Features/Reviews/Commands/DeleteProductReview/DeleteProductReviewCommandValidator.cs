using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;

namespace HPS.Modules.Catalog.Application.Features.Reviews.Commands.DeleteProductReview;

public sealed class DeleteProductReviewCommandValidator : AbstractValidator<DeleteProductReviewCommand>
{
    public DeleteProductReviewCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.ReviewId)
            .NotEmpty();
    }
}
