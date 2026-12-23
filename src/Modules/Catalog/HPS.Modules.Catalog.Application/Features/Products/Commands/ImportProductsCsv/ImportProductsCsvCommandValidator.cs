using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;

namespace HPS.Modules.Catalog.Application.Features.Products.Commands.ImportProductsCsv;

public sealed class ImportProductsCsvCommandValidator : AbstractValidator<ImportProductsCsvCommand>
{
    public ImportProductsCsvCommandValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();

        RuleFor(x => x.CsvContent)
            .NotEmpty();
    }
}
