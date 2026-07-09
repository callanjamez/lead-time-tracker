#!/usr/bin/env node

/**
 * Lead Time Tracker — Interactive Setup Script
 * Run with: node setup.js
 */

const readline = require("readline");
const { execSync, spawnSync } = require("child_process");
const fs = require("fs");

// ── Terminal colors ───────────────────────────────────────────────────────────
const c = {
  green:  "\x1b[32m",
  yellow: "\x1b[33m",
  blue:   "\x1b[34m",
  red:    "\x1b[31m",
  cyan:   "\x1b[36m",
  bold:   "\x1b[1m",
  dim:    "\x1b[2m",
  reset:  "\x1b[0m",
};

const ok      = msg => console.log(`${c.green}✓ ${msg}${c.reset}`);
const warn    = msg => console.log(`${c.yellow}⚠  ${msg}${c.reset}`);
const fail    = msg => console.log(`${c.red}✗ ${msg}${c.reset}`);
const section = msg => console.log(`\n${c.bold}${c.cyan}── ${msg} ${"─".repeat(Math.max(0, 44 - msg.length))}${c.reset}\n`);
const note    = msg => console.log(`${c.dim}${msg}${c.reset}`);

// ── Prompt helper ─────────────────────────────────────────────────────────────
function ask(rl, question, { required = false, defaultVal = "" } = {}) {
  const suffix = defaultVal ? ` (default: ${defaultVal})` : required ? " (required)" : " (optional, press Enter to skip)";
  return new Promise(resolve => {
    const prompt = () => {
      rl.question(`${question}${suffix}:\n> `, answer => {
        const val = answer.trim() || defaultVal;
        if (required && !val) { fail("This field is required."); prompt(); }
        else resolve(val);
      });
    };
    prompt();
  });
}

// ── Run a shell command silently, return output ───────────────────────────────
function run(cmd) {
  return execSync(cmd, { stdio: "pipe" }).toString().trim();
}

// ── Set a Netlify env var using spawnSync (handles special chars safely) ──────
function setEnvVar(key, value) {
  if (!value) { warn(`Skipping ${key} — no value provided`); return; }
  const result = spawnSync("netlify", ["env:set", key, value], { stdio: "pipe" });
  if (result.status !== 0) warn(`Could not auto-set ${key} — add it manually in your Netlify dashboard`);
  else ok(key);
}

// ── Main ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log(`
${c.bold}${c.blue}╔══════════════════════════════════════════════╗
║   Lead Time Tracker — Setup Wizard          ║
║   Squarespace + ShipStation + Google Drive  ║
╚══════════════════════════════════════════════╝${c.reset}

${c.dim}Answer each question and this script will configure, deploy,
and connect everything for you automatically.${c.reset}
`);

  // ── Prerequisites ───────────────────────────────────────────────────────────
  section("Checking Prerequisites");

  for (const [name, cmd, url] of [
    ["Node.js", "node --version", "https://nodejs.org"],
    ["git",     "git --version",  "https://git-scm.com"],
  ]) {
    try { ok(`${name} — ${run(cmd)}`); }
    catch {
      fail(`${name} not found. Install it from ${url} then run this script again.`);
      process.exit(1);
    }
  }

  try { run("netlify --version"); ok("Netlify CLI"); }
  catch {
    console.log("Installing Netlify CLI...");
    spawnSync("npm", ["install", "-g", "netlify-cli"], { stdio: "inherit" });
    ok("Netlify CLI installed");
  }

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  // ── Store Info ──────────────────────────────────────────────────────────────
  section("Your Store");

  const storeName     = await ask(rl, "Store name", { required: true });
  const adminSubtitle = await ask(rl, "Admin app subtitle", { defaultVal: "Lead Time Tracker" });
  const adminPin      = await ask(rl, "Choose a 4-digit admin PIN", { required: true });
  const netlifyName   = await ask(rl, "Netlify project name — lowercase, no spaces (e.g. my-store-admin)", { required: true });

  // ── ShipStation ─────────────────────────────────────────────────────────────
  section("ShipStation");
  note("Go to ShipStation → Settings → API Settings to find these.\n");

  const ssKey    = await ask(rl, "API Key", { required: true });
  const ssSecret = await ask(rl, "API Secret", { required: true });

  console.log();
  note("Add-on SKUs are items that do NOT count toward lead time (e.g. digital extras).");
  note("Enter them exactly as they appear in ShipStation, separated by commas.\n");
  const skuInput = await ask(rl, "Add-on SKU codes (e.g. EXTRA-ICING,5-MIN-VID)");
  const skus = skuInput ? skuInput.split(",").map(s => s.trim()).filter(Boolean) : [];

  // ── Google Drive ─────────────────────────────────────────────────────────────
  section("Google Drive");
  note("Before continuing, make sure you have:");
  note("  1. Created a Google Cloud project + enabled the Google Drive API");
  note("  2. Created a service account and downloaded the JSON key file");
  note("  3. Created a Drive folder and shared it with the service account email");
  note("\nSee Step 4 in SETUP.md if you haven't done this yet.\n");

  const gEmail    = await ask(rl, "Service account email (from JSON key file)", { required: true });
  note("\nOpen your JSON key file and copy the value of \"private_key\" — it's one long line.");
  note("It starts with -----BEGIN and ends with -----END RSA PRIVATE KEY-----\\n\n");
  const gKey      = await ask(rl, "Private key (paste the full value from the JSON file)", { required: true });
  const gFolderId = await ask(rl, "Google Drive folder ID (from folder URL)", { required: true });

  // ── Netlify Token ────────────────────────────────────────────────────────────
  section("Netlify Personal Access Token");
  note("This is needed so the admin app can save blackout dates.\n");
  note("To create one:");
  note("  1. Go to app.netlify.com");
  note("  2. Click your avatar (top right) → User Settings → Applications");
  note("  3. Click 'New access token', give it any name, copy it\n");
  const netlifyToken = await ask(rl, "Netlify personal access token", { required: true });

  rl.close();

  // ── Customize Files ───────────────────────────────────────────────────────────
  section("Customizing Files");

  // admin/index.html — branding
  let adminHtml = fs.readFileSync("admin/index.html", "utf8");
  adminHtml = adminHtml
    .replace(/Orders Admin/g,       `${storeName} Admin`)
    .replace(/My Store/g,           storeName)
    .replace(/Lead Time Calendar/g, adminSubtitle);
  fs.writeFileSync("admin/index.html", adminHtml);
  ok("admin/index.html — branding updated");

  // lead-time.js — SKUs
  if (skus.length > 0) {
    let lt = fs.readFileSync("netlify/functions/lead-time.js", "utf8");
    const skuSet = skus.map(s => `"${s}"`).join(", ");
    lt = lt.replace(
      /\/\/ ── CUSTOMIZE.*?\nconst TIMING_EXEMPT = new Set\(\[.*?\]\);/s,
      `// ── CUSTOMIZE: Add SKU codes for any add-ons that do NOT count toward lead time ──\nconst TIMING_EXEMPT = new Set([${skuSet}]);`
    );
    fs.writeFileSync("netlify/functions/lead-time.js", lt);
    ok(`lead-time.js — SKUs set to: ${skus.join(", ")}`);
  } else {
    warn("No SKUs provided — keeping defaults. Edit netlify/functions/lead-time.js later.");
  }

  // ── Netlify Setup ─────────────────────────────────────────────────────────────
  section("Netlify — Login & Deploy");

  console.log("Opening browser for Netlify login...\n");
  spawnSync("netlify", ["login"], { stdio: "inherit" });

  console.log(`\nCreating Netlify project "${netlifyName}"...\n`);
  spawnSync("netlify", ["sites:create", "--name", netlifyName], { stdio: "inherit" });

  console.log("\nDeploying...\n");
  spawnSync("netlify", ["deploy", "--dir=.", "--prod"], { stdio: "inherit" });

  const netlifyUrl = `https://${netlifyName}.netlify.app`;

  // Get site ID from local Netlify state
  let siteId = "";
  try {
    const state = JSON.parse(fs.readFileSync(".netlify/state.json", "utf8"));
    siteId = state.siteId || "";
  } catch { /* not available */ }

  // Update squarespace embed with real URL
  let embed = fs.readFileSync("squarespace-embed.html", "utf8");
  embed = embed.replace(/https:\/\/YOUR-NETLIFY-SITE\.netlify\.app/g, netlifyUrl);
  fs.writeFileSync("squarespace-embed.html", embed);
  ok("squarespace-embed.html — URL updated");

  let btn = fs.readFileSync("squarespace-button.html", "utf8");
  btn = btn.replace(/https:\/\/YOUR-NETLIFY-SITE\.netlify\.app/g, netlifyUrl);
  fs.writeFileSync("squarespace-button.html", btn);
  ok("squarespace-button.html — URL updated");

  // ── Environment Variables ─────────────────────────────────────────────────────
  section("Setting Environment Variables");

  setEnvVar("SS_API_KEY",             ssKey);
  setEnvVar("SS_API_SECRET",          ssSecret);
  setEnvVar("ADMIN_PIN",              adminPin);
  setEnvVar("GOOGLE_CLIENT_EMAIL",    gEmail);
  setEnvVar("GOOGLE_PRIVATE_KEY",     gKey);
  setEnvVar("GOOGLE_DRIVE_FOLDER_ID", gFolderId);
  setEnvVar("NETLIFY_AUTH_TOKEN",     netlifyToken);
  if (siteId) setEnvVar("NETLIFY_SITE_ID", siteId);

  // Final deploy with env vars active
  console.log("\nFinal deploy with all environment variables...\n");
  spawnSync("netlify", ["deploy", "--dir=.", "--prod"], { stdio: "inherit" });

  // ── Done ──────────────────────────────────────────────────────────────────────
  console.log(`
${c.bold}${c.green}╔══════════════════════════════════════════════╗
║   You're all set!                           ║
╚══════════════════════════════════════════════╝${c.reset}

${c.bold}Lead time widget:${c.reset} ${netlifyUrl}
${c.bold}Admin app:${c.reset}        ${netlifyUrl}/admin
${c.bold}Admin PIN:${c.reset}        ${adminPin}
`);

  if (!siteId) {
    warn("Could not auto-detect your Netlify Site ID.");
    note("Add NETLIFY_SITE_ID manually: Netlify dashboard → Site Configuration → General → Site ID\n");
  }

  console.log(`${c.bold}Last step — add to Squarespace:${c.reset}`);
  note("Copy the contents of squarespace-embed.html and paste it into");
  note("a Code Block on your Squarespace page. That's it.\n");
}

main().catch(e => {
  console.error(`\n${c.red}Something went wrong: ${e.message}${c.reset}`);
  process.exit(1);
});
