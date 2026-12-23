using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Payments.Domain.Entities;
using HPS.Modules.Payments.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Payments.Infrastructure.Persistence;

public sealed class PaymentsDbContext : DbContext
{
    public PaymentsDbContext(
        DbContextOptions<PaymentsDbContext> options,
        SharedDbConnectionScope? sharedScope = null)
        : base(options)
    {
        sharedScope?.Enlist(this);
    }

    public DbSet<PlatformPaymentConfig> PlatformConfigs => Set<PlatformPaymentConfig>();
    public DbSet<MerchantPaymentConfig> MerchantConfigs => Set<MerchantPaymentConfig>();
    public DbSet<PaymentCard> Cards => Set<PaymentCard>();
    public DbSet<PaymentTransaction> Transactions => Set<PaymentTransaction>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(PaymentsSchemas.Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PaymentsDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
