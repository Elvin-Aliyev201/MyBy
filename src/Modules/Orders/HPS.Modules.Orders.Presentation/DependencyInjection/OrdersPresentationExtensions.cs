using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Orders.Presentation.DependencyInjection;

public static class OrdersPresentationExtensions
{
    public static IMvcBuilder AddOrdersPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(OrdersPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
