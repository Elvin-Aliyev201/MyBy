using HPS.Modules.Ai.Domain.Entities;
using HPS.Modules.Ai.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Ai.Infrastructure.Persistence.Configurations;

internal sealed class AiExecutionRunConfiguration : IEntityTypeConfiguration<AiExecutionRun>
{
    public void Configure(EntityTypeBuilder<AiExecutionRun> builder)
    {
        builder.ToTable(AiSchemas.ExecutionRunsTable);

        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();

        builder.Property(x => x.SessionId).IsRequired();
        builder.Property(x => x.TenantId).IsRequired();

        builder.Property(x => x.Mode)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(x => x.RepairAttempts).IsRequired();
        builder.Property(x => x.AppliedConfigVersionId);
        builder.Property(x => x.CreatedCategoriesCount).IsRequired();
        builder.Property(x => x.CreatedBrandsCount).IsRequired();
        builder.Property(x => x.CreatedProductsCount).IsRequired();
        builder.Property(x => x.CreatedAtUtc).IsRequired();

        builder.HasIndex(x => new { x.TenantId, x.CreatedAtUtc });
        builder.HasIndex(x => new { x.SessionId, x.CreatedAtUtc });
        builder.Ignore(x => x.DomainEvents);
    }
}
