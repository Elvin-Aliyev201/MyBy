using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Presentation.Requests;

public sealed record AddTenantMemberRequest(
    string Email,
    TenantMemberRole Role,
    IReadOnlyList<string>? Permissions);

public sealed record UpdateTenantMemberRequest(
    TenantMemberRole Role,
    IReadOnlyList<string> Permissions,
    TenantMemberStatus Status);
