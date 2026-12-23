using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Configurations;

internal sealed class TenantAuditLogConfiguration : IEntityTypeConfiguration<TenantAuditLog>
{
    public void Configure(EntityTypeBuilder<TenantAuditLog> builder)
    {
        builder.ToTable(ConfigurationSchemas.TenantAuditLogsTable);

        builder.HasKey(l => l.Id);
        builder.Property(l => l.Id).ValueGeneratedNever();

        builder.Property(l => l.TenantId).IsRequired();
        builder.Property(l => l.ActorUserId).IsRequired();

        builder.Property(l => l.Action)
            .IsRequired()
            .HasMaxLength(80);

        builder.Property(l => l.EntityType)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(l => l.EntityId)
            .HasMaxLength(128);

        builder.Property(l => l.Summary)
            .HasMaxLength(500);

        builder.Property(l => l.CreatedAtUtc).IsRequired();

        builder.HasIndex(l => new { l.TenantId, l.CreatedAtUtc });

        builder.Ignore(l => l.DomainEvents);
    }
}
