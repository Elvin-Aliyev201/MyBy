using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Configurations;

internal sealed class TenantConfiguration : IEntityTypeConfiguration<Tenant>
{
    public void Configure(EntityTypeBuilder<Tenant> builder)
    {
        builder.ToTable(ConfigurationSchemas.TenantsTable);

        builder.HasKey(t => t.Id);
        builder.Property(t => t.Id).ValueGeneratedNever();

        builder.Property(t => t.OwnerUserId)
            .IsRequired();

        builder.HasIndex(t => t.OwnerUserId);

        builder.Property(t => t.Slug)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(t => t.NormalizedSlug)
            .IsRequired()
            .HasMaxLength(64);

        builder.HasIndex(t => t.NormalizedSlug)
            .IsUnique();

        builder.Property(t => t.Name)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(t => t.LogoUrl)
            .HasMaxLength(512);

        builder.Property(t => t.FaviconUrl)
            .HasMaxLength(512);

        builder.Property(t => t.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(t => t.ActiveConfigVersionId);

        builder.Property(t => t.CreatedAtUtc)
            .IsRequired();

        builder.Property(t => t.UpdatedAtUtc);

        builder.Ignore(t => t.IsActive);
        builder.Ignore(t => t.DomainEvents);
    }
}
