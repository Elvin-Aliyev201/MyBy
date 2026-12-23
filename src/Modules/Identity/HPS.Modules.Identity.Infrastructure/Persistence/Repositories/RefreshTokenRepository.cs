using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Identity.Infrastructure.Persistence.Repositories;

internal sealed class RefreshTokenRepository(IdentityDbContext dbContext)
    : EfRepository<RefreshToken, IdentityDbContext>(dbContext), IRefreshTokenRepository
{
    public async Task<RefreshToken?> GetByTokenHashAsync(string tokenHash, CancellationToken cancellationToken = default) =>
        await DbSet.FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, cancellationToken);

    public async Task<IReadOnlyList<RefreshToken>> GetActiveByUserIdAsync(
        Guid userId,
        DateTime utcNow,
        CancellationToken cancellationToken = default) =>
        await DbSet
            .AsNoTracking()
            .Where(rt => rt.UserId == userId && rt.RevokedAtUtc == null && rt.ExpiresAtUtc > utcNow)
            .OrderByDescending(rt => rt.CreatedAtUtc)
            .ToListAsync(cancellationToken);

    public async Task RevokeAllActiveByUserIdAsync(
        Guid userId,
        DateTime revokedAtUtc,
        string? revokedByIp,
        CancellationToken cancellationToken = default)
    {
        var activeTokens = await DbSet
            .Where(t => t.UserId == userId && t.RevokedAtUtc == null && t.ExpiresAtUtc > revokedAtUtc)
            .ToListAsync(cancellationToken);

        foreach (var token in activeTokens)
        {
            token.Revoke(revokedAtUtc, revokedByIp);
        }
    }

    public async Task<bool> TryMarkRevokedAsync(
        Guid tokenId,
        DateTime revokedAtUtc,
        string replacedByTokenHash,
        CancellationToken cancellationToken = default)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(replacedByTokenHash);

        var affected = await DbContext.Database.ExecuteSqlInterpolatedAsync(
            $"""
             UPDATE [identity].[RefreshTokens]
             SET [RevokedAtUtc] = {revokedAtUtc}, [ReplacedByTokenHash] = {replacedByTokenHash}
             WHERE [Id] = {tokenId} AND [RevokedAtUtc] IS NULL
             """,
            cancellationToken);

        return affected > 0;
    }
}
