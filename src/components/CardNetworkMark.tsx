import { CARD_NETWORKS, isCardNetwork } from "../lib/appearance";

export function CardNetworkMark({
  network,
  branded = false,
}: {
  network?: string;
  branded?: boolean;
}) {
  const selected = isCardNetwork(network) ? network : "mastercard";
  if (selected === "none") return null;
  return (
    <svg
      className="card-network-mark"
      data-network={selected}
      viewBox="0 0 64 26"
      fill="currentColor"
      role="img"
      aria-label={CARD_NETWORKS[selected]}
    >
      {selected === "mastercard" && (
        <>
          <circle
            cx="36"
            cy="13"
            r="10.5"
            fill={branded ? "#ea172a" : undefined}
            opacity={branded ? 1 : 0.82}
          />
          <circle
            cx="51"
            cy="13"
            r="10.5"
            fill={branded ? "#f8a919" : undefined}
            opacity={branded ? 1 : 0.65}
          />
          {branded && (
            <path
              d="M43.5 5.65a10.5 10.5 0 0 1 0 14.7 10.5 10.5 0 0 1 0-14.7Z"
              fill="#f66b16"
            />
          )}
        </>
      )}
      {selected === "visa" && (
        <text
          x="62"
          y="20"
          textAnchor="end"
          fontFamily="system-ui, sans-serif"
          fontSize="20"
          fontWeight="850"
          fontStyle="italic"
          letterSpacing="-0.7"
        >
          VISA
        </text>
      )}
      {selected === "unionpay" && (
        <>
          <g transform="translate(6 0) skewX(-11)">
            <rect
              x="7"
              y="3"
              width="18"
              height="20"
              rx="3"
              fill={branded ? "#dd2445" : undefined}
              opacity={branded ? 1 : 0.24}
            />
            <rect
              x="25"
              y="3"
              width="18"
              height="20"
              rx="3"
              fill={branded ? "#16658d" : undefined}
              opacity={branded ? 1 : 0.34}
            />
            <rect
              x="43"
              y="3"
              width="17"
              height="20"
              rx="3"
              fill={branded ? "#137e7a" : undefined}
              opacity={branded ? 1 : 0.5}
            />
          </g>
          <text
            x="34"
            y="17"
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill={branded ? "#fff" : undefined}
          >
            UnionPay
          </text>
        </>
      )}
      {selected === "jcb" && (
        <>
          <rect
            x="21"
            y="3"
            width="13"
            height="20"
            rx="3"
            fill={branded ? "#1766a8" : undefined}
            opacity={branded ? 1 : 0.25}
          />
          <rect
            x="35"
            y="3"
            width="13"
            height="20"
            rx="3"
            fill={branded ? "#da2742" : undefined}
            opacity={branded ? 1 : 0.36}
          />
          <rect
            x="49"
            y="3"
            width="13"
            height="20"
            rx="3"
            fill={branded ? "#338d4b" : undefined}
            opacity={branded ? 1 : 0.52}
          />
          <text
            x="42"
            y="18"
            textAnchor="middle"
            fontSize="14"
            fontWeight="850"
            fill={branded ? "#fff" : undefined}
          >
            JCB
          </text>
        </>
      )}
    </svg>
  );
}
