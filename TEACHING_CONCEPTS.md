# TEACHING_CONCEPTS.md — Learning Log for Kisan Link

## 1. Real-time vs. REST API (Socket.IO vs Polling)
* **Polling (Jo hum MVP mein use karenge):** Imagine karo tum bar-bar apne dost se puch rahe ho "kya message aaya?", "kya message aaya?". Isse server par load badhta hai agar tum har second pucho. Lekin MVP ke liye ye simple aur effective hai kyunki API sirf tab call hoti hai jab user screen open karta hai.
* **Socket.IO / WebSockets (Future Feature):** Ye "Real-time" hota hai. Server aur browser ke beech ek open connection hota hai. Jaise hi message aata hai, server khud browser ko "push" kar deta hai. Ye fast hota hai par iske liye server ko connection maintain karna padta hai jo complex aur expensive hai.

## 2. Pagination (Data ko tukdo mein load karna)
* Agar database mein 10,000 messages hain, toh hum 10,000 ek baar mein load nahi karenge. Browser hang ho jayega.
* Hum "Pagination" use karte hain (e.g., `LIMIT 20` and `OFFSET 0`). Iska matlab hum server ko bolte hain "sirf pehle 20 message do". Jab user scroll karke niche jayega, tab hum agle 20 load karenge.

## 3. Archiving (Purane data ko side mein rakhna)
* Main database (jaise Transaction ya Message table) mein sirf "Active" ya "Recent" data rakhna chahiye taaki queries fast rahein. 
* Jab data bahut purana (e.g., 1 साल) ho jaye, toh hum use ek dusri table (Archive) mein move kar dete hain. Isse main table ka size chhota rehta hai aur search fast hoti hai.

## 4. API Testing & HTTP Protocols
* **API Testing vs. UI Testing:** API testing backend logic check karti hai (data save ho raha hai ya nahi), jabki UI testing user experience check karti hai. Humne pehle backend logic verify ki hai.
* **Authorization Header:** API requests secure karne ke liye hum `Authorization: Bearer <token>` header ka use karte hain. Ye server ko batata hai ki request kis user ki taraf se aayi hai.
* **HTTP Methods:** `POST` data create karne ke liye hota hai (message bhejna), aur `GET` data fetch karne ke liye (messages dekhna).

## 6. Session Management (Persistence)
* **localStorage:** Ye browser mein permanent data save karta hai. Browser band karne ke baad bhi data wahan rahta hai. Isse "Remember Me" features bante hain.
* **sessionStorage:** Ye tab-based storage hai. Jaise hi tum browser ka tab ya window band karte ho, ye automatic clear ho jata hai. Isse security badhti hai kyunki shared computer par session open nahi rehta.

