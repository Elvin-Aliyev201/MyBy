using System.Text.Json;

namespace HPS.Modules.Configuration.Presentation.Requests;

public sealed record UpsertDraftConfigRequest(JsonElement Config);
