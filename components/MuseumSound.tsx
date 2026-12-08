"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import recordings from "@/lib/museum-audio.json";
import passage from "@/lib/passage-sound.json";
import { Glyph } from "./TourGlyph";

type Reference = { title: string; url: string };
type Documentary = {
  id: string;
  title: string;
  language: string;
  credit: string;
  license: string;
  terms: string;
  source: string;
  transcript: string;
  edit: string;
};
type Guide = {
  id: string;
  title: string;
  transcript: string;
  sources: Reference[];
  documentary?: Documentary;
  documentaryFirst?: boolean;
};
const guides: Record<string, Guide> = recordings;
const defaultVolume = 45;

export function MuseumSound({
  roomId,
  roomTitle,
}: {
  roomId?: string;
  roomTitle?: string;
}) {
  const player = useRef<HTMLAudioElement>(null);
  const mixer = useRef<{ context: AudioContext; gain: GainNode } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const optIn = useRef(false);
  const attempt = useRef(0);
  const [enabled, setEnabled] = useState(false);
  const [volume, setVolume] = useState(defaultVolume);
  const [selection, setSelection] = useState<{
    roomId: string;
    field: boolean;
  } | null>(null);
  const [readingField, setReadingField] = useState<boolean | null>(null);
  const [problem, setProblem] = useState("");
  const guide = roomId ? guides[roomId] : undefined;
  const documentary = guide?.documentary;
  const isDocumentary =
    !!documentary &&
    (selection && selection.roomId === roomId
      ? selection.field
      : !!guide?.documentaryFirst);
  const track = isDocumentary ? documentary.id : guide?.id || "senzeni-na";
  const currentTrack = useRef(track);
  const displayField = !!documentary && (readingField ?? isDocumentary);
  const narrationCredit =
    "Museum narration · synthetic reading of a sourced account";

  function setListening(value: boolean) {
    optIn.current = value;
    setEnabled(value);
  }
  const play = useCallback((id: string, restart = false) => {
    const el = player.current;
    if (!el || !optIn.current || document.hidden) return;
    const url = "/audio/" + id + ".mp3";
    const serial = ++attempt.current;
    if (el.getAttribute("src") !== url) {
      el.pause();
      el.src = url;
    } else if (restart) el.currentTime = 0;
    el.loop = id === "senzeni-na";
    setProblem("");
    void el.play().catch((error: DOMException) => {
      if (attempt.current !== serial || error.name === "AbortError") return;
      setListening(false);
      setProblem(
        error.name === "NotAllowedError"
          ? "Press play to start the audio."
          : "This recording could not be played. Its transcript is below.",
      );
    });
  }, []);

  function start(id = track, restart = false) {
    const el = player.current;
    if (!el) return;
    if (!mixer.current && typeof AudioContext !== "undefined") {
      try {
        const context = new AudioContext();
        const gain = context.createGain();
        const source = context.createMediaElementSource(el);
        source.connect(gain).connect(context.destination);
        mixer.current = { context, gain };
      } catch {
        /* The media element can play directly on older browsers. */
      }
    }
    if (mixer.current) {
      el.volume = 1;
      mixer.current.gain.gain.value = volume / 100;
      void mixer.current.context.resume().catch(() => {});
    } else el.volume = volume / 100;
    setListening(true);
    play(id, restart);
  }
  function pause() {
    attempt.current++;
    setListening(false);
    player.current?.pause();
  }
  useEffect(() => {
    const saved = localStorage.getItem("bb-museum-volume");
    const n = saved === null ? defaultVolume : Number(saved);
    if (Number.isFinite(n) && n >= 0 && n <= 100) setVolume(n);
  }, []);
  useEffect(() => {
    if (mixer.current) {
      const { context, gain } = mixer.current;
      gain.gain.setTargetAtTime(volume / 100, context.currentTime, 0.04);
    } else if (player.current) player.current.volume = volume / 100;
  }, [volume]);
  useEffect(() => {
    setSelection(null);
  }, [roomId]);
  useEffect(() => {
    const el = player.current;
    if (!el || track === currentTrack.current) return;
    currentTrack.current = track;
    attempt.current++;
    if (el.getAttribute("src") === "/audio/" + track + ".mp3") return;
    el.pause();
    el.removeAttribute("src");
    el.load();
    setProblem("");
    if (optIn.current) play(track);
  }, [track, play]);
  useEffect(() => {
    function visibility() {
      const el = player.current;
      if (document.hidden) {
        attempt.current++;
        el?.pause();
      } else if (optIn.current && !el?.ended) play(currentTrack.current);
    }
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [play]);
  useEffect(
    () => () => {
      void mixer.current?.context.close().catch(() => {});
    },
    [],
  );

  function onEnded() {
    if (
      guide &&
      documentary &&
      optIn.current &&
      isDocumentary === !!guide.documentaryFirst
    )
      setSelection({ roomId: guide.id, field: !isDocumentary });
  }
  function selectTrack(field: boolean) {
    setReadingField(field);
    setSelection(guide ? { roomId: guide.id, field } : null);
    start(
      field && documentary ? documentary.id : guide?.id || "senzeni-na",
      true,
    );
  }

  return (
    <>
      <audio ref={player} preload="none" onEnded={onEnded} />
      <div
        className="museum-sound-controls"
        role="group"
        aria-label="Museum sound"
      >
        {enabled && isDocumentary && (
          <span className="playing-credit">{documentary.title}</span>
        )}
        <button
          type="button"
          className="sound-switch"
          aria-label={enabled ? "Mute museum sound" : "Play museum sound"}
          aria-pressed={enabled}
          onClick={() => (enabled ? pause() : start())}
        >
          <Glyph kind={enabled ? "sound" : "mute"} size={17} />
          <span>Sound {enabled ? "on" : "off"}</span>
        </button>
        <button
          type="button"
          className="sound-notes"
          aria-label="Audio guide and transcript"
          title="Audio guide and transcript"
          onClick={() => {
            setReadingField(isDocumentary);
            dialog.current?.showModal();
          }}
        >
          <Glyph kind="transcript" size={16} />
        </button>
      </div>
      <dialog
        className="tour-dialog sound-dialog"
        ref={dialog}
        aria-labelledby="audio-guide-heading"
        onClose={() => setReadingField(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <div className="tour-panel">
          <header>
            <span className="tour-label">Listening guide</span>
            <button
              type="button"
              aria-label="Close audio guide"
              onClick={() => dialog.current?.close()}
            >
              <Glyph kind="close" />
            </button>
          </header>
          <div className="tour-modal-body reading-interior">
            <p className="tour-label">{roomTitle || "Museum passages"}</p>
            <h2 id="audio-guide-heading">
              {displayField ? documentary.title : guide?.title || passage.title}
            </h2>
            <p className="audio-credit">
              {displayField
                ? documentary.credit
                : guide
                  ? narrationCredit
                  : passage.credit}
            </p>
            <div className="audio-transport">
              <button
                type="button"
                aria-label={enabled ? "Mute audio" : "Play audio"}
                onClick={() => (enabled ? pause() : start())}
              >
                <Glyph kind={enabled ? "mute" : "sound"} />
                {enabled ? "Mute" : "Play"}
              </button>
              <button type="button" onClick={() => selectTrack(displayField)}>
                Replay from start
              </button>
              <label>
                Volume{" "}
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  aria-label="Museum volume"
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    setVolume(n);
                    localStorage.setItem("bb-museum-volume", String(n));
                  }}
                />
                <output>{volume}%</output>
              </label>
            </div>
            {problem && <p role="status">{problem}</p>}
            <section>
              <h3>{guide ? "Transcript" : "Listening notes"}</h3>
              <p>
                {displayField
                  ? documentary.transcript
                  : guide?.transcript || passage.transcript}
              </p>
            </section>
            {displayField && (
              <p className="audio-credit">
                {documentary.language} · {documentary.edit}
              </p>
            )}
            {displayField && guide && (
              <section className="audio-field">
                <p className="tour-label">Museum narration</p>
                <h3>{guide.title}</h3>
                <p className="audio-credit">{narrationCredit}</p>
                <button type="button" onClick={() => selectTrack(false)}>
                  <Glyph kind="sound" />
                  Play narration
                </button>
                <p>{guide.transcript}</p>
              </section>
            )}
            {documentary && !displayField && (
              <section className="audio-field">
                <p className="tour-label">
                  Documentary recording · {documentary.language}
                </p>
                <h3>{documentary.title}</h3>
                <p className="audio-credit">
                  {documentary.credit} · {documentary.license}
                </p>
                <button type="button" onClick={() => selectTrack(true)}>
                  <Glyph kind="sound" />
                  Play documentary excerpt
                </button>
                <p>{documentary.transcript}</p>
                <p className="audio-credit">{documentary.edit}</p>
              </section>
            )}
            <details className="tour-references">
              <summary>Sources and recording credits</summary>
              <ol>
                {(guide?.sources || passage.sources).map((s) => (
                  <li key={s.url}>
                    {s.title}
                    <small>{s.url}</small>
                  </li>
                ))}
                {guide ? (
                  <li>
                    Original museum text and narration · Blood &amp; Betrayal,
                    CC BY 4.0. Piper Cori voice, trained on NVIDIA Hi-Fi TTS
                    recordings from LibriVox, CC BY 4.0.
                    <small>
                      https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_GB/cori/medium
                    </small>
                  </li>
                ) : (
                  <li>
                    {passage.credit} · {passage.license}
                    <small>{passage.terms}</small>
                  </li>
                )}
                {documentary && (
                  <li>
                    {documentary.credit}
                    <small>{documentary.source}</small>
                    <small>{documentary.terms}</small>
                  </li>
                )}
              </ol>
            </details>
          </div>
        </div>
      </dialog>
    </>
  );
}
