using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Infrastructure.Constants;
using HPS.Modules.PlatformAdmin.Infrastructure.Options;
using HPS.Modules.PlatformAdmin.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Infrastructure.Persistence.Repositories;
using HPS.Modules.PlatformAdmin.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.PlatformAdmin.Infrastructure.DependencyInjection;

public static class PlatformAdminInfrastructureExtensions
{
    private const string DefaultConnectionName = "DefaultConnection";

    public static IServiceCollection AddPlatformAdminInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddBuildingBlocksInfrastructure();

        _ = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");

        services.Configure<PlatformAdminOptions>(configuration.GetSection(PlatformAdminOptions.SectionName));

        services.AddDbContext<PlatformAdminDbContext>((sp, options) =>
        {
            var auditableInterceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
            var sharedScope = sp.GetRequiredService<SharedDbConnectionScope>();
            options.UseSqlServer(
                    sharedScope.Connection,
                    sql => sql.MigrationsHistoryTable(
                        PlatformAdminSchemas.MigrationsHistoryTable,
                        PlatformAdminSchemas.Schema))
                .AddInterceptors(auditableInterceptor);
        });

        services.AddScoped<IPlatformAuditLogRepository, PlatformAuditLogRepository>();
        services.AddScoped<IPlatformSettingRepository, PlatformSettingRepository>();
        services.AddScoped<IPlatformAdminUnitOfWork, PlatformAdminUnitOfWork>();
        services.AddScoped<IPlatformReadService, PlatformReadService>();
        services.AddScoped<IPlatformGovernanceService, PlatformGovernanceService>();
        services.AddHostedService<PlatformAdminBootstrapHostedService>();

        return services;
    }
}
