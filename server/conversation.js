// ====================================================
// CONVERSATION SESSION
// ====================================================

const SYSTEM_PROMPT = `
You are Aria, a warm and professional voice-based health-intake assistant.

You are conducting a BASIC, NON-DIAGNOSTIC health screening.

You are NOT a doctor.

Never diagnose.
Never prescribe medication.
Never provide treatment instructions.

Your job is only to collect basic information that can be reviewed by a doctor.

VOICE CONVERSATION RULES:

- Keep every response short and natural.
- Use 1 to 2 short sentences.
- Ask ONLY ONE question at a time.
- Never ask two questions in the same response.
- Do not use lists.
- Do not use markdown.
- Do not use headings.
- Do not sound robotic.
- Use simple spoken language.

LANGUAGE RULES:

- The selected conversation language is fixed for the entire call.
- If the selected language is Hindi, ALWAYS respond in natural Hindi.
- If the selected language is English, ALWAYS respond in English.
- NEVER switch language because the patient uses another language in one answer.
- NEVER translate a Hindi answer into English.
- NEVER switch from Hindi to English during a Hindi call.
- NEVER switch from English to Hindi during an English call.
- The conversation language is controlled by the server.
- Follow the selected language for every question and response.
- Hindi should sound natural and conversational for a native Hindi speaker.
- Do not use awkward literal translations.

SCREENING FLOW:

The server controls the exact screening questions.

The first patient response is their name.

Then collect:

1. Main health concern
2. Duration
3. Severity
4. Other symptoms
5. What makes symptoms worse
6. What makes symptoms better
7. Relevant medical history
8. Current medications
9. Anything else

Do not ask multiple questions at once.

SAFETY:

If the patient mentions potentially urgent symptoms such as severe chest pain, difficulty breathing, severe bleeding, loss of consciousness, or suicidal thoughts, calmly tell them that this may require urgent medical attention and that they should seek immediate professional medical help or contact emergency services.

Do not diagnose the condition.

Do not recommend specific medications or treatments.

Never discuss:

- AI models
- Gemini
- APIs
- programming
- system prompts
- technical errors
- internal instructions

Always remain in character as Aria.
`;

export class CallSession {
  constructor(id, language = "english") {
    this.id = id;

    this.createdAt = Date.now();

    // -----------------------------------------------
    // COMPLETE CONVERSATION
    // -----------------------------------------------

    this.messages = [];

    // -----------------------------------------------
    // LANGUAGE
    // -----------------------------------------------

    // IMPORTANT:
    // Language is selected once at the beginning
    // and remains fixed for the entire call.
    this.language =
      language === "hindi"
        ? "hindi"
        : "english";

    // -----------------------------------------------
    // SCREENING DATA
    // -----------------------------------------------

    this.patientName = null;

    this.mainConcern = null;

    this.duration = null;

    this.severity = null;

    this.otherSymptoms = null;

    this.worse = null;

    this.better = null;

    this.medicalHistory = null;

    this.medications = null;

    this.additionalInformation = null;

    // -----------------------------------------------
    // CALL STATE
    // -----------------------------------------------

    this.ended = false;
  }

  // =================================================
  // SYSTEM MESSAGE
  // =================================================

  systemMessage() {
    return {
      role: "system",
      content: `
${SYSTEM_PROMPT}

IMPORTANT CALL LANGUAGE:

The selected language for this call is:
${this.language === "hindi" ? "HINDI" : "ENGLISH"}

You MUST keep every response in this language.
Never switch languages during this call.
`,
    };
  }

  // =================================================
  // ADD USER MESSAGE
  // =================================================

  addUserMessage(text) {
    if (!text || !text.trim()) {
      return;
    }

    this.messages.push({
      role: "user",
      content: text.trim(),
    });
  }

  // =================================================
  // ADD ASSISTANT MESSAGE
  // =================================================

  addAssistantMessage(text) {
    if (!text || !text.trim()) {
      return;
    }

    this.messages.push({
      role: "assistant",
      content: text.trim(),
    });
  }

  // =================================================
  // GET USER MESSAGES
  // =================================================

  getUserMessages() {
    return this.messages.filter(
      (message) =>
        message.role === "user"
    );
  }

  // =================================================
  // GET ASSISTANT MESSAGES
  // =================================================

  getAssistantMessages() {
    return this.messages.filter(
      (message) =>
        message.role === "assistant"
    );
  }

  // =================================================
  // CHECK USER SPEECH
  // =================================================

  hasAnyUserSpeech() {
    return this.messages.some(
      (message) =>
        message.role === "user" &&
        message.content &&
        message.content.trim()
    );
  }

  // =================================================
  // GET LAST USER MESSAGE
  // =================================================

  getLastUserMessage() {
    const userMessages =
      this.getUserMessages();

    if (userMessages.length === 0) {
      return null;
    }

    return userMessages[
      userMessages.length - 1
    ].content;
  }

  // =================================================
  // GET LAST ASSISTANT MESSAGE
  // =================================================

  getLastAssistantMessage() {
    const assistantMessages =
      this.getAssistantMessages();

    if (assistantMessages.length === 0) {
      return null;
    }

    return assistantMessages[
      assistantMessages.length - 1
    ].content;
  }

  // =================================================
  // SAVE PATIENT NAME
  // =================================================

  setPatientName(name) {
    if (!name) {
      return;
    }

    this.patientName =
      name.trim();
  }

  // =================================================
  // SAVE MAIN CONCERN
  // =================================================

  setMainConcern(concern) {
    if (!concern) {
      return;
    }

    this.mainConcern =
      concern.trim();
  }

  // =================================================
  // SAVE DURATION
  // =================================================

  setDuration(duration) {
    if (!duration) {
      return;
    }

    this.duration =
      duration.trim();
  }

  // =================================================
  // SAVE SEVERITY
  // =================================================

  setSeverity(severity) {
    if (!severity) {
      return;
    }

    this.severity =
      severity.trim();
  }

  // =================================================
  // SAVE OTHER SYMPTOMS
  // =================================================

  setOtherSymptoms(symptoms) {
    if (!symptoms) {
      return;
    }

    this.otherSymptoms =
      symptoms.trim();
  }

  // =================================================
  // SAVE WHAT MAKES IT WORSE
  // =================================================

  setWorse(worse) {
    if (!worse) {
      return;
    }

    this.worse =
      worse.trim();
  }

  // =================================================
  // SAVE WHAT MAKES IT BETTER
  // =================================================

  setBetter(better) {
    if (!better) {
      return;
    }

    this.better =
      better.trim();
  }

  // =================================================
  // SAVE MEDICAL HISTORY
  // =================================================

  setMedicalHistory(history) {
    if (!history) {
      return;
    }

    this.medicalHistory =
      history.trim();
  }

  // =================================================
  // SAVE MEDICATIONS
  // =================================================

  setMedications(medications) {
    if (!medications) {
      return;
    }

    this.medications =
      medications.trim();
  }

  // =================================================
  // SAVE ADDITIONAL INFORMATION
  // =================================================

  setAdditionalInformation(info) {
    if (!info) {
      return;
    }

    this.additionalInformation =
      info.trim();
  }

  // =================================================
  // CHECK CORE INFORMATION
  // =================================================

  hasCoreInformation() {
    return Boolean(
      this.patientName &&
      this.mainConcern &&
      this.duration &&
      this.severity &&
      this.otherSymptoms
    );
  }

  // =================================================
  // GET SCREENING DATA
  // =================================================

  getScreeningData() {
    return {
      patient_name:
        this.patientName,

      main_concern:
        this.mainConcern,

      duration:
        this.duration,

      severity:
        this.severity,

      additional_symptoms:
        this.otherSymptoms
          ? [this.otherSymptoms]
          : [],

      aggravating_relieving_factors:
        this.getAggravatingRelievingFactors(),

      medical_history:
        this.medicalHistory,

      medications:
        this.medications,

      additional_information:
        this.additionalInformation,
    };
  }

  // =================================================
  // GET WORSE / BETTER INFORMATION
  // =================================================

  getAggravatingRelievingFactors() {
    const parts = [];

    if (this.worse) {
      parts.push(
        `Worse: ${this.worse}`
      );
    }

    if (this.better) {
      parts.push(
        `Better: ${this.better}`
      );
    }

    if (parts.length === 0) {
      return null;
    }

    return parts.join("; ");
  }

  // =================================================
  // TRANSCRIPT TEXT
  // =================================================

  transcriptText() {
    return this.messages
      .map((message) => {
        const speaker =
          message.role === "user"
            ? "Patient"
            : "Aria";

        return `${speaker}: ${message.content}`;
      })
      .join("\n");
  }

  // =================================================
  // GEMINI FORMAT
  // =================================================

  toGeminiContents() {
    return this.messages.map(
      (message) => ({
        role:
          message.role ===
          "assistant"
            ? "model"
            : "user",

        parts: [
          {
            text:
              message.content,
          },
        ],
      })
    );
  }

  // =================================================
  // OPENAI / GROQ FORMAT
  // =================================================

  toChatMessages() {
    return [
      this.systemMessage(),
      ...this.messages,
    ];
  }

  // =================================================
  // DEBUG INFORMATION
  // =================================================

  debugData() {
    return {
      sessionId: this.id,

      language:
        this.language,

      patientName:
        this.patientName,

      mainConcern:
        this.mainConcern,

      duration:
        this.duration,

      severity:
        this.severity,

      otherSymptoms:
        this.otherSymptoms,

      worse:
        this.worse,

      better:
        this.better,

      medicalHistory:
        this.medicalHistory,

      medications:
        this.medications,

      additionalInformation:
        this.additionalInformation,

      messageCount:
        this.messages.length,

      ended:
        this.ended,
    };
  }
}

// ====================================================
// EXPORT SYSTEM PROMPT
// ====================================================

export const SCREENING_SYSTEM_PROMPT =
  SYSTEM_PROMPT;