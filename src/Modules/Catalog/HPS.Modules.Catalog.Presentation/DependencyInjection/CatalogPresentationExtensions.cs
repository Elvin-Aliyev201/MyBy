using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Catalog.Presentation.DependencyInjection;

public static class CatalogPresentationExtensions
{
    public static IMvcBuilder AddCatalogPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(CatalogPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
