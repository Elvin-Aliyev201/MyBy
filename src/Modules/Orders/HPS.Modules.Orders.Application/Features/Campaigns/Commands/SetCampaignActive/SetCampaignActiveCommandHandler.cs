using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Commands.SetCampaignActive;

public sealed class SetCampaignActiveCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICampaignRepository campaignRepository,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<SetCampaignActiveCommand, CampaignResponse>
{
    private const string AuditActionCampaignStatusChanged = "campaign.status_changed";
    private const string AuditEntityCampaign = "Campaign";

    public async Task<Result<CampaignResponse>> HandleAsync(
        SetCampaignActiveCommand command,
        CancellationToken cancellationToken)
    {
        var authResult = await OrdersTenantAuthorizationHelper.GetAuthorizedTenantAsync(
            tenantLookupService,
            currentUserContext,
            command.TenantId,
            cancellationToken,
            TenantPermissions.OrdersManage);

        if (authResult.IsFailure)
        {
            return authResult.Error;
        }

        var campaign = await campaignRepository.GetByIdForTenantAsync(
            command.TenantId,
            command.CampaignId,
            cancellationToken);

        if (campaign is null)
        {
            return OrdersErrors.CampaignNotFound;
        }

        campaign.SetActive(command.IsActive);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionCampaignStatusChanged,
                AuditEntityCampaign,
                campaign.Id.ToString(),
                $"{campaign.Name} -> {(command.IsActive ? "Active" : "Inactive")}",
                cancellationToken);
        }

        return campaign.ToCampaignResponse(dateTimeProvider.UtcNow);
    }
}
