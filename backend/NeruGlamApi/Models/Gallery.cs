using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace NeruGlamApi.Models;

[BsonIgnoreExtraElements]
public class GalleryCategory
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("categoryId")]
    public string CategoryId { get; set; } = string.Empty;

    [BsonElement("name")]
    public string Name { get; set; } = string.Empty;

    [BsonElement("slug")]
    public string Slug { get; set; } = string.Empty;

    [BsonElement("description")]
    public string Description { get; set; } = string.Empty;

    [BsonElement("coverImage")]
    public string CoverImage { get; set; } = string.Empty;

    [BsonElement("active")]
    public bool Active { get; set; } = true;

    [BsonElement("order")]
    public int Order { get; set; }
}

[BsonIgnoreExtraElements]
public class GalleryImage
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("imageId")]
    public string ImageId { get; set; } = string.Empty;

    [BsonElement("title")]
    public string Title { get; set; } = string.Empty;

    [BsonElement("description")]
    public string Description { get; set; } = string.Empty;

    [BsonElement("imageUrl")]
    public string ImageUrl { get; set; } = string.Empty;

    [BsonElement("galleryCategoryId")]
    public string GalleryCategoryId { get; set; } = string.Empty;

    [BsonElement("featured")]
    public bool Featured { get; set; } = false;

    [BsonElement("tag")]
    public string Tag { get; set; } = "none";

    [BsonElement("active")]
    public bool Active { get; set; } = true;

    [BsonElement("order")]
    public int Order { get; set; }

    /// <summary>Alt text for screen readers / SEO. Falls back to the title.</summary>
    [BsonElement("imageAlt")] public string ImageAlt { get; set; } = string.Empty;

    /// <summary>CSS object-position used when cropping to 4:3 (e.g. "center", "top", "50% 30%").</summary>
    [BsonElement("focalPoint")] public string FocalPoint { get; set; } = "center";

    /// <summary>serviceId of a Service, enables "Book This Look".</summary>
    [BsonElement("relatedServiceId")] public string RelatedServiceId { get; set; } = string.Empty;

    /// <summary>Optional client name; only shown publicly when CustomerConsent is true.</summary>
    [BsonElement("customerName")] public string CustomerName { get; set; } = string.Empty;
    [BsonElement("customerConsent")] public bool CustomerConsent { get; set; }

    /// <summary>Sample / AI / stock imagery shown as style ideas, not as the salon's own client work.</summary>
    [BsonElement("styleInspiration")] public bool StyleInspiration { get; set; }

    /// <summary>Admin-selected for the social / inspiration strip.</summary>
    [BsonElement("showInSocial")] public bool ShowInSocial { get; set; }

    [BsonElement("updatedAt")] public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

[BsonIgnoreExtraElements]
public class BeforeAfterPair
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    [BsonElement("pairId")]
    public string PairId { get; set; } = string.Empty;

    [BsonElement("title")]
    public string Title { get; set; } = string.Empty;

    [BsonElement("description")]
    public string Description { get; set; } = string.Empty;

    [BsonElement("beforeImage")]
    public string BeforeImage { get; set; } = string.Empty;

    [BsonElement("afterImage")]
    public string AfterImage { get; set; } = string.Empty;

    [BsonElement("serviceType")]
    public string ServiceType { get; set; } = string.Empty;

    [BsonElement("active")]
    public bool Active { get; set; } = true;

    [BsonElement("featured")]
    public bool Featured { get; set; } = false;

    /// <summary>The client gave permission to publish these photos. Required for public display.</summary>
    [BsonElement("customerConsent")] public bool CustomerConsent { get; set; }
    [BsonElement("relatedServiceId")] public string RelatedServiceId { get; set; } = string.Empty;
    [BsonElement("order")] public int Order { get; set; }

    /// <summary>
    /// Illustrative example (styled or generated imagery), not a real client.
    /// May be shown without client consent, but is always labelled as an example.
    /// </summary>
    [BsonElement("styleInspiration")] public bool StyleInspiration { get; set; }

    [BsonElement("createdAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
