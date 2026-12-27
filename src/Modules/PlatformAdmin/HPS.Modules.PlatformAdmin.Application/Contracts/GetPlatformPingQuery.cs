using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.PlatformAdmin.Application.Contracts;

public sealed record GetPlatformPingQuery : IQuery<PlatformPingResponse>;
