using FluentValidation;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Translations.Commands.TranslateBatch;

public sealed class TranslateBatchCommandValidator : AbstractValidator<TranslateBatchCommand>
{
    private const int MinBatchSize = 1;
    private const int MaxBatchSize = 60;
    private const int MaxTextLength = 1000;
    private static readonly string[] SupportedLanguages = ["az", "en", "ru"];

    public TranslateBatchCommandValidator()
    {
        RuleFor(x => x.TargetLanguage)
            .NotEmpty()
            .Must(IsSupportedLanguage)
            .WithMessage("TargetLanguage must be one of: az, en, ru.");

        RuleFor(x => x.Texts)
            .NotNull()
            .Must(texts => texts is not null && texts.Count is >= MinBatchSize and <= MaxBatchSize)
            .WithMessage($"Texts must contain between {MinBatchSize} and {MaxBatchSize} items.");

        RuleForEach(x => x.Texts)
            .NotNull()
            .Must(text => text.Length <= MaxTextLength)
            .WithMessage($"Each text item must not exceed {MaxTextLength} characters.")
            .When(x => x.Texts is not null);
    }

    private static bool IsSupportedLanguage(string? language) =>
        !string.IsNullOrWhiteSpace(language) &&
        SupportedLanguages.Contains(language.Trim(), StringComparer.OrdinalIgnoreCase);
}
