using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Ai.Domain.Entities;
using HPS.Modules.Ai.Infrastructure.Constants;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Ai.Infrastructure.Persistence;

public sealed class AiDbContext : DbContext
{
    public AiDbContext(
        DbContextOptions<AiDbContext> options,
        SharedDbConnectionScope? sharedScope = null)
        : base(options)
    {
        sharedScope?.Enlist(this);
    }

    public DbSet<AiBuildSession> BuildSessions => Set<AiBuildSession>();
    public DbSet<AiBuildMessage> BuildMessages => Set<AiBuildMessage>();
    public DbSet<AiExecutionRun> ExecutionRuns => Set<AiExecutionRun>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(AiSchemas.Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AiDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }
}
