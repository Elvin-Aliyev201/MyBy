using System.Reflection;
using FluentValidation;
using HPS.BuildingBlocks.Application.Behaviors;
using HPS.BuildingBlocks.Application.Messaging;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace HPS.BuildingBlocks.Application.DependencyInjection;

public static class BuildingBlocksApplicationExtensions
{
    public static IServiceCollection AddBuildingBlocksApplication(
        this IServiceCollection services,
        params Assembly[] assemblies)
    {
        services.TryAddScoped<ISender, Sender>();
        services.TryAddTransient(typeof(IPipelineBehavior<,>), typeof(ValidationPipelineBehavior<,>));

        foreach (var assembly in assemblies.Distinct())
        {
            services.AddApplicationAssembly(assembly);
        }

        return services;
    }

    public static IServiceCollection AddApplicationAssembly(
        this IServiceCollection services,
        Assembly assembly)
    {
        services.AddValidatorsFromAssembly(assembly, includeInternalTypes: true);
        RegisterHandlers(services, assembly);
        return services;
    }

    private static void RegisterHandlers(IServiceCollection services, Assembly assembly)
    {
        var handlerInterfaces = new[]
        {
            typeof(ICommandHandler<>),
            typeof(ICommandHandler<,>),
            typeof(IQueryHandler<,>)
        };

        var types = assembly
            .GetTypes()
            .Where(t => t is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false });

        foreach (var implementationType in types)
        {
            var interfaces = implementationType
                .GetInterfaces()
                .Where(i => i.IsGenericType && handlerInterfaces.Contains(i.GetGenericTypeDefinition()));

            foreach (var serviceType in interfaces)
            {
                services.TryAddScoped(serviceType, implementationType);
            }
        }
    }
}
