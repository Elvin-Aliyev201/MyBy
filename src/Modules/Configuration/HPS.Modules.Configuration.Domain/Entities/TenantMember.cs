using System.Text.Json;
using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Domain.Entities;

public sealed class TenantMember : Entity, IAuditableEntity
{
    private TenantMember()
    {
    }

    private TenantMember(
        Guid id,
        Guid tenantId,
        Guid userId,
        TenantMemberRole role,
        string permissionsJson,
        Guid invitedByUserId)
        : base(id)
    {
        TenantId = tenantId;
        UserId = userId;
        Role = role;
        PermissionsJson = permissionsJson;
        Status = TenantMemberStatus.Active;
        InvitedByUserId = invitedByUserId;
    }

    public Guid TenantId { get; private set; }
    public Guid UserId { get; private set; }
    public TenantMemberRole Role { get; private set; }
    public string PermissionsJson { get; private set; } = "[]";
    public TenantMemberStatus Status { get; private set; }
    public Guid InvitedByUserId { get; private set; }
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public static TenantMember Create(
        Guid tenantId,
        Guid userId,
        TenantMemberRole role,
        IReadOnlyCollection<string> permissions,
        Guid invitedByUserId)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (userId == Guid.Empty)
        {
            throw new ArgumentException("User id cannot be empty.", nameof(userId));
        }

        if (invitedByUserId == Guid.Empty)
        {
            throw new ArgumentException("Invited by user id cannot be empty.", nameof(invitedByUserId));
        }

        var normalizedJson = SerializePermissions(permissions);
        return new TenantMember(Guid.NewGuid(), tenantId, userId, role, normalizedJson, invitedByUserId);
    }

    public void UpdateAccess(
        TenantMemberRole role,
        IReadOnlyCollection<string> permissions,
        TenantMemberStatus status)
    {
        Role = role;
        PermissionsJson = SerializePermissions(permissions);
        Status = status;
    }

    public IReadOnlySet<string> GetPermissions() => ParsePermissions(PermissionsJson);

    public bool HasPermission(string permission) =>
        Status == TenantMemberStatus.Active &&
        GetPermissions().Contains(permission);

    public static IReadOnlySet<string> ParsePermissions(string? permissionsJson)
    {
        if (string.IsNullOrWhiteSpace(permissionsJson))
        {
            return new HashSet<string>(StringComparer.Ordinal);
        }

        try
        {
            var list = JsonSerializer.Deserialize<string[]>(permissionsJson);
            if (list is null || list.Length == 0)
            {
                return new HashSet<string>(StringComparer.Ordinal);
            }

            return list
                .Where(p => !string.IsNullOrWhiteSpace(p))
                .Select(p => p.Trim())
                .ToHashSet(StringComparer.Ordinal);
        }
        catch (JsonException)
        {
            return new HashSet<string>(StringComparer.Ordinal);
        }
    }

    private static string SerializePermissions(IReadOnlyCollection<string> permissions)
    {
        var distinct = permissions
            .Where(p => !string.IsNullOrWhiteSpace(p))
            .Select(p => p.Trim())
            .Distinct(StringComparer.Ordinal)
            .OrderBy(p => p, StringComparer.Ordinal)
            .ToArray();

        return JsonSerializer.Serialize(distinct);
    }
}
