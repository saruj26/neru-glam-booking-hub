using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using NeruGlamApi.DTOs;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

[ApiController]
[Route("api/bookings")]
public class BookingsController : ControllerBase
{
    private readonly MongoDbService _db;

    public BookingsController(MongoDbService db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var bookings = await _db.Bookings
            .Find(_ => true)
            .SortByDescending(b => b.CreatedAt)
            .ToListAsync();
        return Ok(bookings);
    }

    [HttpGet("{bookingId}")]
    public async Task<IActionResult> GetById(string bookingId)
    {
        var booking = await _db.Bookings
            .Find(b => b.BookingId == bookingId)
            .FirstOrDefaultAsync();
        return booking == null ? NotFound() : Ok(booking);
    }

    [HttpGet("customer/{email}")]
    public async Task<IActionResult> GetByCustomer(string email)
    {
        var bookings = await _db.Bookings
            .Find(b => b.Customer.Email == email.ToLower())
            .SortByDescending(b => b.CreatedAt)
            .ToListAsync();
        return Ok(bookings);
    }

    /* ── Booking rules (shown on the Book Appointment page) ─────────────────
       • Appointments must start at least 48 hours from now (salon time, UTC+5:30).
       • Within the salon's published opening hours, when they are configured.
       • One booking per customer per day.
       • One booking per time slot (no double bookings).
       Cancelled bookings never block a date or slot. */
    public static readonly string[] Slots =
    {
        "07:00 AM", "08:00 AM", "09:00 AM", "10:00 AM", "11:00 AM", "12:00 PM",
        "01:00 PM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM", "06:00 PM",
    };
    private const int MinLeadHours = 48;
    private static readonly TimeSpan SalonOffset = TimeSpan.FromHours(5.5);

    private static DateTime SalonNow() => DateTime.UtcNow + SalonOffset;

    private static bool TryStart(string date, string time, out DateTime start)
    {
        start = default;
        if (!DateTime.TryParseExact(date, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None, out var d)) return false;
        if (!DateTime.TryParseExact(time, "hh:mm tt", System.Globalization.CultureInfo.InvariantCulture,
                System.Globalization.DateTimeStyles.None, out var t)) return false;
        start = d.Date + t.TimeOfDay;
        return true;
    }

    /// <summary>Opening window for a date, or null when hours are not configured. Closed days return (null, true).</summary>
    private async Task<(TimeSpan open, TimeSpan close)?> HoursFor(DateTime day, Action<bool> closed)
    {
        var settings = await _db.SiteSettings.Find(x => x.Key == "main").FirstOrDefaultAsync();
        var hours = settings?.OpeningHours;
        closed(false);
        if (hours == null || hours.Count != 7) return null;
        var row = hours[((int)day.DayOfWeek + 6) % 7];
        if (row.Closed) { closed(true); return null; }
        return (TimeSpan.Parse(row.Open), TimeSpan.Parse(row.Close));
    }

    private static readonly FilterDefinition<Booking> NotCancelled =
        Builders<Booking>.Filter.Ne(b => b.Status, "cancelled");

    /// <summary>
    /// Public availability for one date — which slots can still be booked. No customer data is returned.
    /// </summary>
    [HttpGet("availability")]
    public async Task<IActionResult> Availability([FromQuery] string date)
    {
        if (!TryStart(date ?? "", "12:00 PM", out var noon)) return BadRequest(new { message = "Use date=yyyy-MM-dd." });
        var isClosed = false;
        var window = await HoursFor(noon, c => isClosed = c);
        var taken = (await _db.Bookings.Find(Builders<Booking>.Filter.Eq(b => b.Date, date) & NotCancelled)
            .Project(b => b.Time).ToListAsync()).ToHashSet();
        var earliest = SalonNow().AddHours(MinLeadHours);

        var slots = Slots.Select(t =>
        {
            TryStart(date!, t, out var start);
            string? reason = null;
            if (isClosed) reason = "closed";
            else if (window is { } w && (start.TimeOfDay < w.open || start.TimeOfDay >= w.close)) reason = "outside_hours";
            else if (start < earliest) reason = "too_soon";
            else if (taken.Contains(t)) reason = "booked";
            return new { time = t, available = reason == null, reason };
        }).Where(s => s.reason != "outside_hours").ToList();

        Response.Headers.CacheControl = "no-store";
        return Ok(new { date, closed = isClosed, minLeadHours = MinLeadHours, slots });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateBookingRequest req)
    {
        var email = (req.Customer?.Email ?? "").Trim().ToLowerInvariant();
        if (req.Customer == null || string.IsNullOrWhiteSpace(req.Customer.Name) || email.Length == 0 || !email.Contains('@'))
            return BadRequest(new { message = "Please provide your name and a valid email address." });
        if (req.Service == null || string.IsNullOrWhiteSpace(req.Service.Category) || string.IsNullOrWhiteSpace(req.Service.Type))
            return BadRequest(new { message = "Please choose a service." });
        if (!TryStart(req.Date ?? "", req.Time ?? "", out var start) || !Slots.Contains(req.Time))
            return BadRequest(new { message = "Please choose a valid date and time slot." });

        if (start < SalonNow().AddHours(MinLeadHours))
            return BadRequest(new { message = $"Appointments must be booked at least {MinLeadHours} hours in advance." });

        var isClosed = false;
        var window = await HoursFor(start, c => isClosed = c);
        if (isClosed) return BadRequest(new { message = "The salon is closed on that day. Please choose another date." });
        if (window is { } w && (start.TimeOfDay < w.open || start.TimeOfDay >= w.close))
            return BadRequest(new { message = "That time is outside our opening hours. Please choose another slot." });

        var f = Builders<Booking>.Filter;
        if (await _db.Bookings.Find(f.Eq(b => b.Customer.Email, email) & f.Eq(b => b.Date, req.Date) & NotCancelled).AnyAsync())
            return Conflict(new { message = "You already have a booking on this date. We allow one booking per customer per day." });
        if (await _db.Bookings.Find(f.Eq(b => b.Date, req.Date) & f.Eq(b => b.Time, req.Time) & NotCancelled).AnyAsync())
            return Conflict(new { message = "Sorry, that time slot was just booked. Please choose another time." });

        req.Customer.Email = email;
        var id = await GenerateBookingId();

        var booking = new Booking
        {
            BookingId = id,
            Customer = req.Customer,
            Service = req.Service,
            Date = req.Date!,
            Time = req.Time!,
            SpecialRequests = req.SpecialRequests ?? "",
            Pricing = req.Pricing,
            Payment = req.Payment,
            Status = req.Payment.Status,
        };

        await _db.Bookings.InsertOneAsync(booking);
        return Ok(booking);
    }

    [HttpPatch("{bookingId}/status")]
    public async Task<IActionResult> UpdateStatus(string bookingId, [FromBody] UpdateBookingStatusRequest req)
    {
        var update = Builders<Booking>.Update
            .Set(b => b.Status, req.Status)
            .Set(b => b.Payment.Status, req.Status);

        if (!string.IsNullOrEmpty(req.TransactionId))
            update = update.Set(b => b.Payment.TransactionId, req.TransactionId);

        var result = await _db.Bookings.UpdateOneAsync(
            b => b.BookingId == bookingId, update);

        return result.ModifiedCount == 0 ? NotFound() : Ok(new { message = "Status updated." });
    }

    [HttpDelete("{bookingId}")]
    public async Task<IActionResult> Delete(string bookingId)
    {
        var result = await _db.Bookings.DeleteOneAsync(b => b.BookingId == bookingId);
        return result.DeletedCount == 0 ? NotFound() : Ok(new { message = "Booking deleted." });
    }

    private async Task<string> GenerateBookingId()
    {
        var yr = DateTime.UtcNow.Year;
        var count = await _db.Bookings.CountDocumentsAsync(_ => true);
        return $"NB-{yr}-{(count + 1):D3}";
    }
}
