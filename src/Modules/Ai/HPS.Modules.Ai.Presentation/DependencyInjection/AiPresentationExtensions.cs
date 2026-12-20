using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Ai.Presentation.DependencyInjection;

public static class AiPresentationExtensions
{
    public static IMvcBuilder AddAiPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(AiPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
