using HPS.BuildingBlocks.Application.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Payments.Application.DependencyInjection;

public static class PaymentsApplicationExtensions
{
    public static IServiceCollection AddPaymentsApplication(this IServiceCollection services)
    {
        services.AddApplicationAssembly(typeof(PaymentsApplicationExtensions).Assembly);
        return services;
    }
}
