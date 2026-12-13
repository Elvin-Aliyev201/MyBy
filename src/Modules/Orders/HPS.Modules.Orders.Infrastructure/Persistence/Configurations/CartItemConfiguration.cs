using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Configurations;

internal sealed class CartItemConfiguration : IEntityTypeConfiguration<CartItem>
{
    public void Configure(EntityTypeBuilder<CartItem> builder)
    {
        builder.ToTable(OrdersSchemas.CartItems);

        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).ValueGeneratedNever();

        builder.Property(i => i.CartId)
            .IsRequired();

        builder.Property(i => i.ProductId)
            .IsRequired();

        builder.Property(i => i.VariantId);

        builder.Property(i => i.VariantNameSnapshot)
            .HasMaxLength(150);

        builder.HasIndex(i => new { i.CartId, i.ProductId, i.VariantId })
            .IsUnique();

        builder.HasIndex(i => new { i.CartId, i.ProductId })
            .IsUnique()
            .HasFilter("[VariantId] IS NULL")
            .HasDatabaseName("IX_CartItems_CartId_ProductId_NoVariant");

        builder.Property(i => i.ProductTitleSnapshot)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(i => i.SkuSnapshot)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(i => i.Quantity)
            .IsRequired();

        builder.Property(i => i.UnitPriceSnapshot)
            .HasColumnType("decimal(18,2)")
            .IsRequired();

        builder.Property(i => i.Currency)
            .IsRequired()
            .HasMaxLength(8);

        builder.Ignore(i => i.DomainEvents);
    }
}
