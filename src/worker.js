/**
 * 161laps Worker.
 * Static pages stay on the assets pipeline. /api/contact sends mail via Resend.
 * /api/signup saves the mailing list to a Google Sheet (secret: SIGNUP_SCRIPT_URL).
 * RESEND_API_KEY is a Worker secret, same setting used by the FI50 contact form.
 */

var ALLOWED_SUBJECTS = [
  "Become a Guest",
  "General Comments",
  "Commercial Partnerships",
  "Commercial Opportunities",
  "General Enquiry",
];

var CONTACT_TO = "paul@161laps.com";
var CONTACT_FROM = "161 Laps Website <noreply@send.64.com.au>";

function isContactApi(pathname) {
  return pathname === "/api/contact" || pathname === "/api/contact/";
}

function isRetiredShowPath(pathname) {
  return (
    pathname === "/the-show" ||
    pathname === "/the-show/" ||
    pathname === "/the-show/index.html"
  );
}

function permanentRedirect(location) {
  return new Response(null, {
    status: 301,
    headers: {
      Location: location,
      "Cache-Control": "public, max-age=3600",
    },
  });
}

function json(body, status, extraHeaders) {
  return new Response(JSON.stringify(body), {
    status: status,
    headers: Object.assign(
      { "Content-Type": "application/json" },
      extraHeaders || {}
    ),
  });
}

function wordCount(text) {
  var trimmed = String(text || "").trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function singleLine(value) {
  return String(value || "")
    .replace(/[\r\n\u0000]+/g, " ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

function escapeHtml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function validateContact(body) {
  if (!body || typeof body !== "object") {
    return "invalid-request";
  }
  if (String(body.website || "").trim() !== "") {
    return "ignored";
  }
  if (ALLOWED_SUBJECTS.indexOf(String(body.subject || "").trim()) === -1) {
    return "invalid-subject";
  }
  if (!String(body.name || "").trim()) {
    return "invalid-name";
  }
  if (!isEmail(body.email)) {
    return "invalid-email";
  }
  if (!String(body.phone || "").trim()) {
    return "invalid-phone";
  }
  var message = String(body.message || "");
  if (!message.trim()) {
    return "invalid-message";
  }
  if (wordCount(message) > 500) {
    return "message-too-long";
  }
  return null;
}

function formatSubmittedAest(date) {
  var parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Brisbane",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZoneName: "short",
  }).formatToParts(date);
  var get = function (type) {
    var found = parts.filter(function (part) {
      return part.type === type;
    })[0];
    return found ? found.value : "";
  };
  var month = get("month").replace("Sept", "Sep");
  var period = get("dayPeriod").toLowerCase();
  return (
    get("day") +
    " " +
    month +
    " " +
    get("year") +
    ", " +
    get("hour") +
    ":" +
    get("minute") +
    " " +
    period +
    " " +
    get("timeZoneName")
  );
}

// The email that lands in Paul's inbox. Same layout as the NoBSDomains emails:
// brand logo, big type, one line per detail, and the message in its own box.
function enquiryHtml(e) {
  var F = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;";
  var link = "color:#111111;text-decoration:underline;";
  var rows = e.rows
    .filter(function (r) { return r[1]; })
    .map(function (r) {
      var v = escapeHtml(r[1]);
      if (r[2]) v = '<a href="' + escapeHtml(r[2]) + '" style="' + link + '">' + v + "</a>";
      return (
        '<tr><td width="92" style="' + F + 'font-size:16px;line-height:24px;color:#6e6e73;padding:12px 12px 12px 0;border-bottom:1px solid #e5e5ea;vertical-align:top;white-space:nowrap">' +
        escapeHtml(r[0]) +
        '</td><td style="' + F + 'font-size:18px;line-height:24px;color:#111111;padding:12px 0;border-bottom:1px solid #e5e5ea;word-break:break-word">' +
        v + "</td></tr>"
      );
    })
    .join("");
  return (
    '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"></head>' +
    '<body style="margin:0;padding:0;background:#ffffff"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff"><tr><td style="padding:24px 20px">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">' +
    '<tr><td style="padding:0 0 22px 0"><img src="' + e.logo.src + '" width="' + e.logo.width + '" height="' + e.logo.height + '" alt="' + escapeHtml(e.logo.alt) + '" style="display:block;border:0"></td></tr>' +
    '<tr><td style="' + F + 'font-size:26px;line-height:32px;font-weight:700;color:#111111;padding:0 0 12px 0">' + escapeHtml(e.title) + "</td></tr>" +
    '<tr><td style="padding:0 0 26px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">' + rows + "</table></td></tr>" +
    '<tr><td style="' + F + 'font-size:18px;line-height:28px;color:#111111;background:#f5f5f7;border-left:5px solid ' + e.colour + ';padding:18px 20px">' + escapeHtml(e.message).replace(/\n/g, "<br>") + "</td></tr>" +
    '<tr><td style="padding:26px 0 0 0"><a href="' + escapeHtml(e.reply) + '" style="' + F + 'display:inline-block;background:#111111;color:#ffffff;font-size:18px;font-weight:700;text-decoration:none;padding:14px 28px;border-radius:10px">Reply</a></td></tr>' +
    '<tr><td style="' + F + 'font-size:14px;line-height:20px;color:#6e6e73;padding:26px 0 0 0">' + escapeHtml(e.footer) + "</td></tr>" +
    "</table></td></tr></table></body></html>"
  );
}

function buildEmail(body) {
  var submitted = formatSubmittedAest(new Date());
  var subject = singleLine(body.subject);
  var name = singleLine(body.name);
  var email = singleLine(body.email);
  var phone = String(body.phone).trim();
  var message = String(body.message).trim();

  var text = [
    "New 161 Laps website enquiry",
    "",
    "Enquiry Type: " + subject,
    "Name: " + name,
    "Email: " + email,
    "Phone: " + phone,
    "",
    "Message:",
    message,
    "",
    "Submitted: " + submitted,
  ].join("\n");

  var html = enquiryHtml({
    logo: { src: "https://64.com.au/assets/email/161-laps-sig-v2.png", width: 88, height: 88, alt: "161 Laps" },
    colour: "#d2ff00",
    title: subject,
    rows: [
      ["Name", name],
      ["Email", email, "mailto:" + email],
      ["Phone", phone, "tel:" + phone.replace(/[^\d+]/g, "")],
    ],
    message: message,
    reply: "mailto:" + email + "?subject=" + encodeURIComponent("Re: 161 Laps"),
    footer: "161laps.com contact form · " + submitted,
  });

  return {
    from: CONTACT_FROM,
    to: [CONTACT_TO],
    reply_to: email,
    subject: "161 Laps Contact — " + subject + " — " + name,
    text: text,
    html: html,
  };
}

async function handleContact(request, env) {
  if (request.method !== "POST") {
    return json(
      { ok: false, error: "method-not-allowed" },
      405,
      { Allow: "POST" }
    );
  }

  var body;
  try {
    body = await request.json();
  } catch (err) {
    return json({ ok: false, error: "invalid-request" }, 400);
  }

  var problem = validateContact(body);
  if (problem === "ignored") {
    return json({ ok: true }, 200);
  }
  if (problem) {
    return json({ ok: false, error: problem }, 400);
  }

  if (!env.RESEND_API_KEY) {
    return json({ ok: false, error: "send-failed" }, 500);
  }

  var resendResponse;
  try {
    resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(buildEmail(body)),
    });
  } catch (err) {
    return json({ ok: false, error: "send-failed" }, 500);
  }

  if (!resendResponse.ok) {
    return json({ ok: false, error: "send-failed" }, 500);
  }

  return json({ ok: true }, 200);
}

// ---------------------------------------------------------------- mailing list and free sticker
// Goes to the Google Sheet through its Apps Script (tools/google-apps-script/Code.gs).
// If Google can't be reached, the details are emailed to Paul so nobody is lost.
async function askSheet(env, payload) {
  var options = payload
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
    : {};
  var response = await fetch(env.SIGNUP_SCRIPT_URL, options);
  var data = await response.json();
  if (!data || !data.ok) throw new Error("sheet: " + (data && data.error));
  return data;
}

async function handleSignup(request, env) {
  if (request.method === "GET") {
    try {
      return json({ ok: true, full: !!(await askSheet(env)).full }, 200, { "Cache-Control": "public, max-age=30" });
    } catch (err) {
      return json({ ok: true, full: false }, 200, { "Cache-Control": "no-store" });
    }
  }
  if (request.method !== "POST") {
    return json({ ok: false, error: "method-not-allowed" }, 405, { Allow: "GET, POST" });
  }
  var body;
  try {
    body = await request.json();
  } catch (err) {
    return json({ ok: false, error: "invalid-request" }, 400);
  }
  if (!body || typeof body !== "object") return json({ ok: false, error: "invalid-request" }, 400);
  if (String(body.website || "").trim()) return json({ ok: true }, 200);
  if (!singleLine(body.name) || !isEmail(body.email) || !body.agree) {
    return json({ ok: false, error: "missing-details" }, 400);
  }
  var d = { sticker: body.sticker === true };
  ["name", "email", "country", "line1", "line2", "city", "state", "postcode"].forEach(function (key) {
    d[key] = singleLine(body[key]).slice(0, 200);
  });
  if (d.sticker && (!d.line1 || !d.city || !d.country)) {
    return json({ ok: false, error: "missing-address" }, 400);
  }

  try {
    var saved = await askSheet(env, d);
    return json({ ok: true, existing: !!saved.existing, sticker: saved.sticker || false, household: !!saved.household, full: !!saved.full }, 200);
  } catch (err) {
    console.log("Sign-up sheet failed: " + err);
  }

  if (!env.RESEND_API_KEY) return json({ ok: false, error: "save-failed" }, 500);
  var address = [d.line1, d.line2, d.city, d.state, d.postcode, d.country].filter(Boolean).join(", ");
  var sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: CONTACT_FROM,
      to: [CONTACT_TO],
      reply_to: d.email,
      subject: "161 Laps sign-up NOT in the sheet: " + d.name,
      text: "The Google Sheet didn't answer, so add this one by hand.\n\nName: " + d.name + "\nEmail: " + d.email + "\nAddress: " + (address || "none") + "\nWants sticker: " + (d.sticker ? "yes" : "no"),
    }),
  }).catch(function () { return { ok: false }; });
  return sent.ok ? json({ ok: true }, 200) : json({ ok: false, error: "save-failed" }, 500);
}

export default {
  async fetch(request, env) {
    var url = new URL(request.url);
    if (isRetiredShowPath(url.pathname)) {
      return permanentRedirect("https://161laps.com/");
    }
    if (url.pathname === "/sitemap.xml/") {
      return permanentRedirect("https://161laps.com/sitemap.xml");
    }
    if (url.pathname === "/api/signup") {
      return handleSignup(request, env);
    }
    if (isContactApi(url.pathname)) {
      return handleContact(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
