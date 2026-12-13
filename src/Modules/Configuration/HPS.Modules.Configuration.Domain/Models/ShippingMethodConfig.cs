namespace HPS.Modules.Configuration.Domain.Models;

public sealed record ShippingMethodConfig
{
    public string Id { get; init; } = string.Empty;
    public string Name { get; init; } = string.Empty;
    public string? Description { get; init; }
    public decimal Price { get; init; }
    public decimal? FreeOverAmount { get; init; }
    public string? EstimatedDays { get; init; }
    public bool Enabled { get; init; } = true;
}
