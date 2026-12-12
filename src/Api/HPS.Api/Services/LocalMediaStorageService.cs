using HPS.BuildingBlocks.Domain.Results;

namespace HPS.Api.Services;

public sealed record MediaUploadResponse(
    string Url,
    string FileName,
    long SizeBytes,
    string ContentType);

public sealed class LocalMediaStorageService(IWebHostEnvironment environment)
{
    public const long MaxFileSizeBytes = 5 * 1024 * 1024;
    private const string UploadsFolderName = "uploads";
    private const string WebRootFallback = "wwwroot";

    private static readonly IReadOnlySet<string> AllowedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg",
        ".jpeg",
        ".png",
        ".webp"
    };

    private static readonly IReadOnlySet<string> AllowedContentTypes = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/webp"
    };

    public async Task<Result<MediaUploadResponse>> SaveImageAsync(
        Guid tenantId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return Error.Validation("Media.EmptyFile", "Uploaded file cannot be empty.");
        }

        if (file.Length > MaxFileSizeBytes)
        {
            return Error.Validation("Media.FileTooLarge", "Uploaded file exceeds the 5 MB limit.");
        }

        var extension = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
        {
            return Error.Validation("Media.UnsupportedExtension", "Only .jpg, .jpeg, .png, and .webp images are allowed.");
        }

        var contentType = file.ContentType?.Trim() ?? string.Empty;
        if (!AllowedContentTypes.Contains(contentType))
        {
            return Error.Validation("Media.UnsupportedContentType", "Unsupported image content type.");
        }

        var normalizedExtension = extension.ToLowerInvariant();
        var generatedFileName = $"{Guid.NewGuid():N}{normalizedExtension}";
        var tenantFolder = tenantId.ToString("N");

        var webRoot = string.IsNullOrWhiteSpace(environment.WebRootPath)
            ? Path.Combine(environment.ContentRootPath, WebRootFallback)
            : environment.WebRootPath;

        var targetDirectory = Path.Combine(webRoot, UploadsFolderName, tenantFolder);
        Directory.CreateDirectory(targetDirectory);

        var targetPath = Path.Combine(targetDirectory, generatedFileName);

        await using (var stream = new FileStream(targetPath, FileMode.CreateNew, FileAccess.Write, FileShare.None))
        {
            await file.CopyToAsync(stream, cancellationToken);
        }

        var publicUrl = $"/{UploadsFolderName}/{tenantFolder}/{generatedFileName}";

        return new MediaUploadResponse(
            publicUrl,
            generatedFileName,
            file.Length,
            contentType);
    }
}
