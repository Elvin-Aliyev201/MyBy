using HPS.BuildingBlocks.Application.Caching;
using HPS.Modules.Identity.Infrastructure.Persistence;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace HPS.Api.Health;

public sealed class SqlServerHealthCheck(IdentityDbContext dbContext) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var canConnect = await dbContext.Database.CanConnectAsync(cancellationToken);
            return canConnect
                ? HealthCheckResult.Healthy("SQL Server is reachable.")
                : HealthCheckResult.Unhealthy("SQL Server is not reachable.");
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("SQL Server health check failed.", ex);
        }
    }
}

public sealed class CacheHealthCheck(ICacheService cacheService) : IHealthCheck
{
    private const string ProbeKey = "hps:health:probe";
    private const string RedisProviderName = "Redis";
    private static readonly TimeSpan ProbeTtl = TimeSpan.FromSeconds(15);

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            var probeValue = Guid.NewGuid().ToString("N");
            await cacheService.SetAsync(ProbeKey, probeValue, ProbeTtl, cancellationToken);
            var readValue = await cacheService.GetAsync<string>(ProbeKey, cancellationToken);

            if (!string.Equals(readValue, probeValue, StringComparison.Ordinal))
            {
                return HealthCheckResult.Unhealthy("Cache probe verification failed.");
            }

            return string.Equals(cacheService.ProviderName, RedisProviderName, StringComparison.OrdinalIgnoreCase)
                ? HealthCheckResult.Healthy("Redis cache is reachable.")
                : HealthCheckResult.Degraded($"Cache is running in {cacheService.ProviderName} mode.");
        }
        catch (Exception ex)
        {
            return HealthCheckResult.Unhealthy("Cache health check failed.", ex);
        }
    }
}
