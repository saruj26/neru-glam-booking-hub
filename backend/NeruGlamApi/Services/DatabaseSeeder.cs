using MongoDB.Driver;
using NeruGlamApi.Models;

namespace NeruGlamApi.Services;

/// <summary>
/// Runs once at startup. Creates the NeruGlamDB database and seeds all
/// collections with default data if they are empty.
/// MongoDB creates the actual database on the first write operation.
/// </summary>
public static class DatabaseSeeder
{
    public static async Task SeedAsync(MongoDbService db)
    {
        await SeedPaymentConfigAsync(db);
        await SeedOffersAsync(db);
        await SeedServiceCategoriesAsync(db);
        await SeedGalleryCategoriesAsync(db);
        await SeedGalleryImagesAsync(db);
        await SeedBeforeAfterPairsAsync(db);
        await SeedBeautyTipsAsync(db);
        await SeedHeroBannersAsync(db);
        await SeedServicesHeroAsync(db);
        // One-time migration: runs together with the first services seed only,
        // so an admin who later re-activates a pair is not overridden.
        var servicesFirstRun = await db.Services.CountDocumentsAsync(_ => true) == 0;
        await SeedServicesAsync(db);
        await SeedServicePackagesAsync(db);
        if (servicesFirstRun) await RetireStockBeforeAfterAsync(db);
        await SeedGalleryHeroAsync(db);
        await RepairGalleryImagesAsync(db);
        await SeedExampleBeforeAfterAsync(db);
        await SeedTipsHeroAsync(db);
        await SeedContactHeroAsync(db);
        await RepairTipImagesAsync(db);

        Console.WriteLine("[NeruGlam] Database seeding complete → NeruGlamDB is ready.");
    }

    /* ── Payment Config ──────────────────────────────────────────────── */
    private static async Task SeedPaymentConfigAsync(MongoDbService db)
    {
        if (await db.PaymentConfigs.CountDocumentsAsync(_ => true) > 0) return;

        await db.PaymentConfigs.InsertOneAsync(new PaymentConfig
        {
            ConfigKey      = "main",
            AdvancePercent = 10,
            OnlineEnabled  = true,
            CashEnabled    = true,
        });
        Console.WriteLine("[Seed] paymentConfig ✓");
    }

    /* ── Offers ──────────────────────────────────────────────────────── */
    private static async Task SeedOffersAsync(MongoDbService db)
    {
        if (await db.Offers.CountDocumentsAsync(_ => true) > 0) return;

        await db.Offers.InsertManyAsync(new[]
        {
            new Offer
            {
                OfferId           = "OFF-001",
                Name              = "Bridal Season Special",
                Description       = "Exclusive 20% off on all wedding and reception packages this season",
                DiscountType      = "percentage",
                DiscountValue     = 20,
                ApplicableServices= new List<string> { "wedding", "reception" },
                StartDate         = "2026-06-01",
                EndDate           = "2026-08-31",
                Active            = true,
                Code              = "BRIDAL20",
            },
            new Offer
            {
                OfferId           = "OFF-002",
                Name              = "Birthday Month Celebration",
                Description       = "₹500 flat off on all birthday makeup packages",
                DiscountType      = "fixed",
                DiscountValue     = 500,
                ApplicableServices= new List<string> { "birthday" },
                StartDate         = "2026-06-01",
                EndDate           = "2026-07-31",
                Active            = true,
                Code              = "BDAY500",
            },
            new Offer
            {
                OfferId           = "OFF-003",
                Name              = "Festival Season Offer",
                Description       = "15% off on all services — festival special!",
                DiscountType      = "percentage",
                DiscountValue     = 15,
                ApplicableServices= new List<string> { "all" },
                StartDate         = "2026-05-01",
                EndDate           = "2026-06-30",
                Active            = false,
            },
        });
        Console.WriteLine("[Seed] offers ✓");
    }

    /* ── Service Categories ──────────────────────────────────────────── */
    private static async Task SeedServiceCategoriesAsync(MongoDbService db)
    {
        if (await db.ServiceCategories.CountDocumentsAsync(_ => true) > 0) return;

        await db.ServiceCategories.InsertManyAsync(new[]
        {
            new ServiceCategory { CategoryId = "cat-1", Name = "Birthday Makeup",        Slug = "birthday",  Description = "Special looks for birthday parties styled to match your personality and theme.",           Thumbnail = "https://images.unsplash.com/photo-1596704017254-9b80443994d7?auto=format&fit=crop&w=800&q=80", Order = 1, Active = true, Featured = true  },
            new ServiceCategory { CategoryId = "cat-2", Name = "Puberty Ceremony",        Slug = "puberty",   Description = "Traditional makeup styles for puberty-related events and cultural ceremonies.",            Thumbnail = "https://images.unsplash.com/photo-1487412947147-5cdc1cdc5564?auto=format&fit=crop&w=800&q=80", Order = 2, Active = true, Featured = false },
            new ServiceCategory { CategoryId = "cat-3", Name = "Reception Makeup",        Slug = "reception", Description = "Elegant and soft glam looks suitable for wedding receptions or evening functions.",        Thumbnail = "https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&w=800&q=80", Order = 3, Active = true, Featured = true  },
            new ServiceCategory { CategoryId = "cat-4", Name = "Wedding / Bridal Makeup", Slug = "wedding",   Description = "Bridal makeup styles, from minimal to traditional full bridal glam.",                     Thumbnail = "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=800&q=80", Order = 4, Active = true, Featured = true  },
            new ServiceCategory { CategoryId = "cat-5", Name = "Hair Styling",            Slug = "hair",      Description = "Professional hairstyling for all occasions — updos, waves, braids and more.",             Thumbnail = "https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=800&q=80", Order = 5, Active = true, Featured = false },
            new ServiceCategory { CategoryId = "cat-6", Name = "Facial Treatments",       Slug = "facial",    Description = "Skin rejuvenating facials for a clear, glowing complexion before any event.",             Thumbnail = "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80", Order = 6, Active = true, Featured = false },
            new ServiceCategory { CategoryId = "cat-7", Name = "Nail Art",                Slug = "nails",     Description = "Intricate nail art designs, gel manicures and bridal nail packages.",                     Thumbnail = "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=800&q=80", Order = 7, Active = true, Featured = false },
            new ServiceCategory { CategoryId = "cat-8", Name = "Party / Event Makeup",    Slug = "party",     Description = "Glam looks for parties, festivals and special evening events.",                           Thumbnail = "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=800&q=80", Order = 8, Active = true, Featured = false },
        });
        Console.WriteLine("[Seed] serviceCategories ✓");
    }

    /* ── Gallery Categories ──────────────────────────────────────────── */
    private static async Task SeedGalleryCategoriesAsync(MongoDbService db)
    {
        if (await db.GalleryCategories.CountDocumentsAsync(_ => true) > 0) return;

        await db.GalleryCategories.InsertManyAsync(new[]
        {
            new GalleryCategory { CategoryId = "gc-1", Name = "Bridal Makeup",           Slug = "bridal",          Active = true, Order = 1 },
            new GalleryCategory { CategoryId = "gc-2", Name = "Reception Makeup",         Slug = "reception",       Active = true, Order = 2 },
            new GalleryCategory { CategoryId = "gc-3", Name = "Party Makeup",             Slug = "party",           Active = true, Order = 3 },
            new GalleryCategory { CategoryId = "gc-4", Name = "Hair Styling",             Slug = "hair",            Active = true, Order = 4 },
            new GalleryCategory { CategoryId = "gc-5", Name = "Nail Art",                 Slug = "nails",           Active = true, Order = 5 },
            new GalleryCategory { CategoryId = "gc-6", Name = "Facial Treatments",        Slug = "facial",          Active = true, Order = 6 },
            new GalleryCategory { CategoryId = "gc-7", Name = "Before & After",           Slug = "before-after",    Active = true, Order = 7 },
            new GalleryCategory { CategoryId = "gc-8", Name = "Customer Transformations", Slug = "transformations", Active = true, Order = 8 },
        });
        Console.WriteLine("[Seed] galleryCategories ✓");
    }

    /* ── Gallery Images ──────────────────────────────────────────────── */
    private static async Task SeedGalleryImagesAsync(MongoDbService db)
    {
        if (await db.GalleryImages.CountDocumentsAsync(_ => true) > 0) return;

        await db.GalleryImages.InsertManyAsync(new[]
        {
            new GalleryImage { ImageId = "gi-1",  Title = "Classic Bridal Elegance",  Description = "Timeless bridal look with soft glam",       ImageUrl = "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-1", Featured = true,  Tag = "featured", Active = true, Order = 1  },
            new GalleryImage { ImageId = "gi-2",  Title = "Traditional Bridal Glow",  Description = "Rich traditional bridal makeup",            ImageUrl = "https://images.unsplash.com/photo-1595159901089-7d0b3608515e?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-1", Featured = false, Tag = "none",     Active = true, Order = 2  },
            new GalleryImage { ImageId = "gi-3",  Title = "Modern Bridal Radiance",   Description = "Contemporary dewy bridal finish",           ImageUrl = "https://images.unsplash.com/photo-1607779097040-17baf87ddab0?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-1", Featured = true,  Tag = "trending", Active = true, Order = 3  },
            new GalleryImage { ImageId = "gi-4",  Title = "Soft Reception Glam",      Description = "Elegant soft glam for receptions",          ImageUrl = "https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-2", Featured = false, Tag = "none",     Active = true, Order = 4  },
            new GalleryImage { ImageId = "gi-5",  Title = "Full Glam Reception",      Description = "Bold and beautiful reception look",         ImageUrl = "https://images.unsplash.com/photo-1602910344008-22f323cc1817?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-2", Featured = true,  Tag = "popular",  Active = true, Order = 5  },
            new GalleryImage { ImageId = "gi-6",  Title = "Festive Reception",        Description = "Vibrant festive reception makeup",          ImageUrl = "https://images.unsplash.com/photo-1576426863848-c21f53c60b19?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-2", Featured = false, Tag = "none",     Active = true, Order = 6  },
            new GalleryImage { ImageId = "gi-7",  Title = "Birthday Party Glam",      Description = "Fun and glam birthday look",                ImageUrl = "https://images.unsplash.com/photo-1596704017254-9b80443994d7?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-3", Featured = false, Tag = "none",     Active = true, Order = 7  },
            new GalleryImage { ImageId = "gi-8",  Title = "Evening Shimmer",          Description = "Shimmer and glow for evening events",       ImageUrl = "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-3", Featured = false, Tag = "none",     Active = true, Order = 8  },
            new GalleryImage { ImageId = "gi-9",  Title = "Elegant Bridal Updo",      Description = "Classic bridal updo styling",               ImageUrl = "https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-4", Featured = true,  Tag = "popular",  Active = true, Order = 9  },
            new GalleryImage { ImageId = "gi-10", Title = "Flowing Waves",            Description = "Soft romantic waves styling",               ImageUrl = "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-4", Featured = false, Tag = "none",     Active = true, Order = 10 },
            new GalleryImage { ImageId = "gi-11", Title = "Radiance Facial",          Description = "Skin rejuvenating facial treatment",        ImageUrl = "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-6", Featured = false, Tag = "none",     Active = true, Order = 11 },
            new GalleryImage { ImageId = "gi-12", Title = "Deep Cleanse Glow",        Description = "Deep cleansing and brightening treatment",  ImageUrl = "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-6", Featured = true,  Tag = "featured", Active = true, Order = 12 },
            new GalleryImage { ImageId = "gi-13", Title = "Bridal Nail Art",          Description = "Intricate bridal nail designs",             ImageUrl = "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-5", Featured = false, Tag = "none",     Active = true, Order = 13 },
            new GalleryImage { ImageId = "gi-14", Title = "Bridal Transformation",    Description = "Complete bridal transformation",            ImageUrl = "https://images.unsplash.com/photo-1487412947147-5cdc1cdc5564?auto=format&fit=crop&w=600&q=80", GalleryCategoryId = "gc-7", Featured = true,  Tag = "featured", Active = true, Order = 14 },
        });
        Console.WriteLine("[Seed] galleryImages ✓");
    }

    /* ── Before & After Pairs ────────────────────────────────────────── */
    private static async Task SeedBeforeAfterPairsAsync(MongoDbService db)
    {
        if (await db.BeforeAfterPairs.CountDocumentsAsync(_ => true) > 0) return;

        await db.BeforeAfterPairs.InsertManyAsync(new[]
        {
            new BeforeAfterPair
            {
                PairId      = "ba-1",
                Title       = "Bridal Transformation",
                Description = "From natural to breathtaking bridal glam",
                BeforeImage = "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=500&q=80",
                AfterImage  = "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=500&q=80",
                ServiceType = "Bridal Makeup",
                Active      = true,
                Featured    = true,
            },
            new BeforeAfterPair
            {
                PairId      = "ba-2",
                Title       = "Reception Look",
                Description = "Elegant reception glam perfected",
                BeforeImage = "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=500&q=80",
                AfterImage  = "https://images.unsplash.com/photo-1578632292335-df3abbb0d586?auto=format&fit=crop&w=500&q=80",
                ServiceType = "Reception Makeup",
                Active      = true,
                Featured    = true,
            },
            new BeforeAfterPair
            {
                PairId      = "ba-3",
                Title       = "Birthday Party Glam",
                Description = "Party-ready transformation that wows",
                BeforeImage = "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=500&q=80",
                AfterImage  = "https://images.unsplash.com/photo-1596704017254-9b80443994d7?auto=format&fit=crop&w=500&q=80",
                ServiceType = "Birthday Makeup",
                Active      = true,
                Featured    = false,
            },
        });
        Console.WriteLine("[Seed] beforeAfterPairs ✓");
    }

    /* ── Beauty Tips ─────────────────────────────────────────────────── */
    private static async Task SeedBeautyTipsAsync(MongoDbService db)
    {
        if (await db.BeautyTips.CountDocumentsAsync(_ => true) > 0) return;

        await db.BeautyTips.InsertManyAsync(new[]
        {
            new BeautyTip
            {
                TipId      = "tip-1",
                Title      = "How to Make Your Bridal Makeup Last All Day",
                Excerpt    = "Discover the professional secrets to keeping your bridal look flawless from the morning ceremony to the last dance of the night.",
                Content    = "Your wedding day is one of the most photographed days of your life.\n\n**1. Start with a Perfect Base** — Apply a silicone-based primer, let it set 5 minutes.\n\n**2. Use Long-Wear Foundation** — Press translucent powder immediately to lock it in.\n\n**3. Bake Your Under-Eyes** — Leave loose powder for 5–10 minutes then dust away.\n\n**4. Waterproof Everything** — Tears of joy are inevitable!\n\n**5. Setting Spray** — 2–3 light mists to finish and after touch-ups.\n\n**6. Blot, Don't Wipe** — Use oil-blotting papers gently.\n\n**Pro Tip:** Do a full trial run at least 2 weeks before the wedding.",
                Category   = "Bridal Makeup",
                CoverImage = "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=800&q=80",
                Tags       = new List<string> { "Bridal", "Long-Wear", "Setting Spray", "Foundation" },
                Author     = "Neru Beauty Team",
                ReadTime   = 5,
                Featured   = true,
                Active     = true,
                CreatedAt  = DateTime.UtcNow.AddDays(-7),
            },
            new BeautyTip
            {
                TipId      = "tip-2",
                Title      = "5 Skincare Steps You Must Do Before Any Makeup Application",
                Excerpt    = "Great makeup starts with great skin. These five simple prep steps will transform how your makeup looks and how long it stays.",
                Content    = "Makeup is only as good as the skin underneath.\n\n**Step 1 — Cleanse Thoroughly** — Use a gentle sulphate-free cleanser.\n\n**Step 2 — Tone and Balance** — Hydrating toner with hyaluronic acid or rose water.\n\n**Step 3 — Targeted Serum** — Vitamin C or retinol for specific concerns.\n\n**Step 4 — Moisturise Generously** — Even oily skin needs hydration.\n\n**Step 5 — SPF is Non-Negotiable** — SPF 30+ as the last skincare step.\n\n**Bonus Tip:** Wait 5–10 minutes after moisturiser before primer.",
                Category   = "Skincare",
                CoverImage = "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?auto=format&fit=crop&w=800&q=80",
                Tags       = new List<string> { "Skincare", "Prep", "Moisturiser", "SPF" },
                Author     = "Neru Beauty Team",
                ReadTime   = 4,
                Featured   = true,
                Active     = true,
                CreatedAt  = DateTime.UtcNow.AddDays(-14),
            },
            new BeautyTip
            {
                TipId      = "tip-3",
                Title      = "The Secret to Perfect Smoky Eyes — Step by Step",
                Excerpt    = "Smoky eyes don't have to be intimidating. Follow our professional step-by-step guide to achieve a flawless, blended smoky eye every time.",
                Content    = "The smoky eye is dramatic, sensual, and endlessly versatile.\n\n**Step 1** — Prime the lid with eyeshadow primer.\n\n**Step 2** — Apply medium brown transition shade in the crease.\n\n**Step 3** — Pack deep charcoal onto the outer two-thirds of the lid.\n\n**Step 4** — Blend for at least 2–3 minutes until edges are seamless.\n\n**Step 5** — Line the waterline with black kohl.\n\n**Step 6** — Highlight inner corners with shimmer gold.\n\n**Step 7** — Finish with volumising mascara.\n\n**Remember:** Strong eye = minimal lip.",
                Category   = "Eye Makeup",
                CoverImage = "https://images.unsplash.com/photo-1616683693504-3ea7e9ad6fec?auto=format&fit=crop&w=800&q=80",
                Tags       = new List<string> { "Smoky Eye", "Eye Makeup", "Eyeshadow", "Blending" },
                Author     = "Neru Beauty Team",
                ReadTime   = 6,
                Featured   = false,
                Active     = true,
                CreatedAt  = DateTime.UtcNow.AddDays(-21),
            },
            new BeautyTip
            {
                TipId      = "tip-4",
                Title      = "How to Choose the Right Lipstick Shade for Your Skin Tone",
                Excerpt    = "Finding your perfect lipstick shade can transform your entire look. Learn how to match lip colour to your unique skin tone like a pro.",
                Content    = "**Understanding Undertones** — Warm (yellow/golden), cool (pink/blue), or neutral.\n\n**Fair Skin** — Peachy nudes, coral, baby pink, rosy red.\n\n**Medium Skin** — Terracotta, mauve, fuchsia, brick reds. Most versatile!\n\n**Deep Skin** — Rich chocolate browns, golden nudes, deep plums, wine.\n\n**Pro Tip:** Always apply lip liner before lipstick to prevent feathering and extend wear.",
                Category   = "Lip Care",
                CoverImage = "https://images.unsplash.com/photo-1602910344008-22f323cc1817?auto=format&fit=crop&w=800&q=80",
                Tags       = new List<string> { "Lipstick", "Lip Colour", "Skin Tone", "Makeup Tips" },
                Author     = "Neru Beauty Team",
                ReadTime   = 4,
                Featured   = false,
                Active     = true,
                CreatedAt  = DateTime.UtcNow.AddDays(-28),
            },
            new BeautyTip
            {
                TipId      = "tip-5",
                Title      = "Festive Makeup Guide: Look Your Best for Every Celebration",
                Excerpt    = "From Diwali to Eid to Christmas parties, here is your complete guide to creating stunning festive makeup looks for every celebration.",
                Content    = "Festive seasons call for bolder, more dramatic makeup.\n\n**Diwali** — Bronze eyeshadow, gold eyeliner on waterline, deep wine lip.\n\n**Eid** — Dewy base, rose-gold eye, berry statement lip.\n\n**Christmas** — Classic red lip or glittery silver/green eyeshadow.\n\n**Tips for All Festive Looks:**\n- Highlighter on cheekbones and inner corners.\n- Contour to define your features.\n- Choose long-wear, waterproof formulas.\n- Exfoliate and moisturise lips 30 minutes before colour.",
                Category   = "Festive Looks",
                CoverImage = "https://images.unsplash.com/photo-1576426863848-c21f53c60b19?auto=format&fit=crop&w=800&q=80",
                Tags       = new List<string> { "Festive", "Diwali", "Eid", "Party Makeup", "Gold" },
                Author     = "Neru Beauty Team",
                ReadTime   = 5,
                Featured   = true,
                Active     = true,
                CreatedAt  = DateTime.UtcNow.AddDays(-3),
            },
        });
        Console.WriteLine("[Seed] beautyTips ✓");
    }

    /// <summary>
    /// Three starter hero slides using the bundled 3D-style artwork in
    /// wwwroot/uploads/banners. Admins can edit, reorder or delete them.
    /// </summary>
    private static async Task SeedHeroBannersAsync(MongoDbService db)
    {
        if (await db.HeroBanners.CountDocumentsAsync(_ => true) > 0) return;

        var banners = new List<HeroBanner>
        {
            new()
            {
                Name = "Bridal glam – vanity",
                Subtitle = "Bridal & Occasion Makeup",
                Heading = "Your Beauty,",
                HighlightedHeading = "Elevated.",
                Description = "Premium makeup artistry for weddings, receptions, birthdays and every milestone in between.",
                ImageAlt = "Bride in gold jewellery seated at a vanity with makeup brushes, perfume and pink lotus flowers",
                DesktopImage = "/uploads/banners/seed-bridal-vanity.webp", ImageFocusY = 5,
                AnimationType = "parallax",
                DisplayOrder = 1,
                PublicationStatus = "published",
            },
            new()
            {
                Name = "Makeup studio",
                Subtitle = "Personalised Looks",
                Heading = "Glam Crafted",
                HighlightedHeading = "Just for You",
                Description = "Every look is tailored to your skin tone, features and style, using long-wear professional products.",
                ImageAlt = "Smiling woman in an embroidered saree beside a lit makeup mirror, brushes and an eyeshadow palette",
                DesktopImage = "/uploads/banners/seed-makeup-studio.webp", ImageFocusY = 5,
                AnimationType = "kenburns",
                SecondaryButtonLabel = "See Our Work",
                SecondaryButtonUrl = "/gallery",
                DisplayOrder = 2,
                PublicationStatus = "published",
            },
            new()
            {
                Name = "Spa facial",
                Subtitle = "Skin Prep & Care",
                Heading = "Glow Starts with",
                HighlightedHeading = "Healthy Skin",
                Description = "Relaxing facials and skin preparation so your makeup sits flawlessly and lasts all day.",
                ImageAlt = "Woman relaxing during a facial treatment with rolled towels, candles and pink frangipani flowers",
                DesktopImage = "/uploads/banners/seed-spa-facial.webp", ImageFocusY = 5,
                AnimationType = "floating",
                SecondaryButtonLabel = "Beauty Tips",
                SecondaryButtonUrl = "/beauty-tips",
                DisplayOrder = 3,
                PublicationStatus = "published",
            },
        };

        await db.HeroBanners.InsertManyAsync(banners);
        Console.WriteLine($"[NeruGlam] Seeded {banners.Count} hero banners.");
    }

    /* ── Services page hero (managed in Admin → Hero Banners, placement "services") ── */
    private static async Task SeedServicesHeroAsync(MongoDbService db)
    {
        if (await db.HeroBanners.Find(b => b.Placement == "services").AnyAsync()) return;
        await db.HeroBanners.InsertOneAsync(new HeroBanner
        {
            Name = "Services page hero",
            Placement = "services",
            Subtitle = "Our Beauty Services",
            Heading = "Beauty for",
            HighlightedHeading = "Every Occasion",
            Description = "Birthdays, ceremonies, weddings and receptions — professional makeup and hair, styled for you.",
            ImageAlt = "Smiling bride in a maroon silk saree with jasmine flowers and gold jewellery at a salon vanity",
            DesktopImage = "/uploads/banners/seed-services-hero.webp",
            MobileImage = "/uploads/banners/seed-services-hero-m.webp",
            PrimaryButtonLabel = "Explore Services",
            PrimaryButtonUrl = "/services#services-list",
            ShowSecondaryButton = false,
            AnimationType = "parallax",
            DisplayOrder = 1,
            PublicationStatus = "published",
        });
        Console.WriteLine("[NeruGlam] Seeded the Services page hero banner.");
    }

    /* ── Services ─────────────────────────────────────────────────────────
     * Titles, descriptions and LKR prices are the ones the site already used
     * (Services page + booking price table). Durations are left empty because
     * the salon has not provided them; admins can add them per service.       */
    private static async Task SeedServicesAsync(MongoDbService db)
    {
        if (await db.Services.CountDocumentsAsync(_ => true) > 0) return;

        // The legacy "other" services need a category to belong to.
        if (!await db.ServiceCategories.Find(c => c.Slug == "other").AnyAsync())
        {
            var max = await db.ServiceCategories.Find(_ => true).SortByDescending(c => c.Order).FirstOrDefaultAsync();
            await db.ServiceCategories.InsertOneAsync(new ServiceCategory
            {
                CategoryId = "cat-other", Name = "Special Occasions", Slug = "other",
                Description = "Festive, photoshoot and professional looks.",
                Thumbnail = "/uploads/services/seed-1602910344008-22f323cc1817.jpg",
                Order = (max?.Order ?? 0) + 1, Active = true,
            });
        }

        const string P = "/uploads/services/";
        var rows = new (string id, string title, string desc, string cat, decimal price, string img)[]
        {
            ("birthday-basic",      "Basic Birthday Glam",        "A fresh, youthful look perfect for daytime birthday celebrations.",              "birthday",  2500,  "seed-1494790108377-be9c29b29330.jpg"),
            ("birthday-premium",    "Premium Birthday Glam",      "Elevated makeup with shimmer and glow, perfect for evening parties.",            "birthday",  3500,  "seed-1616683693504-3ea7e9ad6fec.jpg"),
            ("birthday-themed",     "Themed Birthday Makeup",     "Customized makeup to match your birthday theme or costume.",                      "birthday",  4500,  "seed-1602910344008-22f323cc1817.jpg"),
            ("puberty-traditional", "Traditional Ceremony Look",  "Classic makeup style perfect for traditional puberty ceremonies.",               "puberty",   4000,  "seed-bridal.webp"),
            ("puberty-modern",      "Modern Ceremony Look",       "Contemporary makeup with traditional elements for a fresh take.",                 "puberty",   5000,  "seed-studio.webp"),
            ("puberty-premium",     "Premium Ceremony Package",   "Complete beauty package including hair styling and draping assistance.",         "puberty",   6500,  "seed-bridal.webp"),
            ("reception-minimal",   "Minimal Reception Glam",     "Subtle, elegant makeup perfect for daytime receptions.",                          "reception", 5500,  "seed-studio.webp"),
            ("reception-classic",   "Classic Reception Look",     "Timeless makeup with defined eyes and natural lips.",                             "reception", 7000,  "seed-1602910344008-22f323cc1817.jpg"),
            ("reception-glamour",   "Full Glamour Reception",     "Show-stopping makeup with dramatic eyes and perfect contouring.",                "reception", 9000,  "seed-1616683693504-3ea7e9ad6fec.jpg"),
            ("wedding-minimal",     "Minimal Bridal Look",        "Natural, fresh bridal makeup that enhances your features subtly.",               "wedding",   8000,  "seed-studio.webp"),
            ("wedding-traditional", "Traditional Bridal Makeup",  "Classic bridal look with traditional elements and rich colors.",                 "wedding",   12000, "seed-bridal.webp"),
            ("wedding-luxury",      "Luxury Bridal Package",      "Premium bridal makeup with hair styling, draping assistance, and touch-ups.",    "wedding",   18000, "seed-bridal.webp"),
            ("festive-makeup",      "Festive Makeup",             "Special makeup for celebrations like Diwali, Eid, Christmas, etc.",               "other",     2000,  "seed-1494790108377-be9c29b29330.jpg"),
            ("photoshoot-makeup",   "Modeling/Photoshoot Makeup", "Camera-ready makeup that looks perfect in photographs.",                         "other",     3000,  "seed-1616683693504-3ea7e9ad6fec.jpg"),
            ("office-makeup",       "Office/Interview Looks",     "Professional makeup for workplace environments and interviews.",                  "other",     1500,  "seed-1573496359142-b8d87734a5a2.jpg"),
        };

        var services = rows.Select((r, i) => new Service
        {
            ServiceId = r.id, Title = r.title, Description = r.desc, Category = r.cat,
            Price = r.price, Image = P + r.img, Images = new() { P + r.img }, Order = i + 1, Active = true,
        }).ToList();

        await db.Services.InsertManyAsync(services);
        Console.WriteLine($"[NeruGlam] Seeded {services.Count} services.");
    }

    /* ── Pricing packages ─────────────────────────────────────────────────
     * Names and inclusions come from the existing page. Prices are left empty
     * ("Price on request") because the old page only had placeholder dollar
     * amounts; the admin sets the real LKR price in Admin → Services → Packages. */
    private static async Task SeedServicePackagesAsync(MongoDbService db)
    {
        if (await db.ServicePackages.CountDocumentsAsync(_ => true) > 0) return;
        var packages = new List<ServicePackage>
        {
            new() { PackageId = "basic-beauty", Name = "Basic Beauty", Subtitle = "Everyday Glam", Icon = "layers", BookingCategory = "birthday", Order = 1, DurationMinutes = 45,
                    Description = "Perfect for casual events, birthdays and everyday occasions when you want to look polished without the full works.",
                    Features = new() { "Foundation & concealer", "Eye shadow & liner", "Lip colour of your choice", "Setting spray finish" } },
            new() { PackageId = "standard-beauty", Name = "Standard Beauty", Subtitle = "Occasion Ready", Icon = "star", BookingCategory = "reception", Order = 2, DurationMinutes = 75,
                    Featured = true, Badge = "Recommended",
                    Description = "Ideal for receptions, puberty ceremonies and any event where you want to truly stand out.",
                    Features = new() { "Everything in Basic", "Contouring & highlighting", "Lash application", "Long-wear products", "Mini touch-up kit" } },
            new() { PackageId = "premium-bridal", Name = "Premium Bridal", Subtitle = "Bridal Luxury", Icon = "crown", BookingCategory = "wedding", Order = 3,
                    Description = "The complete bridal experience with full-glam artistry, an airbrush finish and a pre-event consultation.",
                    Features = new() { "Everything in Standard", "Airbrush foundation", "Pre-event consultation", "Trial session included", "Full-day touch-up kit", "Priority booking slot" } },
        };
        await db.ServicePackages.InsertManyAsync(packages);
        Console.WriteLine($"[NeruGlam] Seeded {packages.Count} pricing packages.");
    }

    /* ── Before & After ──────────────────────────────────────────────────
     * The original seed pairs used two unrelated stock photos (different people),
     * which must not be presented as a real client transformation. Deactivate
     * them once; admins can upload genuine pairs in Admin → Gallery.          */
    private static async Task RetireStockBeforeAfterAsync(MongoDbService db)
    {
        var f = Builders<BeforeAfterPair>.Filter;
        var stock = f.And(
            f.Eq(p => p.Active, true),
            f.Regex(p => p.BeforeImage, new MongoDB.Bson.BsonRegularExpression("^https://images\\.unsplash\\.com/")),
            f.Regex(p => p.AfterImage, new MongoDB.Bson.BsonRegularExpression("^https://images\\.unsplash\\.com/")));
        var r = await db.BeforeAfterPairs.UpdateManyAsync(stock, Builders<BeforeAfterPair>.Update.Set(p => p.Active, false));
        if (r.ModifiedCount > 0)
            Console.WriteLine($"[NeruGlam] Deactivated {r.ModifiedCount} stock-photo before/after pairs (not genuine transformations).");
    }

    /* ── Illustrative before & after examples ─────────────────────────────
     * Same-model, same-angle styled pairs supplied by the salon. They are
     * NOT client results, so they are flagged StyleInspiration and the site
     * labels them "Illustrative example". Runs once (seed marker), so an
     * admin who edits or deletes them is never overridden.                 */
    private static async Task SeedExampleBeforeAfterAsync(MongoDbService db)
    {
        const string marker = "example-before-after-v1";
        var mf = Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("_id", marker);
        if (await db.SeedMarkers.Find(mf).AnyAsync()) return;

        const string dir = "/uploads/gallery/";
        var now = DateTime.UtcNow;
        BeforeAfterPair Pair(int n, string title, string desc, string label, string serviceId) => new()
        {
            PairId = $"ba-ex-{n}", Title = title, Description = desc,
            BeforeImage = $"{dir}seed-ba-{n}-before.webp", AfterImage = $"{dir}seed-ba-{n}-after.webp",
            ServiceType = label, RelatedServiceId = serviceId,
            Active = true, Featured = n == 3, StyleInspiration = true, CustomerConsent = false,
            Order = n, CreatedAt = now,
        };
        await db.BeforeAfterPairs.InsertManyAsync(new[]
        {
            Pair(1, "Soft Pink Party Glam", "Soft pink eyes, glowing skin and a loose side braid with fresh flowers.", "Party Makeup", "birthday-premium"),
            Pair(2, "Elegant Reception Look", "Defined eyes, rosy lips and a textured updo finished with jasmine.", "Reception Makeup", "reception-classic"),
            Pair(3, "Traditional Bridal Glam", "Full bridal makeup with a jasmine bun, maang tikka and temple jewellery.", "Bridal Makeup", "wedding-traditional"),
        });
        await db.SeedMarkers.InsertOneAsync(new MongoDB.Bson.BsonDocument { { "_id", marker }, { "at", now } });
        Console.WriteLine("[Seed] example before/after pairs ✓");
    }

    /* ── Contact Us page hero (Admin → Hero Banners, placement "contact") ── */
    private static async Task SeedContactHeroAsync(MongoDbService db)
    {
        if (await db.HeroBanners.Find(b => b.Placement == "contact").AnyAsync()) return;
        await db.HeroBanners.InsertOneAsync(new HeroBanner
        {
            Name = "Contact Us page hero",
            Placement = "contact",
            Subtitle = "Get in Touch",
            Heading = "We'd Love to",
            HighlightedHeading = "Hear from You",
            Description = "Have a question, planning your special occasion, or looking for expert beauty advice? We are here to make your beauty journey effortless.",
            ImageAlt = "Salon vanity with a lit gold mirror, makeup brushes, skincare, candle and pink lilies",
            DesktopImage = "/uploads/contact/seed-contact-hero-wide.webp",
            ShowPrimaryButton = false,
            ShowSecondaryButton = false,
            AnimationType = "fade",
            DisplayOrder = 1,
            PublicationStatus = "published",
        });
        Console.WriteLine("[NeruGlam] Seeded the Contact Us page hero banner.");
    }

    /* ── Beauty Tips page hero (Admin → Hero Banners, placement "tips") ── */
    private static async Task SeedTipsHeroAsync(MongoDbService db)
    {
        if (await db.HeroBanners.Find(b => b.Placement == "tips").AnyAsync()) return;
        await db.HeroBanners.InsertOneAsync(new HeroBanner
        {
            Name = "Beauty Tips page hero",
            Placement = "tips",
            Subtitle = "The Neru Beauty Edit",
            Heading = "Beauty Secrets for",
            HighlightedHeading = "Your Everyday Glow",
            Description = "Simple, salon-tested advice on skincare, makeup, hair and nails, so you look and feel your best between appointments.",
            ImageAlt = "Smiling South Asian woman with glowing skin, soft pink makeup and flowers in her hair",
            DesktopImage = "/uploads/tips/seed-hero-glow.webp",
            PrimaryButtonLabel = "Explore Beauty Tips",
            PrimaryButtonUrl = "/beauty-tips#articles",
            ShowPrimaryButton = true,
            ShowSecondaryButton = false,
            AnimationType = "fade",
            DisplayOrder = 1,
            PublicationStatus = "published",
        });
        Console.WriteLine("[NeruGlam] Seeded the Beauty Tips page hero banner.");
    }

    /* ── Beauty Tips cover images ─────────────────────────────────────────
     * The seeded articles used external Unsplash photos, several of which did
     * not match the article (a serum bottle for "Festive Makeup", a red-lip
     * portrait for "Smoky Eyes"). Point them at relevant local WebP images.
     * Only touches covers that are still the original seed URL, once.      */
    private static async Task RepairTipImagesAsync(MongoDbService db)
    {
        const string marker = "tips-local-images-v1";
        var mf = Builders<MongoDB.Bson.BsonDocument>.Filter.Eq("_id", marker);
        if (await db.SeedMarkers.Find(mf).AnyAsync()) return;

        var map = new (string TipId, string Image, string Alt)[]
        {
            ("tip-1", "/uploads/tips/seed-tip-bridal.webp", "Sri Lankan bride in a cream silk saree with gold jewellery and a jasmine-adorned bun"),
            ("tip-2", "/uploads/tips/seed-tip-skincare.webp", "Woman relaxing during a facial treatment with a cream mask, flowers and candles"),
            ("tip-3", "/uploads/tips/seed-tip-eye-makeup.webp", "Makeup artist applying eye makeup to a client in a studio"),
            ("tip-4", "/uploads/tips/seed-tip-lip-care.webp", "Close-up portrait of a woman wearing classic red lipstick"),
            ("tip-5", "/uploads/tips/seed-tip-festive.webp", "Woman in a pink embroidered saree with festive makeup, jasmine and gold earrings"),
        };
        var changed = 0;
        foreach (var (tipId, image, alt) in map)
        {
            var f = Builders<BeautyTip>.Filter;
            var r = await db.BeautyTips.UpdateOneAsync(
                f.Eq(t => t.TipId, tipId) & f.Regex(t => t.CoverImage, new MongoDB.Bson.BsonRegularExpression("^https://images\\.unsplash\\.com/")),
                Builders<BeautyTip>.Update.Set(t => t.CoverImage, image).Set(t => t.ImageAlt, alt));
            changed += (int)r.ModifiedCount;
        }
        await db.SeedMarkers.InsertOneAsync(new MongoDB.Bson.BsonDocument { { "_id", marker }, { "at", DateTime.UtcNow } });
        Console.WriteLine($"[NeruGlam] Beauty Tips: moved {changed} cover images to local WebP files.");
    }

    /* ── Gallery page hero (Admin → Hero Banners, placement "gallery") ── */
    private static async Task SeedGalleryHeroAsync(MongoDbService db)
    {
        if (await db.HeroBanners.Find(b => b.Placement == "gallery").AnyAsync()) return;
        await db.HeroBanners.InsertOneAsync(new HeroBanner
        {
            Name = "Gallery page hero",
            Placement = "gallery",
            Subtitle = "Our Gallery",
            Heading = "Beauty Artistry",
            HighlightedHeading = "Gallery",
            Description = "Discover beautiful looks, elegant styles and artistry for every special occasion.",
            ImageAlt = "Smiling bride in a pink embroidered saree with a floral bun, maang tikka and gold necklace",
            DesktopImage = "/uploads/banners/seed-gallery-hero.webp",
            MobileImage = "/uploads/banners/seed-gallery-hero-m.webp",
            ShowPrimaryButton = false,
            ShowSecondaryButton = false,
            AnimationType = "parallax",
            DisplayOrder = 1,
            PublicationStatus = "published",
        });
        Console.WriteLine("[NeruGlam] Seeded the Gallery page hero banner.");
    }

    /* ── Gallery images ───────────────────────────────────────────────────
     * The seeded gallery pointed at Unsplash; four of those photos have been
     * deleted (404) and two were not salon images (a street scene, a product
     * bottle). Move every seed image to local storage, replace the broken /
     * unsuitable ones, and mark all of them as style inspiration because they
     * are sample photos, not the salon's own client work.
     * Only touches records still pointing at Unsplash, so admin edits are safe. */
    private static async Task RepairGalleryImagesAsync(MongoDbService db)
    {
        const string G = "/uploads/gallery/";
        var map = new Dictionary<string, (string? file, string alt, string focal)>
        {
            ["gi-1"]  = ("seed-g-bridal-1.webp", "Bride in gold jewellery and jasmine at a vanity with makeup brushes", "60% 30%"),
            ["gi-2"]  = ("seed-g-bridal-2.webp", "Close-up of bridal makeup with gold earrings and jasmine hair flowers", "50% 30%"),
            ["gi-3"]  = ("seed-g-studio-1.webp", "Woman in an embroidered saree beside a lit makeup mirror", "60% 30%"),
            ["gi-4"]  = ("seed-g-studio-2.webp", "Soft glam makeup with a jasmine-adorned hairstyle", "50% 30%"),
            ["gi-5"]  = ("seed-1602910344008-22f323cc1817.jpg", "Makeup artist applying eye makeup to a client", "60% 40%"),
            ["gi-6"]  = (null, "", "center"),   // product bottle, not a makeup look → hidden
            ["gi-7"]  = ("seed-1494790108377-be9c29b29330.jpg", "Smiling woman with bold red lipstick", "50% 25%"),
            ["gi-8"]  = ("seed-1616683693504-3ea7e9ad6fec.jpg", "Evening makeup with defined eyes and red lips", "50% 35%"),
            ["gi-9"]  = ("seed-1562322140-8baeececf3df.jpg", "Stylist blow-drying a client's hair in a salon", "60% 35%"),
            ["gi-10"] = ("seed-1522337360788-8b13dee7a37e.jpg", "Long wavy brunette hair seen from behind", "50% 40%"),
            ["gi-11"] = ("seed-1570172619644-dfd03ed5d881.jpg", "Client relaxing during a clay facial treatment", "40% 50%"),
            ["gi-12"] = ("seed-g-spa.webp", "Woman relaxing during a facial with towels, candles and frangipani", "55% 40%"),
            ["gi-13"] = ("seed-1604654894610-df63bc536371.jpg", "Glossy black and tortoiseshell nail art", "center"),
            ["gi-14"] = (null, "", "center"),   // labelled a transformation but a single stock photo → hidden
        };

        var fixedCount = 0;
        foreach (var (id, (file, alt, focal)) in map)
        {
            var img = await db.GalleryImages.Find(i => i.ImageId == id).FirstOrDefaultAsync();
            if (img == null || !img.ImageUrl.StartsWith("https://images.unsplash.com/")) continue;

            var update = file == null
                ? Builders<GalleryImage>.Update.Set(i => i.Active, false).Set(i => i.Featured, false).Set(i => i.StyleInspiration, true)
                : Builders<GalleryImage>.Update.Set(i => i.ImageUrl, G + file).Set(i => i.ImageAlt, alt)
                    .Set(i => i.FocalPoint, focal).Set(i => i.StyleInspiration, true);
            await db.GalleryImages.UpdateOneAsync(i => i.Id == img.Id, update.Set(i => i.UpdatedAt, DateTime.UtcNow));
            fixedCount++;
        }
        if (fixedCount > 0)
            Console.WriteLine($"[NeruGlam] Repaired {fixedCount} gallery images (local files; broken/unsuitable ones hidden).");
    }
}
