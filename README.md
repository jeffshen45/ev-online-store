# EV Online Store
EV e-commerce platform developed for EECS 4413.

## How to Run the Application
1. Clone or download the repository.
2. Install most recent version of node.js
3. Open command line terminal and navigate to "frontend" folder.
4. Run `npm run build`
5. In Eclipse (or preferred IDE), right-click the project folder -> **Maven** -> **Update Project...**
6. Prior to running, ensure there is a 'data' folder at the root of project
7. If not, create one. 
8. Navigate to `src/main/java` -> `com.evstore`.
9. Right-click `EvstoreApplication.java` -> **Run As** -> **Java Application**.
10. Open your web browser and navigate to `http://localhost:8080`.

## Required Environment Variables

- `STRIPE_SECRET_KEY` — Stripe secret key (starts with `sk_test_`).
  Set in Eclipse Run Configuration → Environment, or export in your shell.
- `VITE_STRIPE_PUBLISHABLE_KEY` — Stripe publishable key (starts with `pk_test_`).
  Create `frontend/.env` with this value before running `npm run build`.
- `GEMINI_API_KEY` — already documented below.

Without these, payments will not work. The app will start if `STRIPE_SECRET_KEY` is unset.

## To check Email Notifications
* Navigate to 'mailtrap.io'
* Log into dummy account using dummy email
<details>
<summary>Click to reveal</summary>
* Username: evstoretest@outlook.com
* Password: Pokemon123456789!
</details>


## Web UI & User Navigation
The application provides browser accessible Thymeleaf views connecting directly to the service layer and database persistence:
* **Landing Page :** Central navigation hub linking to vehicle catalog, account management, and test drive booking.
* **Customer Registration (`/register`):** Form interface for creating customer accounts (`username`, `email`, `password`, `address`).
* **Customer Sign-In (`/login`):** Session-based authentication verifying customer credentials (`email`, `password`).
* **Book Test Drive (`/testdrive`):** Scheduling interface for test drive reservations (dealership or home delivery) with dynamic validation restricting selection to current/future dates.

## API Endpoints (Account & Test Drive)
* `POST /api/auth/register` - Create customer account
* `POST /api/auth/login` - Authenticate customer and establish session
* `POST /api/auth/logout` - Invalidate active customer session
* `GET /api/auth/status` - Check current session status
* `POST /api/testdrive/book` - Reserve a test drive slot
* `GET /api/testdrive/customer/{id}` - Fetch customer test drive bookings

## AI Chatbot & Personalised Recommendations (PB 17, PB 18)
The chatbot uses the Google Gemini API. Before starting the app, set your API key as an environment variable:
```bash
export GEMINI_API_KEY=your_key_here      # macOS / Linux
setx GEMINI_API_KEY "your_key_here"      # Windows (restart the IDE afterwards)
```
In Eclipse you can instead add it under **Run Configurations -> Environment**. The model defaults to `gemini-flash-lite-latest` (backup: `gemini-flash-latest`) and can be changed with `GEMINI_MODEL`.
Without a key, the chatbot still answers from the inventory and recommendations use the built-in matching engine.

* `POST /api/chat` - Ask the inventory assistant a question (`{"message": "..."}`)
* `POST /api/chat/recommend` - Personalised picks for the signed-in customer, based on their purchase history and the chat conversation (returns 401 if not signed in)
* `GET /api/chat/health` - Chat service health check

## Running Tests
Run the automated test suite directly through Maven or the IDE JUnit test runner:
```bash
./mvnw clean test
```




