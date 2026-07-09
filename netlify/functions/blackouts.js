const { getStore } = require("@netlify/blobs");

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json",
};

function getConfiguredStore() {
  return getStore({
    name: "lead-time",
    siteID: process.env.NETLIFY_SITE_ID,
    token: process.env.NETLIFY_AUTH_TOKEN,
  });
}

async function getBlackouts() {
  try {
    const store = getConfiguredStore();
    const raw = await store.get("blackout-dates");
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

exports.handler = async function (event) {
  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 200, headers: HEADERS, body: "" };
  }

  if (event.httpMethod === "GET") {
    const dates = await getBlackouts();
    return { statusCode: 200, headers: HEADERS, body: JSON.stringify(dates) };
  }

  if (event.httpMethod === "POST") {
    let body;
    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return { statusCode: 400, headers: HEADERS, body: JSON.stringify({ error: "Invalid JSON" }) };
    }

    const { pin, dates } = body;

    if (!pin || pin !== process.env.ADMIN_PIN) {
      return { statusCode: 401, headers: HEADERS, body: JSON.stringify({ error: "Invalid PIN" }) };
    }

    if (dates !== undefined) {
      const store = getConfiguredStore();
      await store.set("blackout-dates", JSON.stringify(dates));
      return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true }) };
    }

    // PIN-only validation — return current dates
    const current = await getBlackouts();
    return { statusCode: 200, headers: HEADERS, body: JSON.stringify({ ok: true, dates: current }) };
  }

  return { statusCode: 405, headers: HEADERS, body: JSON.stringify({ error: "Method not allowed" }) };
};
