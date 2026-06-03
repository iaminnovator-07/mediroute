# MediRoute Demo Guide — Prescription Alerts & Pharmacy Portal

This guide explains how to test the live prescription alert system with demo accounts.

## 🚀 Quick Start (Demo Mode)

The app works **instantly with demo accounts** — no Firebase setup needed!

### Demo Credentials

#### Patient Account
- **Email:** `demo@mediroute.ai`
- **Password:** `demo1234`
- **Use case:** Upload prescriptions → Receive pharmacy offers

#### Pharmacy Accounts (Choose any to receive alerts)
1. **Apollo Pharmacy — Bandra**
   - Email: `pharmacy@mediroute.ai`
   - Password: `pharmacy1234`

2. **HealthCare Plus — Worli**
   - Email: `pharmacy2@mediroute.ai`
   - Password: `pharmacy1234`

3. **MediCare Express — Fort**
   - Email: `pharmacy3@mediroute.ai`
   - Password: `pharmacy1234`

---

## 📋 Complete Demo Workflow

### Step 1: Patient Uploads Prescription

1. **Navigate to home or upload page**
2. **Log in** with: `demo@mediroute.ai` / `demo1234`
3. **Upload a prescription image** (can be any image file for demo)
4. **Click "Start Extraction"**
   - OCR reads the image
   - Gemini AI extracts medications & dosages
   - System broadcasts alert to nearby pharmacies

Expected flow:
```
Uploading → OCR → Gemini Extraction → Broadcasting → ✓ Done
```

### Step 2: Pharmacist Receives Alert

1. **Open a new tab/window**
2. **Log in** with: `pharmacy@mediroute.ai` / `pharmacy1234`
3. **Go to Pharmacy Console** → **Live Requests**
4. **See the incoming prescription alert** (Real-time via Firestore listeners)

Alert details show:
- Patient name
- Medications needed
- Availability at your pharmacy
- Estimated price
- Emergency flag (if critical medicines detected)

### Step 3: Pharmacist Responds

In the pharmacy console, each request shows:
- ✅ **Accept** — Confirm availability, set price & ETA
- ❌ **Reject** — Decline (medicines not in stock)

When accepted:
- Patient sees your offer instantly
- Request moves to "Recent Activity"
- Can track delivery status

### Step 4: Patient Sees Offers

After logging back in as the patient:
- View all pharmacy responses
- Compare prices and ETAs
- Select preferred pharmacy
- Real-time order tracking

---

## 🏥 How the Broadcast Works

### Hospital-Based Broadcasting (Demo Mode)

When a **demo patient** uploads a prescription:
1. ✓ Prescription extracted
2. ✓ **All Apollo Hospital pharmacies** receive alert (not distance-limited)
3. ✓ Each pharmacy gets the request in real-time
4. ✓ Multiple pharmacies can respond

This allows testing with **multiple pharmacies simultaneously**.

### Real Mode vs Demo Mode

| Aspect | Demo | Production |
|--------|------|-----------|
| **Broadcast Scope** | All hospital pharmacies | 10 km radius + hospital |
| **Pharmacy Data** | Pre-seeded test data | Real pharmacy database |
| **Alerts** | Instant, no delays | Real-time with validation |
| **Inventory** | Demo stock levels | Real-time from POS systems |
| **Patient Locations** | Fixed (Mumbai) | User's actual location |

---

## 🔧 Technical Details

### What Happens When You Upload

```mermaid
graph LR
  A["🖼️ Upload Image"] --> B["📄 OCR Extraction"]
  B --> C["🤖 Gemini AI Analysis"]
  C --> D["📍 Detect Emergency"]
  D --> E["🏥 Broadcast to Pharmacies"]
  E --> F["💾 Save to Firestore"]
  F --> G["📱 Alert Pharmacists (Real-time)"]
```

### Database Structure

```
Firestore
├── pharmacies/{pharmacyId}
│   ├── name, address, location
│   └── incoming_requests/{requestId}
│       ├── patientName, medicines
│       ├── status: "pending" → "accepted"
│       └── createdAt
├── patients/{userId}
│   ├── profile
│   └── medicine_requests/{requestId}
│       ├── medicines, status
│       └── responses from pharmacies
```

---

## ✨ Features Tested in Demo

- ✅ Prescription upload with image/PDF
- ✅ OCR text extraction
- ✅ Gemini AI medication parsing
- ✅ Emergency detection (critical medicines)
- ✅ Real-time broadcast to nearby pharmacies
- ✅ Pharmacy alert notifications
- ✅ Accept/reject responses
- ✅ Multi-pharmacy bidding
- ✅ Real-time Firestore listeners

---

## 🛠️ Environment Setup

Demo mode requires:
1. ✓ Firebase project configured (keys in `.env`)
2. ✓ Google Cloud Gemini API enabled
3. ✓ OCR.Space API key (optional, uses demo extraction if missing)

See `.env.example` for all keys needed.

### First Time Setup

When a demo user logs in:
1. Demo pharmacies are **automatically seeded** into Firestore
2. Inventory populated with test medicines
3. Ready for prescription alerts

---

## 📊 Testing Multiple Pharmacies

To see the full multi-pharmacy flow:

1. **Browser 1:** Log in as `pharmacy@mediroute.ai`
2. **Browser 2:** Log in as `pharmacy2@mediroute.ai`
3. **Browser 3:** Log in as `demo@mediroute.ai`
4. **In Browser 3:** Upload a prescription
5. **Browsers 1 & 2:** See the alert instantly
6. **Both pharmacies** can respond with different prices/ETAs

This tests the **real-time collaboration** between multiple pharmacy partners.

---

## 🚨 Emergency Detection

The system detects critical medications and flags as high priority:

**Critical Medicines:** insulin, salbutamol, atenolol, warfarin, nitroglycerin, asthalin, etc.

When detected:
- 🚨 Alert marked as **EMERGENCY**
- ⚡ Sorts to top of pharmacy queue
- 🔴 Red alert status in UI
- ⏱️ Expected faster response time

---

## 📱 Mobile Testing

The pharmacy portal is responsive:
- Desktop: Full sidebar + requests + activity panel
- Mobile: Bottom navigation + full-screen requests

Test on multiple devices to verify real-time sync works across screen sizes.

---

## 🔍 Debugging Tips

### Check Firebase Writes
```js
// In browser console
firebase.firestore().collection('pharmacies').get()
  .then(snap => snap.docs.forEach(d => console.log(d.data())))
```

### Verify Real-time Listeners
- Open DevTools → Network tab
- Should see Firestore connections (ws:// or https)
- New requests should trigger updates without page refresh

### Test Errors
- Disable internet → App should show error gracefully
- Try uploading without logging in → Should prompt login
- Reject then accept same request → Should show status change

---

## 📝 Demo Script (For Presentations)

**Duration: 2-3 minutes**

1. "Let me show you the patient experience..." (upload prescription)
2. "While we wait, let me show what pharmacies see..." (switch to pharmacy account)
3. "The alert arrived instantly!" (show incoming request)
4. "Multiple pharmacies can bid..." (show competition)
5. "Pharmacist responds with availability and price..." (accept)
6. "Patient sees the offer in real-time..." (switch back to patient)
7. "This is how we connect patients and pharmacies instantly"

---

## 🐛 Known Limitations (Demo)

- Images are not actually processed (demo extraction)
- Locations are fixed to Mumbai
- No SMS/push notifications in demo
- No payment processing
- No actual delivery tracking
- Inventory is static (doesn't update)

**In production**, these would use real APIs and integrations.

---

## 🎯 Next Steps (Production)

1. **Real Patient Onboarding** — Replace demo auth with proper sign-up
2. **Hospital Integration** — Connect to hospital systems for patient verification
3. **Pharmacy Network** — Integrate with actual pharmacy chains
4. **Payment Gateway** — Razorpay/PayU for orders
5. **Delivery Tracking** — Real-time GPS tracking
6. **SMS/Push Alerts** — Twilio/FCM notifications
7. **Analytics Dashboard** — Pharmacy performance metrics

---

## ❓ FAQ

**Q: Why is everything so fast?**  
A: Demo data is seeded locally. Real system uses Firestore with latency.

**Q: Can I test with real Firebase?**  
A: Yes! Add your Firebase keys to `.env`. The same demo accounts work with real Firestore.

**Q: How do I reset demo data?**  
A: Delete pharmacies collection in Firestore Console. It will re-seed on next login.

**Q: What if OCR fails?**  
A: Falls back to demo extraction. Set `VITE_OCR_SPACE_API_KEY` in `.env` to use real OCR.

---

## 📞 Support

For issues or questions, check:
- [Firebase Console](https://console.firebase.google.com)
- [Gemini API Docs](https://ai.google.dev/)
- [OCR.Space Documentation](https://ocr.space/ocrapi)

---

**Built with ❤️ for MediRoute**
