using HPS.BuildingBlocks.Infrastructure.DependencyInjection;
using HPS.BuildingBlocks.Infrastructure.Persistence;
using HPS.Modules.Payments.Application.Abstractions;
using HPS.Modules.Payments.Infrastructure.Constants;
using HPS.Modules.Payments.Infrastructure.Persistence;
using HPS.Modules.Payments.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Payments.Infrastructure.DependencyInjection;

public static class PaymentsInfrastructureExtensions
{
    private const string DefaultConnectionName = "DefaultConnection";

    public static IServiceCollection AddPaymentsInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        ArgumentNullException.ThrowIfNull(configuration);

        services.AddBuildingBlocksInfrastructure();

        _ = configuration.GetConnectionString(DefaultConnectionName)
            ?? throw new InvalidOperationException($"Connection string '{DefaultConnectionName}' is not configured.");

        services.AddDbContext<PaymentsDbContext>((sp, options) =>
        {
            var auditableInterceptor = sp.GetRequiredService<AuditableEntityInterceptor>();
            var sharedScope = sp.GetRequiredService<SharedDbConnectionScope>();
            options.UseSqlServer(
                    sharedScope.Connection,
                    sql => sql.MigrationsHistoryTable(
                        PaymentsSchemas.MigrationsHistoryTable,
                        PaymentsSchemas.Schema))
                .AddInterceptors(auditableInterceptor);
        });

        services.AddSingleton<IPaymentSecretProtector, AesGcmPaymentSecretProtector>();
        services.AddSingleton<IPaymentGatewayProvider, CardTransferGatewayProvider>();
        services.AddSingleton<IPaymentGatewayFactory, PaymentGatewayFactory>();
        services.AddScoped<IPaymentsService, PaymentsService>();
        return services;
    }
}
