using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Configurations;

internal sealed class StoreConfigVersionConfiguration : IEntityTypeConfiguration<StoreConfigVersion>
{
    public void Configure(EntityTypeBuilder<StoreConfigVersion> builder)
    {
        builder.ToTable(ConfigurationSchemas.StoreConfigVersionsTable);

        builder.HasKey(v => v.Id);
        builder.Property(v => v.Id).ValueGeneratedNever();

        builder.Property(v => v.TenantId)
            .IsRequired();

        builder.Property(v => v.VersionNumber)
            .IsRequired();

        builder.HasIndex(v => new { v.TenantId, v.VersionNumber })
            .IsUnique();

        builder.HasIndex(v => v.TenantId)
            .IsUnique()
            .HasFilter("[Status] = 'Published'")
            .HasDatabaseName("UX_StoreConfigVersions_TenantId_Published");

        builder.Property(v => v.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(v => v.ConfigJson)
            .IsRequired()
            .HasColumnType("nvarchar(max)");

        builder.Property(v => v.ValidationErrorsJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(v => v.PublishedAtUtc);

        builder.Property(v => v.RowVersion)
            .IsRowVersion();

        builder.Property(v => v.CreatedAtUtc)
            .IsRequired();

        builder.Property(v => v.UpdatedAtUtc);

        builder.Ignore(v => v.IsEditable);
        builder.Ignore(v => v.DomainEvents);

        builder.HasOne<Tenant>()
            .WithMany()
            .HasForeignKey(v => v.TenantId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
