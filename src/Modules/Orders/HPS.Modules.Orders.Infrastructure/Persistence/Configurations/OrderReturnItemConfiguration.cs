using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Configurations;

internal sealed class OrderReturnItemConfiguration : IEntityTypeConfiguration<OrderReturnItem>
{
    public void Configure(EntityTypeBuilder<OrderReturnItem> builder)
    {
        builder.ToTable(OrdersSchemas.OrderReturnItems);

        builder.HasKey(i => i.Id);
        builder.Property(i => i.Id).ValueGeneratedNever();

        builder.Property(i => i.OrderReturnId)
            .IsRequired();

        builder.HasIndex(i => i.OrderReturnId);

        builder.Property(i => i.OrderItemId)
            .IsRequired();

        builder.HasIndex(i => i.OrderItemId);

        builder.Property(i => i.ProductId)
            .IsRequired();

        builder.Property(i => i.VariantId);

        builder.Property(i => i.ProductTitleSnapshot)
            .IsRequired()
            .HasMaxLength(200);

        builder.Property(i => i.SkuSnapshot)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(i => i.VariantNameSnapshot)
            .HasMaxLength(150);

        builder.Property(i => i.Quantity)
            .IsRequired();

        builder.Property(i => i.UnitPrice)
            .HasColumnType("decimal(18,2)")
            .IsRequired();

        builder.Property(i => i.LineRefundAmount)
            .HasColumnType("decimal(18,2)")
            .IsRequired();

        builder.Ignore(i => i.DomainEvents);
    }
}
