using HPS.BuildingBlocks.Application.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Analytics.Application.DependencyInjection;

public static class AnalyticsApplicationExtensions
{
    public static IServiceCollection AddAnalyticsApplication(this IServiceCollection services)
    {
        ArgumentNullException.ThrowIfNull(services);
        services.AddApplicationAssembly(typeof(AnalyticsApplicationExtensions).Assembly);
        return services;
    }
}
