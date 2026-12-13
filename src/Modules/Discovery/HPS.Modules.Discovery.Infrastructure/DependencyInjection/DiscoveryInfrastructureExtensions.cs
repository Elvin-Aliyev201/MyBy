using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.Modules.Discovery.Application.Abstractions;
using HPS.Modules.Discovery.Infrastructure.Serialization;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace HPS.Modules.Discovery.Infrastructure.DependencyInjection;

public static class DiscoveryInfrastructureExtensions
{
    public static IServiceCollection AddDiscoveryInfrastructure(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);

        services.AddBuildingBlocksInfrastructure();
        services.TryAddSingleton<IDiscoveryConfigParser, SystemTextJsonDiscoveryConfigParser>();

        return services;
    }
}
