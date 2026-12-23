using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.DeleteCustomer;

public sealed class DeleteCustomerCommandHandler(
    ITenantLookupService tenantLookupService,
    ICurrentUserContext currentUserContext,
    IStoreCustomerRepository storeCustomerRepository,
    ITenantAuditLogger auditLogger,
    IOrdersUnitOfWork ordersUnitOfWork)
    : ICommandHandler<DeleteCustomerCommand>
{
    private const string AuditActionCustomerDeleted = "customer.deleted";
    private const string AuditEntityStoreCustomer = "StoreCustomer";

    public async Task<Result> HandleAsync(
        DeleteCustomerCommand command,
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

        var emailSnapshot = customer.Email;
        storeCustomerRepository.Remove(customer);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        if (currentUserContext.UserId is { } actorUserId && actorUserId != Guid.Empty)
        {
            await auditLogger.LogAsync(
                command.TenantId,
                actorUserId,
                AuditActionCustomerDeleted,
                AuditEntityStoreCustomer,
                command.CustomerId.ToString(),
                emailSnapshot,
                cancellationToken);
        }

        return Result.Success();
    }
}
