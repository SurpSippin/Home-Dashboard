import React, { useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX, X } from 'lucide-react';

interface VoiceControlDrawerProps {
  open: boolean;
  onClose: () => void;
  supported: boolean;
  listening: boolean;
  transcript: string;
  statusMessage: string | null;
  lastMatched: boolean | null;
  errorMessage: string | null;
  voiceFeedbackEnabled: boolean;
  onToggleVoiceFeedback: () => void;
  onToggleListening: () => void;
  onRunCommand: (command: string) => void;
}

const SAMPLE_COMMANDS = [
  'Turn on waterfall',
  'Set pool lights to cobalt',
  'Set pool heater to 88',
  'Open garage door',
  'Set living room to 70',
  'Evening lights',
];

export const VoiceControlDrawer: React.FC<VoiceControlDrawerProps> = ({
  open,
  onClose,
  supported,
  listening,
  transcript,
  statusMessage,
  lastMatched,
  errorMessage,
  voiceFeedbackEnabled,
  onToggleVoiceFeedback,
  onToggleListening,
  onRunCommand,
}) => {
  const [manualText, setManualText] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    onRunCommand(manualText.trim());
    setManualText('');
  };

  return (
    <aside
      aria-label="Voice Command Control"
      className="pointer-events-auto fixed top-[58px] right-4 z-20 w-[300px] rounded-xl bg-[#0d121b]/95 border border-slate-700/80 shadow-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 bg-[#111722]">
        <div className="flex items-center gap-2">
          <Mic className={`w-3.5 h-3.5 ${listening ? 'text-rose-400' : 'text-sky-400'}`} />
          <span className="text-xs font-semibold text-slate-100">Voice Control</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onToggleVoiceFeedback}
            title={voiceFeedbackEnabled ? 'Mute spoken replies' : 'Enable spoken replies'}
            aria-label={voiceFeedbackEnabled ? 'Mute spoken replies' : 'Enable spoken replies'}
            className={`p-1 rounded hover:bg-slate-800 transition-colors ${
              voiceFeedbackEnabled ? 'text-sky-400' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            {voiceFeedbackEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice control panel"
            className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Microphone Trigger & Live Transcript */}
      <div className="p-3 space-y-2.5">
        <button
          type="button"
          onClick={onToggleListening}
          className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
            listening
              ? 'bg-rose-500 text-white hover:bg-rose-400'
              : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
          }`}
        >
          {listening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          <span>
            {listening ? 'Stop Listening' : supported ? 'Speak Command' : 'Microphone Unavailable'}
          </span>
        </button>

        {(transcript || statusMessage || errorMessage) && (
          <div className="p-2.5 rounded-lg bg-[#141b27] border border-slate-800 space-y-1">
            {transcript && (
              <div className="text-xs text-slate-100 font-medium">
                &ldquo;{transcript}&rdquo;
              </div>
            )}
            {errorMessage ? (
              <div className="text-[11px] text-rose-300">{errorMessage}</div>
            ) : statusMessage ? (
              <div
                className={`text-[11px] ${
                  lastMatched === true
                    ? 'text-emerald-300'
                    : lastMatched === false
                      ? 'text-amber-300'
                      : 'text-slate-400'
                }`}
              >
                {statusMessage}
              </div>
            ) : null}
          </div>
        )}

        {/* Text Command Fallback / Quick Entry */}
        <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
          <input
            type="text"
            value={manualText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="Type or test a command..."
            className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-[#141b27] border border-slate-800 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            aria-label="Run command"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 transition-colors shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Quick Voice Command Presets */}
        <div className="space-y-1.5 pt-1 border-t border-slate-800">
          <div className="text-[10px] text-slate-400">Sample Commands</div>
          <div className="flex flex-wrap gap-1">
            {SAMPLE_COMMANDS.map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => onRunCommand(cmd)}
                className="px-2 py-1 rounded bg-[#141b27] hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 hover:text-white transition-colors whitespace-nowrap"
              >
                {cmd}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
};
