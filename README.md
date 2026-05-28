# 🚧 Road Hazard Alert System
### Africa's Talking Hackathon — Transportation & Logistics

---

## The Problem
Drivers across Africa have **no way to warn each other** about road hazards in real time —
potholes, accidents, flooding, or police roadblocks. This costs lives and damages vehicles daily.

## The Solution
A simple **SMS-based alert system** powered by Africa's Talking.
No smartphone. No internet. No app. Just SMS — works on ANY phone.

---

## Setup (5 minutes)

### 1. Install dependencies
```bash
npm install
```

### 2. Set your Africa's Talking credentials
Get them from https://account.africastalking.com/

```bash
export AT_USERNAME="your_username"   # use "sandbox" for testing
export AT_API_KEY="your_api_key"
```

### 3. Run the server
```bash
node index.js
```

### 4. Expose to the internet (for AT webhook)
Use ngrok for the hackathon demo:
```bash
npx ngrok http 3000
```
Copy the ngrok URL → paste into Africa's Talking SMS webhook settings.

---

## How to Demo (Live on Stage)

### Step 1 — Register two "drivers"
```
Text: REGISTER Ngong Rd        (from phone 1)
Text: REGISTER Ngong Rd        (from phone 2)
```

### Step 2 — Report a hazard
```
Text: HAZARD pothole Ngong Rd  (from phone 1)
```
→ Phone 2 instantly receives: **"🚧 HAZARD ALERT: POTHOLE on Ngong Rd! Drive carefully."**

### Step 3 — Check the dashboard
Open: http://localhost:3000/status

---

## SMS Commands

| Command | Example | What it does |
|---|---|---|
| `REGISTER <route>` | `REGISTER Ngong Rd` | Join a route's alert group |
| `HAZARD <type> <route>` | `HAZARD pothole Ngong Rd` | Alert all drivers on that route |
| `LEAVE <route>` | `LEAVE Ngong Rd` | Unsubscribe from alerts |
| `ROUTES` | `ROUTES` | See all active routes |

---

## Why This Wins

✅ **Real problem** — potholes, floods, accidents cause real harm daily in Africa  
✅ **Inclusive** — works on ANY phone, no internet needed  
✅ **Fast to demo** — send an SMS live on stage  
✅ **Scalable** — add a DB, routes expand across any city  
✅ **Uses Africa's Talking SMS API** — exactly what judges want to see  

---

## Next Steps (if you have time)

- [ ] Add a **USSD menu** for drivers without SMS packages
- [ ] Add **GPS coordinates** in hazard reports
- [ ] Persist data to **SQLite or Firebase**
- [ ] Add **hazard categories** (accident, pothole, flood, police, roadblock)
- [ ] Build a simple **web map dashboard** showing live hazards

---

Built with ❤️ at the Transportation & Logistics Hackathon, Nairobi 2026