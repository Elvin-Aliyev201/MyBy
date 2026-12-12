using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Identity.Application.Abstractions;
using HPS.Modules.Identity.Application.Contracts;
using HPS.Modules.Identity.Application.Features.Auth.Common;
using HPS.Modules.Identity.Domain.Errors;

namespace HPS.Modules.Identity.Application.Features.Auth.Queries.GetCurrentUser;

public sealed class GetCurrentUserQueryHandler(IUserRepository userRepository)
    : IQueryHandler<GetCurrentUserQuery, UserProfileResponse>
{
    public async Task<Result<UserProfileResponse>> HandleAsync(
        GetCurrentUserQuery query,
        CancellationToken cancellationToken)
    {
        var user = await userRepository.GetByIdAsNoTrackingAsync(query.UserId, cancellationToken);
        if (user is null)
        {
            return IdentityErrors.UserNotFound;
        }

        return user.ToUserProfileResponse();
    }
}
