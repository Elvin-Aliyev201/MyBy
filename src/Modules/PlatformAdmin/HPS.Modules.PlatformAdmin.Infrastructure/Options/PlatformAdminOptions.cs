namespace HPS.Modules.PlatformAdmin.Infrastructure.Options;

public sealed class PlatformAdminOptions
{
    public const string SectionName = "PlatformAdmin";
    public string[] BootstrapEmails { get; set; } = [];
}
