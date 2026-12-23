namespace HPS.BuildingBlocks.Application.Abstractions;

public interface ICurrentUserContext
{
    bool IsAuthenticated { get; }
    Guid? UserId { get; }
    string? Email { get; }
    Guid? TenantId { get; }
    string? PlatformRole { get; }
    bool IsSuperAdmin { get; }
}
