using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Data;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.BuildingBlocks.Infrastructure.Time;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace HPS.BuildingBlocks.Infrastructure.DependencyInjection;

public static class BuildingBlocksInfrastructureExtensions
{
    public static IServiceCollection AddBuildingBlocksInfrastructure(this IServiceCollection services)
    {
        services.TryAddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
        services.TryAddSingleton<AuditableEntityInterceptor>();
        services.TryAddScoped<SharedDbConnectionScope>();
        services.TryAddScoped<ISharedTransactionCoordinator>(sp =>
            sp.GetRequiredService<SharedDbConnectionScope>());
        return services;
    }
}
