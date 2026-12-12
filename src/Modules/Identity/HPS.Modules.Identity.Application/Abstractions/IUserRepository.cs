using HPS.BuildingBlocks.Application.Data;
using HPS.Modules.Identity.Domain.Entities;
using HPS.Modules.Identity.Domain.Enums;

namespace HPS.Modules.Identity.Application.Abstractions;

public interface IUserRepository : IRepository<User>
{
    Task<User?> GetByEmailAsync(string email, CancellationToken cancellationToken = default);
    Task<bool> ExistsByEmailAsync(string email, CancellationToken cancellationToken = default);
    Task<User?> GetByExternalLoginAsync(AuthProvider provider, string providerKey, CancellationToken cancellationToken = default);
}
