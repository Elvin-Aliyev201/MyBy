using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Ai.Application.Abstractions;
using HPS.Modules.Ai.Infrastructure.Constants;
using HPS.Modules.Ai.Infrastructure.Options;
using HPS.Modules.Ai.Infrastructure.Persistence;
using HPS.Modules.Ai.Infrastructure.Persistence.Repositories;
using HPS.Modules.Ai.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Ai.Infrastructure.DependencyInjection;

public static class AiInfrastructureExtensions
{
    private const string DefaultConnectionName = "DefaultConnection";

    public static IServiceCollection AddAiInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddBuildingBlocksInfrastructure();

        _ = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");

        services.Configure<AiOptions>(configuration.GetSection(AiOptions.SectionName));

        services.AddDbContext<AiDbContext>((sp, options) =>
        {
            var auditableInterceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
            var sharedScope = sp.GetRequiredService<SharedDbConnectionScope>();
            options.UseSqlServer(
                    sharedScope.Connection,
                    sql => sql.MigrationsHistoryTable(
                        AiSchemas.MigrationsHistoryTable,
                        AiSchemas.Schema))
                .AddInterceptors(auditableInterceptor);
        });

        services.AddScoped<IAiBuildSessionRepository, AiBuildSessionRepository>();
        services.AddScoped<IAiUnitOfWork, AiUnitOfWork>();
        services.AddScoped<IAiStoreApplier, AiStoreApplier>();
        services.AddScoped<IAiCopilotExecutor, AiCopilotExecutor>();
        services.AddScoped<IAiGovernanceGuard, AiGovernanceGuard>();
        services.AddScoped<IStoreContextProvider, StoreContextProvider>();
        services.AddSingleton<IAiEngineClient, RustAiEngineClient>();

        return services;
    }
}
