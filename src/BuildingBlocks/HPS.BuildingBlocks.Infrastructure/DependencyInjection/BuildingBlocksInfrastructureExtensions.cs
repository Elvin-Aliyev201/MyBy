using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Caching;
using HPS.BuildingBlocks.Application.Data;
using HPS.BuildingBlocks.Infrastructure.Caching;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.BuildingBlocks.Infrastructure.Time;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using StackExchange.Redis;

namespace HPS.BuildingBlocks.Infrastructure.DependencyInjection;

public static class BuildingBlocksInfrastructureExtensions
{
    public static IServiceCollection AddBuildingBlocksInfrastructure(
        this IServiceCollection services,
        IConfiguration? configuration = null)
    {
        services.AddMemoryCache();

        var redisOptions = new RedisCacheOptions();
        if (configuration is not null)
        {
            var section = configuration.GetSection(RedisCacheOptions.SectionName);
            section.Bind(redisOptions);
            services.Configure<RedisCacheOptions>(section);
        }

        if (configuration is not null &&
            redisOptions.Enabled &&
            !string.IsNullOrWhiteSpace(redisOptions.ConnectionString))
        {
            services.AddStackExchangeRedisCache(options =>
            {
                options.InstanceName = redisOptions.InstanceName;
                options.ConfigurationOptions = ConfigurationOptions.Parse(redisOptions.ConnectionString);
                options.ConfigurationOptions.AbortOnConnectFail = false;
                options.ConfigurationOptions.ConnectTimeout = redisOptions.ConnectTimeoutMs;
                options.ConfigurationOptions.SyncTimeout = redisOptions.SyncTimeoutMs;
                options.ConfigurationOptions.ConnectRetry = 1;
            });
        }
        else
        {
            services.AddDistributedMemoryCache();
        }

        services.TryAddSingleton<ICacheService, ResilientCacheService>();
        services.TryAddSingleton<IIdempotencyStore, CacheIdempotencyStore>();
        services.TryAddSingleton<IDateTimeProvider, SystemDateTimeProvider>();
        services.TryAddSingleton<AuditableEntityInterceptor>();
        services.TryAddScoped<SharedDbConnectionScope>();
        services.TryAddScoped<ISharedTransactionCoordinator>(sp =>
            sp.GetRequiredService<SharedDbConnectionScope>());
        return services;
    }
}
