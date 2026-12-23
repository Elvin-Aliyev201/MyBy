using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Orders.Infrastructure.Persistence.Configurations;

internal sealed class StoreCustomerConfiguration : IEntityTypeConfiguration<StoreCustomer>
{
    public void Configure(EntityTypeBuilder<StoreCustomer> builder)
    {
        builder.ToTable(OrdersSchemas.StoreCustomers);

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();

        builder.Property(c => c.TenantId)
            .IsRequired();

        builder.Property(c => c.FullName)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(c => c.Email)
            .IsRequired()
            .HasMaxLength(256);

        builder.Property(c => c.NormalizedEmail)
            .IsRequired()
            .HasMaxLength(256);

        builder.Property(c => c.Phone)
            .IsRequired()
            .HasMaxLength(40);

        builder.Property(c => c.PasswordHash)
            .IsRequired()
            .HasMaxLength(256);

        builder.Property(c => c.DefaultAddress)
            .HasMaxLength(500);

        builder.Property(c => c.TagsJson)
            .IsRequired()
            .HasMaxLength(1024)
            .HasDefaultValue("[]");

        builder.Property(c => c.AdminNotes)
            .HasMaxLength(2000);

        builder.Property(c => c.SessionToken)
            .IsRequired()
            .HasMaxLength(128);

        builder.Property(c => c.SessionTokenExpiresAtUtc)
            .IsRequired();

        builder.HasIndex(c => new { c.TenantId, c.NormalizedEmail })
            .IsUnique();

        builder.HasIndex(c => new { c.TenantId, c.SessionToken })
            .IsUnique()
            .HasFilter("[SessionToken] <> ''");

        builder.Property(c => c.CreatedAtUtc)
            .IsRequired();

        builder.Property(c => c.UpdatedAtUtc);

        builder.Ignore(c => c.DomainEvents);
    }
}
