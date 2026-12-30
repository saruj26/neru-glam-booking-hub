using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace NeruGlamApi.Models;

/// <summary>
/// Public, admin-managed site settings (single document, key "main").
/// Currently the salon's official social profiles.
/// </summary>
[BsonIgnoreExtraElements]
public class SiteSettings
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("key")] public string Key { get; set; } = "main";

    [BsonElement("instagram")] public string Instagram { get; set; } = string.Empty;
    [BsonElement("facebook")] public string Facebook { get; set; } = string.Empty;
    [BsonElement("tiktok")] public string Tiktok { get; set; } = string.Empty;
    [BsonElement("youtube")] public string Youtube { get; set; } = string.Empty;
    [BsonElement("whatsapp")] public string Whatsapp { get; set; } = string.Empty;

    [BsonElement("updatedAt")] public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
