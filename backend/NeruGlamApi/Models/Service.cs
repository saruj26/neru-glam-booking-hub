using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace NeruGlamApi.Models;

/// <summary>A bookable salon service shown on the public Services page.</summary>
[BsonIgnoreExtraElements]
public class Service
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    /// <summary>Stable, URL-friendly id used in /services/:serviceId links and bookings.</summary>
    [BsonElement("serviceId")] public string ServiceId { get; set; } = string.Empty;
    [BsonElement("title")] public string Title { get; set; } = string.Empty;
    [BsonElement("description")] public string Description { get; set; } = string.Empty;

    /// <summary>Slug of a ServiceCategory (e.g. "wedding").</summary>
    [BsonElement("category")] public string Category { get; set; } = string.Empty;

    /// <summary>Starting price in the business currency (LKR). Null = price on request.</summary>
    [BsonElement("price")] public decimal? Price { get; set; }
    [BsonElement("durationMinutes")] public int? DurationMinutes { get; set; }

    [BsonElement("image")] public string Image { get; set; } = string.Empty;
    [BsonElement("images")] public List<string> Images { get; set; } = new();

    [BsonElement("order")] public int Order { get; set; }
    [BsonElement("active")] public bool Active { get; set; } = true;
    [BsonElement("createdAt")] public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [BsonElement("updatedAt")] public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>A tiered package (e.g. Basic / Standard / Premium Bridal) for the pricing grid.</summary>
[BsonIgnoreExtraElements]
public class ServicePackage
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("packageId")] public string PackageId { get; set; } = string.Empty;
    [BsonElement("name")] public string Name { get; set; } = string.Empty;
    [BsonElement("subtitle")] public string Subtitle { get; set; } = string.Empty;
    [BsonElement("description")] public string Description { get; set; } = string.Empty;

    /// <summary>Starting price in LKR. Null = "Price on request" until the admin sets it.</summary>
    [BsonElement("price")] public decimal? Price { get; set; }
    [BsonElement("durationMinutes")] public int? DurationMinutes { get; set; }
    [BsonElement("features")] public List<string> Features { get; set; } = new();

    /// <summary>layers | star | crown | sparkles | heart</summary>
    [BsonElement("icon")] public string Icon { get; set; } = "sparkles";

    /// <summary>Category slug used to pre-fill the booking form.</summary>
    [BsonElement("bookingCategory")] public string BookingCategory { get; set; } = "other";

    /// <summary>Admin-configured highlight; Badge is the label shown (e.g. "Recommended").</summary>
    [BsonElement("featured")] public bool Featured { get; set; }
    [BsonElement("badge")] public string Badge { get; set; } = string.Empty;

    [BsonElement("order")] public int Order { get; set; }
    [BsonElement("active")] public bool Active { get; set; } = true;
    [BsonElement("createdAt")] public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [BsonElement("updatedAt")] public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
