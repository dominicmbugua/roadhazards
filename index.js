/**
 * 🚧 ROAD HAZARD ALERT SYSTEM
 * Africa's Talking Hackathon - Transportation & Logistics
 *
 * HOW IT WORKS:
 *   Driver texts: "REGISTER Ngong Rd"       → joins that route's alert group
 *   Driver texts: "HAZARD pothole Ngong Rd" → ALL drivers on Ngong Rd get an SMS alert
 *   Driver texts: "ROUTES"                  → lists all active routes
 *   Driver texts: "LEAVE Ngong Rd"          → unsubscribes from route alerts
 */

const express = require("express");
const bodyParser = require("body-parser");
const AfricasTalking = require("africastalking");

// ─── CONFIG ──────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
const AT_USERNAME = process.env.AT_USERNAME || "sandbox";   // <-- your AT username
const AT_API_KEY  = process.env.AT_API_KEY  || "atsk_c24b07b2a387bed07ba2b525f6b3947e1e3538f7def88d3da37809b41150dabff3ce4a42"; // <-- from AT dashboard
const SENDER_ID   = process.env.SENDER_ID   || null;        // optional shortcode/alphanumeric

// ─── AFRICA'S TALKING SETUP ──────────────────────────────────────────────────
const AT = AfricasTalking({ username: AT_USERNAME, apiKey: AT_API_KEY });
const sms = AT.SMS;

// ─── IN-MEMORY DATABASE (good enough for hackathon!) ─────────────────────────
// Structure: { "Ngong Rd": Set("+254700000001", "+254700000002"), ... }
const routeDrivers = {};

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function normalizeRoute(text) {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

function getDriversOnRoute(route) {
  return routeDrivers[normalizeRoute(route)] || new Set();
}

function registerDriver(phone, route) {
  const key = normalizeRoute(route);
  if (!routeDrivers[key]) routeDrivers[key] = new Set();
  routeDrivers[key].add(phone);
}

function removeDriver(phone, route) {
  const key = normalizeRoute(route);
  if (routeDrivers[key]) routeDrivers[key].delete(phone);
}

async function sendSMS(to, message) {
  let recipients = Array.isArray(to) ? to : [to];
  recipients = recipients.map(n => String(n).startsWith('+') ? n : '+' + n);
  if (recipients.length === 0) return;

  try {
    const result = await sms.send({
      to: recipients,
      message,
      ...(SENDER_ID && { from: SENDER_ID }),
    });
    console.log("✅ SMS sent:", JSON.stringify(result));
    return result;
  } catch (err) {
    console.error("❌ SMS error:", err.message);
  }
}

// ─── PARSE INCOMING SMS ───────────────────────────────────────────────────────
function parseMessage(text) {
  // Normalize
  const clean = text.trim().replace(/\s+/g, " ");
  const upper = clean.toUpperCase();

  // REGISTER <route>
  if (upper.startsWith("REGISTER ")) {
    return { cmd: "REGISTER", route: clean.slice(9) };
  }

  // HAZARD <description> <route>   (description = first word, rest = route)
  if (upper.startsWith("HAZARD ")) {
    const parts = clean.slice(7).split(" ");
    const hazardType = parts[0];           // e.g. "pothole"
    const route      = parts.slice(1).join(" "); // e.g. "Ngong Rd"
    return { cmd: "HAZARD", hazardType, route };
  }

  // LEAVE <route>
  if (upper.startsWith("LEAVE ")) {
    return { cmd: "LEAVE", route: clean.slice(6) };
  }

  // ROUTES
  if (upper === "ROUTES") {
    return { cmd: "ROUTES" };
  }

  return { cmd: "UNKNOWN" };
}

// ─── EXPRESS APP ─────────────────────────────────────────────────────────────
const app = express();
app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.json());

/**
 * POST /incoming-sms
 * Africa's Talking hits this webhook whenever someone texts your shortcode.
 */
app.post("/incoming-sms", async (req, res) => {
  const { from, text } = req.body;
  console.log(`📩 From: ${from} | Message: "${text}"`);

  const parsed = parseMessage(text || "");

  switch (parsed.cmd) {

    case "REGISTER": {
      registerDriver(from, parsed.route);
      const count = getDriversOnRoute(parsed.route).size;
      await sendSMS(from,
        `✅ You're now registered for alerts on "${parsed.route}". ` +
        `${count} driver(s) on this route. ` +
        `Text "HAZARD <type> ${parsed.route}" to report a hazard.`
      );
      break;
    }

    case "HAZARD": {
      if (!parsed.route) {
        await sendSMS(from, `❌ Format: HAZARD <type> <route>. E.g: HAZARD pothole Ngong Rd`);
        break;
      }

      const drivers = getDriversOnRoute(parsed.route);

      // Also register the reporter if they aren't already
      registerDriver(from, parsed.route);

      if (drivers.size === 0) {
        await sendSMS(from,
          `⚠️ Hazard reported on "${parsed.route}" but no other drivers are registered on this route yet.`
        );
        break;
      }

      // Alert all OTHER drivers on the route
      const otherDrivers = [...drivers].filter(d => d !== from);

      const alertMsg =
        `🚧 HAZARD ALERT: ${parsed.hazardType.toUpperCase()} reported on ${parsed.route}! ` +
        `Drive carefully. Reported via Road Hazard Alert System.`;

      if (otherDrivers.length > 0) {
        await sendSMS(otherDrivers, alertMsg);
      }

      // Confirm to sender
      await sendSMS(from,
        `✅ Alert sent to ${otherDrivers.length} driver(s) on "${parsed.route}". Stay safe!`
      );

      console.log(`🚨 Hazard "${parsed.hazardType}" on "${parsed.route}" → alerted ${otherDrivers.length} drivers`);
      break;
    }

    case "LEAVE": {
      removeDriver(from, parsed.route);
      await sendSMS(from, `👋 You've been removed from "${parsed.route}" alerts.`);
      break;
    }

    case "ROUTES": {
      const activeRoutes = Object.keys(routeDrivers)
        .filter(r => routeDrivers[r].size > 0);

      if (activeRoutes.length === 0) {
        await sendSMS(from, `No active routes yet. Text "REGISTER <route>" to be the first!`);
      } else {
        const list = activeRoutes
          .map(r => `• ${r} (${routeDrivers[r].size} drivers)`)
          .join("\n");
        await sendSMS(from, `📍 Active routes:\n${list}`);
      }
      break;
    }

    default: {
      await sendSMS(from,
        `👋 Road Hazard Alert System\n` +
        `Commands:\n` +
        `• REGISTER <route>\n` +
        `• HAZARD <type> <route>\n` +
        `• LEAVE <route>\n` +
        `• ROUTES\n\n` +
        `Example: HAZARD pothole Ngong Rd`
      );
    }
  }

  // AT expects a 200 OK
  res.sendStatus(200);
});

/**
 * GET /status  — quick dashboard for the demo
 */
app.get("/status", (req, res) => {
  const data = {};
  for (const [route, drivers] of Object.entries(routeDrivers)) {
    data[route] = [...drivers];
  }
  res.json({
    message: "🚧 Road Hazard Alert System",
    routes: data,
    totalDrivers: Object.values(routeDrivers).reduce((s, d) => s + d.size, 0),
    totalRoutes: Object.keys(routeDrivers).length,
  });
});

/**
 * GET /  — health check
 */
app.get("/", (req, res) => {
  res.send("🚧 Road Hazard Alert System is running! POST /incoming-sms | GET /status");
});

// ─── START ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚧 Road Hazard Alert System running on port ${PORT}`);
  console.log(`   Webhook:  POST http://localhost:${PORT}/incoming-sms`);
  console.log(`   Status:   GET  http://localhost:${PORT}/status`);
  console.log(`\n   Set AT_USERNAME and AT_API_KEY env vars before deploying!\n`);
});