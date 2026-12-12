using HPS.BuildingBlocks.Application.Abstractions;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Domain.Errors;

namespace HPS.Modules.Identity.Application.Features.Auth.Commands.ChangePassword;

public sealed class ChangePasswordCommandHandler(
    IUserRepository userRepository,
    IRefreshTokenRepository refreshTokenRepository,
    IPasswordHasher passwordHasher,
    IIdentityUnitOfWork unitOfWork,
    IDateTimeProvider dateTimeProvider)
    : ICommandHandler<ChangePasswordCommand>
{
    private static readonly Error InvalidCurrentPassword = Error.Validation(
        "Identity.InvalidCurrentPassword",
        "The current password is incorrect.");

    public async Task<Result> HandleAsync(
        ChangePasswordCommand command,
        CancellationToken cancellationToken)
    {
        var user = await userRepository.GetByIdAsync(command.UserId, cancellationToken);
        if (user is null)
        {
            return IdentityErrors.UserNotFound;
        }

        if (!user.IsActive)
        {
            return IdentityErrors.UserSuspended;
        }

        if (string.IsNullOrEmpty(user.PasswordHash) ||
            !passwordHasher.Verify(command.CurrentPassword, user.PasswordHash))
        {
            return InvalidCurrentPassword;
        }

        var newPasswordHash = passwordHasher.Hash(command.NewPassword);
        user.ChangePassword(newPasswordHash);

        await refreshTokenRepository.RevokeAllActiveByUserIdAsync(
            user.Id,
            dateTimeProvider.UtcNow,
            null,
            cancellationToken);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return Result.Success();
    }
}
