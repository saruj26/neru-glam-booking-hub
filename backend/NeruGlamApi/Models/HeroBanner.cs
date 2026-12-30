using MongoDB.Bson;
using MongoDB.Bson.Serialization.Attributes;

namespace NeruGlamApi.Models;

/// <summary>
/// Admin-managed slide for the public homepage hero carousel.
/// Media files live on disk (wwwroot/uploads/banners); only their
/// relative paths are stored here.
/// </summary>
[BsonIgnoreExtraElements]
public class HeroBanner
{
    [BsonId]
    [BsonRepresentation(BsonType.ObjectId)]
    public string? Id { get; set; }

    // ── Content ───────────────────────────────────────────────────────
    [BsonElement("name")]               public string Name { get; set; } = string.Empty;
    [BsonElement("heading")]            public string Heading { get; set; } = string.Empty;
    [BsonElement("highlightedHeading")] public string? HighlightedHeading { get; set; }
    [BsonElement("subtitle")]           public string? Subtitle { get; set; }
    [BsonElement("description")]        public string? Description { get; set; }
    [BsonElement("imageAlt")]           public string? ImageAlt { get; set; }

    // ── Media ─────────────────────────────────────────────────────────
    /// <summary>"image" or "video"</summary>
    [BsonElement("mediaType")]          public string MediaType { get; set; } = "image";
    [BsonElement("desktopImage")]       public string? DesktopImage { get; set; }
    [BsonElement("mobileImage")]        public string? MobileImage { get; set; }
    [BsonElement("videoUrl")]           public string? VideoUrl { get; set; }
    [BsonElement("posterImage")]        public string? PosterImage { get; set; }

    // ── Buttons ───────────────────────────────────────────────────────
    [BsonElement("primaryButtonLabel")]   public string? PrimaryButtonLabel { get; set; } = "Book Appointment";
    [BsonElement("primaryButtonUrl")]     public string? PrimaryButtonUrl { get; set; } = "/booking";
    [BsonElement("showPrimaryButton")]    public bool ShowPrimaryButton { get; set; } = true;
    [BsonElement("secondaryButtonLabel")] public string? SecondaryButtonLabel { get; set; } = "View Services";
    [BsonElement("secondaryButtonUrl")]   public string? SecondaryButtonUrl { get; set; } = "/services";
    [BsonElement("showSecondaryButton")]  public bool ShowSecondaryButton { get; set; } = true;

    // ── Design ────────────────────────────────────────────────────────
    /// <summary>"left" | "center" | "right"</summary>
    [BsonElement("contentAlignment")]   public string ContentAlignment { get; set; } = "left";
    /// <summary>"dark" | "light"</summary>
    [BsonElement("textColor")]          public string TextColor { get; set; } = "dark";
    [BsonElement("backgroundColor")]    public string? BackgroundColor { get; set; } = "#FFF1F2";
    [BsonElement("backgroundGradient")] public string? BackgroundGradient { get; set; }
    [BsonElement("overlayColor")]       public string? OverlayColor { get; set; } = "#000000";
    /// <summary>0.0 – 0.8</summary>
    [BsonElement("overlayOpacity")]     public double OverlayOpacity { get; set; } = 0;
    /// <summary>
    /// Vertical focus of the cover image, 0 (top) – 100 (bottom). Wide hero boxes crop
    /// the top/bottom of 16:9 photos; 15 keeps faces and hair in frame. Missing in older
    /// documents, so they get this default.
    /// </summary>
    [BsonElement("imageFocusY")]        public int ImageFocusY { get; set; } = 15;

    // ── Animation ─────────────────────────────────────────────────────
    /// <summary>"none" | "parallax" | "floating" | "kenburns" | "fade"</summary>
    [BsonElement("animationType")]      public string AnimationType { get; set; } = "parallax";
    /// <summary>"slow" | "normal" | "fast"</summary>
    [BsonElement("animationSpeed")]     public string AnimationSpeed { get; set; } = "normal";
    /// <summary>Seconds each slide stays on screen (3–20).</summary>
    [BsonElement("slideDuration")]      public int SlideDuration { get; set; } = 5;
    [BsonElement("videoAutoplay")]      public bool VideoAutoplay { get; set; } = true;
    [BsonElement("videoLoop")]          public bool VideoLoop { get; set; } = true;

    // ── Publishing ────────────────────────────────────────────────────
    /// <summary>Which page shows the banner: "home" (homepage carousel) or "services".</summary>
    [BsonElement("placement")]          public string Placement { get; set; } = "home";

    [BsonElement("displayOrder")]       public int DisplayOrder { get; set; }
    [BsonElement("isActive")]           public bool IsActive { get; set; } = true;
    /// <summary>"draft" | "published"</summary>
    [BsonElement("publicationStatus")]  public string PublicationStatus { get; set; } = "draft";
    [BsonElement("startsAt")]           public DateTime? StartsAt { get; set; }
    [BsonElement("endsAt")]             public DateTime? EndsAt { get; set; }

    [BsonElement("createdAt")]          public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    [BsonElement("updatedAt")]          public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
