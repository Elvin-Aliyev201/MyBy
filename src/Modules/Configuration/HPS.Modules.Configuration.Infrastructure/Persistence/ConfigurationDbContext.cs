using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Configuration.Domain.Entities;
using HPS.Modules.Configuration.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Configuration.Infrastructure.Persistence;

public sealed class ConfigurationDbContext : DbContext
{
    public ConfigurationDbContext(
        DbContextOptions<ConfigurationDbContext> options,
        SharedDbConnectionScope? sharedScope = null)
        : base(options)
    {
        sharedScope?.Enlist(this);
    }
    public DbSet<Tenant> Tenants => Set<Tenant>();
    public DbSet<StoreConfigVersion> StoreConfigVersions => Set<StoreConfigVersion>();
    public DbSet<LayoutSlot> LayoutSlots => Set<LayoutSlot>();
    public DbSet<TranslationEntry> TranslationEntries => Set<TranslationEntry>();
    public DbSet<TenantMember> TenantMembers => Set<TenantMember>();
    public DbSet<TenantAuditLog> TenantAuditLogs => Set<TenantAuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(ConfigurationSchemas.Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ConfigurationDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
