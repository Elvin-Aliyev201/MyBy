using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Analytics.Application.Contracts;

namespace HPS.Modules.Analytics.Application.Features.StoreAnalytics.Queries.GetStoreAnalyticsOverview;

public sealed record GetStoreAnalyticsOverviewQuery(Guid TenantId, string? Range)
    : IQuery<StoreAnalyticsOverviewResponse>;
