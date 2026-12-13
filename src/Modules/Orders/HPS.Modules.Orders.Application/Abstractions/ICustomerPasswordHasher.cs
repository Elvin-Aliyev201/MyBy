namespace HPS.Modules.Orders.Application.Abstractions;

public interface ICustomerPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}
