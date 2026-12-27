using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.Modules.Analytics.Application.Abstractions;
using HPS.Modules.Analytics.Infrastructure.Services;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Analytics.Infrastructure.DependencyInjection;

public static class AnalyticsInfrastructureExtensions
{
    public static IServiceCollection AddAnalyticsInfrastructure(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);
        services.AddBuildingBlocksInfrastructure();
        services.AddScoped<IStoreAccountingService, SqlStoreAccountingService>();
        return services;
    }
}
