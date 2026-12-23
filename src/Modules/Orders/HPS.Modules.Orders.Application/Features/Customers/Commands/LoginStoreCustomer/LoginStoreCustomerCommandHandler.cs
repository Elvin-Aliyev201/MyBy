using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.LoginStoreCustomer;

public sealed class LoginStoreCustomerCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    IStoreCustomerRepository storeCustomerRepository,
    ICustomerPasswordHasher customerPasswordHasher,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<LoginStoreCustomerCommand, StoreCustomerAuthResponse>
{
    public async Task<Result<StoreCustomerAuthResponse>> HandleAsync(
        LoginStoreCustomerCommand command,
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
        var normalizedEmail = StoreCustomer.NormalizeEmail(command.Email);

        var customer = await storeCustomerRepository.GetByEmailAsync(
            tenantId,
            normalizedEmail,
            cancellationToken);

        if (customer is null || !customerPasswordHasher.Verify(command.Password, customer.PasswordHash))
        {
            return OrdersErrors.CustomerInvalidCredentials;
        }

        var rawToken = CustomerSessionTokenGenerator.Generate();
        var tokenHash = CustomerSessionTokenGenerator.HashToken(rawToken);
        var expiresAtUtc = dateTimeProvider.UtcNow.AddDays(OrdersApplicationConstants.CustomerSessionExpirationDays);
        customer.RotateSessionToken(tokenHash, expiresAtUtc);

        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return customer.ToStoreCustomerAuthResponse(rawToken);
    }
}
