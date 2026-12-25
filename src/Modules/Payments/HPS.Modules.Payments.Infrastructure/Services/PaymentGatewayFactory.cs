using HPS.Modules.Payments.Application.Abstractions;

namespace HPS.Modules.Payments.Infrastructure.Services;

internal sealed class PaymentGatewayFactory : IPaymentGatewayFactory
{
    private readonly Dictionary<string, IPaymentGatewayProvider> _providers;

    public PaymentGatewayFactory(IEnumerable<IPaymentGatewayProvider> providers)
    {
        _providers = new Dictionary<string, IPaymentGatewayProvider>(StringComparer.OrdinalIgnoreCase);
        foreach (var provider in providers)
        {
            if (!string.IsNullOrWhiteSpace(provider.ProviderKey))
            {
                _providers[provider.ProviderKey.Trim()] = provider;
            }
        }
    }

    public IReadOnlyList<string> RegisteredProviders => _providers.Keys.ToArray();

    public IPaymentGatewayProvider? Resolve(string providerKey)
    {
        if (string.IsNullOrWhiteSpace(providerKey))
        {
            return null;
        }

        return _providers.TryGetValue(providerKey.Trim(), out var provider) ? provider : null;
    }
}
