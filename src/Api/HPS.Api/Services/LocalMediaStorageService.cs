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
    private const int MagicByteHeaderLength = 12;

    private const string EmptyFileErrorCode = "Media.EmptyFile";
    private const string FileTooLargeErrorCode = "Media.FileTooLarge";
    private const string UnsupportedExtensionErrorCode = "Media.UnsupportedExtension";
    private const string UnsupportedContentTypeErrorCode = "Media.UnsupportedContentType";
    private const string InvalidSignatureErrorCode = "Media.InvalidSignature";

    private const string JpgExtension = ".jpg";
    private const string JpegExtension = ".jpeg";
    private const string PngExtension = ".png";
    private const string GifExtension = ".gif";
    private const string WebpExtension = ".webp";

    private static ReadOnlySpan<byte> PngMagicBytes => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];

    private static readonly IReadOnlySet<string> AllowedExtensions = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        JpgExtension,
        JpegExtension,
        PngExtension,
        WebpExtension
    };

    private static readonly IReadOnlySet<string> AllowedContentTypes = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
    {
        "image/jpeg",
        "image/png",
        "image/webp"
    };

    public static string ResolveUploadsRoot(IWebHostEnvironment environment)
    {
        var webRoot = string.IsNullOrWhiteSpace(environment.WebRootPath)
            ? Path.Combine(environment.ContentRootPath, WebRootFallback)
            : environment.WebRootPath;

        return Path.Combine(webRoot, UploadsFolderName);
    }

    public async Task<Result<MediaUploadResponse>> SaveImageAsync(
        Guid tenantId,
        IFormFile file,
        CancellationToken cancellationToken)
    {
        if (file is null || file.Length == 0)
        {
            return Error.Validation(EmptyFileErrorCode, "Uploaded file cannot be empty.");
        }

        if (file.Length > MaxFileSizeBytes)
        {
            return Error.Validation(FileTooLargeErrorCode, "Uploaded file exceeds the 5 MB limit.");
        }

        var extension = Path.GetExtension(file.FileName);
        if (string.IsNullOrWhiteSpace(extension) || !AllowedExtensions.Contains(extension))
        {
            return Error.Validation(UnsupportedExtensionErrorCode, "Only .jpg, .jpeg, .png, and .webp images are allowed.");
        }

        var contentType = file.ContentType?.Trim() ?? string.Empty;
        if (!AllowedContentTypes.Contains(contentType))
        {
            return Error.Validation(UnsupportedContentTypeErrorCode, "Unsupported image content type.");
        }

        var normalizedExtension = extension.ToLowerInvariant();
        var generatedFileName = $"{Guid.NewGuid():N}{normalizedExtension}";
        var tenantFolder = tenantId.ToString("N");

        await using var uploadStream = file.OpenReadStream();
        Stream sourceStream = uploadStream;
        MemoryStream? bufferedStream = null;

        try
        {
            if (!uploadStream.CanSeek)
            {
                bufferedStream = new MemoryStream();
                await uploadStream.CopyToAsync(bufferedStream, cancellationToken);
                bufferedStream.Position = 0;
                sourceStream = bufferedStream;
            }

            var header = new byte[MagicByteHeaderLength];
            var bytesRead = await sourceStream.ReadAtLeastAsync(
                header,
                header.Length,
                throwOnEndOfStream: false,
                cancellationToken);

            if (!HasValidMagicBytes(normalizedExtension, header.AsSpan(0, bytesRead)))
            {
                return Error.Validation(InvalidSignatureErrorCode, "Uploaded file signature does not match a valid image format.");
            }

            sourceStream.Position = 0;

            var targetDirectory = Path.Combine(ResolveUploadsRoot(environment), tenantFolder);
            Directory.CreateDirectory(targetDirectory);

            var targetPath = Path.Combine(targetDirectory, generatedFileName);

            await using var fileStream = new FileStream(targetPath, FileMode.CreateNew, FileAccess.Write, FileShare.None);
            await sourceStream.CopyToAsync(fileStream, cancellationToken);
        }
        finally
        {
            if (bufferedStream is not null)
            {
                await bufferedStream.DisposeAsync();
            }
        }

        var publicUrl = $"/{UploadsFolderName}/{tenantFolder}/{generatedFileName}";

        return new MediaUploadResponse(
            publicUrl,
            generatedFileName,
            file.Length,
            contentType);
    }

    private static bool HasValidMagicBytes(string normalizedExtension, ReadOnlySpan<byte> header) =>
        normalizedExtension switch
        {
            JpgExtension or JpegExtension =>
                header.Length >= 3 &&
                header[0] == 0xFF &&
                header[1] == 0xD8 &&
                header[2] == 0xFF,
            PngExtension =>
                header.Length >= 8 &&
                header[..8].SequenceEqual(PngMagicBytes),
            GifExtension =>
                header.Length >= 6 &&
                (header[..6].SequenceEqual("GIF87a"u8) || header[..6].SequenceEqual("GIF89a"u8)),
            WebpExtension =>
                header.Length >= 12 &&
                header[..4].SequenceEqual("RIFF"u8) &&
                header.Slice(8, 4).SequenceEqual("WEBP"u8),
            _ => false
        };
}
