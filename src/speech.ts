// Privacy settings can restrict speech access even when the API is present.
export function getSpeech(): SpeechSynthesis | undefined {
  try {
    return window.speechSynthesis;
  } catch {
    return undefined;
  }
}

export function getVoices(speech: SpeechSynthesis) {
  try {
    return Array.from(speech.getVoices()).filter(Boolean);
  } catch {
    return [];
  }
}

export function cancelSpeech() {
  try {
    getSpeech()?.cancel?.();
  } catch {
    // A blocked speech service should not interrupt workout controls.
  }
}

export function speak(text: string, voice: string) {
  try {
    const speech = getSpeech();
    if (!speech) return;
    cancelSpeech();
    const msg = new SpeechSynthesisUtterance(text);
    if (voice)
      msg.voice = getVoices(speech).find((v) => v.voiceURI === voice) ?? null;
    speech.speak(msg);
  } catch {
    // Continue the workout without audio if speech is unavailable.
  }
}
