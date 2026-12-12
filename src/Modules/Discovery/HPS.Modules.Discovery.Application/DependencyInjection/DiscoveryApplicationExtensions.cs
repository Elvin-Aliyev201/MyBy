using HPS.BuildingBlocks.Application.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Discovery.Application.DependencyInjection;

public static class DiscoveryApplicationExtensions
{
    public static IServiceCollection AddDiscoveryApplication(this IServiceCollection services)
    {
        services.AddApplicationAssembly(typeof(DiscoveryApplicationExtensions).Assembly);
        return services;
    }
}
