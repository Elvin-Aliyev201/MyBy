namespace HPS.BuildingBlocks.Application.Abstractions;

public sealed record UserDirectoryEntry(
    Guid Id,
    string Email,
    string FullName,
    string? AvatarUrl,
    bool IsActive);

public interface IUserDirectoryService
{
    Task<UserDirectoryEntry?> FindByEmailAsync(string email, CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<Guid, UserDirectoryEntry>> GetByIdsAsync(
        IReadOnlyCollection<Guid> userIds,
        CancellationToken cancellationToken = default);
}
