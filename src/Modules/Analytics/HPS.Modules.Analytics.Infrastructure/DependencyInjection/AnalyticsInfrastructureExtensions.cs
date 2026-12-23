using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Analytics.Infrastructure.DependencyInjection;

public static class AnalyticsInfrastructureExtensions
{
    public static IServiceCollection AddAnalyticsInfrastructure(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);
        services.AddBuildingBlocksInfrastructure();
        return services;
    }
}
