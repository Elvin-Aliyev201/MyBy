using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.UpdateCustomerCrm;

public sealed class UpdateCustomerCrmCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IStoreCustomerRepository storeCustomerRepository,
    IOrderRepository orderRepository,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<UpdateCustomerCrmCommand, AdminCustomerDetailResponse>
{
    private const string AuditActionCustomerCrmUpdated = "customer.crm_updated";
    private const string AuditEntityStoreCustomer = "StoreCustomer";

    public async Task<Result<AdminCustomerDetailResponse>> HandleAsync(
        UpdateCustomerCrmCommand command,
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

        var customer = await storeCustomerRepository.GetByIdForTenantAsync(
            command.TenantId,
            command.CustomerId,
            cancellationToken);

        if (customer is null)
        {
            return OrdersErrors.CustomerNotFound;
        }

        customer.UpdateCrmProfile(command.Tags, command.AdminNotes);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionCustomerCrmUpdated,
                AuditEntityStoreCustomer,
                customer.Id.ToString(),
                $"{customer.Email} (tags: {customer.GetTags().Count})",
                cancellationToken);
        }

        var orders = await orderRepository.GetByStoreCustomerIdAsNoTrackingAsync(
            command.TenantId,
            customer.Id,
            cancellationToken);

        return customer.ToAdminCustomerDetailResponse(orders);
    }
}
