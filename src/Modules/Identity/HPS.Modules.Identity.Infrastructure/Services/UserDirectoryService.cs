using HPS.BuildingBlocks.Application.Abstractions;
using HPS.Modules.Identity.Domain.Enums;
using HPS.Modules.Identity.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Identity.Infrastructure.Services;

public sealed class UserDirectoryService(IdentityDbContext dbContext) : IUserDirectoryService
{
    public async Task<UserDirectoryEntry?> FindByEmailAsync(
        string email,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(email))
        {
            return null;
        }

        var normalized = email.Trim().ToUpperInvariant();

        return await dbContext.Users
            .AsNoTracking()
            .Where(u => u.NormalizedEmail == normalized)
            .Select(u => new UserDirectoryEntry(
                u.Id,
                u.Email,
                u.FullName,
                u.AvatarUrl,
                u.Status == UserStatus.Active))
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Guid, UserDirectoryEntry>> GetByIdsAsync(
        IReadOnlyCollection<Guid> userIds,
        CancellationToken cancellationToken = default)
    {
        if (userIds.Count == 0)
        {
            return new Dictionary<Guid, UserDirectoryEntry>();
        }

        var distinctIds = userIds
            .Where(id => id != Guid.Empty)
            .Distinct()
            .ToArray();

        if (distinctIds.Length == 0)
        {
            return new Dictionary<Guid, UserDirectoryEntry>();
        }

        var entries = await dbContext.Users
            .AsNoTracking()
            .Where(u => distinctIds.Contains(u.Id))
            .Select(u => new UserDirectoryEntry(
                u.Id,
                u.Email,
                u.FullName,
                u.AvatarUrl,
                u.Status == UserStatus.Active))
            .ToListAsync(cancellationToken);

        return entries.ToDictionary(e => e.Id);
    }
}
