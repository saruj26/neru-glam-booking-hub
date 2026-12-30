namespace NeruGlamApi.Services;

/// <summary>
/// Stores uploaded media on local disk under wwwroot/uploads/{banners|services}
/// and serves it as static files. Validates extension, declared MIME type,
/// file signature ("magic bytes") and size before anything touches disk.
/// </summary>
public class MediaStorageService
{
    public const string PublicPrefix = "/uploads/banners/";
    public const string ServicesPrefix = "/uploads/services/";
    public const string GalleryPrefix = "/uploads/gallery/";
    public const string TipsPrefix = "/uploads/tips/";
    private static readonly string[] Folders = { "banners", "services", "gallery", "tips" };
    public const long MaxImageBytes = 5 * 1024 * 1024;   // 5 MB
    public const long MaxVideoBytes = 25 * 1024 * 1024;  // 25 MB

    private static readonly Dictionary<string, string[]> ImageTypes = new()
    {
        [".jpg"]  = new[] { "image/jpeg" },
        [".jpeg"] = new[] { "image/jpeg" },
        [".png"]  = new[] { "image/png" },
        [".webp"] = new[] { "image/webp" },
    };

    private static readonly Dictionary<string, string[]> VideoTypes = new()
    {
        [".mp4"]  = new[] { "video/mp4" },
        [".webm"] = new[] { "video/webm" },
    };

    private readonly string _uploads;

    public MediaStorageService(IWebHostEnvironment env)
    {
        var root = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
        _uploads = Path.Combine(root, "uploads");
        foreach (var f in Folders) Directory.CreateDirectory(Path.Combine(_uploads, f));
    }

    /// <summary>Validates and saves the upload. Returns the public path or an error.</summary>
    public async Task<(string? Path, string? Error)> SaveAsync(IFormFile file, string kind, string folder = "banners")
    {
        if (!Folders.Contains(folder)) return (null, "Unknown upload folder.");
        if (file == null || file.Length == 0) return (null, "No file was uploaded.");

        var isVideo = kind == "video";
        var allowed = isVideo ? VideoTypes : ImageTypes;
        var ext = System.IO.Path.GetExtension(file.FileName).ToLowerInvariant();

        if (!allowed.TryGetValue(ext, out var mimes))
            return (null, isVideo
                ? "Only MP4 and WebM videos are allowed."
                : "Only JPG, JPEG, PNG and WebP images are allowed.");

        if (!mimes.Contains(file.ContentType.ToLowerInvariant()))
            return (null, $"File type '{file.ContentType}' does not match the {ext} extension.");

        var max = isVideo ? MaxVideoBytes : MaxImageBytes;
        if (file.Length > max)
            return (null, $"File is too large. Maximum size is {max / (1024 * 1024)} MB.");

        // Check the real file signature, not just the name the browser sent.
        var header = new byte[16];
        await using (var peek = file.OpenReadStream())
        {
            var read = await peek.ReadAsync(header.AsMemory(0, header.Length));
            if (read < 12 || !SignatureMatches(ext, header))
                return (null, "The file content is not a valid " + ext.TrimStart('.').ToUpperInvariant() + " file.");
        }

        var name = $"{Guid.NewGuid():N}{ext}";
        var full = System.IO.Path.Combine(_uploads, folder, name);
        await using (var fs = new FileStream(full, FileMode.CreateNew))
            await file.CopyToAsync(fs);

        return ($"/uploads/{folder}/{name}", null);
    }

    /// <summary>Deletes a stored file. Ignores anything outside the known upload folders.</summary>
    public void Delete(string? publicPath)
    {
        if (string.IsNullOrWhiteSpace(publicPath)) return;
        var folder = Folders.FirstOrDefault(f => publicPath.StartsWith($"/uploads/{f}/"));
        if (folder == null) return;
        var name = System.IO.Path.GetFileName(publicPath);           // strips any ../ tricks
        if (name.StartsWith("seed-")) return;                         // never delete bundled seed media
        var full = System.IO.Path.Combine(_uploads, folder, name);
        try { if (File.Exists(full)) File.Delete(full); } catch { /* best effort */ }
    }

    private static bool SignatureMatches(string ext, byte[] h) => ext switch
    {
        ".jpg" or ".jpeg" => h[0] == 0xFF && h[1] == 0xD8 && h[2] == 0xFF,
        ".png"  => h[0] == 0x89 && h[1] == 0x50 && h[2] == 0x4E && h[3] == 0x47,
        ".webp" => h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F'
                   && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P',
        ".mp4"  => h[4] == 'f' && h[5] == 't' && h[6] == 'y' && h[7] == 'p',
        ".webm" => h[0] == 0x1A && h[1] == 0x45 && h[2] == 0xDF && h[3] == 0xA3,
        _ => false,
    };
}
