namespace HPS.BuildingBlocks.Application.Security;

public static class TenantPermissions
{
    public const string CatalogRead = "catalog.read";
    public const string CatalogManage = "catalog.manage";
    public const string OrdersRead = "orders.read";
    public const string OrdersManage = "orders.manage";
    public const string StudioRead = "studio.read";
    public const string StudioManage = "studio.manage";
    public const string SettingsManage = "settings.manage";
    public const string TeamManage = "team.manage";
    public const string AnalyticsView = "analytics.view";
    public const string PaymentsManage = "payments.manage";

    public static readonly IReadOnlySet<string> All = new HashSet<string>(StringComparer.Ordinal)
    {
        CatalogRead,
        CatalogManage,
        OrdersRead,
        OrdersManage,
        StudioRead,
        StudioManage,
        SettingsManage,
        TeamManage,
        AnalyticsView,
        PaymentsManage
    };
}
