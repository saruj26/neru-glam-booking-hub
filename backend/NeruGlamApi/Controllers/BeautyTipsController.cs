using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

/// <summary>
/// Beauty Tips articles. Anyone can read published articles; only admins can see
/// drafts and create, edit, delete or upload.
/// </summary>
[ApiController]
[Route("api/beauty-tips")]
public class BeautyTipsController : ControllerBase
{
    private readonly MongoDbService _db;
    private readonly MediaStorageService _media;

    public BeautyTipsController(MongoDbService db, MediaStorageService media)
    {
        _db = db;
        _media = media;
    }

    private bool IsAdmin => User.IsInRole("admin");

    /// <summary>Admins get every article; everyone else only published ones.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var filter = IsAdmin ? Builders<BeautyTip>.Filter.Empty : Builders<BeautyTip>.Filter.Eq(t => t.Active, true);
        var tips = await _db.BeautyTips.Find(filter).SortByDescending(t => t.CreatedAt).ToListAsync();
        Response.Headers.CacheControl = "no-store";
        return Ok(tips);
    }

    [HttpGet("active")]
    public async Task<IActionResult> GetActive()
    {
        var tips = await _db.BeautyTips.Find(t => t.Active).SortByDescending(t => t.CreatedAt).ToListAsync();
        Response.Headers.CacheControl = "no-store";
        return Ok(tips);
    }

    [HttpGet("featured")]
    public async Task<IActionResult> GetFeatured([FromQuery] int limit = 3)
    {
        var tips = await _db.BeautyTips
            .Find(t => t.Active && t.Featured)
            .SortByDescending(t => t.CreatedAt)
            .Limit(Math.Clamp(limit, 1, 12))
            .ToListAsync();
        Response.Headers.CacheControl = "no-store";
        return Ok(tips);
    }

    /// <summary>Unpublished articles are 404 for the public.</summary>
    [HttpGet("{tipId}")]
    public async Task<IActionResult> GetById(string tipId)
    {
        var tip = await _db.BeautyTips.Find(t => t.TipId == tipId).FirstOrDefaultAsync();
        if (tip == null || (!tip.Active && !IsAdmin)) return NotFound();
        Response.Headers.CacheControl = "no-store";
        return Ok(tip);
    }

    [HttpPost]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Create([FromBody] BeautyTip tip)
    {
        var errors = Validate(tip);
        if (errors.Count > 0) return BadRequest(new { message = errors[0], errors });
        tip.Id = null;
        tip.TipId = $"tip-{DateTime.UtcNow.Ticks}";
        tip.CreatedAt = DateTime.UtcNow;
        await _db.BeautyTips.InsertOneAsync(tip);
        return Ok(tip);
    }

    /// <summary>
    /// Replaces the article, keeping its id, route key and publication date.
    /// Looks the record up first, so saving without changes is not reported as "not found".
    /// </summary>
    [HttpPut("{tipId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Update(string tipId, [FromBody] BeautyTip tip)
    {
        var existing = await _db.BeautyTips.Find(t => t.TipId == tipId).FirstOrDefaultAsync();
        if (existing == null) return NotFound();
        var errors = Validate(tip);
        if (errors.Count > 0) return BadRequest(new { message = errors[0], errors });

        tip.Id = existing.Id;
        tip.TipId = existing.TipId;
        tip.CreatedAt = existing.CreatedAt;
        await _db.BeautyTips.ReplaceOneAsync(t => t.Id == existing.Id, tip);
        if (existing.CoverImage != tip.CoverImage) await DeleteIfUnusedAsync(existing.CoverImage);
        return Ok(tip);
    }

    [HttpDelete("{tipId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Delete(string tipId)
    {
        var existing = await _db.BeautyTips.Find(t => t.TipId == tipId).FirstOrDefaultAsync();
        if (existing == null) return NotFound();
        await _db.BeautyTips.DeleteOneAsync(t => t.Id == existing.Id);
        await DeleteIfUnusedAsync(existing.CoverImage);
        return Ok(new { message = "Tip deleted." });
    }

    [HttpPut("bulk")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> BulkUpdate([FromBody] List<BeautyTip> tips)
    {
        await _db.BeautyTips.DeleteManyAsync(_ => true);
        if (tips.Count > 0)
            await _db.BeautyTips.InsertManyAsync(tips);
        return Ok(new { message = "Beauty tips updated." });
    }

    /// <summary>Upload an article cover photo (JPG, PNG or WebP, max 5 MB).</summary>
    [HttpPost("upload")]
    [Authorize(Roles = "admin")]
    [RequestSizeLimit(MediaStorageService.MaxImageBytes + 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = MediaStorageService.MaxImageBytes + 1024 * 1024)]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        var (path, error) = await _media.SaveAsync(file, "image", "tips");
        return error != null ? BadRequest(new { message = error }) : Ok(new { url = path });
    }

    /* ── helpers ─────────────────────────────────────────────────────── */

    private static bool SafeImage(string? p) =>
        string.IsNullOrWhiteSpace(p)
        || (p.StartsWith("/uploads/") && !p.Contains(".."))
        || (Uri.TryCreate(p, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps);

    private static List<string> Validate(BeautyTip t)
    {
        var e = new List<string>();
        t.Title = t.Title?.Trim() ?? "";
        t.Excerpt = t.Excerpt?.Trim() ?? "";
        t.Category = string.IsNullOrWhiteSpace(t.Category) ? "General Beauty" : t.Category.Trim();
        t.CoverImage = t.CoverImage?.Trim() ?? "";
        t.ImageAlt = t.ImageAlt?.Trim() ?? "";
        t.Author = string.IsNullOrWhiteSpace(t.Author) ? "Neru Beauty Team" : t.Author.Trim();
        t.Tags = (t.Tags ?? new()).Select(x => x.Trim()).Where(x => x.Length > 0).Distinct().Take(12).ToList();
        if (t.Title.Length is < 3 or > 140) e.Add("Title is required (3–140 characters).");
        if (t.Excerpt.Length > 400) e.Add("Excerpt must be 400 characters or fewer.");
        if (t.ReadTime is < 1 or > 60) e.Add("Reading time must be between 1 and 60 minutes.");
        if (!SafeImage(t.CoverImage)) e.Add("Cover image must be an uploaded file or an https:// link.");
        if (t.ImageAlt.Length > 200) e.Add("Image description must be 200 characters or fewer.");
        return e;
    }

    private async Task DeleteIfUnusedAsync(string? path)
    {
        if (string.IsNullOrWhiteSpace(path) || !path.StartsWith(MediaStorageService.TipsPrefix)) return;
        if (await _db.BeautyTips.CountDocumentsAsync(t => t.CoverImage == path) == 0) _media.Delete(path);
    }
}
