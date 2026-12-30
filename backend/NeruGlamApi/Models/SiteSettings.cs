using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace NeruGlamApi.Models;

/// <summary>
/// Public, admin-managed site settings (single document, key "main"):
/// the salon's official social profiles, business contact details,
/// location and opening hours. Each group is saved by its own endpoint,
/// so saving one never clears another.
/// </summary>
[BsonIgnoreExtraElements]
public class SiteSettings
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("key")] public string Key { get; set; } = "main";

    // ── Social profiles ─────────────────────────────────────────────
    [BsonElement("instagram")] public string Instagram { get; set; } = string.Empty;
    [BsonElement("facebook")] public string Facebook { get; set; } = string.Empty;
    [BsonElement("tiktok")] public string Tiktok { get; set; } = string.Empty;
    [BsonElement("youtube")] public string Youtube { get; set; } = string.Empty;
    /// <summary>WhatsApp Business profile link (wa.me/…).</summary>
    [BsonElement("whatsapp")] public string Whatsapp { get; set; } = string.Empty;

    // ── Business contact (Admin → Settings → General) ───────────────
    [BsonElement("salonName")] public string SalonName { get; set; } = string.Empty;
    [BsonElement("description")] public string Description { get; set; } = string.Empty;
    [BsonElement("email")] public string Email { get; set; } = string.Empty;
    [BsonElement("phone")] public string Phone { get; set; } = string.Empty;
    /// <summary>WhatsApp number in international format, e.g. +94 77 123 4567.</summary>
    [BsonElement("whatsappNumber")] public string WhatsappNumber { get; set; } = string.Empty;
    [BsonElement("address")] public string Address { get; set; } = string.Empty;
    /// <summary>Optional Google Maps share link; used for "Get Directions" when set.</summary>
    [BsonElement("mapsLink")] public string MapsLink { get; set; } = string.Empty;

    // ── Opening hours (Admin → Settings → Business Hours) ───────────
    /// <summary>Empty until an admin saves the weekly schedule.</summary>
    [BsonElement("openingHours")] public List<OpeningHours> OpeningHours { get; set; } = new();

    [BsonElement("updatedAt")] public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

public class OpeningHours
{
    [BsonElement("day")] public string Day { get; set; } = string.Empty;
    /// <summary>24h "HH:mm".</summary>
    [BsonElement("open")] public string Open { get; set; } = "09:00";
    [BsonElement("close")] public string Close { get; set; } = "19:00";
    [BsonElement("closed")] public bool Closed { get; set; }
}

/// <summary>Payload for PUT /api/site-settings/contact.</summary>
public class ContactSettingsDto
{
    public string? SalonName { get; set; }
    public string? Description { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? WhatsappNumber { get; set; }
    public string? Address { get; set; }
    public string? MapsLink { get; set; }
}
