using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.PlatformAdmin.Domain.Entities;
using HPS.Modules.PlatformAdmin.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.PlatformAdmin.Infrastructure.Persistence;

public sealed class PlatformAdminDbContext : DbContext
{
    public PlatformAdminDbContext(
        DbContextOptions<PlatformAdminDbContext> options,
        SharedDbConnectionScope? sharedScope = null)
        : base(options)
    {
        sharedScope?.Enlist(this);
    }

    public DbSet<PlatformAuditLog> AuditLogs => Set<PlatformAuditLog>();
    public DbSet<PlatformSetting> Settings => Set<PlatformSetting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(PlatformAdminSchemas.Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(PlatformAdminDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
