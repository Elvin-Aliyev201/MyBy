using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Infrastructure.Constants;
using HPS.Modules.Configuration.Infrastructure.Options;
using HPS.Modules.Configuration.Infrastructure.Persistence;
using HPS.Modules.Configuration.Infrastructure.Persistence.Repositories;
using HPS.Modules.Configuration.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Configuration.Infrastructure.DependencyInjection;

public static class ConfigurationInfrastructureExtensions
{
    private const string DefaultConnectionName = "DefaultConnection";

    public static IServiceCollection AddConfigurationInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddBuildingBlocksInfrastructure();

        _ = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");

        services.AddDbContext<ConfigurationDbContext>((sp, options) =>
        {
            var auditableInterceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
            var sharedScope = sp.GetRequiredService<SharedDbConnectionScope>();
            options.UseSqlServer(
                    sharedScope.Connection,
                    sql => sql.MigrationsHistoryTable(
                        ConfigurationSchemas.MigrationsHistoryTable,
                        ConfigurationSchemas.Schema))
                .AddInterceptors(auditableInterceptor);
        });

        services.AddScoped<ITenantRepository, TenantRepository>();
        services.AddScoped<ITenantMemberRepository, TenantMemberRepository>();
        services.AddScoped<ITenantAuditLogRepository, TenantAuditLogRepository>();
        services.AddScoped<IStoreConfigVersionRepository, StoreConfigVersionRepository>();
        services.AddScoped<ILayoutSlotRepository, LayoutSlotRepository>();
        services.AddScoped<IConfigurationUnitOfWork, ConfigurationUnitOfWork>();
        services.AddScoped<ITenantLookupService, TenantLookupService>();
        services.AddScoped<ITenantAccessService, TenantAccessService>();
        services.AddScoped<ITenantAuditLogger, TenantAuditLogger>();
        services.AddScoped<IStoreConfigReader, StoreConfigReader>();
        services.AddMemoryCache();
        services.Configure<TranslationOptions>(configuration.GetSection(TranslationOptions.SectionName));
        services.AddScoped<ITranslationEntryRepository, TranslationEntryRepository>();
        services.AddSingleton<ITranslationMemoryCache, MemoryTranslationCache>();
        services.AddSingleton<ITranslationProvider, CompositeTranslationProvider>();
        services.AddSingleton<IFontCatalogProvider, GoogleFontsCatalogProvider>();
        services.AddSingleton<IIconCatalogProvider, IconifyCatalogProvider>();
        services.AddSingleton<IStockPhotoProvider, StockPhotoCatalogProvider>();
        services.AddSingleton<IStockVideoProvider, StockVideoCatalogProvider>();
        services.AddSingleton<ILottieCatalogProvider, LottieCatalogProvider>();
        services.AddSingleton<IDividerCatalogProvider, DividerCatalogProvider>();

        return services;
    }
}
