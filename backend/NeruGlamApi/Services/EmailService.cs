using System.Net;
using System.Net.Mail;

namespace NeruGlamApi.Services;

/// <summary>
/// Sends transactional email through SMTP (Gmail with an app password).
/// Settings come from configuration section "Smtp". Keep Username/Password out of
/// appsettings.json — set them with `dotnet user-secrets` or environment variables
/// (Smtp__Username, Smtp__Password).
/// </summary>
public class EmailService
{
    private readonly IConfiguration _config;
    private readonly ILogger<EmailService> _log;

    public EmailService(IConfiguration config, ILogger<EmailService> log)
    {
        _config = config;
        _log = log;
    }

    public bool IsConfigured =>
        !string.IsNullOrWhiteSpace(_config["Smtp:Username"]) && !string.IsNullOrWhiteSpace(_config["Smtp:Password"]);

    public async Task SendAsync(string to, string subject, string html, string text)
    {
        if (!IsConfigured)
            throw new InvalidOperationException("SMTP is not configured (Smtp:Username / Smtp:Password).");

        var user = _config["Smtp:Username"]!;
        var from = _config["Smtp:FromEmail"] ?? user;
        var fromName = _config["Smtp:FromName"] ?? "Neru Beauty";

        using var msg = new MailMessage
        {
            From = new MailAddress(from, fromName),
            Subject = subject,
            Body = text,
            IsBodyHtml = false,
        };
        msg.To.Add(to);
        msg.AlternateViews.Add(AlternateView.CreateAlternateViewFromString(html, null, "text/html"));

        using var client = new SmtpClient(_config["Smtp:Host"] ?? "smtp.gmail.com", int.TryParse(_config["Smtp:Port"], out var p) ? p : 587)
        {
            EnableSsl = true,
            DeliveryMethod = SmtpDeliveryMethod.Network,
            UseDefaultCredentials = false,
            // Google shows app passwords in groups of four; the spaces are not part of it.
            Credentials = new NetworkCredential(user, _config["Smtp:Password"]!.Replace(" ", "")),
            Timeout = 20000,
        };
        await client.SendMailAsync(msg);
        // Never log the subject or body: reset emails contain the one-time code.
        _log.LogInformation("Email sent to {To}", MaskEmail(to));
    }

    public static string MaskEmail(string email)
    {
        var at = email.IndexOf('@');
        return at <= 1 ? "***" + email[Math.Max(at, 0)..] : email[0] + "***" + email[at..];
    }

    /* ── Templates ─────────────────────────────────────────────────────── */

    private static string Layout(string title, string bodyHtml) => $"""
        <!DOCTYPE html><html><body style="margin:0;background:#FFF7F8;font-family:Arial,Helvetica,sans-serif;color:#29212A">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FFF7F8;padding:32px 12px">
            <tr><td align="center">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #F3DCE5;border-radius:18px;overflow:hidden">
                <tr><td style="background:linear-gradient(135deg,#E91E63,#F97316);background-color:#E91E63;padding:22px 28px;color:#fff">
                  <div style="font-family:Georgia,serif;font-size:24px;font-weight:bold">Neru Beauty</div>
                  <div style="font-size:11px;letter-spacing:3px;opacity:.9">PREMIUM SALON</div>
                </td></tr>
                <tr><td style="padding:28px">
                  <h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px;color:#B0134F">{title}</h1>
                  {bodyHtml}
                </td></tr>
                <tr><td style="padding:16px 28px;background:#FFF5F7;font-size:12px;color:#6B7280">
                  This is an automated message from Neru Beauty. Please do not reply.
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body></html>
        """;

    public static (string Subject, string Html, string Text) ResetCodeEmail(string name, string code, int minutes)
    {
        var safeName = WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(name) ? "there" : name);
        var html = Layout("Reset your password", $"""
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6">Hi {safeName},</p>
            <p style="margin:0 0 18px;font-size:15px;line-height:1.6">Use this 4-digit verification code to reset your Neru Beauty password:</p>
            <div style="text-align:center;margin:0 0 18px">
              <span style="display:inline-block;padding:14px 22px;border-radius:14px;background:#FFF0F5;border:1px dashed #E91E63;font-size:36px;font-weight:bold;letter-spacing:14px;color:#B0134F;font-family:'Courier New',monospace">{code}</span>
            </div>
            <p style="margin:0 0 10px;font-size:14px;line-height:1.6">This code expires in <b>{minutes} minutes</b> and can only be used once.</p>
            <p style="margin:0;font-size:13px;line-height:1.6;color:#6B7280">If you didn't ask to reset your password, you can ignore this email — your password won't change. Never share this code with anyone.</p>
            """);
        var text = $"Hi {name},\n\nYour Neru Beauty verification code is: {code}\n\nIt expires in {minutes} minutes and can only be used once.\nIf you didn't request this, ignore this email — your password won't change.\n";
        return ("Your Neru Beauty verification code: " + code, html, text);
    }

    public static (string Subject, string Html, string Text) PasswordChangedEmail(string name)
    {
        var safeName = WebUtility.HtmlEncode(string.IsNullOrWhiteSpace(name) ? "there" : name);
        var html = Layout("Your password was changed", $"""
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6">Hi {safeName},</p>
            <p style="margin:0 0 14px;font-size:15px;line-height:1.6">The password for your Neru Beauty account was just changed. You can now log in with your new password.</p>
            <p style="margin:0;font-size:13px;line-height:1.6;color:#6B7280">If you didn't do this, please reset your password again straight away and contact the salon.</p>
            """);
        var text = $"Hi {name},\n\nThe password for your Neru Beauty account was just changed.\nIf you didn't do this, reset your password again straight away and contact the salon.\n";
        return ("Your Neru Beauty password was changed", html, text);
    }
}
