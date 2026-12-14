using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Analytics.Presentation.DependencyInjection;

public static class AnalyticsPresentationExtensions
{
    public static IMvcBuilder AddAnalyticsPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(AnalyticsPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
