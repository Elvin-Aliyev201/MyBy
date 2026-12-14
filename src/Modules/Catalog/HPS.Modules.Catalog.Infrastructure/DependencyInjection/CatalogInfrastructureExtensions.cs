using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Infrastructure.Constants;
using HPS.Modules.Catalog.Infrastructure.Persistence;
using HPS.Modules.Catalog.Infrastructure.Persistence.Repositories;
using HPS.Modules.Catalog.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Catalog.Infrastructure.DependencyInjection;

public static class CatalogInfrastructureExtensions
{
    private const string DefaultConnectionName = "DefaultConnection";

    public static IServiceCollection AddCatalogInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddBuildingBlocksInfrastructure();

        _ = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");

        services.AddDbContext<CatalogDbContext>((sp, options) =>
        {
            var auditableInterceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
            var sharedScope = sp.GetRequiredService<SharedDbConnectionScope>();
            options.UseSqlServer(
                    sharedScope.Connection,
                    sql => sql.MigrationsHistoryTable(
                        CatalogSchemas.MigrationsHistoryTable,
                        CatalogSchemas.Schema))
                .AddInterceptors(auditableInterceptor);
        });

        services.AddScoped<ICategoryRepository, CategoryRepository>();
        services.AddScoped<IBrandRepository, BrandRepository>();
        services.AddScoped<IProductAttributeDefinitionRepository, ProductAttributeDefinitionRepository>();
        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddScoped<IProductVariantRepository, ProductVariantRepository>();
        services.AddScoped<IProductReviewRepository, ProductReviewRepository>();
        services.AddScoped<ICatalogUnitOfWork, CatalogUnitOfWork>();
        services.AddScoped<IDiscoveryCatalogReader, DiscoveryCatalogReader>();
        services.AddScoped<ICatalogCheckoutService, CatalogCheckoutService>();
        services.AddScoped<ICatalogAttributeSyncService, CatalogAttributeSyncService>();
        services.AddScoped<IAnalyticsCatalogReader, AnalyticsCatalogReader>();

        return services;
    }
}
