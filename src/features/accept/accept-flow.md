Accept Invite — Email + Code + Set Password

Steps
- The invite email includes an Accept button and a 6‑digit code.
- If the user clicks the link but isn’t signed in, they can switch to the code flow at `/join`.
- Flow:
  1) Verify: POST `/api/invites/verify` with `{ email, code }` (or `{ email, token }`). Returns `{ nonce, homeId, role }`.
  2) Complete: POST `/api/invites/complete` with `{ email, password, confirm?, nonce }` to set password and receive `{ accessToken, refreshToken }`.

Frontend UX
- `/join` shows:
  - Step 1: email + code inputs, Verify button.
  - Step 2 (after verify): password + confirm inputs, Complete button.
  - Shows success toast and redirects to dashboard.

Backend
- Endpoints added:
  - POST `/invites/verify` (anonymous): validates email+code (or token) and returns a short‑lived `nonce`.
  - POST `/invites/complete` (anonymous): consumes `nonce` and sets password, marks invite accepted, issues tokens.
