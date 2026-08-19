import "dotenv/config";

import express from "express";
import cors from "cors";
import http from "http";
import { WebSocketServer } from "ws";
import { randomUUID } from "crypto";
import Groq from "groq-sdk";
import fs from "fs";
import os from "os";
import path from "path";

import { CallSession } from "./conversation.js";
import { generateReportFromSession } from "./report.js";
const PORT =
  process.env.PORT || 8080;

// ====================================================
// API KEY CHECK
// ====================================================

if (!process.env.GROQ_API_KEY) {
  console.warn(
    "[warn] GROQ_API_KEY is not set. Add it to server/.env"
  );
}

// ====================================================
// GROQ CLIENT
// ====================================================

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

// ====================================================
// EXPRESS
// ====================================================

const app = express();

app.use(cors());

app.use(express.json());

app.get(
  "/health",
  (req, res) => {
    res.json({
      ok: true,
      service:
        "health-screening-server",
    });
  }
);

// ====================================================
// HTTP SERVER
// ====================================================

const server =
  http.createServer(app);

// ====================================================
// WEBSOCKET SERVER
// ====================================================

const wss =
  new WebSocketServer({
    server,
    path: "/ws/call",
  });

// ====================================================
// SESSION STORE
// ====================================================

const sessions =
  new Map();

// ====================================================
// SEND MESSAGE
// ====================================================

function send(
  ws,
  type,
  payload = {}
) {
  if (
    ws.readyState !==
    ws.OPEN
  ) {
    return;
  }

  ws.send(
    JSON.stringify({
      type,
      ...payload,
    })
  );
}

// ====================================================
// LANGUAGE VALIDATION
// ====================================================

function normalizeLanguage(
  language
) {
  if (
    language === "hindi"
  ) {
    return "hindi";
  }

  return "english";
}

// ====================================================
// SPEECH TO TEXT - GROQ WHISPER
// ====================================================
// ====================================================
// SPEECH TO TEXT - GROQ WHISPER
// ====================================================

// ====================================================
// SPEECH TO TEXT - GROQ WHISPER
// ====================================================

async function transcribeAudio(
  buffer,
  filenameHint = "audio.webm",
  language = "english"
) {
  if (!process.env.GROQ_API_KEY) {
    throw new Error(
      "GROQ_API_KEY is missing."
    );
  }

  console.log(
    `[STT] Received audio: ${buffer.length} bytes`
  );

  const file = new File(
    [buffer],
    filenameHint,
    {
      type: "audio/webm",
    }
  );

  // --------------------------------------------------
  // FIXED LANGUAGE
  // --------------------------------------------------

  const sttLanguage =
    language === "hindi"
      ? "hi"
      : "en";

  console.log(
    `[STT] Expected language: ${sttLanguage}`
  );

  // --------------------------------------------------
  // LANGUAGE-SPECIFIC PROMPT
  // --------------------------------------------------

  let prompt = "";

  if (language === "hindi") {
    prompt = `
यह एक हिंदी हेल्थ स्क्रीनिंग बातचीत है।
बोली गई हिंदी को देवनागरी में सही और स्वाभाविक तरीके से लिखें।
शब्दों की सही हिंदी वर्तनी रखें।
मरीज़ के शब्दों को बदलें या उनका अर्थ न बदलें।

सामान्य स्वास्थ्य शब्द:
सिर, सर, दर्द, दुख, दुख रहा है, पेट, गला, बुखार,
खांसी, सांस, कमजोरी, चक्कर, उल्टी, मतली,
दस दिन, पांच दिन, एक सप्ताह, दो सप्ताह,
एक, दो, तीन, चार, पांच, छह, सात, आठ, नौ, दस।

उदाहरण:
"मेरा सर दुख रहा है" → "मेरा सर दुख रहा है"
"दस दिन" → "दस दिन"
"पाँच" → "पाँच"
`.trim();
  } else {
    prompt = `
This is an English health screening conversation.
Transcribe the patient's exact spoken words clearly.
Keep names and numbers accurate.
Do not change the meaning of the patient's answer.
`.trim();
  }

  // --------------------------------------------------
  // GROQ WHISPER
  // --------------------------------------------------

  const result =
    await groq.audio.transcriptions.create({
      file,

      // IMPORTANT:
      // Large V3 is more accuracy-focused than Turbo.
      model:
        language === "hindi"
          ? "whisper-large-v3"
          : "whisper-large-v3-turbo",

      language:
        sttLanguage,

      prompt,

      response_format:
        "json",

      temperature: 0,
    });

  let text =
    (
      result.text || ""
    ).trim();

  // --------------------------------------------------
  // BASIC CLEANUP
  // --------------------------------------------------

  text = text
    .replace(/\s+/g, " ")
    .trim();

  // --------------------------------------------------
  // HINDI CLEANUP
  // --------------------------------------------------

  if (language === "hindi") {
    text = normalizeHindiText(text);
  }

  // --------------------------------------------------
  // ENGLISH NORMALIZATION
  // --------------------------------------------------

  if (language === "english") {
    const normalized =
      text.toLowerCase().trim();

    const numberFixes = {
      "ten.": "10",
      "ten": "10",
      "one": "1",
      "two": "2",
      "three": "3",
      "four": "4",
      "five": "5",
      "six": "6",
      "seven": "7",
      "eight": "8",
      "nine": "9",
    };

    if (
      numberFixes[normalized]
    ) {
      text =
        numberFixes[normalized];
    }

    const badDurationPatterns = [
      /^pæp\s+dígits?$/i,
      /^pap\s+digits?$/i,
      /^pape\s+digits?$/i,
      /^pæp\s+digit.*$/i,
    ];

    if (
      badDurationPatterns.some(
        (pattern) =>
          pattern.test(text)
      )
    ) {
      text =
        "The duration was not clearly understood.";
    }
  }

  console.log(
    `[STT] Final transcription: "${text}"`
  );

  return text;
}

// ====================================================
// HINDI TRANSCRIPTION NORMALIZATION
// ====================================================

function normalizeHindiText(text) {
  if (!text) {
    return "";
  }

  let value = text
    .replace(/\s+/g, " ")
    .trim();

  // ==================================================
  // COMMON HINDI STT ERRORS
  // ==================================================

  const replacements = [

    // ------------------------------------------------
    // HEAD / PAIN
    // ------------------------------------------------

    [/दुक्रा/g, "दुख रहा"],
    [/दुखरा/g, "दुख रहा"],
    [/दुखरा है/g, "दुख रहा है"],
    [/दुखरहा/g, "दुख रहा"],
    [/दुखरही/g, "दुख रही"],

    [/सरदर्द/g, "सर दर्द"],
    [/सर्दद/g, "सर दर्द"],
    [/सरदरद/g, "सर दर्द"],
    [/सिरदरद/g, "सिर दर्द"],
    [/सरदर्द/g, "सर दर्द"],

    [/दरद/g, "दर्द"],
    [/दर्दद/g, "दर्द"],
    [/दर्द है है/g, "दर्द है"],

    // ------------------------------------------------
    // FEVER
    // ------------------------------------------------

    [/बुखारर/g, "बुखार"],
    [/बुखार है है/g, "बुखार है"],
    [/बुखारआ/g, "बुखार"],
    [/बुखर/g, "बुखार"],

    // ------------------------------------------------
    // COUGH
    // ------------------------------------------------

    [/खासी/g, "खाँसी"],
    [/खाँसीी/g, "खाँसी"],
    [/खासि/g, "खाँसी"],
    [/खासी है/g, "खाँसी है"],

    // ------------------------------------------------
    // COLD
    // ------------------------------------------------

    [/जुकामम/g, "जुकाम"],
    [/जुकम/g, "जुकाम"],
    [/सर्दीी/g, "सर्दी"],
    [/सर्दी है है/g, "सर्दी है"],

    // ------------------------------------------------
    // STOMACH
    // ------------------------------------------------

    [/पेटदर्द/g, "पेट दर्द"],
    [/पेट दरद/g, "पेट दर्द"],
    [/पेटदरद/g, "पेट दर्द"],
    [/पेट मेंदरद/g, "पेट में दर्द"],

    [/पेटदुख/g, "पेट दुख"],
    [/पेटदुखरा/g, "पेट दुख रहा"],

    // ------------------------------------------------
    // THROAT
    // ------------------------------------------------

    [/गलादर्द/g, "गला दर्द"],
    [/गलादरद/g, "गले में दर्द"],
    [/गलेदरद/g, "गले में दर्द"],
    [/गला दुख/g, "गला दुख"],

    // ------------------------------------------------
    // BREATHING
    // ------------------------------------------------

    [/सांसलेनेमेंदिक्कत/g, "सांस लेने में दिक्कत"],
    [/साँसलेनेमेंदिक्कत/g, "सांस लेने में दिक्कत"],

    [/सांसमेंदिक्कत/g, "सांस में दिक्कत"],
    [/साँसमेंदिक्कत/g, "सांस में दिक्कत"],

    [/सांसफूल/g, "सांस फूल"],
    [/साँसफूल/g, "सांस फूल"],

    [/सांसफूलरही/g, "सांस फूल रही"],
    [/साँसफूलरही/g, "सांस फूल रही"],

    // ------------------------------------------------
    // DIZZINESS
    // ------------------------------------------------

    [/चक्करर/g, "चक्कर"],
    [/चककर/g, "चक्कर"],
    [/चकर/g, "चक्कर"],
    [/चक्करआ/g, "चक्कर आ"],

    [/चक्करआरहा/g, "चक्कर आ रहा"],
    [/चक्करआरही/g, "चक्कर आ रही"],

    // ------------------------------------------------
    // VOMITING / NAUSEA
    // ------------------------------------------------

    [/उलटि/g, "उल्टी"],
    [/उल्टीी/g, "उल्टी"],
    [/उलटी/g, "उल्टी"],
    [/उल्टीआरही/g, "उल्टी आ रही"],

    [/मतलीी/g, "मतली"],
    [/मितली/g, "मतली"],
    [/मितलीी/g, "मतली"],

    // ------------------------------------------------
    // WEAKNESS / TIREDNESS
    // ------------------------------------------------

    [/कमजोरीय/g, "कमजोरी"],
    [/कमजोरि/g, "कमजोरी"],
    [/कमजोरी है है/g, "कमजोरी है"],

    [/थकानन/g, "थकान"],
    [/थकान है है/g, "थकान है"],

    [/थकावट/g, "थकान"],

    // ------------------------------------------------
    // BODY PAIN
    // ------------------------------------------------

    [/शरीरदरद/g, "शरीर में दर्द"],
    [/शरीरदर्द/g, "शरीर में दर्द"],
    [/बदनदरद/g, "बदन में दर्द"],
    [/बदनदर्द/g, "बदन में दर्द"],

    [/कमरदरद/g, "कमर में दर्द"],
    [/कमरदर्द/g, "कमर में दर्द"],

    [/पीठदरद/g, "पीठ में दर्द"],
    [/पीठदर्द/g, "पीठ में दर्द"],

    [/पैरदरद/g, "पैर में दर्द"],
    [/हाथदरद/g, "हाथ में दर्द"],

    // ------------------------------------------------
    // CHEST
    // ------------------------------------------------

    [/सीनादर्द/g, "सीने में दर्द"],
    [/सीनादरद/g, "सीने में दर्द"],
    [/छातीदरद/g, "छाती में दर्द"],
    [/छातीदर्द/g, "छाती में दर्द"],

    // ------------------------------------------------
    // HEART
    // ------------------------------------------------

    [/दिलदरद/g, "दिल में दर्द"],
    [/दिलदर्द/g, "दिल में दर्द"],
    [/दिलधड़क/g, "दिल धड़क"],

    // ------------------------------------------------
    // DIABETES
    // ------------------------------------------------

    [/डायबिटीज/g, "डायबिटीज"],
    [/डायबिटीस/g, "डायबिटीज"],
    [/डायबिटिस/g, "डायबिटीज"],
    [/डाइबिटीज/g, "डायबिटीज"],

    // ------------------------------------------------
    // BLOOD PRESSURE
    // ------------------------------------------------

    [/ब्लडप्रेशर/g, "ब्लड प्रेशर"],
    [/ब्लडप्रेसर/g, "ब्लड प्रेशर"],
    [/ब्लडप्रेशर/g, "ब्लड प्रेशर"],
    [/ब्लडप्रेसर/g, "ब्लड प्रेशर"],

    [/बीपी/g, "बीपी"],
    [/बिपी/g, "बीपी"],

    // ------------------------------------------------
    // MEDICINE
    // ------------------------------------------------

    [/दवाइ/g, "दवाई"],
    [/दवाईयां/g, "दवाइयाँ"],
    [/दवाइयां/g, "दवाइयाँ"],
    [/दवायां/g, "दवाइयाँ"],

    [/मेडिसिन/g, "दवा"],
    [/मेडिसिन्स/g, "दवाइयाँ"],

    // ------------------------------------------------
    // ALLERGY
    // ------------------------------------------------

    [/एलर्जीी/g, "एलर्जी"],
    [/एलरजी/g, "एलर्जी"],
    [/अलर्जी/g, "एलर्जी"],

    // ------------------------------------------------
    // SLEEP
    // ------------------------------------------------

    [/नींदनहींआ/g, "नींद नहीं आ"],
    [/नींदनहीआ/g, "नींद नहीं आ"],
    [/सोनेमेंदिक्कत/g, "सोने में दिक्कत"],

    // =================================================
    // NUMBERS
    // =================================================

    [/एक्क/g, "एक"],
    [/एकक/g, "एक"],

    [/दोो/g, "दो"],
    [/दोन/g, "दो"],

    [/तीनन/g, "तीन"],
    [/तिन/g, "तीन"],

    [/चारर/g, "चार"],
    [/च्यार/g, "चार"],

    [/पांच/g, "पाँच"],
    [/पांचि/g, "पाँच"],
    [/पांची/g, "पाँच"],
    [/पाँचि/g, "पाँच"],
    [/पाच/g, "पाँच"],

    [/छे/g, "छह"],
    [/छः/g, "छह"],
    [/छहह/g, "छह"],

    [/सातर/g, "सात"],
    [/सात्त/g, "सात"],

    [/आठ्ठ/g, "आठ"],
    [/आठh/g, "आठ"],

    [/नौव/g, "नौ"],
    [/नओ/g, "नौ"],

    [/दस्स/g, "दस"],
    [/दसद/g, "दस"],

    // =================================================
    // DURATION
    // =================================================

    [/दस्दिन/g, "दस दिन"],
    [/दसदिन/g, "दस दिन"],
    [/दस दिन दिन/g, "दस दिन"],

    [/पाँचदिन/g, "पाँच दिन"],
    [/पांचदिन/g, "पाँच दिन"],

    [/छहदिन/g, "छह दिन"],
    [/सातदिन/g, "सात दिन"],
    [/आठदिन/g, "आठ दिन"],
    [/नौदिन/g, "नौ दिन"],

    [/एकहफ्ता/g, "एक हफ्ता"],
    [/दो हफ्ते/g, "दो हफ्ते"],
    [/दोहफ्ते/g, "दो हफ्ते"],

    [/एकसप्ताह/g, "एक सप्ताह"],
    [/दोसप्ताह/g, "दो सप्ताह"],

    [/एकमहीना/g, "एक महीना"],
    [/दोमहीने/g, "दो महीने"],

    // =================================================
    // COMMON VERBS / PHRASES
    // =================================================

    [/होरहाहै/g, "हो रहा है"],
    [/होरहीहै/g, "हो रही है"],

    [/आरहाहै/g, "आ रहा है"],
    [/आरहीहै/g, "आ रही है"],

    [/जारहाहै/g, "जा रहा है"],
    [/जारहीहै/g, "जा रही है"],

    [/कररहाहै/g, "कर रहा है"],
    [/कररहीहै/g, "कर रही है"],

    [/लगातार/g, "लगातार"],

    // =================================================
    // COMMON CONNECTING WORDS
    // =================================================

    [/मुझको/g, "मुझे"],
    [/मेरेको/g, "मुझे"],
    [/मेरेको/g, "मुझे"],

    [/मेरीतबियत/g, "मेरी तबीयत"],
    [/तबियतखराब/g, "तबीयत खराब"],

    // =================================================
    // DUPLICATE WORDS
    // =================================================

    [/(\S+)\s+\1\b/gu, "$1"],
  ];

  // ==================================================
  // APPLY REPLACEMENTS
  // ==================================================

  for (
    const [pattern, replacement]
    of replacements
  ) {
    value =
      value.replace(
        pattern,
        replacement
      );
  }

  // ==================================================
  // FIX COMMON SPACING
  // ==================================================

  value = value
    .replace(
      /(\S)(है|हूँ|हैं|था|थी|थे)\b/g,
      "$1 $2"
    )
    .replace(
      /(\S)(से|को|का|की|के|में|पर|और)\b/g,
      "$1 $2"
    )
    .replace(
      /\s+/g,
      " "
    )
    .trim();

  return value;
}
// ====================================================
// NAME EXTRACTION
// ====================================================

function extractName(text) {
  if (!text) {
    return null;
  }

  let value =
    text.trim();

  let match =
    value.match(
      /(?:my name is)\s+(.+)/i
    );

  if (
    match &&
    match[1]
  ) {
    value =
      match[1];
  } else {
    match =
      value.match(
        /^i am\s+(.+)/i
      );

    if (
      match &&
      match[1]
    ) {
      value =
        match[1];
    } else {
      match =
        value.match(
          /^i'm\s+(.+)/i
        );

      if (
        match &&
        match[1]
      ) {
        value =
          match[1];
      }
    }
  }

  // Hindi / Hinglish
  value =
    value.replace(
      /^(mera naam|मेरा नाम)\s+(hai|है)?\s*/i,
      ""
    );

  value =
    value.replace(
      /^my name is\s+/i,
      ""
    );

  value =
    value.replace(
      /^मेरा नाम\s*/i,
      ""
    );

  value =
    value.replace(
      /^thank you[\s,]*/i,
      ""
    );

  value =
    value.replace(
      /^धन्यवाद[\s,]*/i,
      ""
    );

  value =
    value
      .replace(
        /[.!?,।]+$/g,
        ""
      )
      .trim();

  return (
    value || null
  );
}

// ====================================================
// LOCALIZED QUESTIONS
// ====================================================

const QUESTIONS = {
  english: {
    greeting:
      "Hello, I'm Aria, your health screening assistant. Before we begin, may I know your name?",

    name: (name) =>
      `Thank you, ${name}. What is your main health concern today?`,

    duration:
      "How long have you been experiencing this problem?",

    severity:
      "On a scale of 1 to 10, how severe is it?",

    symptoms:
      "Are you experiencing any other symptoms?",

    worse:
      "Is there anything that makes your symptoms worse?",

    better:
      "Is there anything that makes your symptoms better?",

    history:
      "Do you have any relevant medical history that you would like to mention?",

    medications:
      "Are you currently taking any medications?",

    anything:
      "Is there anything else you would like to mention?",

    final:
      "Thank you. Your screening information has been recorded, and a summary will be prepared for the doctor.",
  },

  hindi: {
    greeting:
      "नमस्ते, मैं आरिया हूँ, आपकी हेल्थ स्क्रीनिंग असिस्टेंट। शुरू करने से पहले, क्या मैं आपका नाम जान सकती हूँ?",

    name: (name) =>
      `धन्यवाद ${name}। आज आपकी मुख्य स्वास्थ्य समस्या क्या है?`,

    duration:
      "आपको यह समस्या कितने समय से हो रही है?",

    severity:
      "1 से 10 के पैमाने पर यह समस्या कितनी गंभीर है?",

    symptoms:
      "क्या आपको कोई और लक्षण भी हो रहे हैं?",

    worse:
      "क्या कोई ऐसी चीज़ है जिससे आपकी समस्या बढ़ जाती है?",

    better:
      "क्या कोई ऐसी चीज़ है जिससे आपकी समस्या में आराम मिलता है?",

    history:
      "क्या आपका कोई महत्वपूर्ण मेडिकल इतिहास है जिसके बारे में आप बताना चाहेंगे?",

    medications:
      "क्या आप अभी कोई दवा ले रहे हैं?",

    anything:
      "क्या आप और कुछ बताना चाहेंगे?",

    final:
      "धन्यवाद। आपकी स्क्रीनिंग की जानकारी रिकॉर्ड कर ली गई है और डॉक्टर के लिए एक सारांश तैयार किया जाएगा।",
  },
};

// ====================================================
// GET QUESTION
// ====================================================

function getQuestion(
  language,
  key,
  name = ""
) {
  const selected =
    QUESTIONS[
      language
    ] ||
    QUESTIONS.english;

  const question =
    selected[key];

  if (
    typeof question ===
    "function"
  ) {
    return question(
      name
    );
  }

  return question;
}

// ====================================================
// SCREENING FLOW
// ====================================================

function getNextQuestion(session) {
  // ==================================================
  // FIXED LANGUAGE
  // ==================================================

  const language = session.language;

  // ==================================================
  // GET ONLY USER ANSWERS
  // ==================================================

  const userMessages = session.messages.filter(
    (message) => message.role === "user"
  );

  const count = userMessages.length;

  console.log(
    `[FLOW] Language: ${language} | User answer count: ${count}`
  );

  // ==================================================
  // 1. NAME
  // ==================================================

  if (count === 1) {
    const rawName =
      userMessages[0].content.trim();

    const name =
      extractName(rawName) ||
      rawName;

    session.setPatientName(name);

    console.log(
      `[FLOW] Patient name: ${name}`
    );

    return getQuestion(
      language,
      "name",
      name
    );
  }

  // ==================================================
  // 2. MAIN CONCERN
  // ==================================================

  if (count === 2) {
    const answer =
      userMessages[1].content.trim();

    session.setMainConcern(answer);

    console.log(
      `[FLOW] Main concern: ${answer}`
    );

    return getQuestion(
      language,
      "duration"
    );
  }

  // ==================================================
  // 3. DURATION
  // ==================================================

  if (count === 3) {
    const answer =
      userMessages[2].content.trim();

    session.setDuration(answer);

    console.log(
      `[FLOW] Duration: ${answer}`
    );

    return getQuestion(
      language,
      "severity"
    );
  }

  // ==================================================
  // 4. SEVERITY
  // ==================================================

  if (count === 4) {
    const answer =
      userMessages[3].content.trim();

    session.setSeverity(answer);

    console.log(
      `[FLOW] Severity: ${answer}`
    );

    // IMPORTANT:
    // After severity ALWAYS ask symptoms.
    return getQuestion(
      language,
      "symptoms"
    );
  }

  // ==================================================
  // 5. OTHER SYMPTOMS
  // ==================================================

  if (count === 5) {
    const answer =
      userMessages[4].content.trim();

    session.setOtherSymptoms(answer);

    console.log(
      `[FLOW] Other symptoms: ${answer}`
    );

    return getQuestion(
      language,
      "worse"
    );
  }

  // ==================================================
  // 6. WORSE
  // ==================================================

  if (count === 6) {
    const answer =
      userMessages[5].content.trim();

    session.setWorse(answer);

    console.log(
      `[FLOW] Worse: ${answer}`
    );

    return getQuestion(
      language,
      "better"
    );
  }

  // ==================================================
  // 7. BETTER
  // ==================================================

  if (count === 7) {
    const answer =
      userMessages[6].content.trim();

    session.setBetter(answer);

    console.log(
      `[FLOW] Better: ${answer}`
    );

    return getQuestion(
      language,
      "history"
    );
  }

  // ==================================================
  // 8. MEDICAL HISTORY
  // ==================================================

  if (count === 8) {
    const answer =
      userMessages[7].content.trim();

    session.setMedicalHistory(answer);

    console.log(
      `[FLOW] Medical history: ${answer}`
    );

    return getQuestion(
      language,
      "medications"
    );
  }

  // ==================================================
  // 9. MEDICATIONS
  // ==================================================

  if (count === 9) {
    const answer =
      userMessages[8].content.trim();

    session.setMedications(answer);

    console.log(
      `[FLOW] Medications: ${answer}`
    );

    return getQuestion(
      language,
      "anything"
    );
  }

  // ==================================================
  // 10. FINAL INFORMATION
  // ==================================================

  if (count === 10) {
    const answer =
      userMessages[9].content.trim();

    session.setAdditionalInformation(answer);

    console.log(
      `[FLOW] Additional information: ${answer}`
    );

    return getQuestion(
      language,
      "final"
    );
  }

  // ==================================================
  // SAFETY FALLBACK
  // ==================================================

  console.warn(
    `[FLOW] Unexpected answer count: ${count}`
  );

  return getQuestion(
    language,
    "final"
  );
}

// ====================================================
// WEBSOCKET CONNECTION
// ====================================================

wss.on(
  "connection",
  (ws) => {
    const sessionId =
      randomUUID();

    /*
     * IMPORTANT:
     *
     * We do NOT create the session
     * with a language yet.
     *
     * The client must first send:
     *
     * {
     *   type: "start_call",
     *   language: "hindi"
     * }
     *
     * or:
     *
     * {
     *   type: "start_call",
     *   language: "english"
     * }
     */

    let session =
      null;

    let callStarted =
      false;

    console.log(
      "\n========================================"
    );

    console.log(
      `[call ${sessionId}] CONNECTED`
    );

    console.log(
      "========================================\n"
    );

    // ==================================================
    // CONNECTED
    // ==================================================

    send(
      ws,
      "connected",
      {
        sessionId,
      }
    );

    // ==================================================
    // RECEIVE MESSAGE
    // ==================================================

    ws.on(
      "message",
      async (
        data,
        isBinary
      ) => {
        // ==================================================
        // TEXT MESSAGE
        // ==================================================

        if (!isBinary) {
          let msg;

          try {
            msg =
              JSON.parse(
                data.toString()
              );
          } catch (err) {
            console.error(
              `[call ${sessionId}] Invalid JSON`
            );

            return;
          }

          // ==================================================
          // START CALL
          // ==================================================

          if (
            msg.type ===
            "start_call"
          ) {
            if (
              callStarted
            ) {
              return;
            }

            const selectedLanguage =
              normalizeLanguage(
                msg.language
              );

            session =
              new CallSession(
                sessionId,
                selectedLanguage
              );

            sessions.set(
              sessionId,
              session
            );

            callStarted =
              true;

            console.log(
              `[call ${sessionId}] LANGUAGE SELECTED: ${selectedLanguage}`
            );

            const greeting =
              getQuestion(
                selectedLanguage,
                "greeting"
              );

            session.addAssistantMessage(
              greeting
            );

            console.log(
              `[call ${sessionId}] ARIA: ${greeting}`
            );

            send(
              ws,
              "assistant_text",
              {
                text:
                  greeting,

                language:
                  selectedLanguage,
              }
            );

            send(
              ws,
              "status",
              {
                stage:
                  "speaking",
              }
            );

            return;
          }

          // ==================================================
          // END CALL
          // ==================================================

          if (
            msg.type ===
            "end_call"
          ) {
            if (
              !session
            ) {
              return;
            }

            await handleEndCall(
              ws,
              session
            );

            return;
          }

          return;
        }

        // ==================================================
        // MAKE SURE CALL STARTED
        // ==================================================

        if (
          !callStarted ||
          !session
        ) {
          send(
            ws,
            "error",
            {
              stage:
                "call",

              message:
                "Please select a language and start the call first.",
            }
          );

          return;
        }

        // ==================================================
        // AUDIO
        // ==================================================

        const audioBuffer =
          Buffer.from(
            data
          );

        console.log(
          `[call ${sessionId}] AUDIO RECEIVED: ${audioBuffer.length} bytes`
        );

        // ==================================================
        // AUDIO TOO SMALL
        // ==================================================

        if (
          audioBuffer.length <
          1000
        ) {
          console.warn(
            `[call ${sessionId}] Audio too small`
          );

          const message =
            session.language ===
            "hindi"
              ? "रिकॉर्डिंग बहुत छोटी थी। कृपया बोलते समय बटन दबाकर रखें।"
              : "That recording was too short. Please hold the button while speaking.";

          send(
            ws,
            "notice",
            {
              message,
            }
          );

          send(
            ws,
            "status",
            {
              stage:
                "ready",
            }
          );

          return;
        }

        try {
          // ==================================================
          // TRANSCRIBING
          // ==================================================

          send(
            ws,
            "status",
            {
              stage:
                "transcribing",
            }
          );

          const userText =
  await transcribeAudio(
    audioBuffer,
    "audio.webm",
    session.language
  );

          // ==================================================
          // EMPTY TRANSCRIPTION
          // ==================================================

          if (
            !userText
          ) {
            console.warn(
              `[call ${sessionId}] Empty transcription`
            );

            const message =
              session.language ===
              "hindi"
                ? "मैं आपकी बात ठीक से नहीं सुन पाई। कृपया दोबारा बताइए।"
                : "I didn't catch that. Could you repeat it?";

            send(
              ws,
              "notice",
              {
                message,
              }
            );

            send(
              ws,
              "status",
              {
                stage:
                  "ready",
              }
            );

            return;
          }

          // ==================================================
          // IMPORTANT:
          // DO NOT DETECT LANGUAGE HERE
          // ==================================================

          const language =
            session.language;

          console.log(
            `[call ${sessionId}] FIXED LANGUAGE: ${language}`
          );

          // ==================================================
          // USER TEXT
          // ==================================================

          console.log(
            `[call ${sessionId}] USER: ${userText}`
          );

          send(
            ws,
            "user_text",
            {
              text:
                userText,

              language,
            }
          );

          // ==================================================
          // SAVE USER ANSWER
          // ==================================================

          session.addUserMessage(
            userText
          );

          // ==================================================
          // THINKING
          // ==================================================

          send(
            ws,
            "status",
            {
              stage:
                "thinking",
            }
          );

          // ==================================================
          // GET NEXT QUESTION
          // ==================================================

          const replyText =
            getNextQuestion(
              session
            );

          console.log(
            `[call ${sessionId}] ARIA: ${replyText}`
          );

          // ==================================================
          // SAVE ARIA RESPONSE
          // ==================================================

          session.addAssistantMessage(
            replyText
          );

          // ==================================================
          // SEND ARIA RESPONSE
          // ==================================================

          send(
            ws,
            "assistant_text",
            {
              text:
                replyText,

              language,
            }
          );

          send(
            ws,
            "status",
            {
              stage:
                "speaking",
            }
          );
        } catch (err) {
          console.error(
            "\n========================================"
          );

          console.error(
            `[call ${sessionId}] PIPELINE ERROR`
          );

          console.error(
            "name:",
            err?.name
          );

          console.error(
            "message:",
            err?.message
          );

          console.error(
            "status:",
            err?.status
          );

          console.error(
            "code:",
            err?.code
          );

          console.error(
            "stack:",
            err?.stack
          );

          console.error(
            "========================================\n"
          );

          send(
            ws,
            "error",
            {
              stage:
                "pipeline",

              message:
                err?.message ||
                "Something went wrong processing that turn.",
            }
          );

          send(
            ws,
            "status",
            {
              stage:
                "ready",
            }
          );
        }
      }
    );

    // ==================================================
    // CONNECTION CLOSED
    // ==================================================

    ws.on(
      "close",
      () => {
        console.log(
          `[call ${sessionId}] DISCONNECTED`
        );

        if (
          session
        ) {
          setTimeout(
            () => {
              sessions.delete(
                sessionId
              );
            },
            5 * 60 * 1000
          );
        }
      }
    );
  }
);

// ====================================================
// END CALL
// ====================================================

async function handleEndCall(
  ws,
  session
) {
  if (
    session.ended
  ) {
    return;
  }

  session.ended =
    true;

  try {
    send(
      ws,
      "status",
      {
        stage:
          "summarizing",
      }
    );

    console.log(
      `[call ${session.id}] Generating report...`
    );

    const report =
      generateReportFromSession(
        session
      );

    console.log(
      `[call ${session.id}] REPORT:`
    );

    console.log(
      JSON.stringify(
        report,
        null,
        2
      )
    );

    send(
      ws,
      "report",
      {
        report,

        transcript:
          session.messages,
      }
    );
  } catch (err) {
    console.error(
      `[call ${session.id}] REPORT ERROR:`,
      err
    );

    send(
      ws,
      "error",
      {
        stage:
          "report",

        message:
          err?.message ||
          "Could not generate the report.",
      }
    );
  }
}

// ====================================================
// REST REPORT
// ====================================================

app.post(
  "/api/calls/:id/report",
  async (
    req,
    res
  ) => {
    const session =
      sessions.get(
        req.params.id
      );

    if (!session) {
      return res
        .status(404)
        .json({
          error:
            "session not found",
        });
    }

    try {
      const report =
        generateReportFromSession(
          session
        );

      res.json({
        report,

        transcript:
          session.messages,
      });
    } catch (err) {
      console.error(
        "REST report generation error:",
        err
      );

      res
        .status(500)
        .json({
          error:
            err?.message ||
            "report generation failed",
        });
    }
  }
);

// ====================================================
// START SERVER
// ====================================================

server.listen(
  PORT,
  () => {
    console.log(
      `\nServer listening on http://localhost:${PORT}`
    );

    console.log(
      `WebSocket endpoint: ws://localhost:${PORT}/ws/call`
    );

    console.log(
      `Health endpoint: http://localhost:${PORT}/health\n`
    );
  }
);