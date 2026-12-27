using FluentValidation;
using HPS.Modules.Ai.Application.Contracts;

namespace HPS.Modules.Ai.Application.Features.CatalogEnrich;

public sealed class EnrichProductCommandValidator : AbstractValidator<EnrichProductCommand>
{
    public EnrichProductCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.Title).NotEmpty().MaximumLength(300);
        RuleFor(x => x.CategoryName).MaximumLength(200).When(x => x.CategoryName is not null);
        RuleFor(x => x.Sku).MaximumLength(100).When(x => x.Sku is not null);
        RuleFor(x => x.PreferredLocale).MaximumLength(16).When(x => x.PreferredLocale is not null);
    }
}
