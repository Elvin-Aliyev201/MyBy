using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Configurations;

internal sealed class OrderReturnConfiguration : IEntityTypeConfiguration<OrderReturn>
{
    public void Configure(EntityTypeBuilder<OrderReturn> builder)
    {
        builder.ToTable(OrdersSchemas.OrderReturns);

        builder.HasKey(r => r.Id);
        builder.Property(r => r.Id).ValueGeneratedNever();

        builder.Property(r => r.TenantId)
            .IsRequired();

        builder.Property(r => r.OrderId)
            .IsRequired();

        builder.Property(r => r.OrderNumber)
            .IsRequired()
            .HasMaxLength(32);

        builder.Property(r => r.ReturnNumber)
            .IsRequired()
            .HasMaxLength(32);

        builder.HasIndex(r => new { r.TenantId, r.ReturnNumber })
            .IsUnique();

        builder.HasIndex(r => new { r.TenantId, r.OrderId });

        builder.HasIndex(r => new { r.TenantId, r.Status });

        builder.Property(r => r.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(r => r.Reason)
            .IsRequired()
            .HasMaxLength(OrderReturn.ReasonMaxLength);

        builder.Property(r => r.AdminNotes)
            .HasMaxLength(OrderReturn.AdminNotesMaxLength);

        builder.Property(r => r.RefundAmount)
            .HasColumnType("decimal(18,2)")
            .IsRequired();

        builder.Property(r => r.Currency)
            .IsRequired()
            .HasMaxLength(8);

        builder.Property(r => r.RestockItems)
            .IsRequired();

        builder.Property(r => r.StockRestored)
            .IsRequired();

        builder.Property(r => r.RowVersion)
            .IsRowVersion();

        builder.Property(r => r.CreatedAtUtc)
            .IsRequired();

        builder.Property(r => r.UpdatedAtUtc);

        builder.Property(r => r.ProcessedAtUtc);

        builder.HasMany(r => r.Items)
            .WithOne()
            .HasForeignKey(i => i.OrderReturnId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(r => r.Items)
            .HasField("_items")
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.Ignore(r => r.DomainEvents);
    }
}
