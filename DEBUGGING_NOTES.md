# DEBUGGING_NOTES.md — Troubleshooting & Learning Log

## Issue: Blank page after Login/Signup
**Problem:** User login/signup success hone ke baad token mil raha tha, URL `/farmer` ya `/buyer` par shift ho raha tha, lekin screen blank thi.

### Debugging Steps (Trial & Error):
1. **Payload Inspection:**
   - Backend auth logic (`auth.routes.ts` & `auth.service.ts`) check kiya. Tests pass ho rahe the, toh backend logic sahi tha.
   - Frontend API client (`api.ts`) check kiya. Payload construction sahi tha.

2. **Auth Context Check:**
   - Browser `Inspect -> Application -> LocalStorage` mein token check kiya — token save ho raha tha.
   - `AuthContext.tsx` mein `useEffect` debug kiya — session hydrate ho raha tha par `RequireAuth` component redirect kar raha tha.

3. **Routing/Redirection Issues:**
   - `App.tsx` mein `RequireAuth` component mein `console.log` add karke `user` aur `isLoading` state check ki.
   - **Found:** React Router v6 mein nested routes (`FarmerRoutes`, `BuyerRoutes`) ke path structure mein galti thi.
   - **Root Cause:** Parent route (`/farmer/*`) ke andar child routes mein `path="/farmer/..."` use ho raha tha (absolute), jisse React Router nested path ko dhoond nahi pa raha tha.
   - **Fix:** Child routes ko relative path (`path="/"`, `path="/crops"`) par change kiya.

4. **Component Rendering Issue:**
   - Blank page fix karne ke liye `FarmerDashboard` mein render trace log add karke dekha. 
   - Routing fix hote hi dashboard render hone laga.

---

## Additional Lessons
- **Database Cleanup:** Demo data hatane ke liye `prisma` scripts ka use kaise karte hain (`deleteMany`).
- **TypeScript `process` error:** `tsconfig.json` mein `"types": ["node"]` add karke Node.js environment variables ko manage karna.
- **Git/File Management:** Project mein file automatically banane aur edit karne ke liye AI tools (`write`, `edit`) ka workflow.
