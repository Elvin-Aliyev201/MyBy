using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Discovery.Domain.Models;

namespace HPS.Modules.Discovery.Application.Abstractions;

public interface IDiscoveryConfigParser
{
    Result<DiscoveryStoreConfig> Parse(string configJson);
}
