using HPS.BuildingBlocks.Domain.Primitives;
using HPS.Modules.Ai.Domain.Enums;

namespace HPS.Modules.Ai.Domain.Entities;

public sealed class AiExecutionRun : Entity
{
    private AiExecutionRun()
    {
    }

    private AiExecutionRun(
        Guid id,
        Guid sessionId,
        Guid tenantId,
        AiExecutionMode mode,
        AiExecutionStatus status,
        int repairAttempts,
        Guid? appliedConfigVersionId,
        int createdCategoriesCount,
        int createdBrandsCount,
        int createdProductsCount,
        DateTime createdAtUtc)
        : base(id)
    {
        SessionId = sessionId;
        TenantId = tenantId;
        Mode = mode;
        Status = status;
        RepairAttempts = repairAttempts;
        AppliedConfigVersionId = appliedConfigVersionId;
        CreatedCategoriesCount = createdCategoriesCount;
        CreatedBrandsCount = createdBrandsCount;
        CreatedProductsCount = createdProductsCount;
        CreatedAtUtc = createdAtUtc;
    }

    public Guid SessionId { get; private set; }
    public Guid TenantId { get; private set; }
    public AiExecutionMode Mode { get; private set; }
    public AiExecutionStatus Status { get; private set; }
    public int RepairAttempts { get; private set; }
    public Guid? AppliedConfigVersionId { get; private set; }
    public int CreatedCategoriesCount { get; private set; }
    public int CreatedBrandsCount { get; private set; }
    public int CreatedProductsCount { get; private set; }
    public DateTime CreatedAtUtc { get; private set; }

    internal static AiExecutionRun Create(
        Guid sessionId,
        Guid tenantId,
        AiExecutionMode mode,
        AiExecutionStatus status,
        int repairAttempts,
        Guid? appliedConfigVersionId,
        int createdCategoriesCount,
        int createdBrandsCount,
        int createdProductsCount,
        DateTime createdAtUtc)
    {
        return new AiExecutionRun(
            Guid.NewGuid(),
            sessionId,
            tenantId,
            mode,
            status,
            repairAttempts,
            appliedConfigVersionId,
            createdCategoriesCount,
            createdBrandsCount,
            createdProductsCount,
            createdAtUtc);
    }
}
