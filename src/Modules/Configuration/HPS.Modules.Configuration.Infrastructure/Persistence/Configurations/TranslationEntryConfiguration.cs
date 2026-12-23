using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Configuration.Infrastructure.Persistence.Configurations;

internal sealed class TranslationEntryConfiguration : IEntityTypeConfiguration<TranslationEntry>
{
    public void Configure(EntityTypeBuilder<TranslationEntry> builder)
    {
        builder.ToTable(ConfigurationSchemas.TranslationEntries);

        builder.HasKey(e => e.Id);
        builder.Property(e => e.Id).ValueGeneratedNever();

        builder.Property(e => e.SourceHash)
            .IsRequired()
            .HasMaxLength(64);

        builder.Property(e => e.TargetLanguage)
            .IsRequired()
            .HasMaxLength(8);

        builder.Property(e => e.Provider)
            .IsRequired()
            .HasMaxLength(32);

        builder.Property(e => e.SourceText)
            .IsRequired()
            .HasMaxLength(2000);

        builder.Property(e => e.TranslatedText)
            .IsRequired()
            .HasMaxLength(2000);

        builder.Property(e => e.CreatedAtUtc)
            .IsRequired();

        builder.Property(e => e.UpdatedAtUtc);

        builder.HasIndex(e => new { e.SourceHash, e.TargetLanguage })
            .IsUnique();

        builder.Ignore(e => e.DomainEvents);
    }
}
