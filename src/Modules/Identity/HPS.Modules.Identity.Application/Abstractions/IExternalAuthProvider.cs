using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Identity.Domain.Enums;

namespace HPS.Modules.Identity.Application.Abstractions;

public sealed record ExternalUserInfo(
    AuthProvider Provider,
    string ProviderKey,
    string Email,
    string FullName);

public interface IExternalAuthProvider
{
    AuthProvider Provider { get; }
    Task<Result<ExternalUserInfo>> AuthenticateAsync(string authorizationCodeOrIdToken, CancellationToken cancellationToken = default);
}
