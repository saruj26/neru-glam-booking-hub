using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using MongoDB.Driver;
using NeruGlamApi.DTOs;
using NeruGlamApi.Models;
using NeruGlamApi.Services;

namespace NeruGlamApi.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly MongoDbService _db;
    private readonly JwtService _jwt;
    private readonly IConfiguration _config;

    public AuthController(MongoDbService db, JwtService jwt, IConfiguration config)
    {
        _db = db;
        _jwt = jwt;
        _config = config;
    }

    public record EmailCheckRequest(string? Email);

    /// <summary>
    /// Booking flow: tells the booking page whether to send a guest to Login or Register.
    /// Only returns a yes/no, is rate-limited per IP and padded to a constant response time
    /// so it can't be used to harvest addresses quickly or by timing.
    /// </summary>
    [HttpPost("check-email")]
    [EnableRateLimiting("email-check")]
    public async Task<IActionResult> CheckEmail([FromBody] EmailCheckRequest req)
    {
        var started = DateTime.UtcNow;
        var email = (req.Email ?? "").Trim().ToLowerInvariant();
        if (email.Length is < 3 or > 254 || !email.Contains('@'))
            return BadRequest(new { message = "Please enter a valid email address." });
        var exists = await _db.Customers.Find(c => c.Email == email).AnyAsync();
        var wait = TimeSpan.FromMilliseconds(400) - (DateTime.UtcNow - started);
        if (wait > TimeSpan.Zero) await Task.Delay(wait);
        Response.Headers.CacheControl = "no-store";
        return Ok(new { exists });
    }

    [HttpPost("register")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest req)
    {
        var exists = await _db.Customers
            .Find(c => c.Email == req.Email.Trim().ToLower())
            .AnyAsync();

        if (exists)
            return Conflict(new { message = "An account with this email already exists." });

        var customer = new Customer
        {
            Name = req.Name,
            Email = req.Email.Trim().ToLower(),
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Phone = req.Phone,
            Address = req.Address,
            MemberSince = DateTime.UtcNow.ToString("MMMM yyyy"),
            Level = "Silver",
            Points = 0,
            PointsForNext = 500,
            NextLevel = "Gold",
        };

        try { await _db.Customers.InsertOneAsync(customer); }
        catch (MongoWriteException ex) when (ex.WriteError?.Category == ServerErrorCategory.DuplicateKey)
        {
            return Conflict(new { message = "An account with this email already exists." });
        }

        var token = _jwt.GenerateToken(customer.Id!, customer.Email, customer.Name, "customer");
        return Ok(BuildAuthResponse(customer, token));
    }

    [HttpPost("login")]
    [EnableRateLimiting("auth")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        var customer = await _db.Customers
            .Find(c => c.Email == req.Email.Trim().ToLower())
            .FirstOrDefaultAsync();

        if (customer == null || !BCrypt.Net.BCrypt.Verify(req.Password, customer.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password." });

        var token = _jwt.GenerateToken(customer.Id!, customer.Email, customer.Name, "customer");
        return Ok(BuildAuthResponse(customer, token));
    }

    [HttpPost("admin/login")]
    public IActionResult AdminLogin([FromBody] AdminLoginRequest req)
    {
        var adminUser = _config["AdminCredentials:Username"] ?? "admin";
        var adminPass = _config["AdminCredentials:Password"] ?? "Neru@Admin2026";

        if (req.Username != adminUser || req.Password != adminPass)
            return Unauthorized(new { message = "Invalid admin credentials." });

        var token = _jwt.GenerateToken("admin-id", "admin@nerubeauty.com", "Admin", "admin");
        return Ok(new { token, name = "Admin", role = "admin" });
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest req)
    {
        var customer = await _db.Customers
            .Find(c => c.Email == req.Email.ToLower())
            .FirstOrDefaultAsync();

        if (customer == null)
            return NotFound(new { message = "Customer not found." });

        var update = Builders<Customer>.Update
            .Set(c => c.Name,    req.Name)
            .Set(c => c.Phone,   req.Phone)
            .Set(c => c.Address, req.Address);

        await _db.Customers.UpdateOneAsync(c => c.Email == req.Email.ToLower(), update);

        customer.Name    = req.Name;
        customer.Phone   = req.Phone;
        customer.Address = req.Address;

        var token = _jwt.GenerateToken(customer.Id!, customer.Email, customer.Name, "customer");
        return Ok(BuildAuthResponse(customer, token));
    }

    private static AuthResponse BuildAuthResponse(Customer c, string token) => new(
        Token: token,
        Name: c.Name,
        Email: c.Email,
        Phone: c.Phone,
        Address: c.Address,
        MemberSince: c.MemberSince,
        Level: c.Level,
        Points: c.Points,
        PointsForNext: c.PointsForNext,
        NextLevel: c.NextLevel,
        Role: "customer"
    );
}
