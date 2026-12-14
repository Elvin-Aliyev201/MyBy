using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Application.Features.Team.Common;

internal static class TenantRolePresets
{
    private static readonly string[] ManagerDefaults =
    [
        TenantPermissions.CatalogRead,
        TenantPermissions.CatalogManage,
        TenantPermissions.OrdersRead,
        TenantPermissions.OrdersManage,
        TenantPermissions.StudioRead,
        TenantPermissions.StudioManage,
        TenantPermissions.SettingsManage,
        TenantPermissions.AnalyticsView
    ];

    private static readonly string[] EditorDefaults =
    [
        TenantPermissions.CatalogRead,
        TenantPermissions.CatalogManage,
        TenantPermissions.StudioRead,
        TenantPermissions.StudioManage
    ];

    private static readonly string[] OrderOperatorDefaults =
    [
        TenantPermissions.CatalogRead,
        TenantPermissions.OrdersRead,
        TenantPermissions.OrdersManage
    ];

    private static readonly string[] AnalystDefaults =
    [
        TenantPermissions.CatalogRead,
        TenantPermissions.OrdersRead,
        TenantPermissions.AnalyticsView
    ];

    public static IReadOnlyList<string> GetDefaultPermissions(TenantMemberRole role) =>
        role switch
        {
            TenantMemberRole.Manager => ManagerDefaults,
            TenantMemberRole.Editor => EditorDefaults,
            TenantMemberRole.OrderOperator => OrderOperatorDefaults,
            TenantMemberRole.Analyst => AnalystDefaults,
            _ => []
        };

    public static Result<IReadOnlyList<string>> ResolvePermissions(
        TenantMemberRole role,
        IReadOnlyList<string>? requestedPermissions)
    {
        var source = requestedPermissions is { Count: > 0 }
            ? requestedPermissions
            : GetDefaultPermissions(role);

        var normalized = new List<string>(source.Count);
        var seen = new HashSet<string>(StringComparer.Ordinal);

        foreach (var raw in source)
        {
            if (string.IsNullOrWhiteSpace(raw))
            {
                continue;
            }

            var trimmed = raw.Trim();
            if (!TenantPermissions.All.Contains(trimmed))
            {
                return ConfigurationErrors.InvalidPermissionKey(trimmed);
            }

            if (seen.Add(trimmed))
            {
                normalized.Add(trimmed);
            }
        }

        normalized.Sort(StringComparer.Ordinal);
        return normalized;
    }
}
