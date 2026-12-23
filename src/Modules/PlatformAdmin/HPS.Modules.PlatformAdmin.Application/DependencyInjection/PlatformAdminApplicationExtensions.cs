using HPS.BuildingBlocks.Application.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.PlatformAdmin.Application.DependencyInjection;

public static class PlatformAdminApplicationExtensions
{
    public static IServiceCollection AddPlatformAdminApplication(this IServiceCollection services)
    {
        services.AddApplicationAssembly(typeof(PlatformAdminApplicationExtensions).Assembly);
        return services;
    }
}
