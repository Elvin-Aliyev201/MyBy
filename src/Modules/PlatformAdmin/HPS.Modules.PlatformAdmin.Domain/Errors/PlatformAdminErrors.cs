using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Modules.PlatformAdmin.Domain.Errors;

public static class PlatformAdminErrors
{
    public static readonly Error SettingNotFound = Error.NotFound(
        "PlatformAdmin.SettingNotFound",
        "The requested platform setting was not found.");

    public static readonly Error TenantNotFound = Error.NotFound(
        "PlatformAdmin.TenantNotFound",
        "The requested tenant was not found.");

    public static readonly Error ConfigVersionNotFound = Error.NotFound(
        "PlatformAdmin.ConfigVersionNotFound",
        "The requested configuration version was not found.");

    public static readonly Error UserNotFound = Error.NotFound(
        "PlatformAdmin.UserNotFound",
        "The requested user was not found.");

    public static readonly Error InvalidRole = Error.Validation(
        "PlatformAdmin.InvalidRole",
        "The specified platform role is invalid.");

    public static readonly Error CannotDemoteSelf = Error.Validation(
        "PlatformAdmin.CannotDemoteSelf",
        "You cannot remove your own SuperAdmin role.");

    public static readonly Error CannotDemoteLastSuperAdmin = Error.Conflict(
        "PlatformAdmin.CannotDemoteLastSuperAdmin",
        "Cannot remove SuperAdmin role from the last active SuperAdmin.");

    public static readonly Error CannotSuspendSelf = Error.Validation(
        "PlatformAdmin.CannotSuspendSelf",
        "You cannot suspend your own account.");

    public static readonly Error InvalidReason = Error.Validation(
        "PlatformAdmin.InvalidReason",
        "A reason is required for this administrative action.");

    public static readonly Error CannotRollbackToDraft = Error.Validation(
        "PlatformAdmin.CannotRollbackToDraft",
        "Cannot roll back to a draft configuration version.");
}
