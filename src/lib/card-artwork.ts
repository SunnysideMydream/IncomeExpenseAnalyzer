import jadeRidge from "../../Assets/card-art/jade-ridge.webp";
import signalFold from "../../Assets/card-art/signal-fold.webp";
import silverCurrent from "../../Assets/card-art/silver-current.webp";
import violetOrbit from "../../Assets/card-art/violet-orbit.webp";
import catalog from "../../Assets/credit-card-patterns/catalog.json";
import { isCardNetwork, type CardNetwork } from "./appearance";

export interface CardPattern {
  portrait: boolean;
  chip: number[] | null;
  contactless?: number[];
  metal?: string;
  network: CardNetwork;
  networkTone?: string;
  netInk?: string;
  tier?: string;
}

export interface CardArtworkEntry {
  id: string;
  name: string;
  inspiration: string;
  image: string;
  issuer?: string;
  reference?: string;
  pattern?: CardPattern;
}

const studioArtwork: CardArtworkEntry[] = [
  {
    id: "kbank-plustinum-jade",
    name: "Jade Ridge",
    inspiration: "KBank PLUSTINUM",
    reference:
      "https://www.kasikornbank.com/th/personal/creditcard/pages/plustinum.aspx",
    image: jadeRidge,
  },
  {
    id: "scb-planet-orbit",
    name: "Violet Orbit",
    inspiration: "SCB PLANET",
    reference:
      "https://www.scb.co.th/th/personal-banking/cards/prepaid-cards/planet-scb-card",
    image: violetOrbit,
  },
  {
    id: "krungsri-now-fold",
    name: "Signal Fold",
    inspiration: "Krungsri NOW Platinum",
    reference: "https://www.krungsricard.com/th/product/creditcard/now",
    image: signalFold,
  },
  {
    id: "ktc-jcb-platinum-current",
    name: "Silver Current",
    inspiration: "KTC JCB Platinum",
    reference: "https://www.ktc.co.th/credit-card/generic/ktc-jcb-platinum",
    image: silverCurrent,
  },
];

const patternImages = import.meta.glob<string>(
  "../../Assets/credit-card-patterns/*/*.webp",
  { eager: true, query: "?url&no-inline", import: "default" },
);

// IDs travel in backups. Keep them stable across changes to the catalog.
export const CARD_ARTWORK: CardArtworkEntry[] = [
  ...catalog.map(({ id, name, issuer, image, layout }) => ({
    id,
    name,
    issuer,
    inspiration: issuer,
    image: patternImages[`../../Assets/credit-card-patterns/${image}`],
    pattern: {
      ...layout,
      network: isCardNetwork(layout.network) ? layout.network : "none",
    },
  })),
  ...studioArtwork,
];

export const CARD_ART_ISSUERS = [
  ...new Set(catalog.map((face) => face.issuer)),
];

export const findCardArtwork = (id: string) =>
  CARD_ARTWORK.find((entry) => entry.id === id);
