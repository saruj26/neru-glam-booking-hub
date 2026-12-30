using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Bson;
using MongoDB.Driver;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

[ApiController]
[Route("api/hero-banners")]
public class HeroBannersController : ControllerBase
{
    private readonly MongoDbService _db;
    private readonly MediaStorageService _media;

    public HeroBannersController(MongoDbService db, MediaStorageService media)
    {
        _db = db;
        _media = media;
    }

    // ══ PUBLIC ═════════════════════════════════════════════════════════

    /// <summary>
    /// Banners the homepage should show right now: active, published,
    /// inside their optional schedule, ordered by displayOrder.
    /// Internal fields (name, status, timestamps) are not exposed.
    /// </summary>
    [HttpGet("public")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPublic([FromQuery] string placement = "home")
    {
        if (placement is not ("home" or "services" or "gallery" or "tips" or "contact")) return BadRequest(new { message = "Unknown placement." });
        var now = DateTime.UtcNow;
        var f = Builders<HeroBanner>.Filter;
        // Banners created before placements existed have no field and belong to the homepage.
        var placementFilter = placement == "home"
            ? f.Or(f.Eq(b => b.Placement, "home"), f.Exists(b => b.Placement, false))
            : f.Eq(b => b.Placement, placement);
        var filter = f.And(
            placementFilter,
            f.Eq(b => b.IsActive, true),
            f.Eq(b => b.PublicationStatus, "published"),
            f.Or(f.Eq(b => b.StartsAt, null), f.Lte(b => b.StartsAt, now)),
            f.Or(f.Eq(b => b.EndsAt, null), f.Gt(b => b.EndsAt, now)));

        var banners = await _db.HeroBanners.Find(filter)
            .SortBy(b => b.DisplayOrder).ThenBy(b => b.CreatedAt)
            .ToListAsync();

        Response.Headers.CacheControl = "no-store";   // admin edits show up immediately
        return Ok(banners.Select(b => new
        {
            b.Id, b.Heading, b.HighlightedHeading, b.Subtitle, b.Description, b.ImageAlt,
            b.MediaType, b.DesktopImage, b.MobileImage, b.VideoUrl, b.PosterImage,
            b.PrimaryButtonLabel, b.PrimaryButtonUrl, b.ShowPrimaryButton,
            b.SecondaryButtonLabel, b.SecondaryButtonUrl, b.ShowSecondaryButton,
            b.ContentAlignment, b.TextColor, b.BackgroundColor, b.BackgroundGradient,
            b.OverlayColor, b.OverlayOpacity, b.ImageFocusY,
            b.AnimationType, b.AnimationSpeed, b.SlideDuration, b.VideoAutoplay, b.VideoLoop,
        }));
    }

    // ══ ADMIN ══════════════════════════════════════════════════════════

    [HttpGet]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] string? status)
    {
        var all = await _db.HeroBanners.Find(_ => true)
            .SortBy(b => b.DisplayOrder).ThenBy(b => b.CreatedAt).ToListAsync();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim();
            all = all.Where(b =>
                b.Name.Contains(s, StringComparison.OrdinalIgnoreCase) ||
                b.Heading.Contains(s, StringComparison.OrdinalIgnoreCase)).ToList();
        }

        all = status switch
        {
            "active"    => all.Where(b => b.IsActive).ToList(),
            "inactive"  => all.Where(b => !b.IsActive).ToList(),
            "published" => all.Where(b => b.PublicationStatus == "published").ToList(),
            "draft"     => all.Where(b => b.PublicationStatus == "draft").ToList(),
            _ => all,
        };
        return Ok(all);
    }

    [HttpGet("{id}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> GetOne(string id)
    {
        if (!ObjectId.TryParse(id, out _)) return NotFound();
        var b = await _db.HeroBanners.Find(x => x.Id == id).FirstOrDefaultAsync();
        return b == null ? NotFound(new { message = "Banner not found." }) : Ok(b);
    }

    [HttpPost]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Create([FromBody] HeroBanner banner)
    {
        var errors = Validate(banner);
        if (errors.Count > 0) return BadRequest(new { message = errors[0], errors });

        banner.Id = null;
        banner.CreatedAt = banner.UpdatedAt = DateTime.UtcNow;
        if (banner.DisplayOrder <= 0)
            banner.DisplayOrder = (int)await _db.HeroBanners.CountDocumentsAsync(_ => true) + 1;

        await _db.HeroBanners.InsertOneAsync(banner);
        return Ok(banner);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Update(string id, [FromBody] HeroBanner banner)
    {
        if (!ObjectId.TryParse(id, out _)) return NotFound();
        var existing = await _db.HeroBanners.Find(x => x.Id == id).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Banner not found." });

        var errors = Validate(banner);
        if (errors.Count > 0) return BadRequest(new { message = errors[0], errors });

        banner.Id = id;
        banner.CreatedAt = existing.CreatedAt;
        banner.UpdatedAt = DateTime.UtcNow;
        await _db.HeroBanners.ReplaceOneAsync(x => x.Id == id, banner);

        // Remove media files this banner no longer uses (unless another banner does).
        foreach (var old in MediaOf(existing).Except(MediaOf(banner)))
            await DeleteIfUnusedAsync(old);

        return Ok(banner);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Delete(string id)
    {
        if (!ObjectId.TryParse(id, out _)) return NotFound();
        var existing = await _db.HeroBanners.FindOneAndDeleteAsync(x => x.Id == id);
        if (existing == null) return NotFound(new { message = "Banner not found." });

        foreach (var path in MediaOf(existing)) await DeleteIfUnusedAsync(path);
        return Ok(new { message = "Banner deleted." });
    }

    public record StatusRequest(bool? IsActive, string? PublicationStatus);

    [HttpPatch("{id}/status")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> SetStatus(string id, [FromBody] StatusRequest req)
    {
        if (!ObjectId.TryParse(id, out _)) return NotFound();
        if (req.PublicationStatus is not null and not ("draft" or "published"))
            return BadRequest(new { message = "Publication status must be 'draft' or 'published'." });

        var u = Builders<HeroBanner>.Update.Set(b => b.UpdatedAt, DateTime.UtcNow);
        if (req.IsActive.HasValue) u = u.Set(b => b.IsActive, req.IsActive.Value);
        if (req.PublicationStatus != null) u = u.Set(b => b.PublicationStatus, req.PublicationStatus);

        var updated = await _db.HeroBanners.FindOneAndUpdateAsync<HeroBanner>(
            b => b.Id == id, u, new FindOneAndUpdateOptions<HeroBanner> { ReturnDocument = ReturnDocument.After });
        return updated == null ? NotFound(new { message = "Banner not found." }) : Ok(updated);
    }

    /// <summary>Body: banner ids in their new display order.</summary>
    [HttpPut("reorder")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Reorder([FromBody] List<string> ids)
    {
        if (ids == null || ids.Count == 0) return BadRequest(new { message = "No banner ids supplied." });
        var writes = ids
            .Where(i => ObjectId.TryParse(i, out _))
            .Select((bid, idx) => new UpdateOneModel<HeroBanner>(
                Builders<HeroBanner>.Filter.Eq(b => b.Id, bid),
                Builders<HeroBanner>.Update
                    .Set(b => b.DisplayOrder, idx + 1)
                    .Set(b => b.UpdatedAt, DateTime.UtcNow)))
            .ToList();
        if (writes.Count > 0) await _db.HeroBanners.BulkWriteAsync(writes);
        return Ok(new { message = "Order updated." });
    }

    [HttpPost("{id}/duplicate")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Duplicate(string id)
    {
        if (!ObjectId.TryParse(id, out _)) return NotFound();
        var src = await _db.HeroBanners.Find(x => x.Id == id).FirstOrDefaultAsync();
        if (src == null) return NotFound(new { message = "Banner not found." });

        src.Id = null;
        src.Name = $"{src.Name} (copy)";
        src.PublicationStatus = "draft";             // copies never go live by accident
        src.DisplayOrder = (int)await _db.HeroBanners.CountDocumentsAsync(_ => true) + 1;
        src.CreatedAt = src.UpdatedAt = DateTime.UtcNow;
        await _db.HeroBanners.InsertOneAsync(src);   // media files are shared, see DeleteIfUnusedAsync
        return Ok(src);
    }

    /// <summary>multipart/form-data: file + kind ("image" | "video").</summary>
    [HttpPost("upload")]
    [Authorize(Roles = "admin")]
    [RequestSizeLimit(MediaStorageService.MaxVideoBytes + 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = MediaStorageService.MaxVideoBytes + 1024 * 1024)]
    public async Task<IActionResult> Upload(IFormFile file, [FromForm] string kind = "image")
    {
        if (kind is not ("image" or "video")) return BadRequest(new { message = "kind must be 'image' or 'video'." });
        var (path, error) = await _media.SaveAsync(file, kind);
        return error != null ? BadRequest(new { message = error }) : Ok(new { url = path });
    }

    // ══ Helpers ════════════════════════════════════════════════════════

    private static readonly Regex HexColor = new("^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$");
    private static readonly Regex SafeGradient = new(@"^(linear|radial)-gradient\([#%,.\sa-zA-Z0-9()-]+\)$");

    private static List<string> Validate(HeroBanner b)
    {
        var e = new List<string>();
        b.Name = b.Name?.Trim() ?? "";
        b.Heading = b.Heading?.Trim() ?? "";

        if (b.Name.Length is 0 or > 80) e.Add("Banner name is required (max 80 characters).");
        if (b.Heading.Length is 0 or > 90) e.Add("Main heading is required (max 90 characters).");
        if ((b.HighlightedHeading?.Length ?? 0) > 60) e.Add("Highlighted heading must be 60 characters or fewer.");
        if ((b.Subtitle?.Length ?? 0) > 60) e.Add("Promotional label must be 60 characters or fewer.");
        if ((b.Description?.Length ?? 0) > 260) e.Add("Description must be 260 characters or fewer.");

        if (b.MediaType is not ("image" or "video")) e.Add("Media type must be image or video.");
        if (b.MediaType == "image" && string.IsNullOrWhiteSpace(b.DesktopImage)) e.Add("A desktop cover image is required.");
        if (b.MediaType == "video" && string.IsNullOrWhiteSpace(b.VideoUrl)) e.Add("A video file is required for video banners.");
        foreach (var m in new[] { b.DesktopImage, b.MobileImage, b.VideoUrl, b.PosterImage })
            if (!string.IsNullOrWhiteSpace(m) && !IsSafeMediaPath(m)) e.Add("Media must be uploaded files or https URLs.");

        if (b.ShowPrimaryButton)
        {
            if (string.IsNullOrWhiteSpace(b.PrimaryButtonLabel)) e.Add("Primary button label is required when the button is shown.");
            if (!IsSafeLink(b.PrimaryButtonUrl)) e.Add("Primary button link must be an app route like /booking or an http(s) URL.");
        }
        if (b.ShowSecondaryButton)
        {
            if (string.IsNullOrWhiteSpace(b.SecondaryButtonLabel)) e.Add("Secondary button label is required when the button is shown.");
            if (!IsSafeLink(b.SecondaryButtonUrl)) e.Add("Secondary button link must be an app route like /services or an http(s) URL.");
        }

        if (b.ContentAlignment is not ("left" or "center" or "right")) e.Add("Alignment must be left, center or right.");
        if (b.TextColor is not ("dark" or "light")) e.Add("Text colour must be dark or light.");
        if (!string.IsNullOrEmpty(b.BackgroundColor) && !HexColor.IsMatch(b.BackgroundColor)) e.Add("Background colour must be a hex value like #FFF1F2.");
        if (!string.IsNullOrEmpty(b.OverlayColor) && !HexColor.IsMatch(b.OverlayColor)) e.Add("Overlay colour must be a hex value like #000000.");
        if (!string.IsNullOrEmpty(b.BackgroundGradient) && !SafeGradient.IsMatch(b.BackgroundGradient)) e.Add("Gradient must be a CSS linear-gradient(...) or radial-gradient(...).");
        if (b.OverlayOpacity is < 0 or > 0.8) e.Add("Overlay opacity must be between 0 and 0.8.");
        if (b.ImageFocusY is < 0 or > 100) e.Add("Image vertical focus must be between 0 and 100.");

        if (b.AnimationType is not ("none" or "parallax" or "floating" or "kenburns" or "fade")) e.Add("Unknown animation type.");
        if (b.AnimationSpeed is not ("slow" or "normal" or "fast")) e.Add("Animation speed must be slow, normal or fast.");
        if (b.SlideDuration is < 3 or > 20) e.Add("Slide duration must be between 3 and 20 seconds.");

        if (b.PublicationStatus is not ("draft" or "published")) e.Add("Publication status must be draft or published.");
        b.Placement = string.IsNullOrWhiteSpace(b.Placement) ? "home" : b.Placement;
        if (b.Placement is not ("home" or "services" or "gallery" or "tips" or "contact")) e.Add("Placement must be home, services, gallery, tips or contact.");
        if (b.StartsAt.HasValue && b.EndsAt.HasValue && b.EndsAt <= b.StartsAt) e.Add("End date must be after the start date.");
        return e;
    }

    /// <summary>Internal routes ("/booking", "/services#x") or absolute http(s) URLs only.</summary>
    private static bool IsSafeLink(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return false;
        url = url.Trim();
        if (url.StartsWith('/') && !url.StartsWith("//") && !url.Contains('\\')) return true;
        return Uri.TryCreate(url, UriKind.Absolute, out var u) && (u.Scheme == Uri.UriSchemeHttps || u.Scheme == Uri.UriSchemeHttp);
    }

    private static bool IsSafeMediaPath(string path) =>
        path.StartsWith(MediaStorageService.PublicPrefix) && !path.Contains("..")
        || Uri.TryCreate(path, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps;

    private static IEnumerable<string> MediaOf(HeroBanner b) =>
        new[] { b.DesktopImage, b.MobileImage, b.VideoUrl, b.PosterImage }
            .Where(p => !string.IsNullOrWhiteSpace(p)).Select(p => p!);

    /// <summary>Duplicated banners share files, so only delete when nothing references it.</summary>
    private async Task DeleteIfUnusedAsync(string path)
    {
        var f = Builders<HeroBanner>.Filter;
        var used = await _db.HeroBanners.CountDocumentsAsync(f.Or(
            f.Eq(b => b.DesktopImage, path), f.Eq(b => b.MobileImage, path),
            f.Eq(b => b.VideoUrl, path), f.Eq(b => b.PosterImage, path)));
        if (used == 0) _media.Delete(path);
    }
}
