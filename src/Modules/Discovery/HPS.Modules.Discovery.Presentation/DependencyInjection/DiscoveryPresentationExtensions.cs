using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Discovery.Presentation.DependencyInjection;

public static class DiscoveryPresentationExtensions
{
    public static IMvcBuilder AddDiscoveryPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(DiscoveryPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
