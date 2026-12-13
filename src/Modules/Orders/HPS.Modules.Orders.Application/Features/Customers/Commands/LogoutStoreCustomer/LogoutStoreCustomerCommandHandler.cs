using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.LogoutStoreCustomer;

public sealed class LogoutStoreCustomerCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    IStoreCustomerRepository storeCustomerRepository,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<LogoutStoreCustomerCommand>
{
    public async Task<Result> HandleAsync(
        LogoutStoreCustomerCommand command,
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

        customer.RevokeSession();
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
