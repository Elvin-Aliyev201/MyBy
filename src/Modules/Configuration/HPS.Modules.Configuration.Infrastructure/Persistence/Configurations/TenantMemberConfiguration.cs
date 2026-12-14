using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Configurations;

internal sealed class TenantMemberConfiguration : IEntityTypeConfiguration<TenantMember>
{
    public void Configure(EntityTypeBuilder<TenantMember> builder)
    {
        builder.ToTable(ConfigurationSchemas.TenantMembersTable);

        builder.HasKey(m => m.Id);
        builder.Property(m => m.Id).ValueGeneratedNever();

        builder.Property(m => m.TenantId).IsRequired();
        builder.Property(m => m.UserId).IsRequired();
        builder.Property(m => m.InvitedByUserId).IsRequired();

        builder.Property(m => m.Role)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(m => m.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(m => m.PermissionsJson)
            .IsRequired()
            .HasMaxLength(2048);

        builder.Property(m => m.CreatedAtUtc).IsRequired();
        builder.Property(m => m.UpdatedAtUtc);

        builder.HasIndex(m => new { m.TenantId, m.UserId })
            .IsUnique();

        builder.HasIndex(m => new { m.UserId, m.Status });

        builder.Ignore(m => m.DomainEvents);
    }
}
