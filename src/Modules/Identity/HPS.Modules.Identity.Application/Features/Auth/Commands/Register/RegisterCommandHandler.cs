using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;
using HPS.Modules.Identity.Domain.Entities;
using HPS.Modules.Identity.Domain.Errors;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.Register;

public sealed class RegisterCommandHandler(
    IUserRepository userRepository,
    IPasswordHasher passwordHasher,
    IJwtTokenGenerator jwtTokenGenerator,
    IIdentityUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<RegisterCommand, AuthResponse>
{
    public async Task<Result<AuthResponse>> HandleAsync(
        RegisterCommand command,
        CancellationToken cancellationToken)
    {
        var emailExists = await userRepository.ExistsByEmailAsync(command.Email, cancellationToken);
        if (emailExists)
        {
            return IdentityErrors.EmailAlreadyExists;
        }

        var passwordHash = passwordHasher.Hash(command.Password);
        var user = User.CreateLocal(
            command.Email,
            passwordHash,
            command.FullName,
            command.DefaultTenantId);

        var tokenPair = jwtTokenGenerator.GenerateTokenPair(user);
        user.IssueRefreshToken(
            tokenPair.RefreshTokenHash,
            tokenPair.RefreshTokenExpiresAtUtc,
            dateTimeProvider.UtcNow,
            command.IpAddress);

        userRepository.Add(user);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return user.ToAuthResponse(tokenPair);
    }
}
