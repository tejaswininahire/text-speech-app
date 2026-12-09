# Voice Tools

Browser-based text to speech and speech to text. No server, no tracking, nothing uploaded.

## Features
- Choose voice, speed and pitch; pause, resume, stop
- Live speech to text in several languages (continuous mode)
- Copy or download the transcript
- Works on phone, tablet and desktop; light and dark mode
- Installable and works offline (PWA)

## Run locally
Open a terminal in this folder and run `python -m http.server 8000`, then visit http://localhost:8000

## Security notes
- Strict Content-Security-Policy, no inline scripts, no external libraries
- Text is written with `.value` / `textContent` only (no `innerHTML`), which prevents XSS
- Microphone is used only after you press Start and only in a secure (HTTPS) page
- No data is stored or sent by this app. Note: Chrome's speech recognition may send audio to the browser vendor's service

## Browser support
Text to speech: all modern browsers. Speech to text: Chrome, Edge, Safari (Firefox does not support it yet).
