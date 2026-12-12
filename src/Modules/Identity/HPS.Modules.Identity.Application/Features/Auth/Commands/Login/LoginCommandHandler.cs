using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;
using HPS.Modules.Identity.Domain.Errors;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.Login;

public sealed class LoginCommandHandler(
    IUserRepository userRepository,
    IRefreshTokenRepository refreshTokenRepository,
    IPasswordHasher passwordHasher,
    IJwtTokenGenerator jwtTokenGenerator,
    IIdentityUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<LoginCommand, AuthResponse>
{
    public async Task<Result<AuthResponse>> HandleAsync(
        LoginCommand command,
        CancellationToken cancellationToken)
    {
        var user = await userRepository.GetByEmailAsync(command.Email, cancellationToken);
        if (user is null ||
            string.IsNullOrEmpty(user.PasswordHash) ||
            !passwordHasher.Verify(command.Password, user.PasswordHash))
        {
            return IdentityErrors.InvalidCredentials;
        }

        if (!user.IsActive)
        {
            return IdentityErrors.UserSuspended;
        }

        var tokenPair = jwtTokenGenerator.GenerateTokenPair(user);
        var refreshToken = user.IssueRefreshToken(
            tokenPair.RefreshTokenHash,
            tokenPair.RefreshTokenExpiresAtUtc,
            dateTimeProvider.UtcNow,
            command.IpAddress);

        refreshTokenRepository.Add(refreshToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return user.ToAuthResponse(tokenPair);
    }
}
