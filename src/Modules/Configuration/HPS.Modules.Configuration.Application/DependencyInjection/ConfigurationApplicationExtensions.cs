using HPS.BuildingBlocks.Application.DependencyInjection;
using HPS.Modules.Configuration.Application.Abstractions;
using HPS.Modules.Configuration.Application.Serialization;
using HPS.Modules.Configuration.Application.Validation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace HPS.Modules.Configuration.Application.DependencyInjection;

public static class ConfigurationApplicationExtensions
{
    public static IServiceCollection AddConfigurationApplication(this IServiceCollection services)
    {
        services.AddApplicationAssembly(typeof(ConfigurationApplicationExtensions).Assembly);
        services.TryAddSingleton<IStoreConfigSerializer, SystemTextJsonStoreConfigSerializer>();
        services.TryAddSingleton<IStoreConfigValidator, StoreConfigValidator>();
        return services;
    }
}
