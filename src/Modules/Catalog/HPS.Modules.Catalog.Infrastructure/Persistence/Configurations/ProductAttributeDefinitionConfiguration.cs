using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Configurations;

internal sealed class ProductAttributeDefinitionConfiguration : IEntityTypeConfiguration<ProductAttributeDefinition>
{
    public void Configure(EntityTypeBuilder<ProductAttributeDefinition> builder)
    {
        builder.ToTable(CatalogSchemas.ProductAttributeDefinitions);

        builder.HasKey(a => a.Id);
        builder.Property(a => a.Id).ValueGeneratedNever();

        builder.Property(a => a.TenantId)
            .IsRequired();

        builder.Property(a => a.Key)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(a => a.NormalizedKey)
            .IsRequired()
            .HasMaxLength(64);

        builder.HasIndex(a => new { a.TenantId, a.NormalizedKey })
            .IsUnique();

        builder.Property(a => a.DisplayName)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(a => a.DataType)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(a => a.Unit)
            .HasMaxLength(24);

        builder.Property(a => a.OptionsJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(a => a.RangeBoundsJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(a => a.CategoryScopeJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(a => a.IsFilterable)
            .IsRequired();

        builder.Property(a => a.IsSearchable)
            .IsRequired();

        builder.Property(a => a.IsRequired)
            .IsRequired();

        builder.Property(a => a.CreatedAtUtc)
            .IsRequired();

        builder.Property(a => a.UpdatedAtUtc);

        builder.Ignore(a => a.DomainEvents);
    }
}
