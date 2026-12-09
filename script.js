"use strict";

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);
const MAX_CHARS = 5000;

// Security: only ever write text with textContent / .value, never innerHTML.
function setStatus(msg) { $("status").textContent = msg; }

// ---------- Feature detection (works on every device) ----------
const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
const ttsSupported = "speechSynthesis" in window;

(function checkSupport() {
    const notes = [];
    if (!ttsSupported) {
        notes.push("Text to speech is not supported in this browser.");
        ["speakBtn", "pauseBtn", "stopBtn", "voiceSelect", "rate", "pitch"].forEach((id) => ($(id).disabled = true));
    }
    if (!SpeechRecognitionAPI) {
        notes.push("Speech to text is not supported in this browser. Try Chrome, Edge or Safari.");
        ["listenBtn", "langSelect"].forEach((id) => ($(id).disabled = true));
    }
    if (location.protocol === "file:" || (!window.isSecureContext && location.hostname !== "localhost")) {
        notes.push("Microphone access needs HTTPS. Open this page from GitHub Pages or localhost.");
    }
    if (notes.length) {
        $("unsupported").textContent = notes.join(" ");
        $("unsupported").hidden = false;
    }
})();

// ---------- Text to speech ----------
let voices = [];

function loadVoices() {
    if (!ttsSupported) return;
    voices = speechSynthesis.getVoices();
    const select = $("voiceSelect");
    select.textContent = "";
    voices.forEach((v, i) => {
        const opt = document.createElement("option");
        opt.value = String(i);
        opt.textContent = v.name + " (" + v.lang + ")";
        if (v.default) opt.selected = true;
        select.appendChild(opt);
    });
}
if (ttsSupported) {
    loadVoices();
    speechSynthesis.onvoiceschanged = loadVoices; // voices load late on many devices
}

$("textInput").addEventListener("input", () => {
    $("charCount").textContent = $("textInput").value.length;
});
$("rate").addEventListener("input", () => ($("rateOut").textContent = Number($("rate").value).toFixed(1)));
$("pitch").addEventListener("input", () => ($("pitchOut").textContent = Number($("pitch").value).toFixed(1)));

$("speakBtn").addEventListener("click", () => {
    const text = $("textInput").value.trim().slice(0, MAX_CHARS);
    if (!text) { $("textInput").focus(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const voice = voices[Number($("voiceSelect").value)];
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.rate = Number($("rate").value);
    u.pitch = Number($("pitch").value);
    speechSynthesis.speak(u);
});
$("pauseBtn").addEventListener("click", () => {
    if (speechSynthesis.speaking && !speechSynthesis.paused) {
        speechSynthesis.pause();
        $("pauseBtn").textContent = "Resume";
    } else if (speechSynthesis.paused) {
        speechSynthesis.resume();
        $("pauseBtn").textContent = "Pause";
    }
});
$("stopBtn").addEventListener("click", () => {
    speechSynthesis.cancel();
    $("pauseBtn").textContent = "Pause";
});
window.addEventListener("beforeunload", () => ttsSupported && speechSynthesis.cancel());

// ---------- Speech to text ----------
let recognition = null;
let listening = false;
let finalText = "";

function setListening(on) {
    listening = on;
    $("listenBtn").textContent = on ? "Stop listening" : "Start listening";
    $("listenBtn").classList.toggle("active", on);
}

function startRecognition() {
    recognition = new SpeechRecognitionAPI();
    recognition.lang = $("langSelect").value;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => { setListening(true); setStatus("Listening…"); };

    recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
            const t = event.results[i][0].transcript;
            if (event.results[i].isFinal) finalText += t + " ";
            else interim += t;
        }
        $("outputText").value = finalText + interim;
    };

    recognition.onerror = (event) => {
        const messages = {
            "not-allowed": "Microphone blocked. Allow microphone access in your browser settings.",
            "service-not-allowed": "Microphone blocked. Allow microphone access in your browser settings.",
            "no-speech": "No speech heard. Try again.",
            "audio-capture": "No microphone found.",
            "network": "Network error. Speech recognition may need an internet connection.",
            "language-not-supported": "This language is not supported on your device."
        };
        setStatus(messages[event.error] || "Error: " + event.error);
    };

    recognition.onend = () => { setListening(false); if (!$("status").textContent.startsWith("Mic") && $("status").textContent === "Listening…") setStatus("Stopped"); };

    try { recognition.start(); } catch (e) { setStatus("Could not start. Try again."); }
}

$("listenBtn").addEventListener("click", () => {
    if (!SpeechRecognitionAPI) return;
    if (listening) { recognition.stop(); return; }
    startRecognition();
});

// ---------- Transcript tools ----------
$("copyBtn").addEventListener("click", async () => {
    const text = $("outputText").value;
    if (!text) return;
    try { await navigator.clipboard.writeText(text); setStatus("Copied"); }
    catch (e) { $("outputText").select(); setStatus("Press Ctrl+C to copy"); }
});
$("downloadBtn").addEventListener("click", () => {
    const text = $("outputText").value;
    if (!text) return;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "transcript.txt";
    a.click();
    URL.revokeObjectURL(url);
});
$("clearBtn").addEventListener("click", () => {
    finalText = "";
    $("outputText").value = "";
    setStatus("Ready");
});

// ---------- Offline / install support ----------
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
}
