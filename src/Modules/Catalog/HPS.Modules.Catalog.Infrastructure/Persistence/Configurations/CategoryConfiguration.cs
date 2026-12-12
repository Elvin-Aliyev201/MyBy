using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Configurations;

internal sealed class CategoryConfiguration : IEntityTypeConfiguration<Category>
{
    public void Configure(EntityTypeBuilder<Category> builder)
    {
        builder.ToTable(CatalogSchemas.Categories);

        builder.HasKey(c => c.Id);
        builder.Property(c => c.Id).ValueGeneratedNever();

        builder.Property(c => c.TenantId)
            .IsRequired();

        builder.Property(c => c.ParentId);

        builder.Property(c => c.Slug)
            .IsRequired()
            .HasMaxLength(128);

        builder.Property(c => c.NormalizedSlug)
            .IsRequired()
            .HasMaxLength(128);

        builder.HasIndex(c => new { c.TenantId, c.NormalizedSlug })
            .IsUnique();

        builder.HasIndex(c => new { c.TenantId, c.SortOrder });

        builder.Property(c => c.DisplayName)
            .IsRequired()
            .HasMaxLength(160);

        builder.Property(c => c.SortOrder)
            .IsRequired();

        builder.Property(c => c.IsActive)
            .IsRequired();

        builder.Property(c => c.CreatedAtUtc)
            .IsRequired();

        builder.Property(c => c.UpdatedAtUtc);

        builder.HasOne<Category>()
            .WithMany()
            .HasForeignKey(c => c.ParentId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Ignore(c => c.DomainEvents);
    }
}
