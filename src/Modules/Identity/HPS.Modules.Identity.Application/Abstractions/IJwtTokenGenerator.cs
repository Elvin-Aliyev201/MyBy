using HPS.Modules.Identity.Domain.Entities;

namespace HPS.Modules.Identity.Application.Abstractions;

public interface IJwtTokenGenerator
{
    TokenPair GenerateTokenPair(User user);
    string HashToken(string rawToken);
}
