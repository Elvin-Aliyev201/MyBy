using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Application.Contracts;
using HPS.Modules.Orders.Application.Features.Common;
using HPS.Modules.Orders.Domain.Entities;
using HPS.Modules.Orders.Domain.Errors;

namespace HPS.Modules.Orders.Application.Features.Customers.Commands.RegisterStoreCustomer;

public sealed class RegisterStoreCustomerCommandHandler(
    ITenantLookupService tenantLookupService,
    IStoreConfigReader storeConfigReader,
    IStoreCustomerRepository storeCustomerRepository,
    ICustomerPasswordHasher customerPasswordHasher,
    IOrdersUnitOfWork ordersUnitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<RegisterStoreCustomerCommand, StoreCustomerAuthResponse>
{
    public async Task<Result<StoreCustomerAuthResponse>> HandleAsync(
        RegisterStoreCustomerCommand command,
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

        var emailExists = await storeCustomerRepository.ExistsByEmailAsync(
            tenantId,
            normalizedEmail,
            cancellationToken);

        if (emailExists)
        {
            return OrdersErrors.CustomerEmailAlreadyExists;
        }

        var passwordHash = customerPasswordHasher.Hash(command.Password);
        var rawToken = CustomerSessionTokenGenerator.Generate();
        var tokenHash = CustomerSessionTokenGenerator.HashToken(rawToken);
        var expiresAtUtc = dateTimeProvider.UtcNow.AddDays(OrdersApplicationConstants.CustomerSessionExpirationDays);

        var customer = StoreCustomer.Create(
            tenantId,
            command.FullName,
            command.Email,
            command.Phone,
            passwordHash,
            command.DefaultAddress,
            tokenHash,
            expiresAtUtc);

        storeCustomerRepository.Add(customer);
        await ordersUnitOfWork.SaveChangesAsync(cancellationToken);

        return customer.ToStoreCustomerAuthResponse(rawToken);
    }
}
