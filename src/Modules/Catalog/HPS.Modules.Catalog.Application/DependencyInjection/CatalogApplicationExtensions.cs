using HPS.BuildingBlocks.Application.DependencyInjection;
using HPS.Modules.Catalog.Application.Abstractions;
using HPS.Modules.Catalog.Application.Validation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace HPS.Modules.Catalog.Application.DependencyInjection;

public static class CatalogApplicationExtensions
{
    public static IServiceCollection AddCatalogApplication(this IServiceCollection services)
    {
        services.AddApplicationAssembly(typeof(CatalogApplicationExtensions).Assembly);
        services.TryAddSingleton<IAttributeValueValidator, AttributeValueValidator>();
        return services;
    }
}
