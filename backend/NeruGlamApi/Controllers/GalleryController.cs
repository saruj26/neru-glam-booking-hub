using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

/// <summary>
/// Gallery categories, images and before/after pairs.
/// Reads are public (anonymous callers only ever see publishable records);
/// every write requires an admin token.
/// </summary>
[ApiController]
[Route("api/gallery")]
public class GalleryController : ControllerBase
{
    private readonly MongoDbService _db;
    private readonly MediaStorageService _media;

    public GalleryController(MongoDbService db, MediaStorageService media)
    {
        _db = db;
        _media = media;
    }

    private bool IsAdmin => User.IsInRole("admin");

    /* ── Gallery Categories ─────────────────────────────── */

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var cats = await _db.GalleryCategories.Find(_ => true).SortBy(c => c.Order).ToListAsync();
        Response.Headers.CacheControl = "no-store";
        return Ok(cats);
    }

    [HttpPost("categories")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> CreateCategory([FromBody] GalleryCategory cat)
    {
        cat.Id = null;
        cat.CategoryId = $"gc-{DateTime.UtcNow.Ticks}";
        await _db.GalleryCategories.InsertOneAsync(cat);
        return Ok(cat);
    }

    [HttpPut("categories/{categoryId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> UpdateCategory(string categoryId, [FromBody] GalleryCategory cat)
    {
        var existing = await _db.GalleryCategories.Find(c => c.CategoryId == categoryId).FirstOrDefaultAsync();
        if (existing == null) return NotFound();
        cat.Id = existing.Id;
        cat.CategoryId = categoryId;
        await _db.GalleryCategories.ReplaceOneAsync(c => c.Id == existing.Id, cat);
        return Ok(cat);
    }

    [HttpDelete("categories/{categoryId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> DeleteCategory(string categoryId)
    {
        var result = await _db.GalleryCategories.DeleteOneAsync(c => c.CategoryId == categoryId);
        return result.DeletedCount == 0 ? NotFound() : Ok(new { message = "Category deleted." });
    }

    [HttpPut("categories/bulk")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> BulkUpdateCategories([FromBody] List<GalleryCategory> cats)
    {
        await _db.GalleryCategories.DeleteManyAsync(_ => true);
        if (cats.Count > 0) await _db.GalleryCategories.InsertManyAsync(cats);
        return Ok(new { message = "Gallery categories updated." });
    }

    /* ── Gallery Images ─────────────────────────────────── */

    /// <summary>
    /// Anonymous callers get active images with a file only, and customer names
    /// are removed unless the client consented. Admins see everything.
    /// </summary>
    [HttpGet("images")]
    public async Task<IActionResult> GetImages([FromQuery] bool? active, [FromQuery] bool? featured, [FromQuery] int? limit)
    {
        var f = Builders<GalleryImage>.Filter;
        var filter = f.Empty;
        if (!IsAdmin) filter &= f.Eq(i => i.Active, true) & f.Ne(i => i.ImageUrl, "");
        else if (active.HasValue) filter &= f.Eq(i => i.Active, active.Value);
        if (featured.HasValue) filter &= f.Eq(i => i.Featured, featured.Value);

        var query = _db.GalleryImages.Find(filter).SortBy(i => i.Order).ThenBy(i => i.CreatedAt);
        var results = limit is > 0 ? await query.Limit(limit.Value).ToListAsync() : await query.ToListAsync();

        if (!IsAdmin)
            foreach (var i in results.Where(i => !i.CustomerConsent)) i.CustomerName = string.Empty;

        Response.Headers.CacheControl = "no-store";
        return Ok(results);
    }

    [HttpPost("images")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> CreateImage([FromBody] GalleryImage img)
    {
        var errors = ValidateImage(img);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });
        img.Id = null;
        img.ImageId = $"gi-{DateTime.UtcNow.Ticks}";
        if (img.Order <= 0) img.Order = (int)await _db.GalleryImages.CountDocumentsAsync(_ => true) + 1;
        img.CreatedAt = img.UpdatedAt = DateTime.UtcNow;
        await _db.GalleryImages.InsertOneAsync(img);
        return Ok(img);
    }

    [HttpPut("images/{imageId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> UpdateImage(string imageId, [FromBody] GalleryImage img)
    {
        var existing = await _db.GalleryImages.Find(i => i.ImageId == imageId).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Image not found." });
        var errors = ValidateImage(img);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });

        img.Id = existing.Id;
        img.ImageId = imageId;
        img.CreatedAt = existing.CreatedAt;
        img.UpdatedAt = DateTime.UtcNow;
        await _db.GalleryImages.ReplaceOneAsync(i => i.Id == existing.Id, img);
        if (existing.ImageUrl != img.ImageUrl) await DeleteIfUnusedAsync(existing.ImageUrl);
        return Ok(img);
    }

    [HttpDelete("images/{imageId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> DeleteImage(string imageId)
    {
        var existing = await _db.GalleryImages.Find(i => i.ImageId == imageId).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Image not found." });
        await _db.GalleryImages.DeleteOneAsync(i => i.Id == existing.Id);
        await DeleteIfUnusedAsync(existing.ImageUrl);
        return Ok(new { message = "Image deleted." });
    }

    /// <summary>Saves the display order (list of imageIds) without rewriting the documents.</summary>
    [HttpPut("images/reorder")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> ReorderImages([FromBody] List<string> imageIds)
    {
        var ops = imageIds.Select((id, i) => new UpdateOneModel<GalleryImage>(
            Builders<GalleryImage>.Filter.Eq(x => x.ImageId, id),
            Builders<GalleryImage>.Update.Set(x => x.Order, i + 1))).ToList();
        if (ops.Count > 0) await _db.GalleryImages.BulkWriteAsync(ops);
        return Ok(new { message = "Order saved." });
    }

    [HttpPut("images/bulk")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> BulkUpdateImages([FromBody] List<GalleryImage> images)
    {
        await _db.GalleryImages.DeleteManyAsync(_ => true);
        if (images.Count > 0) await _db.GalleryImages.InsertManyAsync(images);
        return Ok(new { message = "Gallery images updated." });
    }

    /// <summary>Upload a gallery / before-after photo (JPG, PNG or WebP, max 5 MB).</summary>
    [HttpPost("upload")]
    [Authorize(Roles = "admin")]
    [RequestSizeLimit(MediaStorageService.MaxImageBytes + 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = MediaStorageService.MaxImageBytes + 1024 * 1024)]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        var (path, error) = await _media.SaveAsync(file, "image", "gallery");
        return error != null ? BadRequest(new { message = error }) : Ok(new { url = path });
    }

    /* ── Before & After ─────────────────────────────────── */

    /// <summary>
    /// Anonymous callers only receive pairs that are active, have both photos
    /// and either have the client's permission or are labelled illustrative examples.
    /// </summary>
    [HttpGet("before-after")]
    public async Task<IActionResult> GetBeforeAfter([FromQuery] bool? active)
    {
        var f = Builders<BeforeAfterPair>.Filter;
        var filter = f.Empty;
        if (!IsAdmin)
            filter = f.Eq(p => p.Active, true)
                   & (f.Eq(p => p.CustomerConsent, true) | f.Eq(p => p.StyleInspiration, true))
                   & f.Ne(p => p.BeforeImage, "") & f.Ne(p => p.AfterImage, "");
        else if (active.HasValue)
            filter = f.Eq(p => p.Active, active.Value);

        var pairs = await _db.BeforeAfterPairs.Find(filter).SortBy(p => p.Order).ThenBy(p => p.CreatedAt).ToListAsync();
        Response.Headers.CacheControl = "no-store";
        return Ok(pairs);
    }

    [HttpPost("before-after")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> CreateBeforeAfter([FromBody] BeforeAfterPair pair)
    {
        var errors = ValidatePair(pair);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });
        pair.Id = null;
        pair.PairId = $"ba-{DateTime.UtcNow.Ticks}";
        pair.CreatedAt = DateTime.UtcNow;
        await _db.BeforeAfterPairs.InsertOneAsync(pair);
        return Ok(pair);
    }

    [HttpPut("before-after/{pairId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> UpdateBeforeAfter(string pairId, [FromBody] BeforeAfterPair pair)
    {
        var existing = await _db.BeforeAfterPairs.Find(p => p.PairId == pairId).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Pair not found." });
        var errors = ValidatePair(pair);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });
        pair.Id = existing.Id;
        pair.PairId = pairId;
        pair.CreatedAt = existing.CreatedAt;
        await _db.BeforeAfterPairs.ReplaceOneAsync(p => p.Id == existing.Id, pair);
        foreach (var old in new[] { existing.BeforeImage, existing.AfterImage }.Except(new[] { pair.BeforeImage, pair.AfterImage }))
            await DeleteIfUnusedAsync(old);
        return Ok(pair);
    }

    [HttpDelete("before-after/{pairId}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> DeleteBeforeAfter(string pairId)
    {
        var existing = await _db.BeforeAfterPairs.Find(p => p.PairId == pairId).FirstOrDefaultAsync();
        if (existing == null) return NotFound(new { message = "Pair not found." });
        await _db.BeforeAfterPairs.DeleteOneAsync(p => p.Id == existing.Id);
        await DeleteIfUnusedAsync(existing.BeforeImage);
        await DeleteIfUnusedAsync(existing.AfterImage);
        return Ok(new { message = "Pair deleted." });
    }

    [HttpPut("before-after/bulk")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> BulkUpdateBeforeAfter([FromBody] List<BeforeAfterPair> pairs)
    {
        await _db.BeforeAfterPairs.DeleteManyAsync(_ => true);
        if (pairs.Count > 0) await _db.BeforeAfterPairs.InsertManyAsync(pairs);
        return Ok(new { message = "Before/After pairs updated." });
    }

    /* ── Helpers ────────────────────────────────────────── */

    private static readonly System.Text.RegularExpressions.Regex Focal =
        new(@"^(center|top|bottom|left|right|(\d{1,3}%\s\d{1,3}%))$");

    private static bool SafeImage(string? p) =>
        string.IsNullOrWhiteSpace(p)
        || (p.StartsWith("/uploads/") && !p.Contains(".."))
        || (Uri.TryCreate(p, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps);

    private static List<string> ValidateImage(GalleryImage i)
    {
        var e = new List<string>();
        i.Title = i.Title?.Trim() ?? "";
        i.ImageUrl = i.ImageUrl?.Trim() ?? "";
        i.FocalPoint = string.IsNullOrWhiteSpace(i.FocalPoint) ? "center" : i.FocalPoint.Trim();
        i.CustomerName = i.CustomerName?.Trim() ?? "";
        if (i.Title.Length is 0 or > 80) e.Add("Title is required (max 80 characters).");
        if ((i.Description?.Length ?? 0) > 500) e.Add("Description must be 500 characters or fewer.");
        if ((i.ImageAlt?.Length ?? 0) > 160) e.Add("Alt text must be 160 characters or fewer.");
        if (i.ImageUrl.Length == 0) e.Add("Upload an image.");
        else if (!SafeImage(i.ImageUrl)) e.Add("Image must be an uploaded file or an https URL.");
        if (!Focal.IsMatch(i.FocalPoint)) e.Add("Focal point must be center, top, bottom, left, right or 'x% y%'.");
        if (i.CustomerName.Length > 60) e.Add("Customer name must be 60 characters or fewer.");
        return e;
    }

    private static List<string> ValidatePair(BeforeAfterPair p)
    {
        var e = new List<string>();
        p.Title = p.Title?.Trim() ?? "";
        if (p.Title.Length is 0 or > 80) e.Add("Title is required (max 80 characters).");
        if (string.IsNullOrWhiteSpace(p.BeforeImage) || string.IsNullOrWhiteSpace(p.AfterImage)) e.Add("Both before and after photos are required.");
        if (!SafeImage(p.BeforeImage) || !SafeImage(p.AfterImage)) e.Add("Photos must be uploaded files or https URLs.");
        return e;
    }

    private async Task DeleteIfUnusedAsync(string? path)
    {
        if (string.IsNullOrWhiteSpace(path) || !path.StartsWith(MediaStorageService.GalleryPrefix)) return;
        var usedByImages = await _db.GalleryImages.CountDocumentsAsync(i => i.ImageUrl == path);
        var usedByPairs = await _db.BeforeAfterPairs.CountDocumentsAsync(p => p.BeforeImage == path || p.AfterImage == path);
        if (usedByImages + usedByPairs == 0) _media.Delete(path);
    }
}
