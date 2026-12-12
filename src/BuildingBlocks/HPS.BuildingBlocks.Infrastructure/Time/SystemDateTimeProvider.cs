using HPS.BuildingBlocks.Application.Abstractions;

namespace HPS.BuildingBlocks.Infrastructure.Time;

public sealed class SystemDateTimeProvider : IDateTimeProvider
{
    public DateTime UtcNow => DateTime.UtcNow;
}
