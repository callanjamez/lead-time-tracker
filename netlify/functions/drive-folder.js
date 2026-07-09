const crypto = require("crypto");
const https = require("https");

const PARENT_FOLDER_ID = process.env.GOOGLE_DRIVE_FOLDER_ID;

const HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Content-Type": "application/json",
};

function base64url(str) {
  return Buffer.from(str).toString("base64")
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function getAccessToken() {
  const email = process.env.GOOGLE_CLIENT_EMAIL;
  const key = (process.env.GOOGLE_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  const now = Math.floor(Date.now() / 1000);
  const header  = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = base64url(JSON.stringify({
    iss: email,
    scope: "https://www.googleapis.com/auth/drive",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  }));
  const unsigned = `${header}.${payload}`;
  const sign = crypto.createSign("RSA-SHA256");
  sign.update(unsigned);
  const sig = sign.sign(key, "base64")
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
  const jwt = `${unsigned}.${sig}`;

  const body = `grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=${jwt}`;
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: "oauth2.googleapis.com",
      path: "/token",
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "Content-Length": Buffer.byteLength(body),
      },
    }, res => {
      let d = "";
      res.on("data", c => d += c);
      res.on("end", () => {
        const r = JSON.parse(d);
        r.access_token ? resolve(r.access_token) : reject(new Error(d));
      });
    });
    req.on("error", reject);
    req.write(body);
    req.end();
  });
}

function driveRequest(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const bodyStr = body ? JSON.stringify(body) : null;
    const req = https.request({
      hostname: "www.googleapis.com",
      path,
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(bodyStr ? { "Content-Length": Buffer.byteLength(bodyStr) } : {}),
      },
    }, res => {
      let d = "";
      res.on("data", c => d += c);
      res.on("end", () => resolve(JSON.parse(d)));
    });
    req.on("error", reject);
    if (bodyStr) req.write(bodyStr);
    req.end();
  });
}

exports.handler = async function (event) {
  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers: HEADERS, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers: HEADERS, body: JSON.stringify({ error: "Method not allowed" }) };

  let body;
  try { body = JSON.parse(event.body || "{}"); }
  catch { return { statusCode: 400, headers: HEADERS, body: JSON.stringify({ error: "Invalid JSON" }) }; }

  const { pin, orderNumber } = body;
  if (!pin || pin !== process.env.ADMIN_PIN)
    return { statusCode: 401, headers: HEADERS, body: JSON.stringify({ error: "Invalid PIN" }) };
  if (!orderNumber)
    return { statusCode: 400, headers: HEADERS, body: JSON.stringify({ error: "orderNumber required" }) };

  try {
    const token = await getAccessToken();
    const name = String(orderNumber);

    const q = encodeURIComponent(
      `name='${name}' and mimeType='application/vnd.google-apps.folder' and '${PARENT_FOLDER_ID}' in parents and trashed=false`
    );
    const search = await driveRequest("GET", `/drive/v3/files?q=${q}&fields=files(id)`, null, token);

    let folderId;
    if (search.files && search.files.length > 0) {
      folderId = search.files[0].id;
    } else {
      const created = await driveRequest("POST", "/drive/v3/files", {
        name,
        mimeType: "application/vnd.google-apps.folder",
        parents: [PARENT_FOLDER_ID],
      }, token);
      folderId = created.id;
    }

    return {
      statusCode: 200,
      headers: HEADERS,
      body: JSON.stringify({ url: `https://drive.google.com/drive/folders/${folderId}` }),
    };
  } catch (e) {
    console.error("drive-folder error:", e.message, e.stack);
    return { statusCode: 500, headers: HEADERS, body: JSON.stringify({ error: e.message }) };
  }
};
