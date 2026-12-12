using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Presentation.Requests;

public sealed record ChangeTenantStatusRequest(TenantStatus Status);
