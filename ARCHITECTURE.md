# Architecture — Lifeline VET

A lightweight, Spark-plan-compatible static web application built for fast performance on low-end phones in Tripura, India.

```mermaid
flowchart LR
  U["Browser / PWA (index.html & admin.html)"]
  SW["Service Worker (Offline Cache)"]
  LS["localStorage (Demo Mode)"]
  AC["Firebase App Check (reCAPTCHA v3)"]
  AUTH["Firebase Auth (Email / Password)"]
  FS["Cloud Firestore (asia-south1)"]
  AI["Firebase AI Logic (Gemini Developer API)"]

  U <--> SW
  U <-->|Offline / Demo| LS
  U --> AC
  AC --> AUTH
  AC --> FS
  AC --> AI
  AUTH -->|UID & Auth Token| FS
  FS -.->|onSnapshot live updates| U
```

## What Is Protected and How

| Layer / Resource | Threat Mitigated | Protection Mechanism |
|---|---|---|
| **User Profiles (`/users/{uid}`)** | Self-promotion to doctor, shop, verified, or admin | Firestore rules lock `role` & `verified` on self-update; new accounts forced to `verified: false` and role ∈ `{client, doctor, shop}` |
| **Animal Records (`/animals/{id}`)** | Cross-user data access | Strict owner-only read/write (`ownerUid == request.auth.uid`), input type & length validation |
| **Public Listings (`/vets`, `/shops`)** | Unverified spam doctors or fake shops | Writable only by matching verified UID (`isVerifiedVet()` / `isVerifiedShop()`) |
| **Appointments (`/appts/{id}`)** | Unauthorized edits or spoofing | Client must target an existing `/vets/{uid}`; doctor can modify only `status`, `visit`, `shopUid`, `updatedAt` |
| **Orders (`/orders/{id}`)** | Tampered prescriptions or shop field edits | Client orders must match `appt.visit.rx` verbatim; shop updates only `status`, `reply`, `updatedAt` |
| **Notices (`/notices/{id}`)** | Unauthorized announcements | Read-only for regular users; admin-only writes logged to append-only `/auditLogs` |
| **Chatbot (Ask Lifeline)** | Exposed API keys, abuse, diagnosis liability | Firebase AI Logic (zero raw keys in client), App Check, 20 msg/hr limit, strict system rules, EN/BN offline FAQ fallback |
| **Frontend Rendering** | Cross-site scripting (XSS) | Strict HTML escaping (`esc()`), control-char stripping on medicine names, relative paths only |
| **Privacy & Control** | Unwanted tracking or trapped data | Zero third-party trackers; optional anonymous counters only; location read only on button tap; self-service account deletion |
