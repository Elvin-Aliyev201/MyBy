using HPS.Modules.Payments.Domain.Entities;
using HPS.Modules.Payments.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace HPS.Modules.Payments.Infrastructure.Persistence.Configurations;

internal sealed class PlatformPaymentConfigConfiguration : IEntityTypeConfiguration<PlatformPaymentConfig>
{
    public void Configure(EntityTypeBuilder<PlatformPaymentConfig> builder)
    {
        builder.ToTable(PaymentsSchemas.PlatformConfigs);
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.Provider).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.CommissionPercent).HasPrecision(5, 2).IsRequired();
        builder.Property(x => x.MerchantId).HasMaxLength(150);
        builder.Property(x => x.ApiKey).HasMaxLength(512);
        builder.Property(x => x.SecretKey).HasMaxLength(512);
        builder.Property(x => x.WebhookSecret).HasMaxLength(512);
        builder.Property(x => x.DefaultInstructions).HasMaxLength(1000);
        builder.Ignore(x => x.DomainEvents);
    }
}

internal sealed class MerchantPaymentConfigConfiguration : IEntityTypeConfiguration<MerchantPaymentConfig>
{
    public void Configure(EntityTypeBuilder<MerchantPaymentConfig> builder)
    {
        builder.ToTable(PaymentsSchemas.MerchantConfigs);
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.HasIndex(x => x.TenantId).IsUnique();
        builder.Property(x => x.CustomMerchantId).HasMaxLength(150);
        builder.Property(x => x.CustomApiKey).HasMaxLength(512);
        builder.Property(x => x.PaymentInstructions).HasMaxLength(1000);
        builder.Ignore(x => x.DomainEvents);
    }
}

internal sealed class PaymentCardConfiguration : IEntityTypeConfiguration<PaymentCard>
{
    public void Configure(EntityTypeBuilder<PaymentCard> builder)
    {
        builder.ToTable(PaymentsSchemas.Cards);
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.Property(x => x.OwnerScope).HasConversion<string>().HasMaxLength(16).IsRequired();
        builder.Property(x => x.BankName).HasMaxLength(120).IsRequired();
        builder.Property(x => x.CardHolderName).HasMaxLength(150).IsRequired();
        builder.Property(x => x.CardNumber).HasMaxLength(32).IsRequired();
        builder.Property(x => x.Last4).HasMaxLength(4).IsRequired();
        builder.Property(x => x.Iban).HasMaxLength(64);
        builder.Property(x => x.Currency).HasMaxLength(10).IsRequired();
        builder.HasIndex(x => new { x.OwnerScope, x.TenantId });
        builder.Ignore(x => x.DomainEvents);
    }
}

internal sealed class PaymentTransactionConfiguration : IEntityTypeConfiguration<PaymentTransaction>
{
    public void Configure(EntityTypeBuilder<PaymentTransaction> builder)
    {
        builder.ToTable(PaymentsSchemas.Transactions);
        builder.HasKey(x => x.Id);
        builder.Property(x => x.Id).ValueGeneratedNever();
        builder.HasIndex(x => x.OrderId).IsUnique();
        builder.HasIndex(x => new { x.TenantId, x.CreatedAtUtc });
        builder.Property(x => x.OrderNumber).HasMaxLength(64).IsRequired();
        builder.Property(x => x.Provider).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.GrossAmount).HasPrecision(18, 2).IsRequired();
        builder.Property(x => x.PlatformFeeAmount).HasPrecision(18, 2).IsRequired();
        builder.Property(x => x.MerchantNetAmount).HasPrecision(18, 2).IsRequired();
        builder.Property(x => x.Currency).HasMaxLength(10).IsRequired();
        builder.Property(x => x.DestinationBankName).HasMaxLength(120);
        builder.Property(x => x.DestinationCardNumber).HasMaxLength(32);
        builder.Property(x => x.DestinationCardHolder).HasMaxLength(150);
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Ignore(x => x.DomainEvents);
    }
}
