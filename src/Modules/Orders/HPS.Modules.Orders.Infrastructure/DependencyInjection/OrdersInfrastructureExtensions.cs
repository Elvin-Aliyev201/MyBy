using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Orders.Application.Abstractions;
using HPS.Modules.Orders.Infrastructure.Concurrency;
using HPS.Modules.Orders.Infrastructure.Constants;
using HPS.Modules.Orders.Infrastructure.Persistence;
using HPS.Modules.Orders.Infrastructure.Persistence.Repositories;
using HPS.Modules.Orders.Infrastructure.Security;
using HPS.Modules.Orders.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Orders.Infrastructure.DependencyInjection;

public static class OrdersInfrastructureExtensions
{
    private const string DefaultConnectionName = "DefaultConnection";

    public static IServiceCollection AddOrdersInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddBuildingBlocksInfrastructure();

        _ = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");

        services.AddDbContext<OrdersDbContext>((sp, options) =>
        {
            var auditableInterceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
            var sharedScope = sp.GetRequiredService<SharedDbConnectionScope>();
            options.UseSqlServer(
                    sharedScope.Connection,
                    sql => sql.MigrationsHistoryTable(
                        OrdersSchemas.MigrationsHistoryTable,
                        OrdersSchemas.Schema))
                .AddInterceptors(auditableInterceptor);
        });

        services.AddSingleton<ICartSessionLock, StripedCartSessionLock>();
        services.AddScoped<ICartRepository, CartRepository>();
        services.AddScoped<IOrderRepository, OrderRepository>();
        services.AddScoped<IOrderReturnRepository, OrderReturnRepository>();
        services.AddScoped<ICouponRepository, CouponRepository>();
        services.AddScoped<ICampaignRepository, CampaignRepository>();
        services.AddScoped<IStoreCustomerRepository, StoreCustomerRepository>();
        services.AddScoped<ICustomerPasswordHasher, CustomerPasswordHasher>();
        services.AddSingleton<IOrderInvoicePdfGenerator, OrderInvoicePdfGenerator>();
        services.AddScoped<IOrdersUnitOfWork, OrdersUnitOfWork>();
        services.AddScoped<IAnalyticsOrdersReader, AnalyticsOrdersReader>();

        return services;
    }
}
