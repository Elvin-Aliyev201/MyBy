using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Identity.Presentation.DependencyInjection;

public static class IdentityPresentationExtensions
{
    public static IMvcBuilder AddIdentityPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(IdentityPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
