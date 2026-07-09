# Lead Time Tracker — Setup Guide

This app gives your Squarespace + ShipStation store a live **order lead time widget** for your homepage, and a **mobile admin app** to manage blackout dates, view your order queue, and create Google Drive folders for digital orders — all with no ongoing subscription cost beyond what you already pay for your existing tools.

---

## Tech Stack — What You Need Before Starting

This app is built on top of tools you likely already use. Here's what's required and what role each plays:

### 1. Squarespace
**What it's for:** Your online store. The lead time widget gets embedded directly into your Squarespace pages as a code block.

**What you need:**
- An active Squarespace site (Basic plan or higher — these support Code Blocks)
- Access to your Squarespace page editor

**Don't have it yet?** Sign up at [squarespace.com](https://squarespace.com). Once your store is live and you're listing products, come back here.

---

### 2. ShipStation
**What it's for:** Your order management system (OMS). This app reads your live order queue directly from ShipStation to calculate lead time.

**What you need:**
- An active ShipStation account with your Squarespace store connected
- Your ShipStation API Key and API Secret

**How to find your API credentials:**
Go to ShipStation → Settings (gear icon) → Account → API Settings. Your API Key and API Secret are listed there. Copy both and save them somewhere safe.

**Don't have it yet?** Sign up at [shipstation.com](https://shipstation.com) and connect your Squarespace store under Settings → Selling Channels.

---

### 3. Google Drive / Google Workspace
**What it's for:** When an order contains a digital product (like a video), the admin app can create a dedicated Google Drive folder for that order with one tap — so you can drop content in and share a link with the customer.

**What you need:**
- A Google account (Gmail works fine)
- A Google Drive folder where all your per-order folders will live

**Setup:**
1. Go to [drive.google.com](https://drive.google.com)
2. Create a new folder (e.g. "Customer Orders")
3. Open it and copy the folder ID from the URL: `https://drive.google.com/drive/folders/`**`THIS_PART`**
4. Save that ID — you'll need it later

---

### 4. Netlify (free)
**What it's for:** Hosting the app and running the backend functions that talk to ShipStation and Google Drive. The free tier is more than enough.

**Setup:** Sign up at [netlify.com](https://netlify.com). You don't need to do anything else here yet — the setup steps below will walk you through the rest.

---

## Prefer to Run a Script Instead?

If you'd rather answer a series of questions and have everything configured and deployed automatically, run the included setup script after completing Step 1 (installing the tools):

```
node setup.js
```

It will ask for all the info below, customize the code, deploy to Netlify, and set every environment variable for you. You'll only need to paste the final embed code into Squarespace.

---

## Prefer to Do It Step by Step? Follow the Guide Below

---

## Want Help Setting This Up? Use Claude Code

This guide is written so you can follow it yourself — but if you'd rather have an AI walk you through every step interactively, **Claude Code** makes this significantly easier. Think of it like a developer friend who reads your screen, types the commands, and fixes things when they break.

### What is Claude Code?
An AI coding assistant by Anthropic. You talk to it in plain English. You don't need to know how to code.

### How to get it

**All platforms — Web app (easiest, no install required):**
1. Go to **[claude.ai/code](https://claude.ai/code)** in your browser
2. Create a free Anthropic account
3. Done — use it right in the browser

**Mac / Windows — Desktop app:**
Download from **[claude.ai/download](https://claude.ai/download)** and log in.

**Chromebook / Linux — Terminal:**
After completing Step 1 below, run:
```
npm install -g @anthropic-ai/claude-code
```
Then type `claude` to launch it.

### How to use it with this guide

Paste this into Claude Code to get started:

> "I'm setting up a lead time tracker app for my Squarespace + ShipStation store. The repo is at https://github.com/callanjamez/lead-time-tracker — can you walk me through the SETUP.md step by step? I'm not a developer but I'm comfortable following instructions."

Claude will read this guide and walk you through it interactively. When something goes wrong, paste the error message in and Claude will sort it out.

---

## Before You Start — Info Checklist

Collect everything below before touching any code. Having it ready makes setup a 30-minute job instead of a 2-hour one.

- [ ] ShipStation API Key
- [ ] ShipStation API Secret
- [ ] Your add-on SKU codes (items that do NOT affect lead time, like digital extras)
- [ ] Google Drive folder ID (from the URL of your order folder)
- [ ] A 4-digit PIN you'll use to log into the admin app
- [ ] Your store name and any branding you want to use in the admin app

---

## Step 1 — Set Up Your Computer

Pick your operating system:

---

### Mac

**Open Terminal:**
Press `Cmd + Space`, type "Terminal", press Enter.

**Install Homebrew** (a package manager that makes installs easy):
```
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

**Install Node.js and git:**
```
brew install node git
```

**Verify** (should show version numbers):
```
node --version
git --version
```

**Install Netlify CLI:**
```
npm install -g netlify-cli
```

**Install VS Code:** Download from [code.visualstudio.com](https://code.visualstudio.com) and drag it to your Applications folder.

---

### Windows

**Install Node.js:**
Download the LTS installer from [nodejs.org](https://nodejs.org) and run it. This also installs npm.

**Install git:**
Download from [git-scm.com](https://git-scm.com/download/win) and run the installer (leave all default options).

**Open a terminal:**
Press `Windows + R`, type `cmd`, press Enter. Or search for "Command Prompt" in the Start menu.

**Verify installs** (run in Command Prompt):
```
node --version
git --version
```

**Install Netlify CLI:**
```
npm install -g netlify-cli
```

**Install VS Code:** Download from [code.visualstudio.com](https://code.visualstudio.com) and run the installer.

---

### Chromebook

**Enable Linux first:**
1. Click the clock (bottom-right) → Settings → **Advanced → Developers**
2. Next to "Linux development environment" → click **Turn on**
3. Follow prompts, leave all defaults — a Terminal window will open when done

To open the Terminal later: press the Search key and type "Terminal."

**In the Terminal, install everything:**
```
sudo apt update && sudo apt upgrade -y
sudo apt install -y nodejs npm git wget gpg
```

**Install Netlify CLI:**
```
sudo npm install -g netlify-cli
```

**Verify** (should show version numbers):
```
node --version
git --version
```

**Install VS Code:**
```
wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor > packages.microsoft.gpg
sudo install -o root -g root -m 644 packages.microsoft.gpg /etc/apt/trusted.gpg.d/
echo "deb [arch=amd64] https://packages.microsoft.com/repos/code stable main" | sudo tee /etc/apt/sources.list.d/vscode.list
sudo apt update && sudo apt install -y code
```

---

## Step 2 — Get the Code

In your terminal, run:
```
git clone https://github.com/callanjamez/lead-time-tracker.git
cd lead-time-tracker
npm install
```

Open the project in VS Code:
```
code .
```

---

## Step 3 — Customize the Code

### Your SKUs (`netlify/functions/lead-time.js`)

Find this line near the top:
```js
const TIMING_EXEMPT = new Set(["EXTRA-ICING", "5-MIN-VID"]);
```
Replace the example SKUs with your actual add-on SKU codes. Keep the quotes and commas. These are the SKUs that should be ignored when calculating lead time (e.g. digital extras, add-ons).

### Your branding (`admin/index.html`)

Use **Edit → Find** (or Ctrl+F / Cmd+F) to search for and replace:

| Find | Replace with |
|------|-------------|
| `CJ's Closet Admin` | Your store name + " Admin" |
| `Callan's Closet` | Your store name |
| `Lead Time 'Callandar'` | Whatever you want the subtitle to say |

### Your logo (`admin/logo.png`)

Replace this file with your own logo image. Keep the filename exactly `logo.png`.

- **Mac:** Drag your image into the `admin/` folder in VS Code's file panel, then rename it
- **Windows:** Copy your image file into the `lead-time-tracker/admin/` folder in File Explorer, rename it
- **Chromebook:** Open the Files app → drag your image into the `admin/` folder under Linux Files

---

## Step 4 — Set Up Google Drive Integration

This step allows the admin app to create a Drive folder for each digital order with one tap.

1. Go to [console.cloud.google.com](https://console.cloud.google.com)
2. Click **Select a project → New Project** — name it anything (e.g. "Store Admin")
3. In the left menu: **APIs & Services → Library**
4. Search **Google Drive API** → click it → click **Enable**
5. Go to **APIs & Services → Credentials → Create Credentials → Service Account**
6. Give it any name (e.g. "store-admin"), click through to finish
7. Click the service account → **Keys** tab → **Add Key → Create new key → JSON**
   A file will download — keep it safe, you'll need two values from it
8. Open the JSON file and copy:
   - `client_email` — looks like an email address
   - `private_key` — long block starting with `-----BEGIN`
9. Go to your Google Drive order folder → click **Share** → share it with the `client_email` address → give it **Editor** access

---

## Step 5 — Deploy to Netlify

In your terminal (make sure you're inside the `lead-time-tracker` folder):

**Log in:**
```
netlify login
```
A browser tab opens — log in and click Authorize.

**Create your project:**
```
netlify sites:create --name your-store-name
```
Pick any name — this becomes your URL (e.g. `your-store-name.netlify.app`).

**Deploy:**
```
netlify deploy --dir=. --prod
```

---

## Step 6 — Set Environment Variables in Netlify

Go to [app.netlify.com](https://app.netlify.com) → your project → **Site Configuration → Environment Variables → Add a variable**.

Add every variable in this table:

| Variable | Where to get it |
|----------|----------------|
| `SS_API_KEY` | ShipStation → Settings → API Settings |
| `SS_API_SECRET` | ShipStation → Settings → API Settings |
| `ADMIN_PIN` | Choose any 4-digit PIN |
| `NETLIFY_SITE_ID` | Netlify → Site Configuration → General → Site ID |
| `NETLIFY_AUTH_TOKEN` | Netlify → avatar (top right) → User Settings → Applications → New access token |
| `GOOGLE_CLIENT_EMAIL` | `client_email` from your service account JSON file |
| `GOOGLE_PRIVATE_KEY` | `private_key` from your service account JSON file (paste the whole block) |
| `GOOGLE_DRIVE_FOLDER_ID` | The ID at the end of your Drive folder's URL |

After adding all variables, redeploy:
```
netlify deploy --dir=. --prod
```

---

## Step 7 — Add the Widget to Squarespace

1. Open `squarespace-embed.html` in VS Code
2. Find `https://lead-time-tracker.netlify.app` and replace it with your own Netlify URL
3. Select all the code (Ctrl+A or Cmd+A) and copy it
4. In Squarespace: edit the page you want → add a **Code Block** → paste the code in → save

---

## Step 8 — Access Your Admin App

Visit `https://your-store-name.netlify.app/admin` in any browser and log in with your PIN.

**Save it to your phone's home screen:**
- **iPhone:** Open in Safari → Share button → Add to Home Screen
- **Android:** Open in Chrome → three-dot menu → Add to Home Screen
- **Chromebook:** Open in Chrome → three-dot menu → More Tools → Create Shortcut

---

## How It Works

- **Lead time widget** — fetches your live ShipStation queue every time a customer loads the page and calculates the estimated ship date based on pending orders and your blackout dates
- **Admin app** — PIN-protected mobile webapp to view your order queue, see product images and customer notes, create Google Drive folders for digital orders, and manage blackout dates
- **Blackout dates** — tap any day on the calendar to mark it unavailable (trips, days off) — the lead time calculation automatically skips those days
- **Auto-updates** — once an order is marked as shipped in ShipStation it disappears from the queue on the next refresh

---

## Troubleshooting

**Widget shows "Check back soon"** — ShipStation credentials are wrong or not set. Double-check `SS_API_KEY` and `SS_API_SECRET` in Netlify.

**Admin app "Save" says "Failed"** — check that `NETLIFY_SITE_ID`, `NETLIFY_AUTH_TOKEN`, and `ADMIN_PIN` are all set in Netlify.

**Drive button says "Error"** — make sure you shared the Drive folder with your service account email (Editor access) and that `GOOGLE_DRIVE_FOLDER_ID` is correct.

**Lead time seems off** — confirm your add-on SKUs in `lead-time.js` exactly match ShipStation (they are case-sensitive).

**"Permission denied" in terminal** — add `sudo ` to the front of the command and try again.

**Chromebook: can't find Terminal** — press the Search key and type "Terminal." If it doesn't appear, go back to Step 1 and enable Linux.

**Windows: `netlify` not recognized** — close and reopen Command Prompt after installing, then try again.
