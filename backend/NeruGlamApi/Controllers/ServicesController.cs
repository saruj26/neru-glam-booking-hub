using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

/// <summary>
/// Salon services and pricing packages. Public reads return only active records;
/// every write is restricted to admins.
/// </summary>
[ApiController]
public class ServicesController : ControllerBase
{
    private readonly MongoDbService _db;
    private readonly MediaStorageService _media;

    public ServicesController(MongoDbService db, MediaStorageService media)
    {
        _db = db;
        _media = media;
    }

    private bool IsAdmin => User.IsInRole("admin");

    // ══ SERVICES ═══════════════════════════════════════════════════════

    /// <summary>Active services (public). Admins may pass ?all=true to include inactive ones.</summary>
    [HttpGet("api/services")]
    [AllowAnonymous]
    public async Task<IActionResult> GetServices([FromQuery] bool all = false, [FromQuery] string? category = null)
    {
        if (all && !IsAdmin) return Unauthorized(new { message = "Admin login required." });
        var f = Builders<Service>.Filter;
        var filter = all ? f.Empty : f.Eq(s => s.Active, true);
        if (!string.IsNullOrWhiteSpace(category)) filter &= f.Eq(s => s.Category, category);

        var list = await _db.Services.Find(filter).SortBy(s => s.Order).ThenBy(s => s.Title).ToListAsync();
        Response.Headers.CacheControl = "no-store";   // admin edits show up immediately
        return Ok(list);
    }

    [HttpGet("api/services/{serviceId}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetService(string serviceId)
    {
        var s = await _db.Services.Find(x => x.ServiceId == serviceId).FirstOrDefaultAsync();
        if (s == null || (!s.Active && !IsAdmin)) return NotFound(new { message = "Service not found." });
        Response.Headers.CacheControl = "no-store";
        return Ok(s);
    }

    [HttpPost("api/services")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> CreateService([FromBody] Service s)
    {
        var errors = await ValidateService(s, isNew: true);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });

        s.Id = null;
        if (s.Order <= 0) s.Order = (int)await _db.Services.CountDocumentsAsync(_ => true) + 1;
        s.CreatedAt = s.UpdatedAt = DateTime.UtcNow;
        await _db.Services.InsertOneAsync(s);
        return Ok(s);
    }

    [HttpPut("api/services/{serviceId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> UpdateService(string serviceId, [FromBody] Service s)
    {
        var existing = await _db.Services.Find(x => x.ServiceId == serviceId).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Service not found." });

        s.ServiceId = serviceId;                     // the id is permanent (links + bookings use it)
        var errors = await ValidateService(s, isNew: false);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });

        s.Id = existing.Id;
        s.CreatedAt = existing.CreatedAt;
        s.UpdatedAt = DateTime.UtcNow;
        await _db.Services.ReplaceOneAsync(x => x.Id == existing.Id, s);

        foreach (var old in MediaOf(existing).Except(MediaOf(s))) await DeleteIfUnusedAsync(old);
        return Ok(s);
    }

    [HttpDelete("api/services/{serviceId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> DeleteService(string serviceId)
    {
        var existing = await _db.Services.Find(x => x.ServiceId == serviceId).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Service not found." });
        await _db.Services.DeleteOneAsync(x => x.Id == existing.Id);
        foreach (var path in MediaOf(existing)) await DeleteIfUnusedAsync(path);
        return Ok(new { message = "Service deleted." });
    }

    /// <summary>Upload a service image (JPG/PNG/WebP, max 5 MB) to /uploads/services/.</summary>
    [HttpPost("api/services/upload")]
    [Authorize(Roles = "admin")]
    [RequestSizeLimit(MediaStorageService.MaxImageBytes + 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = MediaStorageService.MaxImageBytes + 1024 * 1024)]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        var (path, error) = await _media.SaveAsync(file, "image", "services");
        return error != null ? BadRequest(new { message = error }) : Ok(new { url = path });
    }

    // ══ PACKAGES ═══════════════════════════════════════════════════════

    [HttpGet("api/service-packages")]
    [AllowAnonymous]
    public async Task<IActionResult> GetPackages([FromQuery] bool all = false)
    {
        if (all && !IsAdmin) return Unauthorized(new { message = "Admin login required." });
        var filter = all ? Builders<ServicePackage>.Filter.Empty : Builders<ServicePackage>.Filter.Eq(p => p.Active, true);
        var list = await _db.ServicePackages.Find(filter).SortBy(p => p.Order).ToListAsync();
        Response.Headers.CacheControl = "no-store";
        return Ok(list);
    }

    [HttpPost("api/service-packages")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> CreatePackage([FromBody] ServicePackage p)
    {
        var errors = ValidatePackage(p);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });
        p.Id = null;
        p.PackageId = $"pkg-{Guid.NewGuid():N}"[..12];
        if (p.Order <= 0) p.Order = (int)await _db.ServicePackages.CountDocumentsAsync(_ => true) + 1;
        p.CreatedAt = p.UpdatedAt = DateTime.UtcNow;
        await _db.ServicePackages.InsertOneAsync(p);
        return Ok(p);
    }

    [HttpPut("api/service-packages/{packageId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> UpdatePackage(string packageId, [FromBody] ServicePackage p)
    {
        var existing = await _db.ServicePackages.Find(x => x.PackageId == packageId).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Package not found." });
        var errors = ValidatePackage(p);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });
        p.Id = existing.Id;
        p.PackageId = packageId;
        p.CreatedAt = existing.CreatedAt;
        p.UpdatedAt = DateTime.UtcNow;
        await _db.ServicePackages.ReplaceOneAsync(x => x.Id == existing.Id, p);
        return Ok(p);
    }

    [HttpDelete("api/service-packages/{packageId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> DeletePackage(string packageId)
    {
        var r = await _db.ServicePackages.DeleteOneAsync(x => x.PackageId == packageId);
        return r.DeletedCount == 0 ? NotFound(new { message = "Package not found." }) : Ok(new { message = "Package deleted." });
    }

    // ══ Helpers ════════════════════════════════════════════════════════

    private static readonly Regex Slug = new("^[a-z0-9]+(-[a-z0-9]+)*$");
    private static readonly string[] Icons = { "layers", "star", "crown", "sparkles", "heart" };

    private static bool SafeImage(string? p) =>
        string.IsNullOrWhiteSpace(p) || p.StartsWith("/uploads/") && !p.Contains("..")
        || Uri.TryCreate(p, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps;

    private async Task<List<string>> ValidateService(Service s, bool isNew)
    {
        var e = new List<string>();
        s.Title = s.Title?.Trim() ?? "";
        s.Description = s.Description?.Trim() ?? "";
        s.Category = s.Category?.Trim() ?? "";
        s.ServiceId = s.ServiceId?.Trim().ToLowerInvariant() ?? "";
        s.Images = (s.Images ?? new()).Where(i => !string.IsNullOrWhiteSpace(i)).Distinct().ToList();
        if (string.IsNullOrWhiteSpace(s.Image) && s.Images.Count > 0) s.Image = s.Images[0];
        if (!string.IsNullOrWhiteSpace(s.Image) && !s.Images.Contains(s.Image)) s.Images.Insert(0, s.Image);

        if (s.Title.Length is < 2 or > 80) e.Add("Title must be 2–80 characters.");
        if (s.Description.Length is < 10 or > 600) e.Add("Description must be 10–600 characters.");
        if (s.Price is < 0 or > 10_000_000) e.Add("Price must be between 0 and 10,000,000.");
        if (s.DurationMinutes is < 5 or > 1440) e.Add("Duration must be 5–1440 minutes.");
        if (!s.Images.All(SafeImage) || !SafeImage(s.Image)) e.Add("Images must be uploaded files or https URLs.");

        if (string.IsNullOrEmpty(s.Category) || !await _db.ServiceCategories.Find(c => c.Slug == s.Category).AnyAsync())
            e.Add("Choose an existing service category.");

        if (isNew)
        {
            if (string.IsNullOrEmpty(s.ServiceId))
                s.ServiceId = Regex.Replace(s.Title.ToLowerInvariant(), "[^a-z0-9]+", "-").Trim('-');
            if (!Slug.IsMatch(s.ServiceId) || s.ServiceId.Length > 60) e.Add("Service id must be lowercase letters, numbers and dashes.");
            else if (await _db.Services.Find(x => x.ServiceId == s.ServiceId).AnyAsync())
                s.ServiceId = $"{s.ServiceId}-{Guid.NewGuid().ToString("N")[..4]}";
        }
        return e;
    }

    private static List<string> ValidatePackage(ServicePackage p)
    {
        var e = new List<string>();
        p.Name = p.Name?.Trim() ?? "";
        p.Features = (p.Features ?? new()).Select(f => f.Trim()).Where(f => f.Length > 0).ToList();
        if (p.Name.Length is < 2 or > 60) e.Add("Package name must be 2–60 characters.");
        if ((p.Subtitle?.Length ?? 0) > 60) e.Add("Subtitle must be 60 characters or fewer.");
        if ((p.Description?.Length ?? 0) > 300) e.Add("Description must be 300 characters or fewer.");
        if ((p.Badge?.Length ?? 0) > 24) e.Add("Badge must be 24 characters or fewer.");
        if (p.Price is < 0 or > 10_000_000) e.Add("Price must be between 0 and 10,000,000.");
        if (p.DurationMinutes is < 5 or > 1440) e.Add("Duration must be 5–1440 minutes.");
        if (p.Features.Count > 15 || p.Features.Any(f => f.Length > 80)) e.Add("Up to 15 inclusions, 80 characters each.");
        if (!Icons.Contains(p.Icon)) p.Icon = "sparkles";
        if (string.IsNullOrWhiteSpace(p.BookingCategory)) p.BookingCategory = "other";
        return e;
    }

    private static IEnumerable<string> MediaOf(Service s) =>
        s.Images.Append(s.Image).Where(p => !string.IsNullOrWhiteSpace(p)).Distinct();

    private async Task DeleteIfUnusedAsync(string path)
    {
        if (!path.StartsWith(MediaStorageService.ServicesPrefix)) return;
        var used = await _db.Services.CountDocumentsAsync(
            Builders<Service>.Filter.Or(
                Builders<Service>.Filter.Eq(s => s.Image, path),
                Builders<Service>.Filter.AnyEq(s => s.Images, path)));
        if (used == 0) _media.Delete(path);
    }
}
