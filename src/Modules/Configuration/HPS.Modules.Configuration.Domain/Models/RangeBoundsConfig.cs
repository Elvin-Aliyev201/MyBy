namespace HPS.Modules.Configuration.Domain.Models;

public sealed record RangeBoundsConfig
{
    public decimal Min { get; init; }
    public decimal Max { get; init; }
    public decimal Step { get; init; }
}
