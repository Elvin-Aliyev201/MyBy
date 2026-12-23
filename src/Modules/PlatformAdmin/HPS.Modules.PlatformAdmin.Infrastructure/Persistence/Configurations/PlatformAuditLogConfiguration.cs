using HPS.Modules.PlatformAdmin.Domain.Entities;
using HPS.Modules.PlatformAdmin.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Persistence.Configurations;

internal sealed class PlatformAuditLogConfiguration : IEntityTypeConfiguration<PlatformAuditLog>
{
    public void Configure(EntityTypeBuilder<PlatformAuditLog> builder)
    {
        builder.ToTable(PlatformAdminSchemas.AuditLogs);

        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();

        builder.Property(x => x.ActorUserId)
            .IsRequired();

        builder.Property(x => x.ActorEmail)
            .IsRequired()
            .HasMaxLength(256);

        builder.Property(x => x.Action)
            .IsRequired()
            .HasMaxLength(100);

        builder.Property(x => x.TargetType)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(x => x.TargetId)
            .HasMaxLength(128);

        builder.Property(x => x.Reason)
            .HasMaxLength(500);

        builder.Property(x => x.MetadataJson)
            .HasMaxLength(4000);

        builder.Property(x => x.CorrelationId)
            .HasMaxLength(128);

        builder.Property(x => x.CreatedAtUtc)
            .IsRequired();

        builder.HasIndex(x => x.CreatedAtUtc);
        builder.HasIndex(x => x.Action);
        builder.Ignore(x => x.DomainEvents);
    }
}
