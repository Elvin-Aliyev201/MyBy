using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Domain.Entities;
using HPS.Modules.Identity.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace HPS.Modules.Identity.Infrastructure.Persistence.Repositories;

internal sealed class UserRepository(IdentityDbContext dbContext)
    : EfRepository<User, IdentityDbContext>(dbContext), IUserRepository
{
    public async Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = NormalizeEmail(email);
        return await DbSet.FirstOrDefaultAsync(u => u.NormalizedEmail == normalizedEmail, cancellationToken);
    }

    public async Task<bool> ExistsByEmailAsync(string email, CancellationToken cancellationToken = default)
    {
        var normalizedEmail = NormalizeEmail(email);
        return await DbSet.AsNoTracking().AnyAsync(u => u.NormalizedEmail == normalizedEmail, cancellationToken);
    }

    public async Task<User?> GetByExternalLoginAsync(
        AuthProvider provider,
        string providerKey,
        CancellationToken cancellationToken = default)
    {
        var normalizedKey = providerKey.Trim();
        return await DbSet
            .AsNoTracking()
            .FirstOrDefaultAsync(
                u => u.ExternalLogins.Any(el => el.Provider == provider && el.ProviderKey == normalizedKey),
                cancellationToken);
    }

    private static string NormalizeEmail(string email) => email.Trim().ToUpperInvariant();
}
