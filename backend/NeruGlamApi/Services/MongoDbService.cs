using MongoDB.Driver;
using NeruGlamApi.Models;

namespace NeruGlamApi.Services;

public class MongoDbService
{
    private readonly IMongoDatabase _db;

    public MongoDbService(IConfiguration config)
    {
        var connectionString = config["MongoDB:ConnectionString"]!;
        var databaseName = config["MongoDB:DatabaseName"]!;
        var client = new MongoClient(connectionString);
        _db = client.GetDatabase(databaseName);
        EnsureIndexes();
    }

    public IMongoCollection<Customer> Customers =>
        _db.GetCollection<Customer>("customers");

    public IMongoCollection<Booking> Bookings =>
        _db.GetCollection<Booking>("bookings");

    public IMongoCollection<Offer> Offers =>
        _db.GetCollection<Offer>("offers");

    public IMongoCollection<ServiceCategory> ServiceCategories =>
        _db.GetCollection<ServiceCategory>("serviceCategories");

    public IMongoCollection<GalleryCategory> GalleryCategories =>
        _db.GetCollection<GalleryCategory>("galleryCategories");

    public IMongoCollection<GalleryImage> GalleryImages =>
        _db.GetCollection<GalleryImage>("galleryImages");

    /// <summary>Records one-time seed steps so they never re-run after an admin edits or deletes the data.</summary>
    public IMongoCollection<MongoDB.Bson.BsonDocument> SeedMarkers =>
        _db.GetCollection<MongoDB.Bson.BsonDocument>("seedMarkers");

    public IMongoCollection<BeforeAfterPair> BeforeAfterPairs =>
        _db.GetCollection<BeforeAfterPair>("beforeAfterPairs");

    public IMongoCollection<BeautyTip> BeautyTips =>
        _db.GetCollection<BeautyTip>("beautyTips");

    public IMongoCollection<PaymentConfig> PaymentConfigs =>
        _db.GetCollection<PaymentConfig>("paymentConfig");

    public IMongoCollection<Review> Reviews =>
        _db.GetCollection<Review>("reviews");

    public IMongoCollection<HeroBanner> HeroBanners =>
        _db.GetCollection<HeroBanner>("heroBanners");

    public IMongoCollection<Service> Services =>
        _db.GetCollection<Service>("services");

    public IMongoCollection<ServicePackage> ServicePackages =>
        _db.GetCollection<ServicePackage>("servicePackages");

    public IMongoCollection<ContactMessage> ContactMessages =>
        _db.GetCollection<ContactMessage>("contactMessages");

    public IMongoCollection<SiteSettings> SiteSettings =>
        _db.GetCollection<SiteSettings>("siteSettings");

    public IMongoCollection<PasswordReset> PasswordResets =>
        _db.GetCollection<PasswordReset>("passwordResets");

    private void EnsureIndexes()
    {
        // Expired reset codes are deleted automatically an hour after they expire.
        PasswordResets.Indexes.CreateOne(new CreateIndexModel<PasswordReset>(
            Builders<PasswordReset>.IndexKeys.Ascending(r => r.ExpiresAt),
            new CreateIndexOptions { ExpireAfter = TimeSpan.FromHours(1) }));
        PasswordResets.Indexes.CreateOne(new CreateIndexModel<PasswordReset>(
            Builders<PasswordReset>.IndexKeys.Ascending(r => r.Email).Descending(r => r.CreatedAt)));
        ContactMessages.Indexes.CreateOne(new CreateIndexModel<ContactMessage>(
            Builders<ContactMessage>.IndexKeys.Ascending(x => x.Email).Descending(x => x.CreatedAt)));
        ContactMessages.Indexes.CreateOne(new CreateIndexModel<ContactMessage>(
            Builders<ContactMessage>.IndexKeys.Ascending(x => x.Status).Descending(x => x.CreatedAt)));
        Customers.Indexes.CreateOne(
            new CreateIndexModel<Customer>(
                Builders<Customer>.IndexKeys.Ascending(c => c.Email),
                new CreateIndexOptions { Unique = true }));

        Bookings.Indexes.CreateOne(
            new CreateIndexModel<Booking>(
                Builders<Booking>.IndexKeys.Ascending(b => b.BookingId),
                new CreateIndexOptions { Unique = true }));

        // Public homepage query: active + published, sorted by display order.
        HeroBanners.Indexes.CreateOne(
            new CreateIndexModel<HeroBanner>(
                Builders<HeroBanner>.IndexKeys
                    .Ascending(b => b.IsActive)
                    .Ascending(b => b.PublicationStatus)
                    .Ascending(b => b.DisplayOrder)));

        Services.Indexes.CreateOne(
            new CreateIndexModel<Service>(
                Builders<Service>.IndexKeys.Ascending(x => x.ServiceId),
                new CreateIndexOptions { Unique = true }));
        Services.Indexes.CreateOne(
            new CreateIndexModel<Service>(
                Builders<Service>.IndexKeys.Ascending(x => x.Active).Ascending(x => x.Category).Ascending(x => x.Order)));

        ServicePackages.Indexes.CreateOne(
            new CreateIndexModel<ServicePackage>(
                Builders<ServicePackage>.IndexKeys.Ascending(x => x.PackageId),
                new CreateIndexOptions { Unique = true }));
    }
}
