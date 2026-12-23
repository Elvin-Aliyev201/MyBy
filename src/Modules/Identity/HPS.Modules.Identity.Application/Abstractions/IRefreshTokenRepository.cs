using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Identity.Domain.Entities;

namespace HPS.Modules.Identity.Application.Abstractions;

public interface IRefreshTokenRepository : IRepository<RefreshToken>
{
    Task<RefreshToken?> GetByTokenHashAsync(string tokenHash, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<RefreshToken>> GetActiveByUserIdAsync(Guid userId, DateTime utcNow, CancellationToken cancellationToken = default);
    Task RevokeAllActiveByUserIdAsync(Guid userId, DateTime revokedAtUtc, string? revokedByIp, CancellationToken cancellationToken = default);
    Task<bool> TryMarkRevokedAsync(Guid tokenId, DateTime revokedAtUtc, string replacedByTokenHash, CancellationToken cancellationToken = default);
}
