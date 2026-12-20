using HPS.BuildingBlocks.Application.DependencyInjection;
using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Ai.Application.DependencyInjection;

public static class AiApplicationExtensions
{
    public static IServiceCollection AddAiApplication(this IServiceCollection services)
    {
        services.AddApplicationAssembly(typeof(AiApplicationExtensions).Assembly);
        return services;
    }
}
