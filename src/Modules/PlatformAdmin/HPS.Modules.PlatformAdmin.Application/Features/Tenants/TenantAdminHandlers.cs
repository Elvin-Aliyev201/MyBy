using FluentValidation;
using HPS.BuildingBlocks.Application.Messaging;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.PlatformAdmin.Application.Abstractions;
using HPS.Modules.PlatformAdmin.Application.Contracts;

namespace HPS.Modules.PlatformAdmin.Application.Features.Tenants;

internal sealed class GetPlatformTenantsQueryHandler(IPlatformReadService readService)
    : IQueryHandler<GetPlatformTenantsQuery, PagedResponse<PlatformTenantSummaryDto>>
{
    public Task<Result<PagedResponse<PlatformTenantSummaryDto>>> HandleAsync(
        GetPlatformTenantsQuery request,
        CancellationToken cancellationToken) =>
        readService.GetTenantsAsync(
            request.Search,
            request.Status,
            request.PublishedOnly,
            request.Page,
            request.PageSize,
            cancellationToken);
}

internal sealed class GetPlatformTenantDetailQueryHandler(IPlatformReadService readService)
    : IQueryHandler<GetPlatformTenantDetailQuery, PlatformTenantDetailDto>
{
    public Task<Result<PlatformTenantDetailDto>> HandleAsync(
        GetPlatformTenantDetailQuery request,
        CancellationToken cancellationToken) =>
        readService.GetTenantDetailAsync(request.TenantId, cancellationToken);
}

internal sealed class SuspendTenantCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<SuspendTenantCommand>
{
    public Task<Result> HandleAsync(
        SuspendTenantCommand request,
        CancellationToken cancellationToken) =>
        governanceService.SuspendTenantAsync(request.TenantId, request.Reason, cancellationToken);
}

internal sealed class SuspendTenantCommandValidator : AbstractValidator<SuspendTenantCommand>
{
    public SuspendTenantCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(500);
    }
}

internal sealed class ActivateTenantCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<ActivateTenantCommand>
{
    public Task<Result> HandleAsync(
        ActivateTenantCommand request,
        CancellationToken cancellationToken) =>
        governanceService.ActivateTenantAsync(request.TenantId, request.Reason, cancellationToken);
}

internal sealed class RollbackTenantConfigCommandHandler(IPlatformGovernanceService governanceService)
    : ICommandHandler<RollbackTenantConfigCommand>
{
    public Task<Result> HandleAsync(
        RollbackTenantConfigCommand request,
        CancellationToken cancellationToken) =>
        governanceService.RollbackTenantConfigAsync(
            request.TenantId,
            request.VersionId,
            request.Reason,
            cancellationToken);
}

internal sealed class RollbackTenantConfigCommandValidator : AbstractValidator<RollbackTenantConfigCommand>
{
    public RollbackTenantConfigCommandValidator()
    {
        RuleFor(x => x.TenantId).NotEmpty();
        RuleFor(x => x.VersionId).NotEmpty();
        RuleFor(x => x.Reason).NotEmpty().MaximumLength(500);
    }
}
