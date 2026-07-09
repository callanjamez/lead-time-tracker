# Setup Guide

This app gives your Squarespace + ShipStation store a live **order lead time widget** for your homepage and a **mobile admin app** to manage blackout dates and view your order queue — including Google Drive folder creation for digital orders.

> **Note:** This guide is written for **Chromebook** users.

---

## Want Help Setting This Up? Use Claude Code

This guide is written so you can follow it yourself — but if you'd rather have an AI walk you through every step, answer your questions, and help fix anything that goes wrong, **Claude Code** makes this significantly easier. Think of it like texting a developer friend who can actually read your screen and type the commands for you.

### What is Claude Code?
It's an AI coding assistant made by Anthropic. You give it instructions in plain English and it reads, writes, and edits code for you. You don't need to know how to code — you just need to be able to describe what you want.

### How to get it on a Chromebook

The Claude Code desktop app is Mac/Windows only, but on a Chromebook you can use it two ways:

**Option A — Web app (easiest, no install):**
1. Open Chrome and go to **[claude.ai/code](https://claude.ai/code)**
2. Sign up for a free Anthropic account (or log in if you have one)
3. That's it — you can use it right in the browser

**Option B — Terminal app (more powerful, recommended once Linux is set up):**

After you complete Step 1 below (enabling Linux), open your Linux Terminal and run:
```
npm install -g @anthropic-ai/claude-code
```
Then type `claude` to launch it.

### How to use it with this guide

Once Claude Code is open (web or terminal):

1. Paste this message to get started:

   > "I'm setting up a lead time tracker app for my Squarespace store using this repo: https://github.com/callanjamez/lead-time-tracker — can you walk me through the SETUP.md step by step? I'm on a Chromebook and I'm not a developer but I'm comfortable following instructions."

2. Claude will read the setup guide and walk you through each step interactively
3. If something goes wrong or you get an error message, just paste it in and Claude will figure out what happened

---

## Before You Start — What to Gather

Work through this checklist before touching any code. Having everything ready makes setup smooth.

### Accounts you need
- [ ] [Netlify](https://netlify.com) account (free tier is fine)
- [ ] [Google Cloud](https://console.cloud.google.com) account (free — just uses your existing Google account)
- [ ] ShipStation account (you already have this)

### Info to collect

**From ShipStation:**
- [ ] API Key — go to ShipStation → Settings → API Settings → copy API Key
- [ ] API Secret — same page, copy API Secret

**From your store:**
- [ ] Your add-on SKU codes — these are items that do NOT count toward your lead time (e.g. extras, digital add-ons). Write them down exactly as they appear in ShipStation.

**From Google Drive:**
- [ ] Create a folder in Google Drive where your per-order content folders will live
- [ ] Copy the folder ID from its URL: `https://drive.google.com/drive/folders/`**`COPY_THIS_PART`**

---

## Step 1 — Enable Linux on Your Chromebook

Chromebooks can run Linux apps, but you need to turn it on first. This is how you'll run the terminal commands throughout this guide.

1. Click the clock in the bottom-right corner → **Settings** (gear icon)
2. In the left sidebar, click **Advanced → Developers**
3. Next to "Linux development environment," click **Turn on**
4. Follow the on-screen prompts (leave all default options as-is)
5. When it's done, a **Terminal** window will open automatically

To open the Terminal in the future: press the Search key (circle icon on keyboard) and type **Terminal**, then click the penguin icon.

---

## Step 2 — Install the Tools

In your Linux Terminal, run these commands one at a time. Copy and paste each line, then press Enter and wait for it to finish before doing the next one.

**Update your system:**
```
sudo apt update && sudo apt upgrade -y
```

**Install Node.js and git:**
```
sudo apt install -y nodejs npm git
```

**Verify they installed correctly** (you should see version numbers):
```
node --version
git --version
```

**Install the Netlify CLI:**
```
sudo npm install -g netlify-cli
```

**Install a code editor (VS Code):**
```
sudo apt install -y wget gpg
wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor > packages.microsoft.gpg
sudo install -o root -g root -m 644 packages.microsoft.gpg /etc/apt/trusted.gpg.d/
echo "deb [arch=amd64] https://packages.microsoft.com/repos/code stable main" | sudo tee /etc/apt/sources.list.d/vscode.list
sudo apt update && sudo apt install -y code
```

To open VS Code after installing: press the Search key and type **Visual Studio Code**.

---

## Step 3 — Get the Code

In your Terminal, run:
```
git clone https://github.com/callanjamez/lead-time-tracker.git
cd lead-time-tracker
npm install
```

To open the project in VS Code:
```
code .
```

---

## Step 4 — Customize the Code

### Your SKUs (`netlify/functions/lead-time.js`)

In VS Code, open `netlify/functions/lead-time.js` and find this line near the top:
```js
const TIMING_EXEMPT = new Set(["EXTRA-ICING", "5-MIN-VID"]);
```
Replace the example SKUs with your actual add-on SKU codes. Keep the quotes and commas.

### Your branding (`admin/index.html`)

Open `admin/index.html` in VS Code. Use **Edit → Find** (or Ctrl+F) to search for these and replace them:

| Find | Replace with |
|------|-------------|
| `CJ's Closet Admin` | Your store name + " Admin" |
| `Callan's Closet` | Your store name |
| `Lead Time 'Callandar'` | Whatever you want the subtitle to say |

### Your logo (`admin/logo.png`)

Replace this file with your own logo image. Keep the filename `logo.png`.

To move a file into the project from your Chromebook's Files app: open **Files** → drag your logo image into the `lead-time-tracker/admin/` folder inside the **Linux files** section.

### The Squarespace widget (`squarespace-embed.html`)

Find this URL in the file:
```
https://lead-time-tracker.netlify.app
```
You'll replace it with your own Netlify URL after you deploy (Step 6).

---

## Step 5 — Set Up Google Drive Integration

This lets the admin app create a Drive folder for each digital order with one tap.

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click **Select a project → New Project** — name it anything (e.g. "Store Admin")
3. In the left menu go to **APIs & Services → Library**
4. Search for **Google Drive API** → click it → click **Enable**
5. Go to **APIs & Services → Credentials → Create Credentials → Service Account**
6. Give it any name (e.g. "store-admin"), click through to finish
7. Click the service account you just created → go to the **Keys** tab
8. Click **Add Key → Create new key → JSON** — a file will download to your Chromebook
9. Open that JSON file (it opens in a text editor or Chrome) and find:
   - `client_email` — copy this value (looks like an email address)
   - `private_key` — copy this value (long block starting with `-----BEGIN`)
10. Go to Google Drive, open the folder you created for order folders
11. Click **Share** and share it with the `client_email` address, giving it **Editor** access

---

## Step 6 — Deploy to Netlify

In your Terminal (make sure you're inside the `lead-time-tracker` folder — if not, run `cd lead-time-tracker`):

Log in to Netlify:
```
netlify login
```
This opens a browser tab — log in to your Netlify account and click Authorize.

Create your project:
```
netlify sites:create --name your-store-name
```
Pick any name — this becomes part of your URL (e.g. `your-store-name.netlify.app`).

Deploy:
```
netlify deploy --dir=. --prod
```

---

## Step 7 — Set Environment Variables in Netlify

Go to your [Netlify dashboard](https://app.netlify.com) → your project → **Site Configuration → Environment Variables → Add a variable**.

Add each of these:

| Variable | Value |
|----------|-------|
| `SS_API_KEY` | Your ShipStation API Key |
| `SS_API_SECRET` | Your ShipStation API Secret |
| `ADMIN_PIN` | Any 4-digit PIN you'll use to log in |
| `NETLIFY_SITE_ID` | Netlify dashboard → Site Configuration → General → **Site ID** |
| `NETLIFY_AUTH_TOKEN` | Netlify → top-right avatar → **User Settings → Applications → New access token** |
| `GOOGLE_CLIENT_EMAIL` | The `client_email` from your service account JSON |
| `GOOGLE_PRIVATE_KEY` | The `private_key` from your service account JSON (paste the whole block) |
| `GOOGLE_DRIVE_FOLDER_ID` | The folder ID from your Drive URL |

After adding all variables, redeploy:
```
netlify deploy --dir=. --prod
```

---

## Step 8 — Add the Widget to Squarespace

1. Open `squarespace-embed.html` in VS Code
2. Replace `https://lead-time-tracker.netlify.app` with your actual Netlify URL
3. Select all the code (Ctrl+A), copy it (Ctrl+C)
4. In Squarespace, add a **Code Block** to your desired page and paste it in

---

## Step 9 — Access Your Admin App

Visit `https://your-store-name.netlify.app/admin` in your browser and log in with your PIN.

**To save it to your Android home screen:** open it in Chrome → tap the three-dot menu → **Add to Home screen**

---

## How It Works

- **Lead time widget** — fetches your live ShipStation queue every time a customer loads the page and calculates the estimated ship date based on pending orders and your blackout dates
- **Admin app** — PIN-protected mobile webapp where you can view your order queue, see item images and customer notes, create Google Drive folders for digital orders, and manage blackout dates
- **Blackout dates** — tap any day on the calendar to mark it as unavailable (trips, days off, etc.) — the lead time calculation automatically skips those days
- **Auto-updates** — once an order is marked as shipped in ShipStation it disappears from the queue automatically

---

## Troubleshooting

**The widget shows "Check back soon"** — your ShipStation API credentials are probably wrong or not set in Netlify. Double-check `SS_API_KEY` and `SS_API_SECRET`.

**Admin app save button says "Failed"** — check that `NETLIFY_SITE_ID`, `NETLIFY_AUTH_TOKEN`, and `ADMIN_PIN` are all set correctly in Netlify.

**Drive button says "Error"** — make sure you shared the Drive folder with your service account email (Editor access), and that `GOOGLE_DRIVE_FOLDER_ID` matches the folder's URL.

**Lead time seems wrong** — check that your add-on SKUs in `lead-time.js` exactly match what appears in ShipStation (case-sensitive).

**Terminal command says "permission denied"** — add `sudo ` to the front of the command and try again.

**Can't find the Terminal** — press the Search key (circle on keyboard) and type "Terminal". If it's not there, go back to Step 1 and make sure Linux is enabled.
