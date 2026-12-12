using HPS.BuildingBlocks.Application.Messaging;

namespace HPS.Modules.Identity.Application.Contracts;

public sealed record ChangePasswordCommand(
    Guid UserId,
    string CurrentPassword,
    string NewPassword) : ICommand;
