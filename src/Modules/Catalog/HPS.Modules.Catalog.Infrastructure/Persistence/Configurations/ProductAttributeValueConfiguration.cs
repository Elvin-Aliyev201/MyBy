using HPS.Modules.Catalog.Domain.Entities;
using HPS.Modules.Catalog.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Catalog.Infrastructure.Persistence.Configurations;

internal sealed class ProductAttributeValueConfiguration : IEntityTypeConfiguration<ProductAttributeValue>
{
    public void Configure(EntityTypeBuilder<ProductAttributeValue> builder)
    {
        builder.ToTable(CatalogSchemas.ProductAttributeValues);

        builder.HasKey(v => v.Id);
        builder.Property(v => v.Id).ValueGeneratedNever();

        builder.Property(v => v.TenantId)
            .IsRequired();

        builder.Property(v => v.ProductId)
            .IsRequired();

        builder.Property(v => v.AttributeDefinitionId)
            .IsRequired();

        builder.HasIndex(v => new { v.ProductId, v.AttributeDefinitionId })
            .IsUnique();

        builder.HasIndex(v => new { v.TenantId, v.AttributeDefinitionId, v.ValueNumber });

        builder.HasIndex(v => new { v.TenantId, v.AttributeDefinitionId, v.ValueBoolean });

        builder.HasIndex(v => new { v.TenantId, v.AttributeDefinitionId });

        builder.Property(v => v.ValueText)
            .HasMaxLength(512);

        builder.Property(v => v.ValueNumber)
            .HasColumnType("decimal(18,4)");

        builder.Property(v => v.ValueBoolean);

        builder.Property(v => v.ValueArrayJson)
            .HasColumnType("nvarchar(max)");

        builder.HasOne<ProductAttributeDefinition>()
            .WithMany()
            .HasForeignKey(v => v.AttributeDefinitionId)
            .OnDelete(DeleteBehavior.Restrict);

        builder.Ignore(v => v.DomainEvents);
    }
}
