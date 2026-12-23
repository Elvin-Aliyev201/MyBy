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
    public string? Zone { get; init; }
    public int? CutOffHour { get; init; }
    public bool SameDayEligible { get; init; }
    public bool IsPickup { get; init; }
    public string? PickupAddress { get; init; }
}
