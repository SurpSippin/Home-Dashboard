import { useCallback, useEffect, useRef, useState } from 'react';
import { executeVoiceCommand, type VoiceActionHandlers } from '../utils/voiceCommandParser';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useVoiceControl(handlers: VoiceActionHandlers) {
  const [supported] = useState<boolean>(() => getSpeechRecognitionCtor() !== null);
  const [listening, setListening] = useState(false);
  const [voiceFeedbackEnabled, setVoiceFeedbackEnabled] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [lastMatched, setLastMatched] = useState<boolean | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const speakConfirmation = useCallback(
    (msg: string) => {
      if (!voiceFeedbackEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(msg);
        utter.rate = 1.05;
        utter.pitch = 1.0;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore speech synthesis errors in restricted environments
      }
    },
    [voiceFeedbackEnabled],
  );

  const runCommand = useCallback(
    (text: string) => {
      const result = executeVoiceCommand(text, handlersRef.current);
      setTranscript(text);
      setLastMatched(result.matched);
      setStatusMessage(result.summary);
      setErrorMessage(null);
      if (result.matched) {
        speakConfirmation(result.summary);
      }
      return result;
    },
    [speakConfirmation],
  );

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
    setListening(false);
  }, []);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setErrorMessage('Browser speech recognition is unavailable here. Use the quick command bar below.');
      return;
    }

    setErrorMessage(null);
    setTranscript('');
    setStatusMessage('Listening for a smart home command...');
    setLastMatched(null);

    try {
      const rec = new Ctor();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        let interim = '';
        let finalText = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const phrase = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalText += phrase;
          } else {
            interim += phrase;
          }
        }
        if (interim) {
          setTranscript(interim.trim());
        }
        if (finalText.trim()) {
          runCommand(finalText.trim());
        }
      };

      rec.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setErrorMessage('Microphone permission denied. Allow mic access or type a command below.');
        } else if (event.error === 'no-speech') {
          setErrorMessage('No speech detected. Try again or pick a sample command.');
        } else if (event.error !== 'aborted') {
          setErrorMessage(`Speech recognition error: ${event.error}`);
        }
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      recognitionRef.current = rec;
      rec.start();
      setListening(true);
    } catch {
      setErrorMessage('Could not start microphone recognition. Use the command input below.');
      setListening(false);
    }
  }, [runCommand]);

  const toggleListening = useCallback(() => {
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  }, [listening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  return {
    supported,
    listening,
    transcript,
    statusMessage,
    lastMatched,
    errorMessage,
    voiceFeedbackEnabled,
    setVoiceFeedbackEnabled,
    startListening,
    stopListening,
    toggleListening,
    runCommand,
  };
}
