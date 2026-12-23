using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.Analytics.Domain.Errors;

public static class AnalyticsErrors
{
    public static readonly Error TenantNotFound = Error.NotFound(
        "Analytics.TenantNotFound",
        "The requested tenant was not found.");

    public static readonly Error TenantAccessDenied = Error.Forbidden(
        "Analytics.TenantAccessDenied",
        "You do not have permission to view store analytics.");

    public static readonly Error Unauthorized = Error.Unauthorized(
        "Analytics.Unauthorized",
        "Authentication is required.");

    public static readonly Error InvalidDateRange = Error.Validation(
        "Analytics.InvalidDateRange",
        "Allowed range values are 7d, 30d, 90d, ytd, and all.");
}
