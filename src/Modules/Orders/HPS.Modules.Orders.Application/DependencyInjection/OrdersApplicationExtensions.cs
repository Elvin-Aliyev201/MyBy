using HPS.BuildingBlocks.Application.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Orders.Application.DependencyInjection;

public static class OrdersApplicationExtensions
{
    public static IServiceCollection AddOrdersApplication(this IServiceCollection services)
    {
        services.AddApplicationAssembly(typeof(OrdersApplicationExtensions).Assembly);
        return services;
    }
}
