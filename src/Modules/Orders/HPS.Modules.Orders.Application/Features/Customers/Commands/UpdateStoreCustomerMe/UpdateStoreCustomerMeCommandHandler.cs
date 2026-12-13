using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.UpdateStoreCustomerMe;

public sealed class UpdateStoreCustomerMeCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    IStoreCustomerRepository storeCustomerRepository,
    IOrderRepository orderRepository,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<UpdateStoreCustomerMeCommand, StoreCustomerMeResponse>
{
    public async Task<Result<StoreCustomerMeResponse>> HandleAsync(
        UpdateStoreCustomerMeCommand command,
        CancellationToken cancellationToken)
    {
        var guardResult = await StoreModuleGuardHelper.EnsureCustomersEnabledAsync(
            tenantLookupService,
            storeConfigReader,
            command.StoreSlug,
            cancellationToken);

        if (guardResult.IsFailure)
        {
            return guardResult.Error;
        }

        var tenantId = guardResult.Value;
        var customer = await storeCustomerRepository.GetBySessionTokenAsync(
            tenantId,
            command.SessionToken.Trim(),
            dateTimeProvider.UtcNow,
            cancellationToken);

        if (customer is null)
        {
            return OrdersErrors.CustomerSessionInvalid;
        }

        customer.UpdateProfile(
            command.FullName,
            command.Phone,
            command.DefaultAddress);

        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        var orders = await orderRepository.GetByStoreCustomerIdAsNoTrackingAsync(
            tenantId,
            customer.Id,
            cancellationToken);

        return customer.ToStoreCustomerMeResponse(orders);
    }
}
