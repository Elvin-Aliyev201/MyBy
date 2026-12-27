using Microsoft.Extensions.DependencyInjection;

namespace HPS.Modules.Payments.Presentation.DependencyInjection;

public static class PaymentsPresentationExtensions
{
    public static IMvcBuilder AddPaymentsPresentation(this IMvcBuilder mvcBuilder)
    {
        ArgumentNullException.ThrowIfNull(mvcBuilder);
        mvcBuilder.AddApplicationPart(typeof(PaymentsPresentationExtensions).Assembly);
        return mvcBuilder;
    }
}
