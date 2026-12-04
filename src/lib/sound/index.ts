"use client";

import { useSyncExternalStore } from "react";

/**
 * Game sound effects, synthesised live with the Web Audio API.
 * No audio files: every sound is original and costs nothing to load.
 * The AudioContext is created on the first user gesture (browser autoplay rules).
 */

const KEY = "qm-sound";
const EVENT = "qm-sound-change";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function isMuted(): boolean {
  try {
    return localStorage.getItem(KEY) === "off";
  } catch {
    return false;
  }
}

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined" || isMuted()) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.45;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return { ctx, out: master! };
}

interface ToneOpts {
  freq: number;
  to?: number;
  at?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  attack?: number;
  filter?: number;
}

function tone({ freq, to, at = 0, dur, type = "sine", gain = 0.5, attack = 0.005, filter }: ToneOpts) {
  const a = audio();
  if (!a) return;
  const t0 = a.ctx.currentTime + at;
  const osc = a.ctx.createOscillator();
  const env = a.ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  let node: AudioNode = osc;
  if (filter) {
    const f = a.ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filter;
    osc.connect(f);
    node = f;
  }
  node.connect(env).connect(a.out);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  /** Unlocks audio; call from a click/keypress before the first sound. */
  unlock() {
    audio();
  },
  countdown() {
    tone({ freq: 660, dur: 0.14, type: "triangle", gain: 0.35 });
  },
  go() {
    tone({ freq: 880, dur: 0.1, type: "triangle", gain: 0.35 });
    tone({ freq: 1320, at: 0.08, dur: 0.22, type: "triangle", gain: 0.35 });
  },
  /** Answers appear. */
  reveal() {
    tone({ freq: 420, to: 760, dur: 0.12, type: "sine", gain: 0.18 });
  },
  /** One tick per second; gets higher, louder and doubled in the last seconds. */
  tick(secondsLeft: number) {
    if (secondsLeft <= 0) return;
    if (secondsLeft <= 3) {
      tone({ freq: 1500, dur: 0.05, type: "square", gain: 0.12, filter: 3500 });
      tone({ freq: 1500, at: 0.12, dur: 0.05, type: "square", gain: 0.09, filter: 3500 });
    } else if (secondsLeft <= 5) {
      tone({ freq: 1200, dur: 0.045, type: "square", gain: 0.09, filter: 3000 });
    } else {
      tone({ freq: 950, dur: 0.035, type: "square", gain: 0.05, filter: 2500 });
    }
  },
  correct() {
    [1046.5, 1318.5, 1568].forEach((f, i) =>
      tone({ freq: f, at: i * 0.07, dur: 0.22, type: "triangle", gain: 0.3 }),
    );
  },
  wrong() {
    tone({ freq: 233, to: 175, dur: 0.18, type: "sawtooth", gain: 0.22, filter: 900 });
    tone({ freq: 175, to: 130, at: 0.16, dur: 0.28, type: "sawtooth", gain: 0.22, filter: 800 });
  },
  timeout() {
    tone({ freq: 140, dur: 0.5, type: "sawtooth", gain: 0.2, filter: 600, attack: 0.02 });
  },
  /** End of game; brighter when the result is good. */
  finish(ratio: number) {
    const notes = ratio >= 0.75 ? [784, 988, 1175, 1568] : ratio >= 0.5 ? [659, 784, 988] : [523, 494];
    notes.forEach((f, i) => tone({ freq: f, at: i * 0.11, dur: 0.3, type: "triangle", gain: 0.28 }));
  },
};

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

export function useSoundEnabled(): [boolean, () => void] {
  const enabled = useSyncExternalStore(subscribe, () => !isMuted(), () => true);
  const toggle = () => {
    try {
      if (enabled) localStorage.setItem(KEY, "off");
      else localStorage.removeItem(KEY);
    } catch {}
    window.dispatchEvent(new Event(EVENT));
    if (!enabled) sfx.reveal();
  };
  return [enabled, toggle];
}
