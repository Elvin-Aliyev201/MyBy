using FluentValidation;
using HPS.Modules.Catalog.Application.Contracts;

namespace HPS.Modules.Catalog.Application.Features.Products.Queries.ExportProductsCsv;

public sealed class ExportProductsCsvQueryValidator : AbstractValidator<ExportProductsCsvQuery>
{
    public ExportProductsCsvQueryValidator()
    {
        RuleFor(x => x.TenantId)
            .NotEmpty();
    }
}
