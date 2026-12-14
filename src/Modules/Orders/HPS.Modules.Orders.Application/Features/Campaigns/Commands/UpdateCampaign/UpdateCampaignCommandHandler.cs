using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Campaigns.Commands.UpdateCampaign;

public sealed class UpdateCampaignCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    ICampaignRepository campaignRepository,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<UpdateCampaignCommand, CampaignResponse>
{
    private const string AuditActionCampaignUpdated = "campaign.updated";
    private const string AuditEntityCampaign = "Campaign";

    public async Task<Result<CampaignResponse>> HandleAsync(
        UpdateCampaignCommand command,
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

        if (EnsureUtc(command.EndsAtUtc) <= EnsureUtc(command.StartsAtUtc))
        {
            return OrdersErrors.CampaignInvalidWindow;
        }

        var campaign = await campaignRepository.GetByIdForTenantAsync(
            command.TenantId,
            command.CampaignId,
            cancellationToken);

        if (campaign is null)
        {
            return OrdersErrors.CampaignNotFound;
        }

        campaign.Update(
            command.Name,
            command.Description,
            command.BadgeText,
            command.DiscountType,
            command.DiscountValue,
            command.MinOrderAmount,
            command.StartsAtUtc,
            command.EndsAtUtc,
            command.IsFlashSale,
            command.IsActive,
            command.Priority);

        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionCampaignUpdated,
                AuditEntityCampaign,
                campaign.Id.ToString(),
                campaign.Name,
                cancellationToken);
        }

        return campaign.ToCampaignResponse(dateTimeProvider.UtcNow);
    }

    private static DateTime EnsureUtc(DateTime value) =>
        value.Kind switch
        {
            DateTimeKind.Utc => value,
            DateTimeKind.Local => DateTime.SpecifyKind(value.ToUniversalTime(), DateTimeKind.Utc),
            _ => DateTime.SpecifyKind(value, DateTimeKind.Utc)
        };
}
