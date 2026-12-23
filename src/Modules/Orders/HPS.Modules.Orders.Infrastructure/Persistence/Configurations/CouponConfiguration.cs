using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Configurations;

internal sealed class CouponConfiguration : IEntityTypeConfiguration<Coupon>
{
    public void Configure(EntityTypeBuilder<Coupon> builder)
    {
        builder.ToTable(OrdersSchemas.Coupons);

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();

        builder.Property(c => c.TenantId)
            .IsRequired();

        builder.Property(c => c.Code)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(c => c.NormalizedCode)
            .IsRequired()
            .HasMaxLength(64);

        builder.HasIndex(c => new { c.TenantId, c.NormalizedCode })
            .IsUnique();

        builder.Property(c => c.DiscountType)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(c => c.DiscountValue)
            .HasColumnType("decimal(18,2)")
            .IsRequired();

        builder.Property(c => c.MinOrderAmount)
            .HasColumnType("decimal(18,2)");

        builder.Property(c => c.MaxUsageCount);

        builder.Property(c => c.CurrentUsageCount)
            .IsRequired();

        builder.Property(c => c.ExpiresAtUtc);

        builder.Property(c => c.IsActive)
            .IsRequired();

        builder.Property(c => c.CreatedAtUtc)
            .IsRequired();

        builder.Property(c => c.UpdatedAtUtc);

        builder.Ignore(c => c.DomainEvents);
    }
}
