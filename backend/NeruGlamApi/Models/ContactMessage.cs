using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace NeruGlamApi.Models;

/// <summary>A message sent from the website's Contact Us form (Admin → Enquiries).</summary>
[BsonIgnoreExtraElements]
public class ContactMessage
{
    public static readonly string[] Subjects =
    {
        "General Enquiry", "Bridal Makeup", "Birthday Makeup", "Puberty Ceremony Makeup",
        "Reception Makeup", "Special Occasion Makeup", "Appointment Enquiry",
        "Pricing and Packages", "Feedback", "Other",
    };
    public static readonly string[] Statuses = { "new", "read", "replied", "archived" };

    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("name")] public string Name { get; set; } = string.Empty;
    [BsonElement("email")] public string Email { get; set; } = string.Empty;
    [BsonElement("phone")] public string Phone { get; set; } = string.Empty;
    [BsonElement("subject")] public string Subject { get; set; } = string.Empty;
    [BsonElement("message")] public string Message { get; set; } = string.Empty;
    /// <summary>Optional ideas / special requests.</summary>
    [BsonElement("ideas")] public string Ideas { get; set; } = string.Empty;

    /// <summary>new → read → replied, or archived.</summary>
    [BsonElement("status")] public string Status { get; set; } = "new";
    [BsonElement("createdAt")] public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [BsonElement("updatedAt")] public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}

/// <summary>What the public form sends. <see cref="Website"/> is a hidden honeypot field.</summary>
public class ContactMessageRequest
{
    public string? Name { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Subject { get; set; }
    public string? Message { get; set; }
    public string? Ideas { get; set; }
    public string? Website { get; set; }
}
