using HPS.Modules.Identity.Domain.Entities;
using HPS.Modules.Identity.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Identity.Infrastructure.Persistence.Configurations;

internal sealed class ExternalLoginConfiguration : IEntityTypeConfiguration<ExternalLogin>
{
    public void Configure(EntityTypeBuilder<ExternalLogin> builder)
    {
        builder.ToTable(IdentitySchemas.ExternalLogins);

        builder.HasKey(el => el.Id);
        builder.Property(el => el.Id).ValueGeneratedNever();

        builder.Property(el => el.UserId)
            .IsRequired();

        builder.Property(el => el.Provider)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(el => el.ProviderKey)
            .IsRequired()
            .HasMaxLength(256);

        builder.Property(el => el.Email)
            .IsRequired()
            .HasMaxLength(256);

        builder.Property(el => el.LinkedAtUtc)
            .IsRequired();

        builder.HasIndex(el => new { el.Provider, el.ProviderKey })
            .IsUnique();

        builder.HasIndex(el => el.UserId);

        builder.Ignore(el => el.DomainEvents);
    }
}
