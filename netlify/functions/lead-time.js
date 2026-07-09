const https = require("https");
const { getStore } = require("@netlify/blobs");

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json",
};

// ── CUSTOMIZE: Add SKU codes for any add-ons that do NOT count toward lead time ──
const TIMING_EXEMPT = new Set(["EXTRA-ICING", "5-MIN-VID"]);

function calcWearDays(items) {
  return items.reduce((total, item) => {
    if (TIMING_EXEMPT.has(item.sku)) return total;
    return total + item.quantity;
  }, 0);
}

async function getBlackoutDates() {
  try {
    const store = getStore({
      name: "lead-time",
      siteID: process.env.NETLIFY_SITE_ID,
      token: process.env.NETLIFY_AUTH_TOKEN,
    });
    const raw = await store.get("blackout-dates");
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function toDateStr(date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}-${String(date.getDate()).padStart(2,"0")}`;
}

function isBlackedOut(date, blackoutSet) {
  return blackoutSet.has(toDateStr(date));
}

function nextUSPSDay(date, blackoutSet) {
  const d = new Date(date);
  do { d.setDate(d.getDate() + 1); }
  while (d.getDay() === 0 || isBlackedOut(d, blackoutSet));
  return d;
}

function addUSPSDays(date, days, blackoutSet) {
  const d = new Date(date);
  let added = 0;
  while (added < days) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && !isBlackedOut(d, blackoutSet)) added++;
  }
  return d;
}

function ssGet(path) {
  return new Promise((resolve, reject) => {
    const key = process.env.SS_API_KEY;
    const secret = process.env.SS_API_SECRET;
    if (!key || !secret) return reject(new Error("Missing ShipStation credentials"));

    const auth = Buffer.from(`${key}:${secret}`).toString("base64");
    const options = {
      hostname: "ssapi.shipstation.com",
      path,
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    };

    https.get(options, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        if (res.statusCode !== 200) {
          reject(new Error(`ShipStation HTTP ${res.statusCode}: ${data.slice(0, 200)}`));
          return;
        }
        try { resolve(JSON.parse(data)); }
        catch (e) { reject(new Error(`JSON parse failed. Body: ${data.slice(0, 200)}`)); }
      });
    }).on("error", reject);
  });
}

exports.handler = async function (event) {
  const mode = event.queryStringParameters && event.queryStringParameters.mode;

  try {
    const [ssResult, blackoutSet] = await Promise.all([
      ssGet("/orders?orderStatus=awaiting_shipment&pageSize=500&sortBy=OrderDate&sortDir=ASC"),
      getBlackoutDates(),
    ]);

    const pendingOrders = ssResult.orders || [];

    if (mode === "queue") {
      return {
        statusCode: 200,
        headers: HEADERS,
        body: JSON.stringify(
          pendingOrders.map((o) => ({
            orderNumber: o.orderNumber,
            orderDate: o.orderDate,
            customerNotes: o.customerNotes || "",
            wearDays: calcWearDays(o.items || []),
            items: (o.items || []).map((i) => ({
              sku: i.sku,
              name: i.name,
              qty: i.quantity,
              imageUrl: i.imageUrl || null,
              countsForTime: !TIMING_EXEMPT.has(i.sku),
            })),
          }))
        ),
      };
    }

    if (mode === "recent") {
      return {
        statusCode: 200,
        headers: HEADERS,
        body: JSON.stringify({
          blackoutDates: [...blackoutSet].sort(),
          orders: pendingOrders.map((o) => ({
            orderNumber: o.orderNumber,
            orderDate: o.orderDate,
            wearDays: calcWearDays(o.items || []),
            items: (o.items || []).map((i) => ({
              sku: i.sku,
              name: i.name,
              qty: i.quantity,
              countsForTime: !TIMING_EXEMPT.has(i.sku),
            })),
          })),
        }, null, 2),
      };
    }

    let cursor = nextUSPSDay(new Date(), blackoutSet);

    for (const order of pendingOrders) {
      const wearDays = calcWearDays(order.items || []);
      if (wearDays > 0) cursor = addUSPSDays(cursor, wearDays, blackoutSet);
    }

    const earliestNewShip = addUSPSDays(cursor, 1, blackoutSet);

    const formatted = earliestNewShip.toLocaleDateString("en-US", {
      weekday: "long", month: "long", day: "numeric",
    });

    return {
      statusCode: 200,
      headers: HEADERS,
      body: JSON.stringify({
        estimatedDate: formatted,
        pendingOrders: pendingOrders.length,
        queueClearsDate: cursor.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }),
        blackoutDatesActive: blackoutSet.size,
      }),
    };
  } catch (err) {
    console.error(err);
    return {
      statusCode: 500,
      headers: HEADERS,
      body: JSON.stringify({ error: "Unable to fetch lead time" }),
    };
  }
};
