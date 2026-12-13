namespace HPS.Modules.Configuration.Domain.Models;

public sealed record ModulesConfig
{
    public bool Products { get; init; }
    public bool Categories { get; init; }
    public bool Brands { get; init; }
    public bool Attributes { get; init; }
    public bool Filters { get; init; }
    public bool Search { get; init; }
    public bool Cart { get; init; }
    public bool Orders { get; init; }
    public bool Banners { get; init; }
    public bool Wishlist { get; init; }
    public bool Compare { get; init; }
    public bool Reviews { get; init; }
    public bool Coupons { get; init; }
    public bool Shipping { get; init; }
    public bool Variants { get; init; }
    public bool Customers { get; init; }
    public bool Support { get; init; }
}
