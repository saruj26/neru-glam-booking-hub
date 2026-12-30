using System.Net.Mail;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

/// <summary>
/// Site settings. Anyone can read them (the website shows them); only admins
/// can change them. Social links, contact details and opening hours are saved
/// by separate endpoints that only touch their own fields.
/// </summary>
[ApiController]
[Route("api/site-settings")]
public class SiteSettingsController : ControllerBase
{
    private static readonly string[] Days = { "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday" };
    private static readonly Regex Time = new(@"^([01]\d|2[0-3]):[0-5]\d$");
    private static readonly Regex PhoneChars = new(@"^\+?[0-9\s\-().]{7,22}$");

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

    /// <summary>Social profile links.</summary>
    [HttpPut]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Put([FromBody] SiteSettings s)
    {
        var errors = new List<string>();
        var instagram = Clean(s.Instagram, new[] { "instagram.com", "www.instagram.com" }, "Instagram", errors);
        var facebook = Clean(s.Facebook, new[] { "facebook.com", "www.facebook.com", "fb.com", "m.facebook.com" }, "Facebook", errors);
        var tiktok = Clean(s.Tiktok, new[] { "tiktok.com", "www.tiktok.com" }, "TikTok", errors);
        var youtube = Clean(s.Youtube, new[] { "youtube.com", "www.youtube.com", "youtu.be" }, "YouTube", errors);
        var whatsapp = Clean(s.Whatsapp, new[] { "wa.me", "api.whatsapp.com", "whatsapp.com", "www.whatsapp.com" }, "WhatsApp", errors);
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });

        var u = Builders<SiteSettings>.Update
            .Set(x => x.Instagram, instagram).Set(x => x.Facebook, facebook).Set(x => x.Tiktok, tiktok)
            .Set(x => x.Youtube, youtube).Set(x => x.Whatsapp, whatsapp);
        return Ok(await SaveAsync(u));
    }

    /// <summary>Business contact details and location.</summary>
    [HttpPut("contact")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> PutContact([FromBody] ContactSettingsDto d)
    {
        var errors = new List<string>();
        var name = (d.SalonName ?? "").Trim();
        var desc = (d.Description ?? "").Trim();
        var email = (d.Email ?? "").Trim();
        var phone = (d.Phone ?? "").Trim();
        var wa = (d.WhatsappNumber ?? "").Trim();
        var address = (d.Address ?? "").Trim();
        var maps = (d.MapsLink ?? "").Trim();

        if (name.Length > 80) errors.Add("Salon name must be 80 characters or fewer.");
        if (desc.Length > 500) errors.Add("Description must be 500 characters or fewer.");
        if (email.Length > 0 && !IsEmail(email)) errors.Add("Business email is not a valid email address.");
        if (phone.Length > 0 && !IsPhone(phone)) errors.Add("Contact number must contain 7–15 digits (spaces, +, - and brackets are allowed).");
        if (wa.Length > 0 && !(IsPhone(wa) && wa.StartsWith("+"))) errors.Add("WhatsApp number must be in international format, starting with + and the country code (e.g. +94 77 123 4567).");
        if (address.Length > 300) errors.Add("Address must be 300 characters or fewer.");
        if (maps.Length > 0)
        {
            if (!maps.StartsWith("http", StringComparison.OrdinalIgnoreCase)) maps = "https://" + maps;
            var okHost = Uri.TryCreate(maps, UriKind.Absolute, out var mu) && mu.Scheme == Uri.UriSchemeHttps &&
                (mu.Host is "maps.app.goo.gl" or "goo.gl" or "maps.google.com" or "www.google.com" or "google.com"
                 || mu.Host.StartsWith("www.google.") || mu.Host.StartsWith("maps.google."));
            if (!okHost) errors.Add("Google Maps link must be an https link from Google Maps (maps.app.goo.gl or google.com/maps).");
        }
        if (errors.Count > 0) return BadRequest(new { message = string.Join(" ", errors), errors });

        var u = Builders<SiteSettings>.Update
            .Set(x => x.SalonName, name).Set(x => x.Description, desc).Set(x => x.Email, email)
            .Set(x => x.Phone, phone).Set(x => x.WhatsappNumber, wa).Set(x => x.Address, address).Set(x => x.MapsLink, maps);
        return Ok(await SaveAsync(u));
    }

    /// <summary>Weekly opening hours (7 rows, Monday first). Send an empty list to clear.</summary>
    [HttpPut("hours")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> PutHours([FromBody] List<OpeningHours> hours)
    {
        hours ??= new();
        if (hours.Count is not (0 or 7)) return BadRequest(new { message = "Send all seven days, Monday to Sunday." });
        for (var i = 0; i < hours.Count; i++)
        {
            var h = hours[i];
            h.Day = Days[i];
            if (h.Closed) continue;
            if (!Time.IsMatch(h.Open ?? "") || !Time.IsMatch(h.Close ?? ""))
                return BadRequest(new { message = $"{h.Day}: times must be in HH:mm format." });
            if (string.CompareOrdinal(h.Open, h.Close) >= 0)
                return BadRequest(new { message = $"{h.Day}: closing time must be after opening time." });
        }
        return Ok(await SaveAsync(Builders<SiteSettings>.Update.Set(x => x.OpeningHours, hours)));
    }

    /* ── helpers ─────────────────────────────────────────────────────── */

    private async Task<SiteSettings> SaveAsync(UpdateDefinition<SiteSettings> update)
    {
        update = update.Set(x => x.UpdatedAt, DateTime.UtcNow);
        return await _db.SiteSettings.FindOneAndUpdateAsync<SiteSettings>(
            x => x.Key == "main", update,
            new FindOneAndUpdateOptions<SiteSettings, SiteSettings> { IsUpsert = true, ReturnDocument = ReturnDocument.After });
    }

    internal static bool IsEmail(string e)
    {
        if (e.Length > 254 || e.Contains(' ')) return false;
        try { var a = new MailAddress(e); return a.Address == e && e.Split('@')[1].Contains('.'); }
        catch { return false; }
    }

    internal static bool IsPhone(string p)
    {
        if (!PhoneChars.IsMatch(p)) return false;
        var digits = p.Count(char.IsDigit);
        return digits is >= 7 and <= 15;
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
