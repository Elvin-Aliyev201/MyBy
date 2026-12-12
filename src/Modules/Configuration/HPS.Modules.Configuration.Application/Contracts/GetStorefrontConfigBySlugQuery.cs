using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record GetStorefrontConfigBySlugQuery(string Slug) : IQuery<StorefrontConfigResponse>;
