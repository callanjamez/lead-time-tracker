# Setup Guide

This app gives your Squarespace + ShipStation store a live **order lead time widget** for your homepage and a **mobile admin app** to manage blackout dates and view your order queue — including Google Drive folder creation for digital orders.

---

## Want Help Setting This Up? Use Claude Code

This guide is written so you can follow it yourself — but if you'd rather have an AI walk you through every step, answer your questions, and help debug anything that goes wrong, **Claude Code** makes this significantly easier. Think of it like texting a developer friend who can actually see your screen and type code for you.

### What is Claude Code?
It's an AI coding assistant made by Anthropic. You give it instructions in plain English and it reads, writes, and edits code for you. You don't need to know how to code to use it — you just need to be able to describe what you want.

### How to get it

1. Go to **[claude.ai](https://claude.ai)** and create a free account (or log in if you have one)
2. Download the **Claude Code desktop app** from **[claude.ai/download](https://claude.ai/download)** — it's available for Mac and Windows
3. Open the app and log in

That's it. No extra installs, no terminal needed to get started.

### How to use it with this guide

Once you have Claude Code open:

1. Open your terminal in the project folder (on Mac: right-click the folder → "New Terminal at Folder")
2. Type `claude` and press Enter — this opens Claude Code in your terminal
3. Paste this message to get started:

   > "I'm setting up a lead time tracker app for my Squarespace store using this repo: https://github.com/callanjamez/lead-time-tracker — can you walk me through the SETUP.md step by step? I'm not a developer but I'm comfortable following instructions."

Claude will read the setup guide and walk you through each step interactively. If something goes wrong or you get an error message, just paste it in and Claude will figure out what happened.

---

## Before You Start — What to Gather

Work through this checklist before touching any code. Having everything ready will make setup smooth.

### Accounts you need
- [ ] [Netlify](https://netlify.com) account (free tier is fine)
- [ ] [Google Cloud](https://console.cloud.google.com) account (free, uses your Google account)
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

## Step 1 — Install the Tools

You'll need two things on your computer:

1. **Node.js** — download and install from [nodejs.org](https://nodejs.org) (choose the LTS version)
2. **Netlify CLI** — open your terminal and run:
   ```
   npm install -g netlify-cli
   ```

---

## Step 2 — Get the Code

Clone this repo to your computer:
```
git clone https://github.com/YOUR_USERNAME/lead-time-tracker.git
cd lead-time-tracker
```

Install dependencies:
```
npm install
```

---

## Step 3 — Customize the Code

Open the project in a code editor (VS Code works great).

### Your SKUs (`netlify/functions/lead-time.js`)

Find this line near the top:
```js
const TIMING_EXEMPT = new Set(["EXTRA-ICING", "5-MIN-VID"]);
```
Replace the example SKUs with your actual add-on SKU codes. Keep the quotes and commas.

### Your branding (`admin/index.html`)

Search the file for these strings and replace them with your own:

| Find | Replace with |
|------|-------------|
| `CJ's Closet Admin` | Your store name + " Admin" |
| `Callan's Closet` | Your store name |
| `Lead Time 'Callandar'` | Whatever you want the subtitle to say |

### Your logo (`admin/logo.png`)

Replace this file with your own logo image. Keep the filename `logo.png`.

### The Squarespace widget (`squarespace-embed.html`)

Find this URL in the file:
```
https://lead-time-tracker.netlify.app
```
You'll replace it with your own Netlify URL after you deploy (Step 5).

---

## Step 4 — Set Up Google Drive Integration

This lets the admin app create a Drive folder for each digital order with one tap.

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click **Select a project → New Project** — name it anything (e.g. "Store Admin")
3. In the left menu go to **APIs & Services → Library**
4. Search for **Google Drive API** → click it → click **Enable**
5. Go to **APIs & Services → Credentials → Create Credentials → Service Account**
6. Give it any name (e.g. "store-admin"), click through to finish
7. Click the service account you just created → go to the **Keys** tab
8. Click **Add Key → Create new key → JSON** — a file will download
9. Open that JSON file and find:
   - `client_email` — copy this value (looks like an email address)
   - `private_key` — copy this value (long block starting with `-----BEGIN`)
10. Go back to Google Drive, open the folder you created for order folders
11. Click **Share** and share it with the `client_email` address, giving it **Editor** access

---

## Step 5 — Deploy to Netlify

In your terminal (inside the project folder):

```
netlify login
```
This opens a browser — log in to your Netlify account.

```
netlify sites:create --name your-store-name
```
Pick any name — this becomes part of your URL (e.g. `your-store-name.netlify.app`).

```
netlify deploy --dir=. --prod
```

---

## Step 6 — Set Environment Variables in Netlify

Go to your [Netlify dashboard](https://app.netlify.com) → your project → **Site Configuration → Environment Variables → Add a variable**.

Add each of these:

| Variable | Value |
|----------|-------|
| `SS_API_KEY` | Your ShipStation API Key |
| `SS_API_SECRET` | Your ShipStation API Secret |
| `ADMIN_PIN` | Any 4-digit PIN you'll use to log in |
| `NETLIFY_SITE_ID` | Netlify dashboard → Site Configuration → General → **Site ID** |
| `NETLIFY_AUTH_TOKEN` | Netlify dashboard → top-right avatar → **User Settings → Applications → New access token** (give it any name) |
| `GOOGLE_CLIENT_EMAIL` | The `client_email` from your service account JSON |
| `GOOGLE_PRIVATE_KEY` | The `private_key` from your service account JSON (paste the whole thing) |
| `GOOGLE_DRIVE_FOLDER_ID` | The folder ID you copied from your Drive URL |

After adding all variables, redeploy so the functions pick them up:
```
netlify deploy --dir=. --prod
```

---

## Step 7 — Add the Widget to Squarespace

1. Open `squarespace-embed.html` and replace `https://lead-time-tracker.netlify.app` with your actual Netlify URL (e.g. `https://your-store-name.netlify.app`)
2. Copy the entire contents of the file
3. In Squarespace, add a **Code Block** to your page and paste it in

---

## Step 8 — Access Your Admin App

Visit `https://your-store-name.netlify.app/admin` on your phone or browser and log in with your PIN.

**To save it to your iPhone home screen:** open it in Safari → tap the Share button → **Add to Home Screen**

---

## How It Works

- **Lead time widget** — fetches your live ShipStation queue every time a customer loads the page and calculates your estimated ship date based on how many orders are ahead and your blackout dates
- **Admin app** — PIN-protected mobile webapp where you can view your order queue, see item images and customer notes, create Google Drive folders for digital orders, and manage blackout dates
- **Blackout dates** — tap any day on the calendar to mark it as unavailable (trips, days off, etc.) — the lead time calculation automatically skips those days
- **Auto-updates** — once an order is marked as shipped in ShipStation it disappears from the queue automatically

---

## Troubleshooting

**The widget shows "Check back soon"** — your ShipStation API credentials are probably wrong or set in the wrong Netlify project. Double-check `SS_API_KEY` and `SS_API_SECRET`.

**Admin app save button says "Failed"** — check that `NETLIFY_SITE_ID`, `NETLIFY_AUTH_TOKEN`, and `ADMIN_PIN` are all set correctly.

**Drive button says "Error"** — make sure you shared the Drive folder with your service account email (Editor access), and that `GOOGLE_DRIVE_FOLDER_ID` matches the folder's URL.

**Lead time seems wrong** — check that your add-on SKUs in `lead-time.js` exactly match what appears in ShipStation (case-sensitive).
