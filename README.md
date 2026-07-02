# Calo 🍏🔥
**A Modern, AI-Powered Nutrition & Macro Tracking Mobile App built with React Native, Expo, and Supabase.**

---

## 🌟 Overview

**Calo** is a next-generation calorie and macronutrient tracker designed with a relentless focus on aesthetics, speed, and frictionless logging. Built with React Native and Expo, Calo combines an offline-first architecture with real-time cloud synchronization via **Supabase** and instant visual meal scanning powered by **Groq AI (Llama Vision)** running on secure serverless edge functions.

Whether you are logging daily meals, tracking complex macro ratios, or scanning nutrition labels on the go, Calo delivers a premium, haptic-rich experience with zero bloat.

---

## ✨ Key Features

### 🎯 Dynamic Concentric Progress Rings
* **Multi-Ring Macro Visualizer:** Clean, mathematically spaced circular progress rings tracking **Calories** (Red), **Carbs** (Green), **Protein** (Blue), and **Fat** (Yellow).
* **Outer Overflow Ring:** Exceeded your daily goal? An outer translucent orange track and crisp `#FF9500` progress arc dynamically appear around the perimeter, complete with an automated flame badge icon to track extra calories without visual clutter or ring overlapping.

### 📸 AI-Powered Meal & Label Scanner
* **Instant Food Recognition:** Take a picture of any plate or meal. Calo's AI vision engine identifies the food, estimates serving sizes, and extracts realistic macro breakdowns in seconds.
* **Nutrition Label OCR:** Switch to Label Mode to scan packaged goods and automatically parse serving sizes, calories, and macros directly into your food diary.
* **100% Serverless Security:** AI inference is proxied through a **Supabase Edge Function** (`scan-food`). Your private Groq API keys reside exclusively in encrypted cloud secrets—never exposed in the client app or Git repository.

### ⚡ Offline-First Architecture & Cloud Sync
* **Instant Local Logging:** All meals, custom foods, and daily logs are saved instantly to local device storage (`AsyncStorage`) so the app works flawlessly without an internet connection.
* **Background Sync Service:** A dedicated synchronization engine (`SyncService.js`) automatically pushes local logs and pulls remote updates from **Supabase PostgreSQL** whenever your device reconnects to the network.

### 🍱 Meal Templates & Custom Foods
* **1-Tap Logging:** Save your frequently eaten meals or daily breakfast combos as custom **Templates** for instantaneous logging.
* **Custom Food Database:** Create and manage your own custom ingredients and branded food items with custom serving sizes and macro profiles.

### 📱 Native Android Home Screen Widget
* **Glanceable Tracking:** Features a native Android home screen widget (`CaloWidgetUI`) that renders your daily concentric macro rings directly on your home screen, keeping your goals front and center without opening the app.

### 🎨 Premium Dark-Mode Aesthetics
* Designed from the ground up with a curated dark theme, sleek typography, subtle micro-animations, and responsive haptic feedback (`expo-haptics`) on every interaction.

---

## 🛠️ Technology Stack

| Component | Technology | Description |
| :--- | :--- | :--- |
| **Frontend Framework** | [React Native](https://reactnative.dev/) & [Expo](https://expo.dev/) | Cross-platform mobile runtime (SDK 52+) |
| **Navigation** | [React Navigation 6](https://reactnavigation.org/) | Native stack and bottom tab navigation |
| **Graphics & Charts** | [React Native SVG](https://github.com/software-mansion/react-native-svg) | Custom concentric ring rendering and vector icons |
| **Icons** | [Lucide React Native](https://lucide.dev/) | Clean, consistent modern icon set |
| **Backend & Auth** | [Supabase](https://supabase.com/) | PostgreSQL database, Row Level Security (RLS), and user Auth |
| **Serverless AI** | [Supabase Edge Functions (Deno)](https://deno.com/) | Secure backend proxy for AI image processing |
| **AI Inference** | [Groq API](https://groq.com/) | Ultra-fast Llama Vision LLM inference for food analysis |
| **Local Storage** | [AsyncStorage](https://react-native-async-storage.github.io/async-storage/) | Offline persistence and local caching layer |

---

## 🚀 Getting Started

### 📱 1. Instant Usage (Download Android APK)
Want to use Calo right away on your Android smartphone without setting up a coding environment?
1. Go to the **[Releases](../../releases)** tab on GitHub.
2. Download the latest **`Calo.apk`** file directly to your phone.
3. Open the downloaded file and tap **Install** (if prompted, allow "Install from unknown sources" in your Android settings).
4. Launch Calo and start tracking!

---

### 💻 2. Developer Setup (Running & Contributing Locally)
If you are a developer looking to contribute, modify code, or run the app locally in your development environment, follow the steps below:

#### Prerequisites
* **Node.js** (v18 or newer)
* **npm** or **yarn**
* **Expo Go** app installed on your iOS/Android device (or an Android Emulator / iOS Simulator)
* **Supabase CLI** (for deploying edge functions)

#### Step 1: Clone the Repository
```bash
git clone https://github.com/your-username/calo-app.git
cd "calo app"
```

#### Step 2: Install Dependencies
```bash
npm install
```

#### Step 3: Environment & Backend Setup (Optional / Forking)
By default, the app is pre-configured to work with our integrated cloud backend. If you are developing or contributing locally, **you do not need to set up any databases or API keys**—you can skip directly to Step 4!

If you want to deploy your own **isolated backend instance** for a custom fork:
1. Create a project on [Supabase](https://supabase.com/) and replace the client URL and publishable Anon Key in `src/lib/supabase.js`.
2. **AI Provider Flexibility:** While our Edge Function (`supabase/functions/scan-food/index.ts`) is pre-wired for Groq Llama Vision, because the inference runs 100% server-side, **you can easily swap it to use any AI API provider or model you prefer** (e.g., OpenAI GPT-4o, Anthropic Claude, Google Gemini, or Groq). Set your chosen secret key in your Supabase vault:
   ```bash
   npx supabase login
   npx supabase secrets set GROQ_API_KEY="your_api_key_here"
   ```
3. Deploy your Edge Function to your custom Supabase instance:
   ```bash
   npx supabase functions deploy scan-food --no-verify-jwt
   ```


#### Step 4: Run the App Locally
Start the Expo development server:
```bash
npx expo start
```
* Press **`a`** to launch on an Android Emulator.
* Press **`i`** to launch on an iOS Simulator.
* Scan the displayed QR code with the **Expo Go** app on your physical smartphone.


---

## 📂 Project Structure

```text
├── src/
│   ├── components/      # Reusable UI components & custom modals (AlertModal, BottomSheet)
│   ├── contexts/        # React Context providers (AuthContext, ThemeContext, UnitContext, AlertContext)
│   ├── data/            # Static food databases and nutritional seed data
│   ├── lib/             # Core utilities, Supabase client, design system tokens (theme.js), and SyncService
│   ├── navigation/      # AppNavigator stack and tab routing configurations
│   ├── screens/         # Main application views (Home, Scanner, Library, Progress, Settings, etc.)
│   └── widgets/         # Android Home Screen widget rendering logic and background task handlers
├── supabase/
│   └── functions/
│       └── scan-food/   # Serverless Deno Edge Function proxying Groq AI Vision requests
├── assets/              # App icons, splash screens, and image resources
├── App.js               # Root application entry point
└── package.json         # Project dependencies and scripts
```

---

## 🔒 Security Best Practices
* **No Client-Side Secrets:** All sensitive AI keys (`GROQ_API_KEY`) are stored strictly inside encrypted cloud secrets on Supabase Edge Functions. Zero private API tokens are embedded in client bundles or committed to version control.
* **Row Level Security (RLS):** All Supabase database tables are protected by PostgreSQL Row Level Security policies, ensuring users can only read and modify their own nutrition logs and custom templates.

---

## 📄 License
This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
