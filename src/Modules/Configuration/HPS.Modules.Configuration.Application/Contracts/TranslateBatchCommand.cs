using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Configuration.Application.Contracts;

public sealed record TranslateBatchCommand(
    IReadOnlyList<string> Texts,
    string TargetLanguage) : ICommand<TranslateBatchResponse>;
