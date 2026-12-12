using HPS.BuildingBlocks.Application.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Identity.Application.DependencyInjection;

public static class IdentityApplicationExtensions
{
    public static IServiceCollection AddIdentityApplication(this IServiceCollection services)
    {
        return services.AddApplicationAssembly(typeof(IdentityApplicationExtensions).Assembly);
    }
}
