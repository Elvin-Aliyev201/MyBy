namespace HPS.BuildingBlocks.Infrastructure.Caching;

public sealed class RedisCacheOptions
{
    public const string SectionName = "Redis";

    public bool Enabled { get; set; } = true;
    public string ConnectionString { get; set; } = string.Empty;
    public string InstanceName { get; set; } = "hps:";
    public int ConnectTimeoutMs { get; set; } = 2000;
    public int SyncTimeoutMs { get; set; } = 1500;
}
