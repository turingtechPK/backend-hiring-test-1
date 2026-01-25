# Twilio IVR Implementation Details

This project implements an Interactive Voice Response (IVR) system using Twilio, Node.js, Express, and PostgreSQL.

## Deployment
The application is deployed and accessible at:
 **[twilio-ivr-production.up.railway.app](https://twilio-ivr-production.up.railway.app)**
To test dial the number: +1 930-205-7198

## Architecture Overview

The system handles incoming voice calls via Twilio Webhooks. It provides a menu to the caller, allowing them to either forward the call to an agent or leave a voicemail. Call details and statuses are tracked in a PostgreSQL database.

### Tech Stack
-   **Language**: TypeScript
-   **Server**: Node.js with Express
-   **Database**: PostgreSQL (via Sequelize ORM)
-   **Telephony**: Twilio API (VoiceResponse TwiML)



## Workflow

1.  **Incoming Call (`/webhooks/voice`)**
    -   When a call is received, Twilio hits this endpoint.
    -   The system answers and gathers user input (1 digit).
    -   It plays a welcome message: "Welcome! Press 1 to speak with an agent, or press 2 to leave a voicemail."
    -   If no input is received, it redirects back to the main menu.
    -   The call is logged in the database (`Call` model) with status `initiated`.

2.  **User Input Handling (`/webhooks/gather`)**
    -   **If User Presses 1 (Speak with Agent):**
        -   The system says "Connecting you to an agent."
        -   It dials the `TWILIO_FORWARD_NUMBER`.
        -   The action taken (`forward`) is updated in the database.
    -   **If User Presses 2 (Leave Voicemail):**
        -   The system says "Please leave a message after the beep."
        -   It records the audio (max 20 seconds).
        -   The action taken (`voicemail`) is updated in the database.
    -   **Invalid Input:**
        -   The system says "Sorry, I don't understand that choice." and redirects back to the main menu.

3.  **Voicemail Recording (`/webhooks/voicemail`)**
    -   After recording is finished, Twilio hits this endpoint with the `RecordingUrl`.
    -   The `recordingUrl` is saved to the database.
    -   Call status is updated to `completed`.
    -   The call is hung up.

4.  **Call Status Updates (`/webhooks/status`)**
    -   Twilio sends updates here when call status changes (e.g., completed, busy, no-answer).
    -    The database is updated with the final `status` and `duration`.

## Database Schema

The `Call` model stores:
-   `sid`: Twilio Call SID (Primary Key)
-   `from`: Caller's number
-   `to`: Called number
-   `direction`: Call direction (inbound/outbound)
-   `status`: Current status of the call
-   `duration`: Duration of the call in seconds
-   `actionTaken`: 'forward' or 'voicemail'
-   `recordingUrl`: URL of the voicemail recording

## Security

-   **Twilio Request Validation**: Middleware checks the `X-Twilio-Signature` header to ensure requests are legitimately from Twilio. This uses the `TWILIO_AUTH_TOKEN`.

## Configuration

Environment variables are managed in `.env`. See `.env.example` for a template.

### Key Variables
-   `TWILIO_AUTH_TOKEN`: Used to validate incoming webhook signatures.
-   `TWILIO_FORWARD_NUMBER`: The phone number where calls are forwarded when option 1 is selected.
-   `POSTGRES_*`: Database connection details.
