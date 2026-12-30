"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Film,
  Headphones,
  Images,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, "0")}`;
}

const MEDIA_SEEK_EVENT = "concepts-media-seek";

function emitMediaSeek(mediaId: string, time: number) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(MEDIA_SEEK_EVENT, { detail: { mediaId, time } })
  );
}

/* ============================================================================
 * 1. <AudioPlayer> — Narrated articles & podcast episodes
 * ========================================================================== */

export interface MediaChapter {
  time: number;
  label: string;
  description?: string;
}

export interface AudioPlayerProps {
  src: string;
  title: string;
  subtitle?: string;
  chapters?: MediaChapter[];
  mediaId?: string;
}

export function AudioPlayer({
  src,
  title,
  subtitle,
  chapters = [],
  mediaId,
}: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1);

  useEffect(() => {
    if (!mediaId) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ mediaId: string; time: number }>).detail;
      if (detail?.mediaId === mediaId && audioRef.current) {
        audioRef.current.currentTime = detail.time;
        audioRef.current.play().catch(() => {});
      }
    };
    window.addEventListener(MEDIA_SEEK_EVENT, handler);
    return () => window.removeEventListener(MEDIA_SEEK_EVENT, handler);
  }, [mediaId]);

  const togglePlay = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) {
      a.play().catch(() => {});
    } else {
      a.pause();
    }
  };

  const skip = (delta: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = Math.max(0, Math.min(duration || a.duration || 0, a.currentTime + delta));
  };

  const cycleRate = () => {
    const rates = [0.75, 1, 1.25, 1.5, 2];
    const next = rates[(rates.indexOf(rate) + 1) % rates.length];
    setRate(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  return (
    <section
      aria-label={`Audio player: ${title}`}
      className="my-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 shadow-xs sm:p-5"
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause audio" : "Play audio"}
            className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--brand-accent)] text-white shadow-xs transition-opacity hover:opacity-90"
          >
            {playing ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
          </button>
          <div>
            <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--brand-accent)]">
              <Headphones className="h-3 w-3" aria-hidden="true" />
              <span>Audio</span>
            </div>
            <h4 className="m-0 text-sm font-semibold text-[var(--ink-primary)] sm:text-base">
              {title}
            </h4>
            {subtitle && (
              <p className="m-0 text-xs text-[var(--ink-muted)]">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => skip(-15)}
            aria-label="Rewind 15 seconds"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 font-mono text-[11px] text-[var(--ink-secondary)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>15s</span>
          </button>
          <button
            type="button"
            onClick={() => skip(15)}
            aria-label="Forward 15 seconds"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 font-mono text-[11px] text-[var(--ink-secondary)]"
          >
            <span>15s</span>
            <RotateCw className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={cycleRate}
            aria-label="Change playback speed"
            className="inline-flex h-8 cursor-pointer items-center rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)]"
          >
            {rate}×
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3 font-mono text-[11px] text-[var(--ink-muted)]">
        <span className="tabular-nums">{formatTime(currentTime)}</span>
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.5}
          value={currentTime}
          aria-label="Audio seek bar"
          onChange={(e) => {
            const t = Number(e.target.value);
            setCurrentTime(t);
            if (audioRef.current) audioRef.current.currentTime = t;
          }}
          className="flex-1 cursor-pointer accent-[var(--brand-accent)]"
        />
        <span className="tabular-nums">{formatTime(duration)}</span>
      </div>

      {chapters.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-subtle)] pt-3">
          {chapters.map((ch, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (audioRef.current) {
                  audioRef.current.currentTime = ch.time;
                  audioRef.current.play().catch(() => {});
                }
              }}
              className="cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)]"
            >
              {formatTime(ch.time)} · {ch.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/* ============================================================================
 * 2. <ChapterVideo> — Video playback with article-linked chapters
 * ========================================================================== */

export interface ChapterVideoProps {
  src: string;
  poster?: string;
  title?: string;
  chapters: MediaChapter[];
  mediaId?: string;
}

export function ChapterVideo({
  src,
  poster,
  title = "Chaptered video",
  chapters,
  mediaId,
}: ChapterVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    if (!mediaId) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ mediaId: string; time: number }>).detail;
      if (detail?.mediaId === mediaId && videoRef.current) {
        videoRef.current.currentTime = detail.time;
        videoRef.current.play().catch(() => {});
      }
    };
    window.addEventListener(MEDIA_SEEK_EVENT, handler);
    return () => window.removeEventListener(MEDIA_SEEK_EVENT, handler);
  }, [mediaId]);

  const activeChapterIdx = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < chapters.length; i++) {
      if (currentTime >= chapters[i].time) idx = i;
    }
    return idx;
  }, [chapters, currentTime]);

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <Film className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
        <span className="text-sm font-semibold text-[var(--ink-primary)]">
          {title}
        </span>
      </div>

      <div className="grid lg:grid-cols-12">
        <div className="bg-black lg:col-span-8">
          <video
            ref={videoRef}
            src={src}
            poster={poster}
            controls
            playsInline
            preload="metadata"
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
            className="aspect-video w-full"
          />
        </div>

        <div className="max-h-80 overflow-y-auto border-t border-[var(--border-subtle)] p-3 lg:col-span-4 lg:border-l lg:border-t-0">
          <p className="m-0 mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Chapters ({chapters.length})
          </p>
          <div className="space-y-1.5">
            {chapters.map((ch, idx) => {
              const isActive = idx === activeChapterIdx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.currentTime = ch.time;
                      videoRef.current.play().catch(() => {});
                    }
                  }}
                  className={`block w-full cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                    isActive
                      ? "border-[var(--brand-accent)] bg-[var(--brand-accent-soft)]/55"
                      : "border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40 hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--ink-primary)]">
                      {ch.label}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--brand-accent)]">
                      {formatTime(ch.time)}
                    </span>
                  </div>
                  {ch.description && (
                    <p className="mt-1 mb-0 text-[11px] text-[var(--ink-secondary)]">
                      {ch.description}
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </figure>
  );
}

/* ============================================================================
 * 3. <Transcript> — Searchable transcript synchronized with video/audio
 * ========================================================================== */

export interface TranscriptEntry {
  time: number;
  speaker?: string;
  text: string;
}

export interface TranscriptProps {
  title?: string;
  entries: TranscriptEntry[];
  /** Optional mediaId matching a <ChapterVideo> or <AudioPlayer> on the page */
  mediaId?: string;
}

export function Transcript({
  title = "Transcript",
  entries,
  mediaId,
}: TranscriptProps) {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.text.toLowerCase().includes(q) ||
        (e.speaker?.toLowerCase().includes(q) ?? false)
    );
  }, [entries, query]);

  const copyAll = async () => {
    const text = entries
      .map(
        (e) =>
          `[${formatTime(e.time)}]${e.speaker ? ` ${e.speaker}:` : ""} ${e.text}`
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  };

  return (
    <section
      aria-label={title}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <FileText
            className="h-4 w-4 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search transcript..."
              className="w-44 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] py-1 pl-8 pr-2.5 text-xs text-[var(--ink-primary)] focus:border-[var(--brand-accent)] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={copyAll}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-[11px] text-[var(--ink-secondary)]"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
      </div>

      <div className="max-h-72 divide-y divide-[var(--border-subtle)] overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="p-4 text-center text-xs text-[var(--ink-muted)]">
            No matching lines.
          </p>
        ) : (
          filtered.map((entry, idx) => (
            <div key={idx} className="flex items-start gap-3 px-4 py-2.5 text-sm">
              <button
                type="button"
                onClick={() => mediaId && emitMediaSeek(mediaId, entry.time)}
                disabled={!mediaId}
                className={`mt-0.5 shrink-0 rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                  mediaId
                    ? "cursor-pointer text-[var(--brand-accent)] hover:bg-[var(--brand-accent-soft)]"
                    : "cursor-default text-[var(--ink-muted)]"
                }`}
              >
                {formatTime(entry.time)}
              </button>
              <p className="m-0 leading-relaxed text-[var(--ink-secondary)]">
                {entry.speaker && (
                  <strong className="mr-1.5 font-semibold text-[var(--ink-primary)]">
                    {entry.speaker}:
                  </strong>
                )}
                {entry.text}
              </p>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/* ============================================================================
 * 4. <ImageGallery> — Multiple related diagrams & illustrations with lightbox
 * ========================================================================== */

export interface GalleryImage {
  src: string;
  alt: string;
  title?: string;
  caption?: string;
}

export interface ImageGalleryProps {
  title?: string;
  images: GalleryImage[];
}

export function ImageGallery({ title, images }: ImageGalleryProps) {
  const [idx, setIdx] = useState(0);
  const [lightbox, setLightbox] = useState(false);

  if (images.length === 0) return null;
  const active = images[idx] ?? images[0];

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Images
            className="h-4 w-4 text-[var(--brand-accent)]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {title ?? active.title ?? "Gallery"}
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
          <span>
            {idx + 1} / {images.length}
          </span>
          <button
            type="button"
            onClick={() => setLightbox(true)}
            aria-label="Expand image"
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="relative bg-[var(--surface-page)]/60 p-3 sm:p-4">
        <img
          src={active.src}
          alt={active.alt}
          className="mx-auto max-h-[420px] w-auto rounded-xl object-contain"
        />
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setIdx((i) => (i - 1 + images.length) % images.length)
              }
              aria-label="Previous image"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)]/90 text-[var(--ink-primary)] shadow"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setIdx((i) => (i + 1) % images.length)}
              aria-label="Next image"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-card)]/90 text-[var(--ink-primary)] shadow"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {active.caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/40 px-4 py-2 text-xs text-[var(--ink-muted)]">
          {active.caption}
        </figcaption>
      )}

      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto border-t border-[var(--border-subtle)] p-2.5">
          {images.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIdx(i)}
              className={`shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 p-0 transition-opacity ${
                i === idx
                  ? "border-[var(--brand-accent)] opacity-100"
                  : "border-transparent opacity-60 hover:opacity-90"
              }`}
            >
              <img
                src={img.src}
                alt={img.alt}
                className="h-12 w-18 object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightbox(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <button
            type="button"
            onClick={() => setLightbox(false)}
            aria-label="Close lightbox"
            className="absolute right-4 top-4 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={active.src}
            alt={active.alt}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </figure>
  );
}

/* ============================================================================
 * 5. <AnnotatedImage> — Clickable hotspots explaining parts of an image
 * ========================================================================== */

export interface ImageHotspot {
  id?: string;
  /** Horizontal percentage 0..100 */
  x: number;
  /** Vertical percentage 0..100 */
  y: number;
  label: string;
  description: string;
}

export interface AnnotatedImageProps {
  src: string;
  alt: string;
  title?: string;
  hotspots: ImageHotspot[];
}

export function AnnotatedImage({
  src,
  alt,
  title,
  hotspots,
}: AnnotatedImageProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const active = hotspots[activeIdx];

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      {title && (
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            <span className="text-sm font-semibold text-[var(--ink-primary)]">
              {title}
            </span>
          </div>
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
            Tap markers to inspect
          </span>
        </div>
      )}

      <div className="relative">
        <img src={src} alt={alt} className="block h-auto w-full" />
        {hotspots.map((spot, idx) => {
          const isSel = idx === activeIdx;
          return (
            <button
              key={spot.id ?? idx}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Hotspot ${idx + 1}: ${spot.label}`}
              aria-pressed={isSel}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
              className={`absolute flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border-2 border-white font-mono text-xs font-bold shadow-md transition-transform ${
                isSel
                  ? "scale-115 bg-[var(--brand-accent)] text-white ring-4 ring-[var(--brand-accent)]/35"
                  : "bg-black/75 text-white hover:scale-110"
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {active && (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/45 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {hotspots.map((spot, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveIdx(idx)}
                className={`cursor-pointer rounded-full px-2.5 py-0.5 font-mono text-[11px] ${
                  idx === activeIdx
                    ? "bg-[var(--brand-accent)] font-semibold text-white"
                    : "border border-[var(--border-subtle)] bg-[var(--surface-card)] text-[var(--ink-secondary)]"
                }`}
              >
                {idx + 1}. {spot.label}
              </button>
            ))}
          </div>
          <p className="mt-2.5 mb-0 text-sm leading-relaxed text-[var(--ink-secondary)]">
            <strong className="text-[var(--ink-primary)]">{active.label}: </strong>
            {active.description}
          </p>
        </div>
      )}
    </figure>
  );
}

/* ============================================================================
 * 6. <ModelViewer> — Lazy-loaded interactive GLB/glTF 3D model viewer
 * ========================================================================== */

export interface ModelViewerProps {
  src: string;
  alt: string;
  title?: string;
  poster?: string;
  caption?: string;
  autoRotate?: boolean;
  height?: number;
}

export function ModelViewer({
  src,
  alt,
  title = "3D Model Viewer",
  poster,
  caption,
  autoRotate = true,
  height = 380,
}: ModelViewerProps) {
  const [loaded, setLoaded] = useState(false);
  const [rotate, setRotate] = useState(autoRotate);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const loadScript = () => {
      if (typeof window === "undefined") return;
      if (customElements.get("model-viewer")) {
        setLoaded(true);
        return;
      }
      const existing = document.querySelector<HTMLScriptElement>(
        'script[data-concepts-model-viewer="true"]'
      );
      if (existing) {
        existing.addEventListener("load", () => setLoaded(true));
        return;
      }
      const script = document.createElement("script");
      script.type = "module";
      script.dataset.conceptsModelViewer = "true";
      // Apache-2.0 licensed @google/model-viewer loaded lazily only when visible
      script.src =
        "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";
      script.onload = () => setLoaded(true);
      document.head.appendChild(script);
    };

    if (typeof IntersectionObserver === "undefined") {
      loadScript();
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          loadScript();
          obs.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Render custom element via ref-free React createElement to keep JSX types strict
  const mvProps: Record<string, unknown> = {
    src,
    alt,
    poster,
    "camera-controls": true,
    "auto-rotate": rotate ? true : undefined,
    "shadow-intensity": "0.6",
    style: { width: "100%", height: `${height}px`, display: "block" },
  };

  return (
    <figure
      ref={containerRef}
      className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Box className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
          <span className="text-sm font-semibold text-[var(--ink-primary)]">
            {title}
          </span>
          <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
            glTF / GLB
          </span>
        </div>
        <button
          type="button"
          onClick={() => setRotate((r) => !r)}
          className="cursor-pointer rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]"
        >
          Auto-rotate: {rotate ? "On" : "Off"}
        </button>
      </div>

      <div
        className="relative bg-[var(--surface-page)]/60"
        style={{ minHeight: height }}
      >
        {loaded ? (
          // @ts-expect-error -- custom web component <model-viewer>
          <model-viewer {...mvProps} />
        ) : (
          <div className="flex h-full min-h-56 items-center justify-center font-mono text-xs text-[var(--ink-muted)]">
            Loading 3D viewer…
          </div>
        )}
      </div>

      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-4 py-2.5 text-xs text-[var(--ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/* ============================================================================
 * 7. <MediaComparison> — Synchronized playback of two videos/experiments
 * ========================================================================== */

export interface MediaComparisonProps {
  title?: string;
  leftSrc: string;
  rightSrc: string;
  leftLabel?: string;
  rightLabel?: string;
  caption?: string;
}

export function MediaComparison({
  title = "Synchronized experiment comparison",
  leftSrc,
  rightSrc,
  leftLabel = "Baseline",
  rightLabel = "Updated",
  caption,
}: MediaComparisonProps) {
  const leftRef = useRef<HTMLVideoElement>(null);
  const rightRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const togglePlay = () => {
    const l = leftRef.current;
    const r = rightRef.current;
    if (!l || !r) return;
    if (l.paused) {
      r.currentTime = l.currentTime;
      Promise.all([l.play(), r.play()])
        .then(() => setPlaying(true))
        .catch(() => {});
    } else {
      l.pause();
      r.pause();
      setPlaying(false);
    }
  };

  const seek = (t: number) => {
    setTime(t);
    if (leftRef.current) leftRef.current.currentTime = t;
    if (rightRef.current) rightRef.current.currentTime = t;
  };

  return (
    <figure className="my-6 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/55 px-4 py-2.5">
        <span className="text-sm font-semibold text-[var(--ink-primary)]">
          {title}
        </span>
        <button
          type="button"
          onClick={togglePlay}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--brand-accent)] px-3 py-1 font-mono text-xs font-medium text-white"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          <span>{playing ? "Pause both" : "Play synced"}</span>
        </button>
      </div>

      <div className="grid gap-3 p-3 sm:grid-cols-2 sm:p-4">
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
          <div className="bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
            {leftLabel}
          </div>
          <video
            ref={leftRef}
            src={leftSrc}
            muted
            playsInline
            preload="metadata"
            onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            onEnded={() => setPlaying(false)}
            className="aspect-video w-full"
          />
        </div>
        <div className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
          <div className="bg-[var(--surface-subtle)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--ink-primary)]">
            {rightLabel}
          </div>
          <video
            ref={rightRef}
            src={rightSrc}
            muted
            playsInline
            preload="metadata"
            className="aspect-video w-full"
          />
        </div>
      </div>

      <div className="flex items-center gap-3 border-t border-[var(--border-subtle)] px-4 py-2.5 font-mono text-[11px] text-[var(--ink-muted)]">
        <span className="tabular-nums">{formatTime(time)}</span>
        <input
          type="range"
          min={0}
          max={duration || 100}
          step={0.1}
          value={time}
          aria-label="Synchronized video scrubber"
          onChange={(e) => seek(Number(e.target.value))}
          className="flex-1 cursor-pointer accent-[var(--brand-accent)]"
        />
        <span className="tabular-nums">{formatTime(duration)}</span>
      </div>

      {caption && (
        <figcaption className="border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 px-4 py-2 text-xs text-[var(--ink-muted)]">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
