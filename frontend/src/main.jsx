import React, { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight, AudioLines, Check, ChevronDown, CircleHelp, Download,
  FileText, Globe2, Languages, Mic, Paperclip, ShieldCheck, Sparkles,
  Volume2, WandSparkles, X
} from "lucide-react";
import "./styles.css";

const API = import.meta.env.VITE_API_URL || "http://localhost:8000";
const SAMPLE_FIELDS = ["Full name", "Date of birth", "Mobile number", "Address", "Annual family income", "Bank account number"];
const copy = {
  English: {
    eyebrow: "YOUR PAPERWORK, MADE HUMAN",
    title: "Every form has a way through.",
    subtitle: "Speak in your language. Understand every field. Apply with confidence.",
    upload: "Upload your form",
    uploadSub: "PDF or photo · up to 12 MB",
    choose: "Choose a file",
    demo: "Try a sample form",
    mode: "How would you like Mitra to help?",
    guided: "Guide me",
    guidedSub: "Explain each field while I fill it in.",
    assisted: "Help me fill it",
    assistedSub: "Answer simple questions and review a draft.",
    language: "Your language",
    fields: "Let's go through the form",
    explain: "Explain this field",
    answer: "Your answer",
    placeholder: "Say or type your answer…",
    speak: "Speak",
    stop: "Stop",
    review: "Review my draft",
    download: "Download draft",
    privacy: "Your answers stay in this session. Never enter information you do not want to share.",
    missing: "Still needs an answer",
    draftReady: "Your draft is ready to review",
    source: "Prototype guidance only. Verify requirements with the official scheme or form instructions.",
    reset: "Start over",
    uploaded: "Form ready",
    demoLabel: "DEMO MODE",
  },
  Hindi: {
    eyebrow: "आपके दस्तावेज़, अब आसान",
    title: "हर फ़ॉर्म भरना अब आसान है।",
    subtitle: "अपनी भाषा में बोलें। हर फ़ील्ड समझें। भरोसे के साथ आवेदन करें।",
    upload: "अपना फ़ॉर्म अपलोड करें",
    uploadSub: "PDF या फोटो · अधिकतम 12 MB",
    choose: "फ़ाइल चुनें",
    demo: "नमूना फ़ॉर्म आज़माएँ",
    mode: "मित्र आपकी कैसे मदद करे?",
    guided: "मुझे समझाएँ",
    guidedSub: "मैं फ़ॉर्म भरूँ, आप हर फ़ील्ड समझाएँ।",
    assisted: "फ़ॉर्म भरने में मदद करें",
    assistedSub: "सवालों के जवाब दें और ड्राफ्ट जाँचें।",
    language: "आपकी भाषा",
    fields: "आइए फ़ॉर्म भरें",
    explain: "यह फ़ील्ड समझाएँ",
    answer: "आपका जवाब",
    placeholder: "अपना जवाब बोलें या लिखें…",
    speak: "बोलें",
    stop: "रोकें",
    review: "ड्राफ्ट जाँचें",
    download: "ड्राफ्ट डाउनलोड करें",
    privacy: "आपके जवाब इसी सत्र में रहते हैं। केवल सही जानकारी भरें।",
    missing: "जवाब बाकी है",
    draftReady: "आपका ड्राफ्ट जाँचने के लिए तैयार है",
    source: "यह केवल शुरुआती मार्गदर्शन है। आधिकारिक निर्देश ज़रूर जाँचें।",
    reset: "फिर से शुरू करें",
    uploaded: "फ़ॉर्म तैयार है",
    demoLabel: "डेमो मोड",
  },
};

function App() {
  const [language, setLanguage] = useState("English");
  const [mode, setMode] = useState("assisted");
  const [file, setFile] = useState(null);
  const [fields, setFields] = useState(SAMPLE_FIELDS);
  const [answers, setAnswers] = useState({});
  const [active, setActive] = useState(0);
  const [explanation, setExplanation] = useState("");
  const [notice, setNotice] = useState("");
  const [extractedText, setExtractedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [review, setReview] = useState(false);
  const [listening, setListening] = useState(false);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);
  const t = copy[language];

  function reset() {
    setFile(null); setFields(SAMPLE_FIELDS); setAnswers({}); setActive(0);
    setExplanation(""); setNotice(""); setExtractedText(""); setReview(false); setMode("assisted");
  }

  async function handleFile(selected) {
    if (!selected) return;

    const allowedTypes = [
      "application/pdf",
      "image/png",
      "image/jpeg",
      "image/webp",
    ];
    const extension = selected.name.split(".").pop()?.toLowerCase();
    const allowedExtensions = ["pdf", "png", "jpg", "jpeg", "webp"];

    if (selected.size > 12 * 1024 * 1024) {
      setNotice("Please choose a file smaller than 12 MB.");
      return;
    }

    if (
      !allowedTypes.includes(selected.type) &&
      !allowedExtensions.includes(extension)
    ) {
      setNotice("Please upload a PDF, PNG, JPG, JPEG, or WebP file.");
      return;
    }

    setFile(selected);
    setNotice("");
    setExplanation("");
    setExtractedText("");
    setReview(false);
    setLoading(true);

    try {
      const data = new FormData();
      data.append("file", selected);

      const response = await fetch(`${API}/api/forms/extract`, {
        method: "POST",
        body: data,
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          result.detail || `Could not read this file (HTTP ${response.status}).`
        );
      }

      const text = result.text || "";
      const detectedFields = Array.isArray(result.fields)
        ? result.fields
        : [];

      setExtractedText(text);

      if (detectedFields.length > 0) {
        setFields(detectedFields);
        setAnswers(Object.fromEntries(detectedFields.map((field) => [field, ""])));
        setActive(0);
        setNotice(
          `OCR completed. Detected ${detectedFields.length} likely field(s). Please verify them against the original form.`
        );
      } else if (text.trim()) {
        setNotice(
          "Text was extracted, but no likely form fields were detected. You can still review the extracted text or use the sample workflow."
        );
      } else {
        setNotice(
          "The file was processed, but no readable text was found. Try a clearer scan or photo."
        );
      }
    } catch (error) {
      setNotice(
        error.message ||
          "Could not connect to the Mitra AI API. Make sure Docker is running and the backend is available."
      );
    } finally {
      setLoading(false);
    }
  }

  async function explain() {
    setLoading(true); setExplanation("");
    try {
      const response = await fetch(`${API}/api/forms/explain`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ field_name: fields[active], language }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error();
      setExplanation(result.explanation);
    } catch {
      setExplanation(language === "Hindi"
        ? "इस फ़ील्ड के लिए आधिकारिक निर्देश देखें और केवल सही जानकारी भरें।"
        : "Check the official instructions for this field and enter only information you can verify.");
    } finally { setLoading(false); }
  }

  function startVoice() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setNotice("Voice input is not supported in this browser. You can type your answer instead.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const spoken = event.results[0][0].transcript;
      setAnswers((prev) => ({ ...prev, [fields[active]]: spoken }));
      setListening(false);
    };
    recognition.onerror = () => { setListening(false); setNotice("Could not capture speech. Please try again or type your answer."); };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;
    setListening(true); recognition.start();
  }

  function speak(text) {
    if (!("speechSynthesis" in window)) {
      setNotice("Speech playback is not supported in this browser."); return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === "Hindi" ? "hi-IN" : "en-IN";
    window.speechSynthesis.speak(utterance);
  }

  async function prepareReview() {
    setLoading(true);
    try {
      const response = await fetch(`${API}/api/forms/draft`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, language }),
      });
      if (!response.ok) throw new Error();
      const result = await response.json();
      setAnswers(result.answers || answers);
    } catch { /* The local review still works without the API. */ }
    setReview(true); setLoading(false);
  }

  function downloadDraft() {
    const content = [
      "MITRA AI — REVIEWABLE DRAFT",
      "Prototype output — verify against the original form before use.",
      "",
      ...fields.map((field) => `${field}: ${answers[field] || "[NOT PROVIDED — fill this in]"}`),
      "",
      "This draft has not been submitted to any authority."
    ].join("\n");
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "mitra-ai-draft.txt"; link.click();
    URL.revokeObjectURL(url);
  }

  const progress = Math.round((Object.values(answers).filter((v) => v?.trim()).length / Math.max(fields.length, 1)) * 100);

  return (
    <div className="app-shell">
      <header className="topbar">
        <button className="brand" onClick={reset} aria-label="Mitra AI home">
          <span className="brand-mark"><AudioLines size={21} /></span>
          <span>mitra<span className="brand-ai">.ai</span><small>YOUR FORM COMPANION</small></span>
        </button>
        <div className="top-actions">
          <span className="secure-label"><ShieldCheck size={15}/> Private by design</span>
          <label className="language-select"><Globe2 size={16}/>
            <select value={language} onChange={(e) => { setLanguage(e.target.value); setExplanation(""); }}>
              <option>English</option><option>Hindi</option>
            </select><ChevronDown size={13}/>
          </label>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow"><span className="eyebrow-dot"></span>{t.eyebrow}</div>
            <h1>{t.title}</h1>
            <p>{t.subtitle}</p>
            <div className="hero-proof"><span><Check size={15}/> No English required</span><span><Check size={15}/> You stay in control</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="sun"></div><div className="art-card art-card-back"><span className="mini-line"></span><span className="mini-line short"></span><span className="mini-box"></span><span className="mini-line"></span></div>
            <div className="art-card art-card-front"><div className="art-file"><FileText size={25}/></div><span className="art-line"></span><span className="art-line medium"></span><div className="art-check"><Check size={17}/><span>Ready when you are</span></div></div>
            <div className="art-bubble"><AudioLines size={21}/><span>Namaste!</span></div>
          </div>
        </section>

        <section className="workspace">
          <div className="section-heading"><div><span className="step-kicker">STEP 01</span><h2>{t.upload}</h2><p>{t.uploadSub}</p></div><div className="step-icon"><Paperclip size={20}/></div></div>
          <div className={`upload-zone ${file ? "has-file" : ""}`} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]); }}>
            <input ref={inputRef} type="file" accept=".pdf,image/png,image/jpeg,image/webp" hidden onChange={(e) => handleFile(e.target.files?.[0])}/>
            <div className="upload-symbol">{file ? <FileText size={25}/> : <Download size={25}/>}</div>
            {file ? <><strong>{file.name}</strong><span>{t.uploaded} · {(file.size / 1024).toFixed(0)} KB</span><button className="text-button" onClick={() => { setFile(null); inputRef.current.value = ""; }}>{t.reset}</button></>
              : <><strong>Drop your form here</strong><span>or choose a file from your device</span><button className="button button-dark" onClick={() => inputRef.current?.click()}>{t.choose}<ArrowRight size={16}/></button></>}
          </div>
          <div className="upload-footer"><span><ShieldCheck size={14}/>{t.privacy}</span><button className="text-button" onClick={() => { setFile(null); setFields(SAMPLE_FIELDS); setAnswers({}); setNotice("Sample form loaded. Explore the flow without uploading personal documents."); }}>{t.demo}</button></div>
          {loading && <div className="notice"><span className="spinner"></span>Working on your form…</div>}
          {notice && <div className="notice"><CircleHelp size={16}/><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}
          {extractedText && (
            <details className="extracted-text">
              <summary>View extracted text</summary>
              <pre>{extractedText}</pre>
            </details>
          )}
        </section>

        <section className="workspace mode-workspace">
          <div className="section-heading"><div><span className="step-kicker">STEP 02</span><h2>{t.mode}</h2><p>Choose the support that feels right for you.</p></div><div className="step-icon"><WandSparkles size={20}/></div></div>
          <div className="mode-grid">
            <button className={`mode-card ${mode === "guided" ? "selected" : ""}`} onClick={() => { setMode("guided"); setReview(false); }}>
              <span className="mode-icon guided-icon"><CircleHelp size={22}/></span><span className="mode-title">{t.guided}</span><span className="mode-desc">{t.guidedSub}</span><span className="mode-radio">{mode === "guided" && <span/>}</span>
            </button>
            <button className={`mode-card ${mode === "assisted" ? "selected" : ""}`} onClick={() => { setMode("assisted"); setReview(false); }}>
              <span className="mode-icon assisted-icon"><Sparkles size={22}/></span><span className="mode-title">{t.assisted}</span><span className="mode-desc">{t.assistedSub}</span><span className="mode-radio">{mode === "assisted" && <span/>}</span>
            </button>
          </div>
        </section>

        <section className="workspace form-workspace">
          <div className="section-heading"><div><span className="step-kicker">STEP 03</span><h2>{t.fields}</h2><p>Nothing is submitted automatically. You review every answer.</p></div><div className="step-icon"><FileText size={20}/></div></div>
          {!review ? <div className="form-layout">
            <aside className="field-list">
              <div className="progress-label"><span>YOUR PROGRESS</span><strong>{progress}%</strong></div><div className="progress-track"><span style={{width:`${progress}%`}}/></div>
              {fields.map((field, i) => <button key={field} className={`field-item ${active === i ? "active" : ""}`} onClick={() => {setActive(i); setExplanation("");}}><span className="field-number">{answers[field]?.trim() ? <Check size={14}/> : String(i+1).padStart(2,"0")}</span><span>{field}</span><ArrowRight size={14}/></button>)}
            </aside>
            <div className="field-panel">
              <div className="field-panel-top"><span className="field-tag">FIELD {String(active+1).padStart(2,"0")} OF {String(fields.length).padStart(2,"0")}</span><span className="optional-label">Your information</span></div>
              <h3>{fields[active]}</h3>
              <p className="field-hint">Not sure what to write? Mitra can explain this field in simple language.</p>
              <div className="field-tools"><button className="button button-soft" onClick={explain}><CircleHelp size={16}/>{t.explain}</button>{explanation && <button className="icon-button" onClick={() => speak(explanation)} title="Read explanation aloud"><Volume2 size={17}/></button>}</div>
              {explanation && <div className="explanation"><Sparkles size={16}/><p>{explanation}</p></div>}
              <label className="answer-label">{t.answer}<span> · Don't guess</span></label>
              <textarea rows="3" value={answers[fields[active]] || ""} onChange={(e) => setAnswers((prev) => ({...prev,[fields[active]]:e.target.value}))} placeholder={t.placeholder}/>
              <div className="voice-row"><span><ShieldCheck size={14}/> Only you can confirm your answers.</span><button className={`voice-button ${listening ? "listening" : ""}`} onClick={listening ? () => {recognitionRef.current?.stop();setListening(false);} : startVoice}><Mic size={16}/>{listening ? t.stop : t.speak}</button></div>
              <div className="field-nav"><button className="button button-outline" disabled={active===0} onClick={() => {setActive(active-1);setExplanation("");}}>Previous</button>{active < fields.length-1 ? <button className="button button-dark" onClick={() => {setActive(active+1);setExplanation("");}}>Next field <ArrowRight size={16}/></button> : <button className="button button-dark" onClick={prepareReview} disabled={loading}>{t.review}<ArrowRight size={16}/></button>}</div>
              {mode === "guided" && <div className="mode-note"><Languages size={16}/><span>Guided mode: use the explanation before filling each answer yourself.</span></div>}
            </div>
          </div> : <div className="review-panel">
            <div className="review-success"><span><Check size={22}/></span><div><h3>{t.draftReady}</h3><p>Check spelling, dates, numbers and required documents before using it.</p></div></div>
            {fields.map((field) => <div className="review-row" key={field}><span>{field}</span><strong>{answers[field]?.trim() || <em>{t.missing}</em>}</strong><button className="text-button" onClick={() => {setActive(fields.indexOf(field));setReview(false);}}>Edit</button></div>)}
            <div className="review-warning"><ShieldCheck size={17}/>{t.source}</div>
            <div className="review-actions"><button className="button button-outline" onClick={() => setReview(false)}>Back to edit</button><button className="button button-dark" onClick={downloadDraft}><Download size={16}/>{t.download}</button></div>
          </div>}
        </section>
        <section className="closing-note"><span className="closing-mark"><AudioLines size={19}/></span><div><strong>Forms should never be a barrier.</strong><p>Mitra helps you understand the process. You remain in charge of every answer.</p></div></section>
      </main>
      <footer><span>© 2026 Mitra AI · Prototype</span><span><ShieldCheck size={14}/> Your voice. Your choices. Your form.</span></footer>
    </div>
  );
}

createRoot(document.getElementById("root")).render(<App />);
