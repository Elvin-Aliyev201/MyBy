using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;

namespace HPS.Modules.Catalog.Infrastructure.Persistence;

internal sealed class CatalogUnitOfWork(CatalogDbContext dbContext)
    : EfUnitOfWork<CatalogDbContext>(dbContext), ICatalogUnitOfWork;
