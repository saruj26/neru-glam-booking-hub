using System.Security.Cryptography;
using System.Text;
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
    private readonly EmailService _email;
    private readonly ILogger<AuthController> _log;

    public AuthController(MongoDbService db, JwtService jwt, IConfiguration config, EmailService email, ILogger<AuthController> log)
    {
        _db = db;
        _jwt = jwt;
        _config = config;
        _email = email;
        _log = log;
    }

    /* ── Forgot password: email → 4-digit code → new password ────────────── */

    private const int CodeMinutes = 10;        // code lifetime
    private const int TokenMinutes = 15;       // time allowed to set the new password after verifying
    private const int CodeLength = 4;
    private const int MaxCodeAttempts = 5;     // wrong guesses before the code is burned (5 of 10,000)
    private const int ResendSeconds = 60;      // minimum gap between codes for one email
    private const int MaxCodesPerHour = 5;
    private const string GenericSent = "If an account exists for this email, we've sent a 4-digit verification code to it.";
    private const string BadCode = "That code is incorrect or has expired. Please check it or request a new one.";

    public record ForgotPasswordRequest(string? Email);
    public record VerifyResetCodeRequest(string? Email, string? Code);
    public record ResetPasswordRequest(string? Email, string? ResetToken, string? NewPassword);

    private static string NormEmail(string? e) => (e ?? "").Trim().ToLowerInvariant();

    /// <summary>HMAC with a server-side key so stored hashes are useless without the key.</summary>
    private string Hmac(string purpose, string email, string value)
    {
        var key = Encoding.UTF8.GetBytes(_config["Jwt:Secret"] ?? "neru-reset-key");
        return Convert.ToHexString(HMACSHA256.HashData(key, Encoding.UTF8.GetBytes($"{purpose}|{email}|{value}")));
    }

    private static bool SameHash(string a, string b) =>
        CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(a), Encoding.ASCII.GetBytes(b));

    /// <summary>
    /// Step 1. Always answers the same way (and in the same time) whether or not the email
    /// has an account, so it can't be used to discover who is registered.
    /// </summary>
    [HttpPost("forgot-password")]
    [EnableRateLimiting("reset-send")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequest req)
    {
        var started = DateTime.UtcNow;
        var email = NormEmail(req.Email);
        if (email.Length is < 3 or > 254 || !email.Contains('@') || !SiteSettingsController.IsEmail(email))
            return BadRequest(new { message = "Please enter a valid email address." });
        if (!_email.IsConfigured)
        {
            _log.LogError("Forgot password requested but SMTP is not configured.");
            return StatusCode(503, new { message = "Password reset by email is temporarily unavailable. Please contact the salon." });
        }

        var customer = await _db.Customers.Find(c => c.Email == email).FirstOrDefaultAsync();
        if (customer != null)
        {
            var now = DateTime.UtcNow;
            var recent = await _db.PasswordResets.Find(r => r.Email == email && r.CreatedAt > now.AddHours(-1))
                .SortByDescending(r => r.CreatedAt).ToListAsync();
            var tooSoon = recent.Count > 0 && recent[0].CreatedAt > now.AddSeconds(-ResendSeconds);
            if (!tooSoon && recent.Count < MaxCodesPerHour)
            {
                // A new code replaces any earlier unused one.
                await _db.PasswordResets.UpdateManyAsync(r => r.Email == email && !r.Used,
                    Builders<PasswordReset>.Update.Set(r => r.Used, true));

                var code = RandomNumberGenerator.GetInt32(0, 10_000).ToString("D4");
                await _db.PasswordResets.InsertOneAsync(new PasswordReset
                {
                    Email = email,
                    CodeHash = Hmac("code", email, code),
                    CreatedAt = now,
                    ExpiresAt = now.AddMinutes(CodeMinutes),
                });

                // Send in the background so the response time doesn't reveal that the account exists.
                var (subject, html, text) = EmailService.ResetCodeEmail(customer.Name, code, CodeMinutes);
                _ = Task.Run(async () =>
                {
                    try { await _email.SendAsync(email, subject, html, text); }
                    catch (Exception ex) { _log.LogError(ex, "Failed to send reset code to {Email}", EmailService.MaskEmail(email)); }
                });
            }
        }

        var wait = TimeSpan.FromMilliseconds(700) - (DateTime.UtcNow - started);
        if (wait > TimeSpan.Zero) await Task.Delay(wait);
        Response.Headers.CacheControl = "no-store";
        return Ok(new { message = GenericSent, resendAfterSeconds = ResendSeconds, expiresInMinutes = CodeMinutes, codeLength = CodeLength });
    }

    /// <summary>Step 2. Checks the 4-digit code and hands back a short-lived reset token.</summary>
    [HttpPost("verify-reset-code")]
    [EnableRateLimiting("reset-verify")]
    public async Task<IActionResult> VerifyResetCode([FromBody] VerifyResetCodeRequest req)
    {
        var email = NormEmail(req.Email);
        var code = (req.Code ?? "").Trim();
        Response.Headers.CacheControl = "no-store";
        if (code.Length != CodeLength || !code.All(char.IsDigit))
            return BadRequest(new { message = "Please enter the 4-digit code from the email." });

        var now = DateTime.UtcNow;
        var reset = await _db.PasswordResets.Find(r => r.Email == email && !r.Used && r.ExpiresAt > now)
            .SortByDescending(r => r.CreatedAt).FirstOrDefaultAsync();
        if (reset == null || reset.ResetTokenHash != null)
            return BadRequest(new { message = BadCode });

        if (!SameHash(reset.CodeHash, Hmac("code", email, code)))
        {
            var attempts = reset.Attempts + 1;
            var upd = Builders<PasswordReset>.Update.Set(r => r.Attempts, attempts);
            if (attempts >= MaxCodeAttempts) upd = upd.Set(r => r.Used, true);
            await _db.PasswordResets.UpdateOneAsync(r => r.Id == reset.Id, upd);
            return BadRequest(new
            {
                message = attempts >= MaxCodeAttempts
                    ? "Too many incorrect attempts. Please request a new code."
                    : BadCode,
                attemptsLeft = Math.Max(0, MaxCodeAttempts - attempts),
            });
        }

        var tokenBytes = RandomNumberGenerator.GetBytes(32);
        var token = Convert.ToBase64String(tokenBytes).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        await _db.PasswordResets.UpdateOneAsync(r => r.Id == reset.Id,
            Builders<PasswordReset>.Update
                .Set(r => r.ResetTokenHash, Hmac("token", email, token))
                .Set(r => r.ExpiresAt, now.AddMinutes(TokenMinutes)));
        return Ok(new { resetToken = token, expiresInMinutes = TokenMinutes });
    }

    /// <summary>Step 3. Sets the new password using the token from step 2.</summary>
    [HttpPost("reset-password")]
    [EnableRateLimiting("reset-verify")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequest req)
    {
        var email = NormEmail(req.Email);
        var token = (req.ResetToken ?? "").Trim();
        var password = req.NewPassword ?? "";
        Response.Headers.CacheControl = "no-store";
        if (password.Length is < 6 or > 128)
            return BadRequest(new { message = "Password must be between 6 and 128 characters." });

        var now = DateTime.UtcNow;
        var reset = token.Length == 0 ? null : await _db.PasswordResets
            .Find(r => r.Email == email && !r.Used && r.ResetTokenHash != null && r.ExpiresAt > now)
            .SortByDescending(r => r.CreatedAt).FirstOrDefaultAsync();
        if (reset == null || !SameHash(reset.ResetTokenHash!, Hmac("token", email, token)))
            return BadRequest(new { message = "This reset link has expired. Please start again and request a new code." });

        var customer = await _db.Customers.Find(c => c.Email == email).FirstOrDefaultAsync();
        if (customer == null)
            return BadRequest(new { message = "This reset link has expired. Please start again and request a new code." });

        await _db.Customers.UpdateOneAsync(c => c.Id == customer.Id,
            Builders<Customer>.Update.Set(c => c.PasswordHash, BCrypt.Net.BCrypt.HashPassword(password)));
        // Burn every outstanding code/token for this email.
        await _db.PasswordResets.UpdateManyAsync(r => r.Email == email,
            Builders<PasswordReset>.Update.Set(r => r.Used, true));

        var (subject, html, text) = EmailService.PasswordChangedEmail(customer.Name);
        _ = Task.Run(async () =>
        {
            try { await _email.SendAsync(email, subject, html, text); }
            catch (Exception ex) { _log.LogWarning(ex, "Failed to send password-changed email to {Email}", EmailService.MaskEmail(email)); }
        });
        return Ok(new { message = "Your password has been reset. You can now log in with your new password." });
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
