using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Configurations;

internal sealed class ProductVariantConfiguration : IEntityTypeConfiguration<ProductVariant>
{
    public void Configure(EntityTypeBuilder<ProductVariant> builder)
    {
        builder.ToTable(CatalogSchemas.ProductVariants);

        builder.HasKey(v => v.Id);
        builder.Property(v => v.Id).ValueGeneratedNever();

        builder.Property(v => v.TenantId)
            .IsRequired();

        builder.Property(v => v.ProductId)
            .IsRequired();

        builder.Property(v => v.Sku)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(v => v.NormalizedSku)
            .IsRequired()
            .HasMaxLength(64);

        builder.HasIndex(v => new { v.TenantId, v.NormalizedSku })
            .IsUnique();

        builder.HasIndex(v => new { v.TenantId, v.ProductId, v.SortOrder });

        builder.Property(v => v.Name)
            .IsRequired()
            .HasMaxLength(150);

        builder.Property(v => v.OptionsJson)
            .IsRequired()
            .HasColumnType("nvarchar(max)")
            .HasDefaultValue("{}");

        builder.Property(v => v.Price)
            .HasColumnType("decimal(18,2)")
            .IsRequired();

        builder.Property(v => v.CompareAtPrice)
            .HasColumnType("decimal(18,2)");

        builder.Property(v => v.StockQuantity)
            .IsRequired();

        builder.Property(v => v.IsActive)
            .IsRequired();

        builder.Property(v => v.SortOrder)
            .IsRequired();

        builder.Property(v => v.SwatchHex)
            .HasMaxLength(16);

        builder.Property(v => v.ImageUrl)
            .HasMaxLength(1024);

        builder.Property(v => v.CostPrice)
            .HasColumnType("decimal(18,2)");

        builder.Property(v => v.CreatedAtUtc)
            .IsRequired();

        builder.Property(v => v.UpdatedAtUtc);

        builder.HasOne<Product>()
            .WithMany()
            .HasForeignKey(v => v.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Ignore(v => v.DomainEvents);
    }
}
