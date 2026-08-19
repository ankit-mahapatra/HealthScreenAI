// report.js
// Generates a structured health screening report.
// The collected screening answers are taken directly from the
// CallSession instead of asking Gemini to guess them from the transcript.

// ----------------------------------------------------
// EMPTY REPORT
// ----------------------------------------------------

function emptyReport(language = "english") {
  const isHindi =
    language === "hindi";

  return {
    patient_name: null,
    main_concern: null,
    duration: null,
    severity: null,
    additional_symptoms: [],
    aggravating_relieving_factors: null,
    relevant_history_or_medications: null,
    flags: [],

    call_summary: isHindi
      ? "कॉल समाप्त हो गई, लेकिन स्क्रीनिंग की कोई जानकारी एकत्र नहीं की जा सकी।"
      : "The call ended before any screening information was collected.",

    completeness_note: isHindi
      ? "मरीज़ की कोई जानकारी एकत्र नहीं की गई।"
      : "No patient information was collected.",
  };
}

// ----------------------------------------------------
// CLEAN TEXT
// ----------------------------------------------------

function clean(value) {
  if (
    value === undefined ||
    value === null
  ) {
    return null;
  }

  const text =
    String(value).trim();

  return text || null;
}

// ----------------------------------------------------
// EXTRACT NAME
// ----------------------------------------------------

function extractName(text) {
  if (!text) {
    return null;
  }

  let value =
    text.trim();

  const patterns = [
    /(?:my name is)\s+(.+)/i,
    /(?:i am)\s+(.+)/i,
    /(?:i'm)\s+(.+)/i,
    /(?:this is)\s+(.+)/i,
  ];

  for (const pattern of patterns) {
    const match =
      value.match(pattern);

    if (
      match &&
      match[1]
    ) {
      value =
        match[1].trim();

      break;
    }
  }

  value =
    value
      .replace(
        /[.!?,]+$/g,
        ""
      )
      .trim();

  if (
    value
      .toLowerCase()
      .startsWith(
        "thank you"
      )
  ) {
    value =
      value
        .replace(
          /^thank you[\s,]*/i,
          ""
        )
        .trim();
  }

  return (
    value || null
  );
}

// ----------------------------------------------------
// CREATE REPORT DIRECTLY FROM SESSION
// ----------------------------------------------------

export function generateReportFromSession(
  session
) {
  if (!session) {
    return emptyReport();
  }

  // --------------------------------------------------
  // DETECT CALL LANGUAGE
  // --------------------------------------------------

  const language =
    session.language === "hindi"
      ? "hindi"
      : "english";

  const isHindi =
    language === "hindi";

  // --------------------------------------------------
  // SESSION DATA
  // --------------------------------------------------

  const patientName =
    clean(
      session.patientName
    );

  const mainConcern =
    clean(
      session.mainConcern
    );

  const duration =
    clean(
      session.duration
    );

  const severity =
    clean(
      session.severity
    );

  const otherSymptoms =
    clean(
      session.otherSymptoms
    );

  const worse =
    clean(
      session.worse
    );

  const better =
    clean(
      session.better
    );

  const medicalHistory =
    clean(
      session.medicalHistory
    );

  const medications =
    clean(
      session.medications
    );

  // --------------------------------------------------
  // ADDITIONAL SYMPTOMS
  // --------------------------------------------------

  let additionalSymptoms = [];

  if (otherSymptoms) {
    const lower =
      otherSymptoms
        .toLowerCase()
        .trim();

    if (
      lower !== "no" &&
      lower !== "none" &&
      lower !== "nothing" &&
      lower !== "nope" &&
      lower !==
        "no other symptoms" &&
      lower !== "नहीं" &&
      lower !== "नही" &&
      lower !==
        "कोई नहीं" &&
      lower !==
        "कुछ नहीं"
    ) {
      additionalSymptoms = [
        otherSymptoms,
      ];
    }
  }

  // --------------------------------------------------
  // WORSE / BETTER
  // --------------------------------------------------

  let aggravatingRelievingFactors =
    null;

  if (
    worse &&
    better
  ) {
    aggravatingRelievingFactors =
      isHindi
        ? `बढ़ाने वाली चीज़: ${worse}। आराम देने वाली चीज़: ${better}।`
        : `Worse: ${worse}. Better: ${better}.`;
  } else if (worse) {
    aggravatingRelievingFactors =
      isHindi
        ? `बढ़ाने वाली चीज़: ${worse}।`
        : `Worse: ${worse}.`;
  } else if (better) {
    aggravatingRelievingFactors =
      isHindi
        ? `आराम देने वाली चीज़: ${better}।`
        : `Better: ${better}.`;
  }

  // --------------------------------------------------
  // HISTORY / MEDICATIONS
  // --------------------------------------------------

  let historyMedication =
    null;

  if (
    medicalHistory &&
    medications
  ) {
    historyMedication =
      isHindi
        ? `मेडिकल इतिहास: ${medicalHistory}। दवाइयाँ: ${medications}।`
        : `Medical history: ${medicalHistory}. Medications: ${medications}.`;
  } else if (
    medicalHistory
  ) {
    historyMedication =
      isHindi
        ? `मेडिकल इतिहास: ${medicalHistory}।`
        : `Medical history: ${medicalHistory}.`;
  } else if (
    medications
  ) {
    historyMedication =
      isHindi
        ? `दवाइयाँ: ${medications}।`
        : `Medications: ${medications}.`;
  }

  // --------------------------------------------------
  // FLAGS
  // --------------------------------------------------

  const flags = [];

  const concernText =
    [
      mainConcern,
      otherSymptoms,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

  // English + Hindi emergency terms
  const urgentTerms = [
    {
      english:
        "chest pain",
      hindi:
        "सीने में दर्द",
    },

    {
      english:
        "difficulty breathing",
      hindi:
        "सांस लेने में दिक्कत",
    },

    {
      english:
        "can't breathe",
      hindi:
        "सांस नहीं आ रही",
    },

    {
      english:
        "cannot breathe",
      hindi:
        "सांस नहीं ले पा रहा",
    },

    {
      english:
        "severe bleeding",
      hindi:
        "बहुत ज्यादा खून बहना",
    },

    {
      english:
        "heavy bleeding",
      hindi:
        "बहुत ज्यादा रक्तस्राव",
    },

    {
      english:
        "loss of consciousness",
      hindi:
        "होश खोना",
    },

    {
      english:
        "unconscious",
      hindi:
        "बेहोश",
    },

    {
      english:
        "suicidal",
      hindi:
        "आत्महत्या",
    },

    {
      english:
        "suicide",
      hindi:
        "आत्महत्या",
    },
  ];

  for (
    const term of urgentTerms
  ) {
    if (
      concernText.includes(
        term.english
      ) ||
      concernText.includes(
        term.hindi
      )
    ) {
      if (isHindi) {
        flags.push(
          `मरीज़ ने "${term.hindi}" की शिकायत बताई है। तुरंत डॉक्टर से चिकित्सकीय मूल्यांकन करवाना उचित हो सकता है।`
        );
      } else {
        flags.push(
          `Patient mentioned "${term.english}". Urgent professional medical assessment may be appropriate.`
        );
      }

      break;
    }
  }

  // --------------------------------------------------
  // COMPLETENESS
  // --------------------------------------------------

  const missing = [];

  if (!patientName) {
    missing.push(
      isHindi
        ? "नाम"
        : "name"
    );
  }

  if (!mainConcern) {
    missing.push(
      isHindi
        ? "मुख्य समस्या"
        : "main concern"
    );
  }

  if (!duration) {
    missing.push(
      isHindi
        ? "समस्या की अवधि"
        : "duration"
    );
  }

  if (!severity) {
    missing.push(
      isHindi
        ? "गंभीरता"
        : "severity"
    );
  }

  if (!otherSymptoms) {
    missing.push(
      isHindi
        ? "अन्य लक्षण"
        : "additional symptoms"
    );
  }

  if (
    !aggravatingRelievingFactors
  ) {
    missing.push(
      isHindi
        ? "समस्या बढ़ने या आराम मिलने की जानकारी"
        : "aggravating/relieving factors"
    );
  }

  if (!medicalHistory) {
    missing.push(
      isHindi
        ? "मेडिकल इतिहास"
        : "medical history"
    );
  }

  if (!medications) {
    missing.push(
      isHindi
        ? "दवाइयाँ"
        : "medications"
    );
  }

  let completenessNote;

  if (
    missing.length === 0
  ) {
    completenessNote =
      isHindi
        ? "मुख्य स्वास्थ्य स्क्रीनिंग की सभी आवश्यक जानकारी एकत्र की गई।"
        : "Core screening information was collected.";
  } else {
    completenessNote =
      isHindi
        ? `कुछ जानकारी स्पष्ट रूप से उपलब्ध नहीं कराई गई: ${missing.join(
            ", "
          )}।`
        : `Some information was not clearly provided: ${missing.join(
            ", "
          )}.`;
  }

  // ----------------------------------------------------
// CALL SUMMARY
// ----------------------------------------------------

let callSummary;

if (patientName) {
  callSummary =
    `Patient ${patientName}`;
} else {
  callSummary =
    "The patient";
}

if (mainConcern) {
  callSummary +=
    ` reported ${mainConcern}`;
}

if (duration) {
  callSummary +=
    ` and has experienced this problem for ${duration}`;
}

if (severity) {
  callSummary +=
    `, with a reported severity of ${severity}`;
}

callSummary += ".";

// ----------------------------------------------------
// LANGUAGE-SPECIFIC SUMMARY
// ----------------------------------------------------

if (
  session.language === "hindi"
) {
  let hindiSummary = "";

  if (patientName) {
    hindiSummary =
      `मरीज़ ${patientName}`;
  } else {
    hindiSummary =
      "मरीज़";
  }

  if (mainConcern) {
    hindiSummary +=
      ` ने ${mainConcern} की शिकायत बताई`;
  }

  if (duration) {
    hindiSummary +=
      ` और यह समस्या ${duration} से है`;
  }

  if (severity) {
    hindiSummary +=
      `। समस्या की गंभीरता ${severity} बताई गई`;
  }

  hindiSummary += "।";

  callSummary =
    hindiSummary;
}
  // --------------------------------------------------
  // FINAL REPORT
  // --------------------------------------------------

  return {
    patient_name:
      patientName,

    main_concern:
      mainConcern,

    duration:
      duration,

    severity:
      severity,

    additional_symptoms:
      additionalSymptoms,

    aggravating_relieving_factors:
      aggravatingRelievingFactors,

    relevant_history_or_medications:
      historyMedication,

    flags,

    call_summary:
      callSummary,

    completeness_note:
      completenessNote,
  };
}

// ----------------------------------------------------
// COMPATIBILITY FUNCTION
// ----------------------------------------------------
// Keeps compatibility with your existing server.js.

export async function generateReport(
  gemini,
  transcriptText,
  hadAnySpeech
) {
  if (
    !hadAnySpeech ||
    !transcriptText ||
    !transcriptText.trim()
  ) {
    return emptyReport();
  }

  return {
    patient_name: null,
    main_concern: null,
    duration: null,
    severity: null,
    additional_symptoms: [],
    aggravating_relieving_factors: null,
    relevant_history_or_medications: null,
    flags: [
      "Report was requested without the CallSession data. Use generateReportFromSession(session).",
    ],
    call_summary:
      "Transcript was available, but structured session data was not supplied.",
    completeness_note:
      "Use generateReportFromSession(session) when generating the final report.",
  };
}