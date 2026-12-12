using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Domain.Enums;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record ChangeTenantStatusCommand(Guid TenantId, TenantStatus Status) : ICommand<TenantResponse>;
