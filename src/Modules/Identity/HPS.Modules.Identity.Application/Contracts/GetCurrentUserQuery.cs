using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record GetCurrentUserQuery(Guid UserId) : IQuery<UserProfileResponse>;
