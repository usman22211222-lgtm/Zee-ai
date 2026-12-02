# Nova AI — Android MVP

A starter Android AI companion inspired by the *general product idea* of a voice-enabled personal AI character. It is independently branded and does not copy Stonic's code or assets.

## Included in this MVP
- Dark sci-fi inspired mobile UI
- Chat connected to an Ollama-compatible local AI server
- Speech-to-text input (Android speech recognition service)
- Text-to-speech replies
- Persistent, user-managed memories (AsyncStorage)
- Notes and simple task completion
- Basic user profile and model-server settings

## Requirements
- Node.js LTS
- Android Studio + Android SDK
- A physical Android phone or emulator
- For free local AI: a computer on the same Wi-Fi network running Ollama

## Run
```bash
npm install
npx expo prebuild
npx expo run:android
```
This app uses native speech-recognition functionality, so use an Expo development build; Expo Go is not sufficient.

## Connect a free local model
1. Install Ollama on your computer: https://ollama.com
2. Pull a model: `ollama pull llama3.2`
3. Start Ollama: `ollama serve`
4. Configure Ollama to accept requests from your local network and configure CORS for your app's development origin. Do not expose the Ollama port directly to the public internet.
5. Find your computer's LAN IP (for example `192.168.1.10`).
6. In Nova Settings, enter `http://192.168.1.10:11434`.

The exact model name in `App.js` is currently `llama3.2`; change it if you install another Ollama model.

## Current limitations
- The AI server must be running on another device; the Android app does not yet bundle a local model.
- Speech recognition availability and language support depend on Android's installed speech service.
- Reminders currently live as notes; scheduled notifications are not implemented yet.
- Phone-wide automation, background wake word, remote PC control, image understanding, web research and multi-agent skills are not part of this first MVP.
- The app has not been compiled or tested on a physical Android device in this environment.

## Privacy
Memories, notes and chat history are stored locally on the phone using AsyncStorage. Chat prompts are sent to the Ollama server you configure. Do not save passwords, payment details or other secrets as memories.
