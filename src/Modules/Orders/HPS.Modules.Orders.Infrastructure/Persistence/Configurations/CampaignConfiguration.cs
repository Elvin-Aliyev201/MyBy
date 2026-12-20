using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Configurations;

internal sealed class CampaignConfiguration : IEntityTypeConfiguration<Campaign>
{
    public void Configure(EntityTypeBuilder<Campaign> builder)
    {
        builder.ToTable(OrdersSchemas.Campaigns);

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();

        builder.Property(c => c.TenantId).IsRequired();

        builder.Property(c => c.Name)
            .IsRequired()
            .HasMaxLength(160);

        builder.Property(c => c.Description)
            .HasMaxLength(500);

        builder.Property(c => c.BadgeText)
            .HasMaxLength(60);

        builder.Property(c => c.DiscountType)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(c => c.DiscountValue)
            .HasPrecision(18, 2)
            .IsRequired();

        builder.Property(c => c.MinOrderAmount)
            .HasPrecision(18, 2);

        builder.Property(c => c.StartsAtUtc).IsRequired();
        builder.Property(c => c.EndsAtUtc).IsRequired();
        builder.Property(c => c.IsFlashSale).IsRequired();
        builder.Property(c => c.IsActive).IsRequired();
        builder.Property(c => c.Priority).IsRequired();
        builder.Property(c => c.AppliedOrdersCount).IsRequired();

        builder.Property(c => c.TotalDiscountGiven)
            .HasPrecision(18, 2)
            .IsRequired();

        builder.Property(c => c.CreatedAtUtc).IsRequired();
        builder.Property(c => c.UpdatedAtUtc);

        builder.HasIndex(c => new { c.TenantId, c.IsActive, c.StartsAtUtc, c.EndsAtUtc });

        builder.Ignore(c => c.DomainEvents);
    }
}
