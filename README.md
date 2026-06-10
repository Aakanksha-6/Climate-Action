# 🌿 EcoAI — AI Carbon Footprint Tracker

> **SDG 13: Climate Action** | AI Capstone Project — Lenovo LEAP Program

[![SDG 13](https://img.shields.io/badge/UN%20SDG-13%20Climate%20Action-00e676?style=for-the-badge&logo=leaflet)](https://sdgs.un.org/goals/goal13)
[![HTML](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)

---

## 🌍 Problem Statement

Global temperatures are rising due to greenhouse gas emissions, with individual carbon footprints being a major contributor. Most people **lack tools to understand how their daily choices impact the climate**. Without real-time data and personalized guidance, individuals continue high-emission behaviors unconsciously — accelerating global warming and making climate targets harder to reach.

---

## 💡 Solution: EcoAI

**EcoAI** is an AI-powered web application that:
- 📊 **Tracks** daily carbon emissions from transport, food, energy, and shopping
- 🤖 **Analyzes** patterns using emission factor models (AI-driven)
- 🌱 **Recommends** personalized eco-actions ranked by impact
- 🎯 **Motivates** users with goal-setting and gamified challenges
- 💬 **Answers** climate questions via an AI chatbot assistant

---

## ✨ Features

| Feature | Description |
|---|---|
| **📋 Activity Logger** | Log transport, meals, energy, and shopping with real CO₂ calculations |
| **📈 Smart Analytics** | Weekly/monthly trend charts, heatmaps, and emission breakdowns |
| **🤖 AI Recommendation Engine** | Personalized green tips ranked by CO₂ savings potential |
| **💬 EcoAI Chatbot** | Natural language Q&A on climate and sustainability |
| **🎯 Goal Setting** | Set monthly CO₂ targets with visual progress tracking |
| **🏆 Gamification** | Weekly challenges and community leaderboard |
| **📱 Responsive Design** | Works on desktop, tablet, and mobile |

---

## 🛠️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | HTML5, Vanilla CSS3, Vanilla JavaScript (ES6+) |
| **AI / Recommendations** | Rule-based ML engine with emission factor models (IPCC data) |
| **AI Chatbot** | Pattern-matching NLP engine with contextual responses |
| **Charts** | Chart.js v4.4 (CDN) |
| **Icons** | Lucide Icons (CDN) |
| **Fonts** | Google Fonts (Inter, Space Grotesk) |
| **Deployment** | Static hosting — GitHub Pages / Netlify / Vercel |

> **No backend or API keys required** — runs entirely in the browser!

---

## 🚀 How to Run Locally

### Option 1: Direct Open (Simplest)
```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/ecoai-carbon-tracker.git

# Navigate to the project folder
cd ecoai-carbon-tracker

# Open in browser
start index.html       # Windows
open index.html        # macOS
xdg-open index.html   # Linux
```

### Option 2: Live Server (Recommended for Development)
```bash
# If you have VS Code, install Live Server extension
# Right-click index.html → "Open with Live Server"

# Or use Python's built-in server:
python -m http.server 8080
# Then open: http://localhost:8080
```

### Option 3: Node.js serve
```bash
npx serve .
# Then open: http://localhost:3000
```

---

## 📁 Project Structure

```
ecoai-carbon-tracker/
├── index.html        # Main application structure
├── style.css         # Premium dark-green design system
├── app.js            # AI logic, charts, emission calculations
├── leaf_icon.png     # App logo
└── README.md         # Project documentation
```

---

## 🔬 AI & Emission Model

EcoAI uses **IPCC-aligned emission factors** to calculate carbon footprints:

| Category | Example | Factor |
|---|---|---|
| Transport | Petrol Car | 0.192 kg CO₂e/km |
| Transport | Metro/Train | 0.041 kg CO₂e/km |
| Diet | Beef Meal | 6.5 kg CO₂e/serving |
| Diet | Vegan Meal | 0.5 kg CO₂e/serving |
| Energy | Grid Electricity | 0.82 kg CO₂e/kWh |
| Energy | Solar | 0.04 kg CO₂e/kWh |

The **AI Recommendation Engine** identifies the highest-impact reduction opportunities from a user's logged data and generates personalized, quantified green tips.

---

## 🎯 SDG 13 Alignment

This project directly addresses **SDG 13: Climate Action** by:
- ✅ Raising **awareness** of personal carbon impacts
- ✅ Empowering **informed decision-making** through data
- ✅ Promoting **behavioral change** via gamification
- ✅ Providing **actionable recommendations** aligned with IPCC guidelines

---

## 🔮 Future Scope

- 🔗 GPS integration for automatic transport tracking
- 📱 Progressive Web App (PWA) for mobile installation
- 🌐 Real-time regional emission factors via API
- 👥 Social sharing and community challenges
- 📊 Carbon offset marketplace integration
- 🤖 LLM integration (Gemini/GPT) for advanced chatbot

---

## 📸 Screenshots

> *(Add your screenshots here after taking them from the live app)*

## ✅ Final Submission Checklist

- **Document Format:** Ensure your project document is exported as PDF, PPT, or DOC (preferred: PDF).
- **Naming Convention:** Name the submission file `SDG13_ClimateApp_YourName.pdf`.
- **Repo Visibility:** Confirm the GitHub repository is set to **Public** and paste the link below.
- **Evidence:** Add the required screenshots in the `screenshots/` folder and embed them in your final document.
- **README:** This `README.md` should contain the live project link, run instructions, and screenshot thumbnails.

## 📌 Repository Link (Paste your public GitHub URL below)

https://github.com/YOUR_USERNAME/YOUR_REPO


---

## 👩‍💻 Author

**Your Name Here**
Lenovo LEAP Program — AI Capstone Project
SDG 13: Climate Action

---

## 📄 License

MIT License — Free to use and modify for educational purposes.

---

> *"The Earth does not belong to us. We belong to the Earth."* 🌍
