using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Commands.DeleteCampaign;

public sealed class DeleteCampaignCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICampaignRepository campaignRepository,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<DeleteCampaignCommand>
{
    private const string AuditActionCampaignDeleted = "campaign.deleted";
    private const string AuditEntityCampaign = "Campaign";

    public async Task<Result> HandleAsync(
        DeleteCampaignCommand command,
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

        var campaignName = campaign.Name;
        var campaignId = campaign.Id;

        campaignRepository.Remove(campaign);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionCampaignDeleted,
                AuditEntityCampaign,
                campaignId.ToString(),
                campaignName,
                cancellationToken);
        }

        return Result.Success();
    }
}
