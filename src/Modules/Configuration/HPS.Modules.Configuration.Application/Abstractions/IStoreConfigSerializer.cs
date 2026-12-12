using HPS.BuildingBlocks.Domain.Results;
using HPS.Modules.Configuration.Domain.Models;

namespace HPS.Modules.Configuration.Application.Abstractions;

public interface IStoreConfigSerializer
{
    Result<StoreConfigDocument> Deserialize(string configJson);
    string Serialize(StoreConfigDocument document);
    string SerializeErrors(IReadOnlyList<Error> errors);
}
