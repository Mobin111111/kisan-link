# MESSAGING_IN_KISANLINK.md — Messaging Architecture & Thinking

## Objective
Implement basic messaging for farmers and buyers linked to a specific transaction.

## Thinking Process (Why this design?)
- **Constraint:** No real-time Socket.IO to save backend resources (MVP simplicity).
- **Linkage:** Messages need to be "context-aware". It makes no sense to have a global chat. Messages must be tied to a specific `Transaction` so users know exactly which deal they are discussing.
- **Data Model:** 
    - `Message` table -> `transaction_id` (ForeignKey) links it to a deal.
    - `sender_id` (ForeignKey) links to `User` table to identify who sent it.
    - `content` (Text) for the actual message.
    - `created_at` (Timestamp) for sorting messages chronologically.

## Status
- Messaging Backend: **Complete & Ready for API Testing**.
- Messaging Frontend: **Pending**.

## How to Test
- Use Postman/API Tool.
- Step 1: Login to get token.
- Step 2: GET `/api/transactions` to find a transaction.
- Step 3: POST `/api/messages` to send.
- Step 4: GET `/api/messages/<transactionId>` to verify.
