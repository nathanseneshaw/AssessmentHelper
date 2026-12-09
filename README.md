# AssessmentHelper

AssessmentHelper is a faculty evaluation management system developed for the UT Dallas Department of Computer Science. It simplifies the process of scheduling faculty evaluations, matching observers with observees, collecting observation feedback, and tracking evaluation progress.

## Tech Stack

- **Frontend:** React, TypeScript, Bun
- **Backend:** Java 25, Spring Boot
- **Database:** H2 (in-memory)
- **API Documentation:** Swagger UI

## Prerequisites

Before running the application, install:

- [Bun](https://bun.sh/) (version 1.4.0 or newer)
- [JDK 25](https://adoptium.net/)

## Installation and Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/nathanseneshaw/AssessmentHelper.git
   cd AssessmentHelper
   ```

2. Install frontend dependencies:

   ```bash
   cd frontend
   bun install
   ```

3. Build the backend:

   ```bash
   cd ../backend
   ./gradlew build
   ```

   On Windows, use `.\gradlew.bat build`.

## Running the Application

Start the frontend and backend in separate terminals.

**Frontend:**

```bash
cd frontend
bun run dev
```

The frontend runs at http://localhost:3000.

**Backend:**

```bash
cd backend
./gradlew bootRun
```

On Windows, use `.\gradlew.bat bootRun`.

The backend runs at http://localhost:8080.

Additional development tools:

- **API Documentation:** http://localhost:8080/swagger-ui.html
- **H2 Database Console:** http://localhost:8080/h2-console

## Main Features

**Faculty Members**
- Sign up for evaluations by selecting a course and section.
- View eligible observers and send observation requests.
- Complete and review observation forms.
- Submit feedback surveys and view previous submissions.

**Assessment Committee Members**
- Monitor faculty evaluations and deadlines.
- View faculty due or overdue for evaluation.
- Manage evaluation cycle deadlines.
- Review completed observations and evaluation records.
- Track evaluation and observation progress.

**System Functionality**
- Faculty evaluation scheduling based on academic rank.
- Observer eligibility matching using teaching history and availability.
- Observation confirmation and sign-off workflows.
- Record locking and audit logging.

## Demo Accounts

Sample professors sign in with their email and `Faculty123!`. The committee member, Kaia Clearbrook (`kaia.clearbrook@example.edu`), uses `Committee123!`.

## Keeping Data Between Restarts

The backend uses an in-memory database by default, so every restart goes back to the sample data. To keep data, point it at a database file:

```bash
SPRING_DATASOURCE_URL='jdbc:h2:file:./data/assessmenthelper;LOCK_TIMEOUT=30000' ./gradlew bootRun
```

The first start creates `backend/data/assessmenthelper.mv.db` and loads the sample data, and later starts reuse it. Saved databases are not migrated, so delete that file after pulling changes to `schema.sql`.

## Demo Mode

Demo mode is off by default and has a setting on each side. Start the backend with `APP_DEMO_ENABLED=true ./gradlew bootRun` and the frontend with `BUN_PUBLIC_DEMO_MODE=true bun run dev`.

With both on, a Demo button in the bottom-right corner of every page, including the login page, signs you in as or switches you to any account without a password. Once you're signed in, it also adds professors and course sections, moves open evaluations forward a step at a time or completes them, changes the app's date, and draws labeled boxes on the page. Its Reset button puts back the starting data and today's date. Alt+Shift+D hides or shows it. Keep the backend setting off anywhere real people sign in, because it lets anyone act as any account.

Switching accounts applies only to the tab using the Demo button. Signing out of a password session leaves demo tabs signed in. Demo sessions expire after 30 minutes of inactivity.

## Development Notes

- The application currently uses an in-memory H2 database. Data resets whenever the backend restarts.
- Email notifications are simulated by default. To send real email, set
  `APP_EMAIL_ENABLED=true` and configure `SMTP_HOST`, `SMTP_PORT`,
  `SMTP_USERNAME`, `SMTP_PASSWORD`, and `SMTP_FROM` in the backend environment.
  TLS settings use `SMTP_STARTTLS` and `SMTP_SSL`. Keep credentials out of source
  control. For development, `APP_EMAIL_TEST_MODE=true` with
  `APP_EMAIL_TEST_RECIPIENT` routes real test messages to one inbox.
- The backend must be running for authentication and API functionality.
- API endpoints can be explored using Swagger UI.
