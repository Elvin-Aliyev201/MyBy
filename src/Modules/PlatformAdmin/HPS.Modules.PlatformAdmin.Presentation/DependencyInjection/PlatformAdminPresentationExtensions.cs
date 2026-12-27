using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.PlatformAdmin.Presentation.DependencyInjection;

public static class PlatformAdminPresentationExtensions
{
    public static IMvcBuilder AddPlatformAdminPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(PlatformAdminPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
