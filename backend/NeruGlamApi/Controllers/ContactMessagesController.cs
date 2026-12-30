using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MongoDB.Driver;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

/// <summary>
/// Contact Us enquiries. Anyone can send one; only admins can read, update or delete them.
/// </summary>
[ApiController]
[Route("api/contact-messages")]
public class ContactMessagesController : ControllerBase
{
    private readonly MongoDbService _db;
    public ContactMessagesController(MongoDbService db) => _db = db;

    /// <summary>
    /// Saves an enquiry. Validates every field, ignores an identical message
    /// re-sent within 10 minutes (double-click / retry) and limits each email
    /// address to 5 messages per hour.
    /// </summary>
    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Create([FromBody] ContactMessageRequest r)
    {
        // Honeypot: real visitors never see or fill this field.
        if (!string.IsNullOrWhiteSpace(r.Website)) return BadRequest(new { message = "Your message could not be sent." });

        var m = new ContactMessage
        {
            Name = (r.Name ?? "").Trim(),
            Email = (r.Email ?? "").Trim().ToLowerInvariant(),
            Phone = (r.Phone ?? "").Trim(),
            Subject = (r.Subject ?? "").Trim(),
            Message = (r.Message ?? "").Trim(),
            Ideas = (r.Ideas ?? "").Trim(),
        };

        var errors = new Dictionary<string, string>();
        if (m.Name.Length is < 2 or > 80) errors["name"] = "Please enter your full name (2–80 characters).";
        if (!SiteSettingsController.IsEmail(m.Email)) errors["email"] = "Please enter a valid email address.";
        if (m.Phone.Length > 0 && !SiteSettingsController.IsPhone(m.Phone)) errors["phone"] = "Please enter a valid phone number (7–15 digits).";
        if (!ContactMessage.Subjects.Contains(m.Subject)) errors["subject"] = "Please choose a subject.";
        if (m.Message.Length is < 10 or > 2000) errors["message"] = "Your message should be 10–2000 characters.";
        if (m.Ideas.Length > 1500) errors["ideas"] = "Please keep ideas and requests under 1500 characters.";
        if (errors.Count > 0) return BadRequest(new { message = errors.Values.First(), errors });

        var since = DateTime.UtcNow.AddMinutes(-10);
        var dup = await _db.ContactMessages
            .Find(x => x.Email == m.Email && x.Message == m.Message && x.Subject == m.Subject && x.CreatedAt >= since)
            .FirstOrDefaultAsync();
        if (dup != null) return Ok(new { id = dup.Id, duplicate = true, message = "We already received this message." });

        var hourAgo = DateTime.UtcNow.AddHours(-1);
        if (await _db.ContactMessages.CountDocumentsAsync(x => x.Email == m.Email && x.CreatedAt >= hourAgo) >= 5)
            return StatusCode(429, new { message = "You've sent several messages recently. Please wait a little before sending another, or call us." });

        await _db.ContactMessages.InsertOneAsync(m);
        return Ok(new { id = m.Id, duplicate = false, message = "Message received." });
    }

    [HttpGet]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> GetAll([FromQuery] string? status)
    {
        var f = Builders<ContactMessage>.Filter;
        var filter = string.IsNullOrWhiteSpace(status) || status == "all" ? f.Empty : f.Eq(x => x.Status, status);
        var list = await _db.ContactMessages.Find(filter).SortByDescending(x => x.CreatedAt).Limit(500).ToListAsync();
        var unread = await _db.ContactMessages.CountDocumentsAsync(x => x.Status == "new");
        Response.Headers.CacheControl = "no-store";
        return Ok(new { items = list, unread });
    }

    public class StatusRequest { public string? Status { get; set; } }

    [HttpPatch("{id}/status")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> SetStatus(string id, [FromBody] StatusRequest body)
    {
        var status = body.Status ?? "";
        if (!ContactMessage.Statuses.Contains(status)) return BadRequest(new { message = "Unknown status." });
        if (!MongoDB.Bson.ObjectId.TryParse(id, out _)) return NotFound();
        var updated = await _db.ContactMessages.FindOneAndUpdateAsync<ContactMessage>(
            x => x.Id == id,
            Builders<ContactMessage>.Update.Set(x => x.Status, status).Set(x => x.UpdatedAt, DateTime.UtcNow),
            new FindOneAndUpdateOptions<ContactMessage, ContactMessage> { ReturnDocument = ReturnDocument.After });
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "admin")]
    public async Task<IActionResult> Delete(string id)
    {
        if (!MongoDB.Bson.ObjectId.TryParse(id, out _)) return NotFound();
        var r = await _db.ContactMessages.DeleteOneAsync(x => x.Id == id);
        return r.DeletedCount == 0 ? NotFound() : Ok(new { message = "Enquiry deleted." });
    }
}
