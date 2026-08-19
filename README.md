# HealthScreenAI - AI Health Screening Voice Call

HealthScreenAI is a voice-based preliminary health screening web application. It
allows a user to have a turn-based voice conversation with an AI health screening
assistant, displays the conversation as a live transcript, and generates a structured
screening report when the call ends.

The project also includes a Health Information page containing general educational
information about common diseases, prevention, and medicine categories.

**Important:** HealthScreenAI is for preliminary/informational screening only. It is
not a medical diagnosis, prescription, or replacement for professional medical advice.

## Features

- AI-powered voice health screening
- Push-to-talk conversation flow - hold the microphone button to speak and release to send
- Speech-to-text transcription
- AI-generated conversational follow-up questions
- Live conversation transcript
- English and Hindi conversation support
- AI-generated structured health screening report
- Start Call and End Call controls
- Health Information page
  - Diseases and symptoms information
  - Prevention information
  - General medicine-category information
- Responsive desktop and mobile UI
- React Router navigation
- WebSocket-based real-time communication between frontend and backend

## Technology Stack

**Frontend**
- React 18
- Vite
- React Router DOM
- JavaScript
- Plain CSS

**Backend**
- Node.js
- Express.js
- WebSocket (`ws`)

**AI Services**

The application uses:
- **Groq API** for speech-to-text and/or AI processing used by the backend
- **Google Gemini API** for AI conversation/report generation where configured

The exact models used are configured in the backend source code/environment and can
be changed without changing the frontend architecture.

**Browser APIs**
- `MediaRecorder`
- `getUserMedia`
- Web Speech API (`speechSynthesis`) for browser-side voice output

## Project Structure

```
HealthScreenAI/
│
├── README.md
│
├── server/
│   ├── server.js
│   ├── conversation.js
│   ├── report.js
│   ├── package.json
│   └── .env
│
└── client/
    ├── package.json
    ├── .env
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── App.css
        ├── theme.css
        ├── HealthInfo.jsx
        ├── HealthInfo.css
        │
        └── components/
            ├── Navbar.jsx
            └── Footer.jsx
```

## Application Architecture

```
                    Browser
                       |
              React + Vite Frontend
                       |
                 WebSocket
                       |
                       v
              Node.js Backend
                       |
             +---------+---------+
             |                   |
             v                   v
        Speech-to-Text       AI Model
             |                   |
             +---------+---------+
                       |
                       v
               AI Response
                       |
                       v
              Live Transcript
                       |
                       v
               Final Report
```

## Voice Screening Flow

1. User opens the Screening Call page.
2. User selects the preferred language.
3. User starts the call.
4. The AI screening assistant begins the conversation.
5. The user holds the microphone button and speaks.
6. The audio is recorded in the browser.
7. When the user releases the microphone button, the audio is sent to the backend
   through WebSocket.
8. The backend sends the audio to the configured speech-to-text service.
9. The transcribed text is added to the conversation history.
10. The AI generates the next response based on the previous conversation.
11. The response is sent back to the browser.
12. The response is displayed in the transcript and spoken using browser speech
    synthesis.
13. The process continues until the user ends the call.
14. The backend generates a structured health screening report from the collected
    conversation.

## Why Push-to-Talk?

The application uses push-to-talk interaction instead of full-duplex streaming. The
user holds the microphone button while speaking and releases it when finished.

This approach provides:
- Simple and reliable turn-taking
- Clear separation between user and AI turns
- Easier browser microphone handling
- Persistent WebSocket communication
- A practical implementation for a time-limited assessment

A future version could use streaming STT, voice activity detection, interruption
handling, and full-duplex audio.

## Setup Instructions

### Requirements

Before running the project, install:
- Node.js 18 or later
- npm
- A modern web browser
- A working microphone
- A Groq API key
- A Google Gemini API key

Chrome or Edge is recommended because browser speech synthesis and microphone
support can vary between browsers.

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd HealthScreenAI
```

Replace `YOUR_GITHUB_REPOSITORY_URL` with the public GitHub repository URL after
uploading the project.

### 2. Backend Setup

Open a terminal:

```bash
cd server
npm install
```

Create a file named `server/.env` and add your environment variables:

```
GROQ_API_KEY=YOUR_GROQ_API_KEY
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
PORT=8080
```

**Environment Variables**

| Variable | Required | Description |
|---|---|---|
| `GROQ_API_KEY` | Yes | API key used for Groq services configured by the backend |
| `GEMINI_API_KEY` | Yes | API key used for Google Gemini services configured by the backend |
| `PORT` | No | Backend port. Defaults to `8080` |

Never commit the `.env` file or API keys to GitHub.

Start the backend:

```bash
npm start
```

The backend should run at `http://localhost:8080`.
The WebSocket endpoint is `ws://localhost:8080/ws/call`.

### 3. Frontend Setup

Open a second terminal:

```bash
cd client
npm install
```

If your backend is running on the default port, the frontend can use the default
WebSocket URL configured in the application. If your project uses a client
environment file, create `client/.env` and add:

```
VITE_WS_URL=ws://localhost:8080/ws/call
```

Start the frontend:

```bash
npm run dev
```

Vite will display the local development URL, normally `http://localhost:5173`. Open
that URL in your browser.

### 4. Run the Complete Application

You need two terminals.

**Terminal 1 - Backend**
```bash
cd server
npm install
npm start
```

**Terminal 2 - Frontend**
```bash
cd client
npm install
npm run dev
```

Then open the Vite URL shown in the terminal.

## Environment File Example

The repository should contain example environment files rather than real API keys.

**`server/.env.example`**
```
GROQ_API_KEY=your_groq_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here
PORT=8080
```

**`client/.env.example`**
```
VITE_WS_URL=ws://localhost:8080/ws/call
```

## Using the Application

### Screening Call

1. Open the application.
2. Select English or Hindi.
3. Click **Start Call**.
4. Listen to the AI assistant.
5. Hold the microphone button.
6. Speak your response.
7. Release the microphone button.
8. Wait for the AI response.
9. Continue until the required screening information has been collected.
10. Click **End Call**.
11. Review the generated health screening report.

### Live Transcript

The transcript panel displays:
- AI questions/responses
- User responses
- Conversation status
- Conversation history

The transcript is maintained during the active call so the user can follow the
conversation.

### Health Information

The application also contains a separate Health Information page at `/health-info`.
It provides general educational information about:
- Diseases
- Common symptoms
- Prevention
- Medicine categories

The information is educational and should not be treated as medical advice.

## AI Conversation

The backend maintains the conversation state during an active call. Each user
response is added to the conversation history, allowing the AI to consider previous
answers when generating the next question.

The AI is designed to:
- Ask relevant screening questions
- Avoid unnecessarily repeating answered questions
- Ask follow-up questions when information is incomplete
- Keep responses suitable for a voice conversation
- Respond in the selected/user language where supported
- Collect information needed for the final screening report

## Report Generation

When the user ends the call, the backend generates a structured report from the
collected conversation. The report can contain information such as:
- Patient/user name
- Main health concern
- Duration
- Severity
- Additional symptoms
- Relevant flags
- Summary
- Completeness of collected information

If insufficient information was collected, the application handles the situation
without displaying an invalid report.

## Error Handling

The application includes handling for common failures.

- **Empty Speech:** If the speech-to-text service does not detect usable speech, the
  application informs the user and keeps the call active.
- **Short Recording:** Very short audio recordings are rejected before unnecessary
  processing.
- **AI/API Error:** If an AI service fails during a conversation turn, the
  application displays an error message instead of immediately crashing the entire
  interface.
- **WebSocket Disconnect:** The frontend handles WebSocket connection errors and
  closure so that the application does not remain indefinitely in a loading state.

## Important Security Notes

- API keys must never be committed to the public GitHub repository.
- Add the following to `.gitignore`:

```
node_modules/
.env
.env.local
.env.*.local
dist/
```

- If an API key is accidentally committed to GitHub, revoke/rotate that key
  immediately and replace it with a new key.
- For the assessment submission, provide only the `.env.example` files containing
  placeholder values.

## Limitations

This is a preliminary screening assistant and has several intentional limitations:

- It is not a medical diagnostic system.
- It does not replace a doctor or healthcare professional.
- Voice interaction is turn-based rather than full-duplex.
- Browser speech synthesis can vary between devices and browsers.
- Session data is not intended to be permanent storage.
- Authentication and patient account management are not included.
- Medical information on the Health Information page is general educational content.

## Possible Future Improvements

With additional development time, the application could be extended with:

- Streaming speech-to-text
- Voice activity detection
- Full-duplex conversation
- Barge-in/interruption support
- Server-side text-to-speech
- Persistent database storage
- User authentication
- Secure patient/session management
- Automated tests
- More comprehensive medical content from verified medical sources
- Improved multilingual voice support
- Production deployment
- Monitoring and logging

## Assessment Notes

This project was developed as a take-home technical assessment. The implementation
focuses on:

- React frontend development
- Node.js backend development
- WebSocket communication
- Voice input handling
- Speech-to-text integration
- LLM-based conversation
- Conversation state management
- Structured report generation
- Responsive UI
- Error handling
- Clean separation between frontend and backend

## Disclaimer

HealthScreenAI provides preliminary and educational information only. It should not
be used for emergency medical decisions, diagnosis, treatment, or medication
decisions. Users with serious or emergency symptoms should seek appropriate
professional medical care.

## Author

Developed as part of a software engineering take-home assessment.