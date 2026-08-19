import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

const WS_URL =
  import.meta.env.VITE_WS_URL ||
  "ws://localhost:8080/ws/call";

const STATUS_LABELS = {
  idle: "Not connected",
  connecting: "Connecting...",
  ready: "Your turn",
  recording: "Listening... release to send",
  transcribing: "Transcribing your speech...",
  thinking: "Aria is thinking...",
  speaking: "Aria is speaking...",
  summarizing: "Preparing your report...",
  ended: "Call ended",
};

export default function App() {
  // ==================================================
  // CALL STATE
  // ==================================================

  const [callState, setCallState] = useState("idle");
  const [status, setStatus] = useState("idle");

  // ==================================================
  // LANGUAGE
  // ==================================================

  const [language, setLanguage] = useState("english");

  // ==================================================
  // TRANSCRIPT
  // ==================================================

  const [transcript, setTranscript] = useState([]);

  // ==================================================
  // REPORT
  // ==================================================

  const [report, setReport] = useState(null);

  // ==================================================
  // ERROR
  // ==================================================

  const [errorMsg, setErrorMsg] = useState(null);

  // ==================================================
  // RECORDING
  // ==================================================

  const [isRecording, setIsRecording] = useState(false);

  // ==================================================
  // REFS
  // ==================================================

  const wsRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const transcriptEndRef = useRef(null);

  // ==================================================
  // AUTO SCROLL TRANSCRIPT
  // ==================================================

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end",
    });
  }, [transcript]);

  // ==================================================
  // ADD TRANSCRIPT
  // ==================================================

  const appendTranscript = useCallback(
    (role, text) => {
      if (!text) {
        return;
      }

      setTranscript((current) => [
        ...current,
        {
          role,
          text,
          time: new Date(),
          id: `${role}-${Date.now()}-${Math.random()}`,
        },
      ]);
    },
    []
  );

  // ==================================================
  // SPEECH SYNTHESIS
  // ==================================================

  const speakText = useCallback(
    (text, selectedLanguage) => {
      if (!("speechSynthesis" in window)) {
        console.warn(
          "Speech synthesis is not supported."
        );

        setStatus("ready");
        return;
      }

      window.speechSynthesis.cancel();

      const utterance =
        new SpeechSynthesisUtterance(text);

      if (selectedLanguage === "hindi") {
        utterance.lang = "hi-IN";
      } else {
        utterance.lang = "en-US";
      }

      utterance.rate = 0.95;
      utterance.pitch = 1;

      utterance.onstart = () => {
        setStatus("speaking");
      };

      utterance.onend = () => {
        setStatus("ready");
      };

      utterance.onerror = (event) => {
        console.error(
          "Speech synthesis error:",
          event
        );

        setStatus("ready");
      };

      window.speechSynthesis.speak(
        utterance
      );
    },
    []
  );

  // ==================================================
  // START CALL
  // ==================================================

  const startCall = useCallback(() => {
    setErrorMsg(null);
    setTranscript([]);
    setReport(null);
    setCallState("active");
    setStatus("connecting");

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    const ws = new WebSocket(WS_URL);

    ws.binaryType = "arraybuffer";
    wsRef.current = ws;

    // ==================================================
    // OPEN
    // ==================================================

    ws.onopen = () => {
      console.log(
        "WebSocket connected"
      );

      ws.send(
        JSON.stringify({
          type: "start_call",
          language,
        })
      );

      setStatus("thinking");
    };

    // ==================================================
    // MESSAGE
    // ==================================================

    ws.onmessage = (event) => {
      if (
        typeof event.data !==
        "string"
      ) {
        console.warn(
          "Unexpected binary message."
        );

        return;
      }

      let msg;

      try {
        msg = JSON.parse(
          event.data
        );
      } catch (err) {
        console.error(
          "Invalid server message:",
          err
        );

        return;
      }

      console.log(
        "Server message:",
        msg
      );

      switch (msg.type) {
        // --------------------------------------------
        // CONNECTED
        // --------------------------------------------

        case "connected":
          console.log(
            "Call session:",
            msg.sessionId
          );
          break;

        // --------------------------------------------
        // STATUS
        // --------------------------------------------

        case "status":
          setStatus(msg.stage);
          break;

        // --------------------------------------------
        // USER TEXT
        // --------------------------------------------

        case "user_text":
          appendTranscript(
            "user",
            msg.text
          );
          break;

        // --------------------------------------------
        // ARIA TEXT
        // --------------------------------------------

        case "assistant_text":
          appendTranscript(
            "assistant",
            msg.text
          );

          speakText(
            msg.text,
            msg.language ||
              language
          );

          break;

        // --------------------------------------------
        // NOTICE
        // --------------------------------------------

        case "notice":
          appendTranscript(
            "system",
            msg.message
          );

          setStatus("ready");
          break;

        // --------------------------------------------
        // ERROR
        // --------------------------------------------

        case "error":
          console.error(
            "SERVER ERROR:",
            msg
          );

          setErrorMsg(
            msg.message ||
              "Something went wrong."
          );

          setStatus("ready");
          break;

        // --------------------------------------------
        // REPORT
        // --------------------------------------------

        case "report":
          setReport(msg.report);
          setCallState("ended");
          setStatus("ended");
          break;

        default:
          console.log(
            "Unknown message:",
            msg
          );
      }
    };

    // ==================================================
    // ERROR
    // ==================================================

    ws.onerror = (error) => {
      console.error(
        "WebSocket error:",
        error
      );

      setErrorMsg(
        "Connection error. Check that the server is running."
      );

      setStatus("idle");
    };

    // ==================================================
    // CLOSE
    // ==================================================

    ws.onclose = () => {
      console.log(
        "WebSocket disconnected"
      );

      setStatus((current) =>
        current === "ended"
          ? "ended"
          : "idle"
      );
    };
  }, [
    appendTranscript,
    speakText,
    language,
  ]);

  // ==================================================
  // END CALL
  // ==================================================

  const endCall = useCallback(() => {
    const ws = wsRef.current;

    if (
      ws &&
      ws.readyState ===
        WebSocket.OPEN
    ) {
      ws.send(
        JSON.stringify({
          type: "end_call",
        })
      );
    }

    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !==
        "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }

    setIsRecording(false);
    setStatus("summarizing");

    if (streamRef.current) {
      streamRef.current
        .getTracks()
        .forEach((track) =>
          track.stop()
        );

      streamRef.current = null;
    }
  }, []);

  // ==================================================
  // START RECORDING
  // ==================================================

  const startRecording =
    useCallback(
      async () => {
        if (
          callState !== "active" ||
          status !== "ready" ||
          isRecording
        ) {
          console.log(
            "Cannot record. Current status:",
            status
          );

          return;
        }

        try {
          if (
            "speechSynthesis" in
            window
          ) {
            window.speechSynthesis.cancel();
          }

          // ==================================================
          // IMPROVED MICROPHONE SETTINGS
          // ==================================================

          const stream =
            await navigator.mediaDevices.getUserMedia(
              {
                audio: {
                  channelCount: 1,
                  sampleRate: 48000,
                  sampleSize: 16,
                  echoCancellation: true,
                  noiseSuppression: true,
                  autoGainControl: false,
                },
              }
            );

          streamRef.current =
            stream;

          let mimeType =
            "audio/webm";

          if (
            MediaRecorder.isTypeSupported(
              "audio/webm;codecs=opus"
            )
          ) {
            mimeType =
              "audio/webm;codecs=opus";
          }

          // ==================================================
          // IMPROVED RECORDING
          // ==================================================

          const recorder =
            new MediaRecorder(
              stream,
              {
                mimeType,
                audioBitsPerSecond:
                  128000,
              }
            );

          chunksRef.current = [];

          recorder.ondataavailable =
            (event) => {
              if (
                event.data &&
                event.data.size > 0
              ) {
                chunksRef.current.push(
                  event.data
                );
              }
            };

          recorder.onerror =
            (event) => {
              console.error(
                "MediaRecorder error:",
                event
              );

              setErrorMsg(
                "Microphone recording failed."
              );

              setIsRecording(false);
              setStatus("ready");
            };

          recorder.onstop =
            async () => {
              try {
                const blob =
                  new Blob(
                    chunksRef.current,
                    {
                      type: mimeType,
                    }
                  );

                console.log(
                  "Recorded audio:",
                  blob.size,
                  "bytes"
                );

                stream
                  .getTracks()
                  .forEach((track) =>
                    track.stop()
                  );

                streamRef.current =
                  null;

                if (
                  blob.size < 1000
                ) {
                  const message =
                    language ===
                    "hindi"
                      ? "आपकी रिकॉर्डिंग बहुत छोटी थी। बोलते समय बटन दबाकर रखें।"
                      : "Your recording was too short. Hold the button while speaking.";

                  setErrorMsg(
                    message
                  );

                  setStatus("ready");

                  return;
                }

                const buffer =
                  await blob.arrayBuffer();

                const ws =
                  wsRef.current;

                if (
                  ws &&
                  ws.readyState ===
                    WebSocket.OPEN
                ) {
                  console.log(
                    "Sending audio:",
                    buffer.byteLength,
                    "bytes"
                  );

                  ws.send(buffer);

                  setStatus(
                    "transcribing"
                  );
                } else {
                  setErrorMsg(
                    "WebSocket is not connected."
                  );

                  setStatus("ready");
                }
              } catch (err) {
                console.error(
                  "Audio processing error:",
                  err
                );

                setErrorMsg(
                  "Could not process your recording."
                );

                setStatus("ready");
              }
            };

          mediaRecorderRef.current =
            recorder;

          recorder.start(250);

          setIsRecording(true);
          setStatus("recording");

          console.log(
            "Recording started"
          );
        } catch (err) {
          console.error(
            "Microphone error:",
            err
          );

          const message =
            language === "hindi"
              ? "Aria से बात करने के लिए माइक्रोफ़ोन की अनुमति आवश्यक है।"
              : "Microphone access is required to talk to Aria.";

          setErrorMsg(message);
          setStatus("ready");
        }
      },
      [
        callState,
        status,
        isRecording,
        language,
      ]
    );

  // ==================================================
  // STOP RECORDING
  // ==================================================

  const stopRecording =
    useCallback(() => {
      const recorder =
        mediaRecorderRef.current;

      if (
        !recorder ||
        recorder.state ===
          "inactive"
      ) {
        return;
      }

      console.log(
        "Stopping recording..."
      );

      recorder.stop();

      setIsRecording(false);
    }, []);

  // ==================================================
  // CLEANUP
  // ==================================================

  useEffect(() => {
    return () => {
      if (
        "speechSynthesis" in
        window
      ) {
        window.speechSynthesis.cancel();
      }

      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !==
          "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }

      wsRef.current?.close();

      streamRef.current
        ?.getTracks()
        .forEach((track) =>
          track.stop()
        );
    };
  }, []);

  // ==================================================
  // CAN TALK
  // ==================================================

  const canTalk =
    callState === "active" &&
    status === "ready" &&
    !isRecording;

  // ==================================================
  // UI
  // ==================================================

  return (
    <div className="page">

      {/* ==================================================
          NEW NAVBAR
          ================================================== */}

      <Navbar />

      {/* ==================================================
          EXISTING HEADER
          ================================================== */}

      <header className="page-header">
        <h1>
          Health Screening Call
        </h1>

        <p className="subtitle">
          Talk to Aria for a quick
          pre-visit intake, in
          English or Hindi.
        </p>
      </header>

      {/* ==================================================
          EXISTING MAIN UI
          NOTHING CHANGED
          ================================================== */}

      <main className="main-layout">

        <section className="call-panel">

          <div className="call-panel-inner">

            <h2>
              Health Screening Call
            </h2>

            <div
              className={`status-pill status-${status}`}
            >
              {STATUS_LABELS[status] ||
                status}
            </div>

            <div className="selected-language">
              Language:{" "}
              <strong>
                {language === "hindi"
                  ? "हिंदी"
                  : "English"}
              </strong>
            </div>

            {callState !== "active" &&
              callState !== "ended" && (
                <button
                  className="btn btn-primary"
                  onClick={startCall}
                >
                  Start Call
                </button>
              )}

            {callState === "active" && (
              <>
                <button
                  className={`mic-btn ${
                    isRecording
                      ? "recording"
                      : ""
                  }`}
                  disabled={
                    !canTalk &&
                    !isRecording
                  }
                  onMouseDown={
                    startRecording
                  }
                  onMouseUp={
                    stopRecording
                  }
                  onMouseLeave={() => {
                    if (isRecording) {
                      stopRecording();
                    }
                  }}
                  onTouchStart={(
                    event
                  ) => {
                    event.preventDefault();
                    startRecording();
                  }}
                  onTouchEnd={(
                    event
                  ) => {
                    event.preventDefault();
                    stopRecording();
                  }}
                >
                  {isRecording
                    ? "Release to send"
                    : "Hold to talk"}
                </button>

                <p className="talk-hint">
                  {isRecording
                    ? language ===
                      "hindi"
                      ? "बोलिए..."
                      : "Speak now..."
                    : language ===
                      "hindi"
                    ? "बोलने के लिए बटन दबाकर रखें"
                    : "Press and hold the button to speak"}
                </p>

                <button
                  className="btn btn-danger"
                  onClick={endCall}
                >
                  End Call
                </button>
              </>
            )}

            {callState === "ended" && (
              <button
                className="btn btn-primary"
                onClick={startCall}
              >
                Start New Call
              </button>
            )}

            {errorMsg && (
              <div className="error-banner">
                {errorMsg}
              </div>
            )}

          </div>
        </section>

        <section className="transcript">

          <div className="transcript-header">

            <div className="transcript-title">

              <h2>
                Live Transcript
              </h2>

              <p>
                Conversation with Aria
              </p>

            </div>

            {callState !== "active" && (
              <div className="language-switch">

                <button
                  className={
                    language ===
                    "english"
                      ? "language-btn active"
                      : "language-btn"
                  }
                  onClick={() =>
                    setLanguage(
                      "english"
                    )
                  }
                >
                  English
                </button>

                <button
                  className={
                    language ===
                    "hindi"
                      ? "language-btn active"
                      : "language-btn"
                  }
                  onClick={() =>
                    setLanguage(
                      "hindi"
                    )
                  }
                >
                  हिंदी
                </button>

              </div>
            )}

            {callState === "active" && (
              <div className="language-locked">
                {language === "hindi"
                  ? "हिंदी"
                  : "English"}
              </div>
            )}

            <div className="live-indicator">
              <span className="live-dot"></span>
              LIVE
            </div>

          </div>

          <div className="transcript-list">

            {transcript.length === 0 ? (

              <div className="empty-transcript">

                <div className="empty-icon">
                  🎙️
                </div>

                <h3>
                  No conversation yet
                </h3>

                <p>
                  Select English or
                  Hindi, then start
                  the call.
                </p>

              </div>

            ) : (

              transcript.map(
                (item) => (

                  <div
                    key={item.id}
                    className={`bubble bubble-${item.role}`}
                  >

                    <div className="bubble-top">

                      <span className="bubble-icon">
                        {item.role ===
                        "user"
                          ? "👤"
                          : item.role ===
                            "assistant"
                          ? "🤖"
                          : "ℹ️"}
                      </span>

                      <span className="bubble-role">
                        {item.role ===
                        "user"
                          ? language ===
                            "hindi"
                            ? "आप"
                            : "You"
                          : item.role ===
                            "assistant"
                          ? "Aria"
                          : "Note"}
                      </span>

                      <span className="bubble-time">
                        {item.time
                          ? item.time.toLocaleTimeString(
                              [],
                              {
                                hour:
                                  "2-digit",
                                minute:
                                  "2-digit",
                              }
                            )
                          : ""}
                      </span>

                    </div>

                    <div className="bubble-text">
                      {item.text}
                    </div>

                  </div>

                )
              )

            )}

            <div
              ref={transcriptEndRef}
            />

          </div>

        </section>

      </main>

      {/* ==================================================
          EXISTING REPORT
          ================================================== */}

      {report && (
        <section className="report">

          <h2>
            Health Screening Report
          </h2>

          <div className="report-grid">

            <ReportField
              label="Patient Name"
              value={
                report.patient_name
              }
            />

            <ReportField
              label="Main Concern"
              value={
                report.main_concern
              }
            />

            <ReportField
              label="Duration"
              value={
                report.duration
              }
            />

            <ReportField
              label="Severity"
              value={
                report.severity
              }
            />

            <ReportField
              label="Additional Symptoms"
              value={
                report
                  .additional_symptoms
                  ?.length
                  ? report.additional_symptoms.join(
                      ", "
                    )
                  : null
              }
            />

            <ReportField
              label="Aggravating / Relieving Factors"
              value={
                report.aggravating_relieving_factors
              }
            />

            <ReportField
              label="Relevant History / Medications"
              value={
                report
                  .relevant_history_or_medications ||
                `${
                  report.medical_history ||
                  ""
                }${
                  report.medications
                    ? ` | Medications: ${report.medications}`
                    : ""
                }`
              }
            />

          </div>

          {report.flags?.length > 0 && (
            <div className="flags">

              <h3>
                Flags for Doctor Review
              </h3>

              <ul>
                {report.flags.map(
                  (
                    flag,
                    index
                  ) => (
                    <li
                      key={index}
                    >
                      {flag}
                    </li>
                  )
                )}
              </ul>

            </div>
          )}

          <div className="summary">

            <h3>
              Call Summary
            </h3>

            <p>
              {
                report.call_summary
              }
            </p>

          </div>

          {report.completeness_note && (
            <div className="completeness-note">

              <em>
                {
                  report.completeness_note
                }
              </em>

            </div>
          )}

        </section>
      )}

      {/* ==================================================
          NEW FOOTER
          ================================================== */}

      <Footer />

    </div>
  );
}

// ======================================================
// REPORT FIELD
// ======================================================

function ReportField({
  label,
  value,
}) {
  return (
    <div className="report-field">

      <div className="report-field-label">
        {label}
      </div>

      <div className="report-field-value">

        {value || (
          <span className="muted">
            Not collected
          </span>
        )}

      </div>

    </div>
  );
}