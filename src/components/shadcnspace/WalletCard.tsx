// Adapted from Assets/shadcnspace asset/credit-card-new-design.tsx.
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
} from "react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  FileUp,
  Pencil,
  Plus,
  Repeat2,
} from "lucide-react";
import { useApp } from "../../context";
import {
  baht2,
  contrastInk,
  dueDateForMonth,
  Finance,
  monthText,
  safeColor,
} from "../../lib/finance";
import { DEFAULT_COVER_FRAME, isCardArtwork } from "../../lib/appearance";
import { findCardArtwork, type CardPattern } from "../../lib/card-artwork";
import type { CSSVars, Card as CardType } from "../../types";
import { CardNetworkMark } from "../CardNetworkMark";
const hoverDelay = 160;

export function cardBackground(card: Partial<CardType>) {
  const start = safeColor(card.color, "#2C9B72");
  const end = safeColor(card.color2, "#17211F");
  const light = [start, end].some((color) => contrastInk(color) === "#111111");
  const shade = light ? "#110d22a1" : "#110d223c";
  return `linear-gradient(135deg,${shade},#0e0a1d8a),linear-gradient(128deg,${start},${end})`;
}

function CardMaterial({
  card,
  highlight,
}: {
  card: Partial<CardType>;
  highlight?: MotionValue<string>;
}) {
  const finish = card.finish || (card.kind === "cash" ? "prism" : "metal");
  return (
    <>
      <span
        className="wallet-material"
        data-finish={finish}
        aria-hidden="true"
      />
      <span className="wallet-reflection" aria-hidden="true" />
      {highlight && (
        <motion.span
          className="wallet-pointer-light"
          aria-hidden="true"
          style={{ background: highlight }}
        />
      )}
    </>
  );
}
export function ChipSVG() {
  return (
    <svg
      className="space-chip-svg"
      width="44"
      height="34"
      viewBox="0 0 44 34"
      fill="none"
      aria-hidden="true"
    >
      <rect width="44" height="34" rx="5" fill="#DBB86D" />
      <rect x="14" width="16" height="34" fill="#C49B4E" />
      <rect y="11" width="44" height="12" fill="#C49B4E" />
      <rect x="14" y="11" width="16" height="12" fill="#EBD29C" />
      <path
        d="M14 0v11m16-11v11M14 23v11m16-11v11M0 11h14M0 23h14m16-12h14M30 23h14"
        stroke="#9A6E1A"
        strokeWidth=".6"
      />
    </svg>
  );
}
function PatternChip({ gold }: { gold: boolean }) {
  const id = useId();
  const [shine, bright, mid, shade, seam] = gold
    ? ["#FFF0BC", "#E7C475", "#BE9446", "#D9B462", "#69502D"]
    : ["#FBFCF8", "#E1E4E3", "#ADB2B3", "#D8DCDB", "#575B60"];
  return (
    <svg
      className="space-chip-svg"
      viewBox="0 0 44 34"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id={id}
          x1="0"
          x2="44"
          y1="1"
          y2="33"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor={bright} />
          <stop offset=".3" stopColor={mid} />
          <stop offset=".49" stopColor={shine} />
          <stop offset=".67" stopColor={bright} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
      </defs>
      <rect
        x=".6"
        y=".6"
        width="42.8"
        height="32.8"
        rx="4.7"
        fill={`url(#${id})`}
        stroke={seam}
        strokeWidth=".65"
      />
      <path
        d="M13 1v5l3 3V25l-3 3v5M31 1v5l-3 3V25l3 3v5M1 11h15m12 0h15M1 17h15m12 0h15M1 23h15m12 0h15"
        stroke={seam}
        strokeWidth=".65"
      />
      <rect
        x="16"
        y="7"
        width="12"
        height="20"
        rx="2.3"
        stroke={seam}
        strokeWidth=".55"
      />
      <path
        d="M3.5 31h35m-35-28h35"
        stroke={shine}
        strokeWidth=".45"
        opacity=".55"
      />
    </svg>
  );
}
function Contactless() {
  return (
    <svg className="space-contactless" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 8a7 7 0 0 1 0 8m4-11a12 12 0 0 1 0 14m4-17a17 17 0 0 1 0 20" />
    </svg>
  );
}
const point = ([x, y]: number[]) => ({ left: `${x}%`, top: `${y}%` });

function PatternDetails({
  card,
  pattern,
}: {
  card: Partial<CardType>;
  pattern: CardPattern;
}) {
  const network = card.network || pattern.network;
  const defaultNetwork = network === pattern.network;
  return (
    <>
      {pattern.chip && (
        <span className="pattern-chip" style={point(pattern.chip)}>
          <PatternChip gold={pattern.metal === "gold"} />
        </span>
      )}
      {pattern.contactless && (
        <span
          className="pattern-contactless"
          style={point(pattern.contactless)}
        >
          <Contactless />
        </span>
      )}
      {network !== "none" && (
        <span
          className="pattern-network"
          style={
            {
              "--pattern-network-ink": defaultNetwork
                ? pattern.netInk || "#f6f7f7"
                : "#f6f7f7",
            } as CSSVars
          }
        >
          <CardNetworkMark
            network={network}
            branded={!defaultNetwork || pattern.networkTone !== "foil"}
          />
          {pattern.tier && defaultNetwork && <span>{pattern.tier}</span>}
        </span>
      )}
    </>
  );
}

function CardFront({
  card,
  preview = false,
  highlight,
}: {
  card: Partial<CardType>;
  preview?: boolean;
  highlight?: MotionValue<string>;
}) {
  const artwork = isCardArtwork(card.artwork) ? card.artwork : undefined;
  const face =
    artwork?.kind === "catalog" ? findCardArtwork(artwork.id) : undefined;
  const pattern = face?.pattern;
  const image =
    face?.image || (artwork?.kind === "upload" ? artwork.photo : undefined);
  const frame =
    artwork?.kind === "upload"
      ? artwork.frame || DEFAULT_COVER_FRAME
      : DEFAULT_COVER_FRAME;
  return (
    <div
      id={preview ? "card-preview" : undefined}
      className={`credit-card space-card-front wallet-front ${preview ? "mini-card" : ""}`}
      data-artwork={image ? artwork?.kind : undefined}
      data-card-pattern={
        pattern ? (pattern.portrait ? "portrait" : "landscape") : undefined
      }
      style={{ background: cardBackground(card) }}
    >
      {image && (
        <span
          className="wallet-artwork"
          aria-hidden={pattern ? undefined : true}
          style={
            {
              "--cover-zoom": frame.zoom,
              "--cover-x": `${frame.x * 100}%`,
              "--cover-y": `${frame.y * 100}%`,
            } as CSSVars
          }
        >
          <img
            src={image}
            alt={
              pattern ? `${face?.issuer} ${face?.name} illustrated pattern` : ""
            }
            loading={preview ? "eager" : "lazy"}
            decoding="async"
            draggable={false}
          />
        </span>
      )}
      <CardMaterial card={card} highlight={highlight} />
      {pattern ? (
        <PatternDetails card={card} pattern={pattern} />
      ) : (
        <>
          <div className="space-card-top">
            <div>
              <span className="wallet-type-label">
                {card.kind === "cash" ? "Cash card" : "Credit card"}
              </span>
            </div>
          </div>
          <div className="space-card-middle">
            <div className="card-chip">
              <ChipSVG />
            </div>
            <Contactless />
          </div>
          <div className="card-footer">
            <div>
              <b>{card.status || "Active"}</b>
            </div>
            <CardNetworkMark network={card.network} />
          </div>
        </>
      )}
    </div>
  );
}
function CardBack({
  card,
  highlight,
  className,
  children,
  ...faceProps
}: ComponentPropsWithoutRef<"div"> & {
  card: Partial<CardType>;
  highlight?: MotionValue<string>;
}) {
  return (
    <div
      {...faceProps}
      className={`space-card-back wallet-back${className ? ` ${className}` : ""}`}
      style={{ background: cardBackground(card) }}
    >
      <CardMaterial card={card} highlight={highlight} />
      <div className="space-magnetic-strip" aria-hidden="true" />
      <div className="space-card-back-content">
        <div className="wallet-back-identity">
          <strong title={card.name}>{card.name || "Your card"}</strong>
          <span className="wallet-back-number">
            <span aria-hidden="true">XXXX {card.last4 || "••••"}</span>
            <span className="sr-only">
              {card.last4
                ? `Card ending in ${card.last4}`
                : "Card number ending"}
            </span>
          </span>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CardPreview({
  card,
  side,
}: {
  card: Partial<CardType>;
  side: "front" | "back";
}) {
  if (side === "front") return <CardFront card={card} preview />;
  const pattern =
    card.artwork?.kind === "catalog"
      ? findCardArtwork(card.artwork.id)?.pattern
      : undefined;
  return (
    <CardBack
      card={card}
      id="card-preview-back"
      className="wallet-back-preview"
      data-card-orientation={
        pattern ? (pattern.portrait ? "portrait" : "landscape") : undefined
      }
    />
  );
}

export function WalletCard({ card }: { card: CardType }) {
  const { model, cardMonth, calm, open, cardActivity } = useApp();
  const [hovered, setHovered] = useState(false);
  const [manualFace, setManualFace] = useState<boolean | null>(null);
  const [backFocused, setBackFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const pattern =
    card.artwork?.kind === "catalog"
      ? findCardArtwork(card.artwork.id)?.pattern
      : undefined;
  const flipped = manualFace ?? (hovered || backFocused);
  const [settledBack, setSettledBack] = useState<boolean | null>(false);
  const rotatorRef = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(hoverTimer.current), []);
  const rotateY = useMotionValue(0);
  // Keep hit targets out of the 3D rotation until the visible face settles.
  const faceIsInteractive = calm || settledBack === flipped;
  const frontActive = !flipped && faceIsInteractive;
  const backActive = flipped && faceIsInteractive;
  useLayoutEffect(() => {
    const rotator = rotatorRef.current;
    if (!rotator) return;
    const target = flipped ? 180 : 0;
    const draw = (angle: number) => {
      rotator.style.transform = `rotateY(${angle}deg)`;
    };
    if (calm || rotateY.get() === target) {
      rotateY.jump(target);
      draw(target);
      setSettledBack(flipped);
      return;
    }
    setSettledBack(null);
    const rotation = animate(rotateY, target, {
      type: "spring",
      bounce: 0,
      duration: 0.46,
      onUpdate: draw,
      onComplete: () => {
        draw(target);
        setSettledBack(flipped);
      },
    });
    return () => rotation.stop();
  }, [calm, flipped, rotateY]);
  const lightX = useSpring(50, { stiffness: 180, damping: 26 }),
    lightY = useSpring(30, { stiffness: 180, damping: 26 });
  const tiltX = useTransform(lightY, [0, 30, 100], [4, 0, -4]),
    tiltY = useTransform(lightX, [0, 50, 100], [-5, 0, 5]);
  const highlight = useMotionTemplate`radial-gradient(190px circle at ${lightX}% ${lightY}%, #ffffff55, #ffffff14 36%, transparent 72%)`;
  const amount = Finance.totals(
      model.transactions.filter(
        (row) => row.card === card.id && row.date.startsWith(cardMonth),
      ),
    ).expense,
    due = dueDateForMonth(card, cardMonth);
  return (
    <motion.article
      layout={!calm}
      className={`space-payment-card react-wallet ${flipped ? "is-flipped" : ""}`}
      id={`wallet-${card.id}`}
      data-space-card={card.id}
      data-card-orientation={
        pattern ? (pattern.portrait ? "portrait" : "landscape") : undefined
      }
      initial={calm ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", bounce: 0, duration: 0.4 }}
    >
      <div
        className="wallet-card-stage"
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse") return;
          window.clearTimeout(hoverTimer.current);
          setManualFace(null);
          if (calm) setHovered(true);
          else
            hoverTimer.current = window.setTimeout(
              () => setHovered(true),
              hoverDelay,
            );
        }}
        onPointerMove={(event) => {
          if (calm || event.pointerType !== "mouse") return;
          const rect = event.currentTarget.getBoundingClientRect();
          lightX.set(((event.clientX - rect.left) / rect.width) * 100);
          lightY.set(((event.clientY - rect.top) / rect.height) * 100);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "mouse") return;
          window.clearTimeout(hoverTimer.current);
          setHovered(false);
          setManualFace(null);
          lightX.set(50);
          lightY.set(30);
        }}
        onClick={(event) => {
          if (
            !hovered &&
            event.target instanceof Element &&
            !event.target.closest("button")
          )
            setManualFace(!flipped);
        }}
      >
        <button
          type="button"
          className="wallet-keyboard-toggle"
          aria-label={`${flipped ? "Show front of" : "Show details for"} ${card.name}`}
          aria-pressed={flipped}
          onClick={() => setManualFace(!flipped)}
        >
          <Repeat2 size={14} /> {flipped ? "Show front" : "Show back"}
        </button>
        <motion.div
          className="wallet-card-tilt"
          style={calm ? undefined : { rotateX: tiltX, rotateY: tiltY }}
        >
          <div className="space-card-rotator" ref={rotatorRef}>
            <div
              className="react-card-face"
              inert={!frontActive}
              aria-hidden={!frontActive}
            >
              <CardFront card={card} highlight={calm ? undefined : highlight} />
            </div>
            <CardBack
              card={card}
              highlight={calm ? undefined : highlight}
              inert={!backActive}
              aria-hidden={!backActive}
              onFocusCapture={(event) =>
                setBackFocused(event.target.matches(":focus-visible"))
              }
              onBlurCapture={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setBackFocused(false);
              }}
            >
              <h4>{baht2(amount)}</h4>
              <p>Recorded purchases · {monthText(cardMonth)}</p>
              <div className="space-card-back-meta">
                {card.statementDay != null && (
                  <span>Closing day {card.statementDay}</span>
                )}
                <span>{due ? `Due ${due}` : "No due day set"}</span>
              </div>
              <div className="space-card-back-actions">
                <button onClick={() => cardActivity(card.id, cardMonth)}>
                  View activity <ArrowRight />
                </button>
                <button
                  onClick={() =>
                    open({
                      kind: "transaction",
                      type: "expense",
                      date: Finance.localDate(),
                      card: card.id,
                    })
                  }
                >
                  <Plus /> Expense
                </button>
              </div>
            </CardBack>
          </div>
        </motion.div>
      </div>
      <div className="space-wallet-card-actions">
        <div className="wallet-recorded">
          <small>Recorded purchases</small>
          <strong data-card-purchase-value>
            {revealed ? baht2(amount) : "••••••"}
          </strong>
        </div>
        <div>
          <button
            type="button"
            aria-label={
              revealed ? "Hide recorded purchases" : "Show recorded purchases"
            }
            aria-pressed={revealed}
            onClick={() => setRevealed((value) => !value)}
          >
            {revealed ? <EyeOff /> : <Eye />} {revealed ? "Hide" : "Reveal"}
          </button>
          <button
            type="button"
            className="edit-row"
            aria-label={`Import statement for ${card.name}`}
            onClick={() =>
              open({
                kind: "statementImport",
                target: { kind: "card", id: card.id },
              })
            }
          >
            <FileUp /> Import
          </button>
          <button
            className="edit-row wallet-edit"
            aria-label={`Edit ${card.name}`}
            onClick={() => open({ kind: "card", card })}
          >
            <Pencil /> Edit
          </button>
        </div>
      </div>
    </motion.article>
  );
}
