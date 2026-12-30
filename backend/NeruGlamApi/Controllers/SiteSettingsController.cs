using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

[ApiController]
[Route("api/site-settings")]
public class SiteSettingsController : ControllerBase
{
    private readonly MongoDbService _db;
    public SiteSettingsController(MongoDbService db) => _db = db;

    [HttpGet]
    [AllowAnonymous]
    public async Task<IActionResult> Get()
    {
        var s = await _db.SiteSettings.Find(x => x.Key == "main").FirstOrDefaultAsync() ?? new SiteSettings();
        Response.Headers.CacheControl = "no-store";
        return Ok(s);
    }

    [HttpPut]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Put([FromBody] SiteSettings s)
    {
        var errors = new List<string>();
        s.Instagram = Clean(s.Instagram, new[] { "instagram.com", "www.instagram.com" }, "Instagram", errors);
        s.Facebook = Clean(s.Facebook, new[] { "facebook.com", "www.facebook.com", "fb.com", "m.facebook.com" }, "Facebook", errors);
        s.Tiktok = Clean(s.Tiktok, new[] { "tiktok.com", "www.tiktok.com" }, "TikTok", errors);
        s.Youtube = Clean(s.Youtube, new[] { "youtube.com", "www.youtube.com", "youtu.be" }, "YouTube", errors);
        s.Whatsapp = Clean(s.Whatsapp, new[] { "wa.me", "api.whatsapp.com", "whatsapp.com", "www.whatsapp.com" }, "WhatsApp", errors);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });

        var existing = await _db.SiteSettings.Find(x => x.Key == "main").FirstOrDefaultAsync();
        s.Id = existing?.Id;
        s.Key = "main";
        s.UpdatedAt = DateTime.UtcNow;
        await _db.SiteSettings.ReplaceOneAsync(x => x.Key == "main", s, new ReplaceOptions { IsUpsert = true });
        return Ok(s);
    }

    /// <summary>Empty is allowed; otherwise must be an https URL on the network's own domain.</summary>
    private static string Clean(string? url, string[] hosts, string label, List<string> errors)
    {
        url = url?.Trim() ?? "";
        if (url.Length == 0) return "";
        if (!url.StartsWith("http", StringComparison.OrdinalIgnoreCase)) url = "https://" + url;
        if (!Uri.TryCreate(url, UriKind.Absolute, out var u) || u.Scheme != Uri.UriSchemeHttps
            || !hosts.Contains(u.Host.ToLowerInvariant()) || u.AbsolutePath.Trim('/').Length == 0)
        {
            errors.Add($"{label} must be a full profile link on {hosts[0]}.");
            return url;
        }
        return u.GetLeftPart(UriPartial.Path).TrimEnd('/');
    }
}
