using FluentValidation;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Application.Security;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Features.Users;

internal sealed class GetPlatformUsersQueryHandler(IPlatformReadService readService)
    : IQueryHandler<GetPlatformUsersQuery, PagedResponse<PlatformUserSummaryDto>>
{
    public Task<Result<PagedResponse<PlatformUserSummaryDto>>> HandleAsync(
        GetPlatformUsersQuery request,
        CancellationToken cancellationToken) =>
        readService.GetUsersAsync(
            request.Search,
            request.Status,
            request.Role,
            request.Page,
            request.PageSize,
            cancellationToken);
}

internal sealed class SuspendUserCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<SuspendUserCommand>
{
    public Task<Result> HandleAsync(
        SuspendUserCommand request,
        CancellationToken cancellationToken) =>
        governanceService.SuspendUserAsync(request.UserId, request.Reason, cancellationToken);
}

internal sealed class SuspendUserCommandValidator : AbstractValidator<SuspendUserCommand>
{
    public SuspendUserCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(500);
    }
}

internal sealed class ActivateUserCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<ActivateUserCommand>
{
    public Task<Result> HandleAsync(
        ActivateUserCommand request,
        CancellationToken cancellationToken) =>
        governanceService.ActivateUserAsync(request.UserId, request.Reason, cancellationToken);
}

internal sealed class ChangeUserRoleCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<ChangeUserRoleCommand>
{
    public Task<Result> HandleAsync(
        ChangeUserRoleCommand request,
        CancellationToken cancellationToken) =>
        governanceService.ChangeUserRoleAsync(request.UserId, request.Role, request.Reason, cancellationToken);
}

internal sealed class ChangeUserRoleCommandValidator : AbstractValidator<ChangeUserRoleCommand>
{
    public ChangeUserRoleCommandValidator()
    {
        RuleFor(x => x.UserId).NotEmpty();
        RuleFor(x => x.Role)
            .NotEmpty()
            .Must(role =>
                string.Equals(role, PlatformPolicies.UserRole, StringComparison.OrdinalIgnoreCase)
                || string.Equals(role, PlatformPolicies.SuperAdminRole, StringComparison.OrdinalIgnoreCase))
            .WithMessage("Role must be either 'User' or 'SuperAdmin'.");
        RuleFor(x => x.Reason).MaximumLength(500);
    }
}
