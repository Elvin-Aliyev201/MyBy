using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;
using HPS.Modules.Identity.Domain.Errors;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.RefreshToken;

public sealed class RefreshTokenCommandHandler(
    IRefreshTokenRepository refreshTokenRepository,
    IUserRepository userRepository,
    IJwtTokenGenerator jwtTokenGenerator,
    IIdentityUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<RefreshTokenCommand, AuthResponse>
{
    public async Task<Result<AuthResponse>> HandleAsync(
        RefreshTokenCommand command,
        CancellationToken cancellationToken)
    {
        var tokenHash = jwtTokenGenerator.HashToken(command.RefreshToken);
        var existingToken = await refreshTokenRepository.GetByTokenHashAsync(tokenHash, cancellationToken);
        if (existingToken is null)
        {
            return IdentityErrors.InvalidRefreshToken;
        }

        if (existingToken.IsRevoked)
        {
            await refreshTokenRepository.RevokeAllActiveByUserIdAsync(
                existingToken.UserId,
                dateTimeProvider.UtcNow,
                command.IpAddress,
                cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return IdentityErrors.RefreshTokenRevoked;
        }

        var utcNow = dateTimeProvider.UtcNow;
        if (existingToken.IsExpired(utcNow))
        {
            return IdentityErrors.RefreshTokenExpired;
        }

        var user = await userRepository.GetByIdAsync(existingToken.UserId, cancellationToken);
        if (user is null)
        {
            return IdentityErrors.UserNotFound;
        }

        if (!user.IsActive)
        {
            return IdentityErrors.UserSuspended;
        }

        var tokenPair = jwtTokenGenerator.GenerateTokenPair(user);
        var markedRevoked = await refreshTokenRepository.TryMarkRevokedAsync(
            existingToken.Id,
            utcNow,
            tokenPair.RefreshTokenHash,
            cancellationToken);

        if (!markedRevoked)
        {
            await refreshTokenRepository.RevokeAllActiveByUserIdAsync(
                existingToken.UserId,
                utcNow,
                command.IpAddress,
                cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return IdentityErrors.RefreshTokenRevoked;
        }

        var newRefreshToken = user.RotateRefreshToken(
            existingToken,
            tokenPair.RefreshTokenHash,
            tokenPair.RefreshTokenExpiresAtUtc,
            utcNow,
            command.IpAddress);

        refreshTokenRepository.Update(existingToken);
        refreshTokenRepository.Add(newRefreshToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return user.ToAuthResponse(tokenPair);
    }
}
