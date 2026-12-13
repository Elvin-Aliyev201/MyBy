using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Configuration.Presentation.DependencyInjection;

public static class ConfigurationPresentationExtensions
{
    public static IMvcBuilder AddConfigurationPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(ConfigurationPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
