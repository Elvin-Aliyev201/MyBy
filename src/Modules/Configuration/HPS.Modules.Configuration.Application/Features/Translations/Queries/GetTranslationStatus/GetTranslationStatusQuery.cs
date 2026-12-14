using HPS.BuildingBlocks.Application.Messaging;
using HPS.Modules.Configuration.Application.Contracts;

namespace HPS.Modules.Configuration.Application.Features.Translations.Queries.GetTranslationStatus;

public sealed record GetTranslationStatusQuery : IQuery<TranslationStatusResponse>;
