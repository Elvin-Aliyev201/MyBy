using HPS.Modules.Ai.Domain.Entities;
using HPS.Modules.Ai.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Ai.Infrastructure.Persistence.Configurations;

internal sealed class AiBuildSessionConfiguration : IEntityTypeConfiguration<AiBuildSession>
{
    public void Configure(EntityTypeBuilder<AiBuildSession> builder)
    {
        builder.ToTable(AiSchemas.BuildSessionsTable);

        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();

        builder.Property(x => x.TenantId).IsRequired();
        builder.Property(x => x.CreatedByUserId).IsRequired();

        builder.Property(x => x.Title)
            .HasMaxLength(200)
            .IsRequired();

        builder.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(x => x.LatestPlanJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(x => x.LatestCatalogBlueprintJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(x => x.LatestDiffSummaryJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(x => x.AppliedConfigVersionId);
        builder.Property(x => x.CreatedAtUtc).IsRequired();
        builder.Property(x => x.UpdatedAtUtc);

        builder.HasIndex(x => new { x.TenantId, x.CreatedAtUtc });
        builder.Ignore(x => x.DomainEvents);

        builder.HasMany(x => x.Messages)
            .WithOne()
            .HasForeignKey(m => m.SessionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasMany(x => x.Runs)
            .WithOne()
            .HasForeignKey(r => r.SessionId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(x => x.Messages)
            .HasField("_messages")
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.Navigation(x => x.Runs)
            .HasField("_runs")
            .UsePropertyAccessMode(PropertyAccessMode.Field);
    }
}
