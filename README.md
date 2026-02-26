# ⚡ LeetCode Solver

AI-powered Chrome extension that generates optimal solutions for LeetCode problems in **any language** — right in your browser.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white)
![OpenRouter](https://img.shields.io/badge/OpenRouter-API-6366f1)

---

## ✨ Features

- **🔍 Auto-detect** — Automatically detects LeetCode problem pages
- **🌐 All Languages** — Generates solutions in C++, Java, Python, JavaScript, Go, Rust, TypeScript, and 12+ more
- **⚡ One-Click Solve** — Floating solve button on every problem page
- **📋 Paste into Editor** — Auto-inserts solution into the LeetCode Monaco editor
- **📊 Complexity Analysis** — Shows time & space complexity for every solution
- **💡 Explanations** — Detailed approach explanation with each solution
- **📈 History & Stats** — Tracks solved problems with difficulty breakdown

---

## 📁 Project Structure

```
LeetCode Solver/
├── backend/                        # Node.js API server
│   ├── .env                        # API key configuration
│   ├── server.js                   # Express server (OpenRouter proxy)
│   └── package.json
│
└── extension/                      # Chrome Extension (Manifest V3)
    ├── manifest.json               # Extension configuration
    ├── icons/icon128.png            # Extension icon
    ├── background/
    │   ├── config.js               # Backend URL config
    │   └── service-worker.js       # Message handler & API calls
    ├── content/
    │   ├── content.js              # Problem extraction & UI injection
    │   └── content.css             # Dark-themed panel styles
    ├── popup/
    │   ├── popup.html              # Stats & history popup
    │   └── popup.js                # Popup logic
    └── styles/
        └── popup.css               # Popup styling
```

---

## 🚀 Getting Started

### Prerequisites

- **Google Chrome** (or any Chromium-based browser)
- **Node.js** v18+
- **OpenRouter API Key** — Get one free at [openrouter.ai](https://openrouter.ai)

### 1. Setup Backend

```bash
cd backend
npm install
```

Add your API key to `backend/.env`:

```env
OPENROUTER_API_KEY=sk-or-v1-your-key-here
GPT_MODEL=gpt-4o-mini
PORT=3000
```

Start the server:

```bash
node server.js
```

You should see:

```
🚀 LeetCode Solver Backend running at http://localhost:3000
📡 Model: gpt-4o-mini (via OpenRouter)
🔑 API Key: ✓ Loaded
```

### 2. Install Chrome Extension

1. Open Chrome → navigate to `chrome://extensions`
2. Enable **Developer Mode** (toggle in top-right)
3. Click **Load unpacked**
4. Select the `extension/` folder
5. The ⚡ icon appears in your toolbar

### 3. Use It

1. Go to any LeetCode problem (e.g., [Two Sum](https://leetcode.com/problems/two-sum/))
2. **Select your preferred language** from the LeetCode dropdown
3. Click the floating ⚡ **Solve** button (bottom-right)
4. View the solution in the slide-in panel
5. Click **Paste into Editor** to auto-insert the code

---

## 🌐 Supported Languages

| | | |
|---|---|---|
| C++ | Go | Elixir |
| Java | Kotlin | Erlang |
| Python3 | Swift | Racket |
| Python | Rust | |
| JavaScript | Ruby | |
| TypeScript | PHP | |
| C# | Dart | |
| C | Scala | |

---

## ⚙️ Configuration

### Change the AI Model

Edit `backend/.env`:

```env
GPT_MODEL=openai/gpt-4o          # Best quality
GPT_MODEL=openai/gpt-4o-mini     # Fast & cheap (default)
GPT_MODEL=openai/gpt-3.5-turbo   # Fastest
GPT_MODEL=anthropic/claude-3.5-sonnet  # Alternative provider
```

### Change Backend URL

If running the backend on a different port/host, edit `extension/background/config.js`:

```js
const CONFIG = {
  backendUrl: 'http://localhost:3000',
};
```

---

## 🛠️ Tech Stack

- **Extension**: Chrome Manifest V3, Vanilla JavaScript, CSS3
- **Backend**: Node.js, Express, OpenRouter API
- **AI Models**: GPT-4o-mini via OpenRouter (supports 100+ models)

---

## 📝 License

MIT License — feel free to use, modify, and distribute.
