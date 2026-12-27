using HPS.BuildingBlocks.Domain.Primitives;
using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Domain.Enums;
using HPS.Modules.Configuration.Domain.Errors;

namespace HPS.Modules.Configuration.Domain.Entities;

public sealed class StoreConfigVersion : AggregateRoot, IAuditableEntity
{
    private StoreConfigVersion()
    {
    }

    private StoreConfigVersion(
        Guid id,
        Guid tenantId,
        int versionNumber,
        string configJson)
        : base(id)
    {
        TenantId = tenantId;
        VersionNumber = versionNumber;
        Status = ConfigVersionStatus.Draft;
        ConfigJson = configJson;
    }

    public Guid TenantId { get; private set; }
    public int VersionNumber { get; private set; }
    public ConfigVersionStatus Status { get; private set; }
    public string ConfigJson { get; private set; } = string.Empty;
    public string? ValidationErrorsJson { get; private set; }
    public DateTime? PublishedAtUtc { get; private set; }
    public byte[] RowVersion { get; private set; } = [];
    public DateTime CreatedAtUtc { get; set; }
    public DateTime? UpdatedAtUtc { get; set; }

    public bool IsEditable => Status is ConfigVersionStatus.Draft or ConfigVersionStatus.Validated;

    public static StoreConfigVersion CreateDraft(Guid tenantId, int versionNumber, string configJson)
    {
        if (tenantId == Guid.Empty)
        {
            throw new ArgumentException("Tenant id cannot be empty.", nameof(tenantId));
        }

        if (versionNumber < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(versionNumber));
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(configJson);

        return new StoreConfigVersion(Guid.NewGuid(), tenantId, versionNumber, configJson);
    }

    public Result UpdateDraft(string configJson)
    {
        if (!IsEditable)
        {
            return ConfigurationErrors.ConfigVersionNotEditable;
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(configJson);
        ConfigJson = configJson;
        Status = ConfigVersionStatus.Draft;
        ValidationErrorsJson = null;
        return Result.Success();
    }

    public Result MarkValidated()
    {
        if (!IsEditable)
        {
            return ConfigurationErrors.ConfigVersionNotEditable;
        }

        Status = ConfigVersionStatus.Validated;
        ValidationErrorsJson = null;
        return Result.Success();
    }

    public Result MarkInvalid(string validationErrorsJson)
    {
        if (!IsEditable)
        {
            return ConfigurationErrors.ConfigVersionNotEditable;
        }

        ArgumentException.ThrowIfNullOrWhiteSpace(validationErrorsJson);
        Status = ConfigVersionStatus.Draft;
        ValidationErrorsJson = validationErrorsJson;
        return Result.Success();
    }

    public Result Publish(DateTime publishedAtUtc)
    {
        if (Status != ConfigVersionStatus.Validated)
        {
            return ConfigurationErrors.ConfigVersionNotValidated;
        }

        Status = ConfigVersionStatus.Published;
        PublishedAtUtc = publishedAtUtc;
        ValidationErrorsJson = null;
        return Result.Success();
    }

    public void Archive()
    {
        Status = ConfigVersionStatus.Archived;
    }

    public Result RestoreFromArchive(DateTime utcNow)
    {
        if (Status != ConfigVersionStatus.Archived)
        {
            return ConfigurationErrors.ConfigVersionNotArchived;
        }

        Status = ConfigVersionStatus.Published;
        PublishedAtUtc = utcNow;
        ValidationErrorsJson = null;
        return Result.Success();
    }
}
