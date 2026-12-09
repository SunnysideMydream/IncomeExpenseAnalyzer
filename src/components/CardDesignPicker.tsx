import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
  ArrowUpRight,
  Check,
  Droplet,
  ImagePlus,
  RotateCcw,
} from "lucide-react";
import {
  COVER_ZOOM_MAX,
  DEFAULT_COVER_FRAME,
  type CardArtwork,
} from "../lib/appearance";
import {
  CARD_ART_ISSUERS,
  CARD_ARTWORK,
  findCardArtwork,
} from "../lib/card-artwork";
import { COVER_PHOTO_TYPES, prepareCoverPhoto } from "../lib/cover-photo";
import type { Card } from "../types";
import { GlassRange } from "./ui/glass-range";
import { CardPreview } from "./shadcnspace/WalletCard";
import { Segmented } from "./ui/segmented";
import { Select } from "./ui/select";
import { SearchField } from "./ui/search-field";

export function CardDesignPicker({
  card,
  onChange,
  preparing,
  onPreparing,
}: {
  card: Partial<Card>;
  onChange: (artwork: CardArtwork | undefined) => void;
  preparing: boolean;
  onPreparing: (value: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [error, setError] = useState("");
  const [side, setSide] = useState<"front" | "back">("front");
  const artwork = card.artwork;
  const selected =
    artwork?.kind === "catalog" ? findCardArtwork(artwork.id) : undefined;
  const [bank, setBank] = useState(
    selected?.issuer ||
      (selected || artwork?.kind === "upload"
        ? "studio"
        : CARD_ART_ISSUERS.find((issuer) => issuer === card.issuer) || "all"),
  );
  const [query, setQuery] = useState("");
  const matching = CARD_ARTWORK.filter(
    (entry) =>
      (bank === "all" || bank === (entry.issuer || "studio")) &&
      `${entry.name} ${entry.inspiration}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const upload = artwork?.kind === "upload" ? artwork : undefined;
  const frame = upload?.frame || DEFAULT_COVER_FRAME;

  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );

  function choose(next?: CardArtwork) {
    request.current++;
    onPreparing(false);
    setError("");
    setSide("front");
    onChange(next);
  }

  async function prepare(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    const version = ++request.current;
    onPreparing(true);
    setError("");
    try {
      const photo = await prepareCoverPhoto(file);
      if (request.current === version) {
        setSide("front");
        onChange({ kind: "upload", photo });
      }
    } catch (error) {
      if (request.current === version) setError((error as Error).message);
    } finally {
      if (request.current === version) onPreparing(false);
    }
  }

  return (
    <section
      className="card-design-picker"
      aria-labelledby="card-design-heading"
    >
      <h4 id="card-design-heading">Card design</h4>
      <div className="card-design-layout">
        <div className="card-preview-wrap">
          <div className="card-preview-header">
            <span>LIVE PREVIEW</span>
            <Segmented
              label="Card preview side"
              value={side}
              onChange={setSide}
              options={[
                { value: "front", label: "Front" },
                { value: "back", label: "Back" },
              ]}
            />
          </div>
          <CardPreview card={card} side={side} />
        </div>
        <div className="card-art-picker-controls">
          <div className="card-art-filters">
            <label>
              Artwork collection
              <Select
                label="Artwork collection"
                value={bank}
                onChange={(value) => {
                  setBank(value);
                  setQuery("");
                }}
                options={[
                  { value: "all", label: "All artwork" },
                  ...CARD_ART_ISSUERS.map((issuer) => ({
                    value: issuer,
                    label: issuer,
                  })),
                  { value: "studio", label: "Studio designs" },
                ]}
              />
            </label>
            {bank !== "studio" && (
              <SearchField
                label="Find a card design"
                value={query}
                onChange={setQuery}
                placeholder="Find a design"
              />
            )}
          </div>
          <div
            className="card-art-options"
            data-lenis-prevent
            role="group"
            aria-label="Card artwork library"
          >
            {matching.map((entry) => (
              <button
                type="button"
                className="card-art-option"
                key={entry.id}
                aria-pressed={selected === entry}
                onClick={() => choose({ kind: "catalog", id: entry.id })}
              >
                <span
                  className="card-art-thumb"
                  data-card-pattern={
                    entry.pattern
                      ? entry.pattern.portrait
                        ? "portrait"
                        : "landscape"
                      : undefined
                  }
                >
                  <img
                    src={entry.image}
                    alt=""
                    loading="lazy"
                    decoding="async"
                  />
                  {selected === entry && <Check size={16} aria-hidden="true" />}
                </span>
                <strong>{entry.name}</strong>
                <small>{entry.inspiration}</small>
              </button>
            ))}
          </div>
          {!matching.length && (
            <p className="card-art-caption">No matching card designs.</p>
          )}
          <div className="card-art-actions">
            <button
              type="button"
              className="secondary"
              aria-pressed={!artwork}
              onClick={() => choose()}
            >
              <Droplet size={15} /> Use gradient
            </button>
            <button
              type="button"
              className="secondary"
              onClick={() => input.current?.click()}
            >
              <ImagePlus size={15} />{" "}
              {upload ? "Replace artwork" : "Upload artwork"}
            </button>
            <input
              ref={input}
              type="file"
              hidden
              aria-label="Card artwork image"
              accept={COVER_PHOTO_TYPES.join(",")}
              onChange={prepare}
            />
          </div>
          {selected?.reference && (
            <p className="card-art-caption">
              Original artwork inspired by{" "}
              <a href={selected.reference} target="_blank" rel="noreferrer">
                {selected.inspiration} <ArrowUpRight size={12} />
              </a>
            </p>
          )}
          {selected?.pattern && (
            <p className="card-art-caption">
              Illustrated pattern · {selected.issuer} {selected.name}
            </p>
          )}
          {artwork?.kind === "catalog" && !selected && (
            <p className="card-art-caption">
              Saved artwork unavailable in this version.
            </p>
          )}
          {upload && (
            <div className="card-art-frame">
              {(
                [
                  {
                    key: "zoom",
                    label: "Zoom",
                    min: 1,
                    max: COVER_ZOOM_MAX,
                    step: 0.05,
                  },
                  {
                    key: "x",
                    label: "Horizontal position",
                    min: 0,
                    max: 1,
                    step: 0.01,
                  },
                  {
                    key: "y",
                    label: "Vertical position",
                    min: 0,
                    max: 1,
                    step: 0.01,
                  },
                ] as const
              ).map(({ key, label, min, max, step }) => (
                <label key={key}>
                  <span>{label}</span>
                  <GlassRange
                    min={min}
                    max={max}
                    step={step}
                    value={frame[key]}
                    onChange={(event) => {
                      setSide("front");
                      onChange({
                        ...upload,
                        frame: {
                          ...frame,
                          [key]: event.currentTarget.valueAsNumber,
                        },
                      });
                    }}
                  />
                </label>
              ))}
              <button
                className="link-button"
                type="button"
                onClick={() => {
                  setSide("front");
                  onChange({ ...upload, frame: undefined });
                }}
              >
                <RotateCcw size={13} /> Reset framing
              </button>
            </div>
          )}
          {preparing && (
            <p className="card-art-caption" role="status">
              Preparing image…
            </p>
          )}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
