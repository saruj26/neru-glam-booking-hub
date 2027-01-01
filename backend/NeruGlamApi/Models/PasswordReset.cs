using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace NeruGlamApi.Models;

/// <summary>
/// One "forgot password" attempt. Only HMAC hashes of the 4-digit code and of the
/// follow-up reset token are stored — never the values themselves.
/// Documents are removed automatically by a TTL index shortly after they expire.
/// </summary>
public class PasswordReset
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("email")]
    public string Email { get; set; } = string.Empty;

    [BsonElement("codeHash")]
    public string CodeHash { get; set; } = string.Empty;

    [BsonElement("attempts")]
    public int Attempts { get; set; }

    /// <summary>Set once the code is verified; the reset token is then required to change the password.</summary>
    [BsonElement("resetTokenHash")]
    public string? ResetTokenHash { get; set; }

    [BsonElement("used")]
    public bool Used { get; set; }

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Code expiry (10 min); extended to the reset-token expiry (15 min) after verification.</summary>
    [BsonElement("expiresAt")]
    public DateTime ExpiresAt { get; set; }
}
