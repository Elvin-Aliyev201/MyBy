using HPS.Modules.Ai.Domain.Entities;
using HPS.Modules.Ai.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Ai.Infrastructure.Persistence.Configurations;

internal sealed class AiBuildMessageConfiguration : IEntityTypeConfiguration<AiBuildMessage>
{
    public void Configure(EntityTypeBuilder<AiBuildMessage> builder)
    {
        builder.ToTable(AiSchemas.BuildMessagesTable);

        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();

        builder.Property(x => x.SessionId).IsRequired();

        builder.Property(x => x.Role)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(x => x.Content)
            .HasColumnType("nvarchar(max)")
            .IsRequired();

        builder.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(32);

        builder.Property(x => x.ValidationErrorsJson)
            .HasColumnType("nvarchar(max)");

        builder.Property(x => x.TokensUsed);
        builder.Property(x => x.LatencyMs);
        builder.Property(x => x.CreatedAtUtc).IsRequired();

        builder.HasIndex(x => new { x.SessionId, x.CreatedAtUtc });
        builder.Ignore(x => x.DomainEvents);
    }
}
