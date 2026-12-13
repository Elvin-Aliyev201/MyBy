using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Configurations;

internal sealed class BrandConfiguration : IEntityTypeConfiguration<Brand>
{
    public void Configure(EntityTypeBuilder<Brand> builder)
    {
        builder.ToTable(CatalogSchemas.Brands);

        builder.HasKey(b => b.Id);
        builder.Property(b => b.Id).ValueGeneratedNever();

        builder.Property(b => b.TenantId)
            .IsRequired();

        builder.Property(b => b.Name)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(b => b.Slug)
            .IsRequired()
            .HasMaxLength(120);

        builder.Property(b => b.NormalizedSlug)
            .IsRequired()
            .HasMaxLength(120);

        builder.HasIndex(b => new { b.TenantId, b.NormalizedSlug })
            .IsUnique();

        builder.HasIndex(b => new { b.TenantId, b.SortOrder });

        builder.Property(b => b.LogoUrl)
            .HasMaxLength(500);

        builder.Property(b => b.IsActive)
            .IsRequired();

        builder.Property(b => b.SortOrder)
            .IsRequired();

        builder.Property(b => b.CreatedAtUtc)
            .IsRequired();

        builder.Property(b => b.UpdatedAtUtc);

        builder.Ignore(b => b.DomainEvents);
    }
}
