using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;
using HPS.Modules.Catalog.Application.Features.Common;

namespace HPS.Modules.Catalog.Application.Features.Storefront.Commands.SubmitStorefrontProductReview;

public sealed class SubmitStorefrontProductReviewCommandValidator : AbstractValidator<SubmitStorefrontProductReviewCommand>
{
    public SubmitStorefrontProductReviewCommandValidator()
    {
        RuleFor(x => x.StoreSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);

        RuleFor(x => x.ProductSlug)
            .NotEmpty()
            .MaximumLength(CatalogApplicationConstants.SlugMaxLength);

        RuleFor(x => x.AuthorName)
            .NotEmpty()
            .Must(value => string.IsNullOrEmpty(value) || value.Trim().Length >= CatalogApplicationConstants.ReviewAuthorNameMinLength)
            .WithMessage($"AuthorName must be at least {CatalogApplicationConstants.ReviewAuthorNameMinLength} characters.")
            .MaximumLength(CatalogApplicationConstants.ReviewAuthorNameMaxLength);

        RuleFor(x => x.Rating)
            .InclusiveBetween(CatalogApplicationConstants.ReviewMinRating, CatalogApplicationConstants.ReviewMaxRating);

        RuleFor(x => x.Title)
            .MaximumLength(CatalogApplicationConstants.ReviewTitleMaxLength);

        RuleFor(x => x.Comment)
            .NotEmpty()
            .Must(value => string.IsNullOrEmpty(value) || value.Trim().Length >= CatalogApplicationConstants.ReviewCommentMinLength)
            .WithMessage($"Comment must be at least {CatalogApplicationConstants.ReviewCommentMinLength} characters.")
            .MaximumLength(CatalogApplicationConstants.ReviewCommentMaxLength);
    }
}
