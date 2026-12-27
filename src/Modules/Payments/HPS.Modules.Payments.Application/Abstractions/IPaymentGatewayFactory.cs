namespace HPS.Modules.Payments.Application.Abstractions;

public interface IPaymentGatewayFactory
{
    IPaymentGatewayProvider? Resolve(string providerKey);
    IReadOnlyList<string> RegisteredProviders { get; }
}
