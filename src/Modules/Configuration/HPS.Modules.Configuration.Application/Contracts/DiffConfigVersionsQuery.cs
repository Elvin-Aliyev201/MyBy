using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record DiffConfigVersionsQuery(
    Guid TenantId,
    Guid FromVersionId,
    Guid ToVersionId) : IQuery<ConfigVersionDiffResponse>;
