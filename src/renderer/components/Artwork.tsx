export function GarageArt() {
  return (
    <svg
      className="garage-art"
      viewBox="0 0 720 470"
      role="img"
      aria-label="Ilustração original de um coupé em uma estrada de montanha"
    >
      <defs>
        <pattern id="grid" width="36" height="36" patternUnits="userSpaceOnUse">
          <path d="M 36 0 L 0 0 0 36" fill="none" stroke="currentColor" strokeWidth=".5" opacity=".18" />
        </pattern>
      </defs>
      <path className="art-disc" d="M300 0h420v470H180z" />
      <path fill="url(#grid)" d="M0 0h720v470H0z" />
      <g className="mountains">
        <path d="m0 230 148-128 110 94L420 36l300 204v94H0Z" />
        <path
          d="m36 242 112-100 32 49 35-22 63 59L420 79l52 91 38-19 146 104"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </g>
      <g fill="none" stroke="currentColor" opacity=".3">
        <path d="m0 431 720-118M0 451l720-98M83 470l637-76M290 470l430-36" />
        <path d="m527 295 156 175M440 310l35 160M360 327l-98 143" />
      </g>
      <g transform="translate(55 132) rotate(-8 330 130)">
        <ellipse cx="342" cy="207" rx="291" ry="29" fill="var(--background)" opacity=".55" />
        <path
          d="m30 136 50-36 125-21 93-62 137-2 102 74 75 22 9 69-43 22H85l-59-26z"
          fill="var(--foreground)"
          stroke="var(--background)"
          strokeWidth="4"
        />
        <path d="m216 78 87-53h124l75 58z" fill="var(--surface)" />
        <path d="m357 25-13 56M293 27l-56 50" stroke="var(--foreground)" strokeWidth="5" />
        <path d="m37 138 171-32 316 5 81 19-41 17-349-2-177 24z" fill="var(--elevated)" />
        <path d="m46 135 126-20-6 18-115 19z" fill="var(--accent)" />
        <path d="m568 124 29 8-4 15-30-4z" fill="var(--accent)" />
        <path
          d="m203 109 26 63h268l19-59M261 91l28-1M49 170l58-6M556 171l39-8"
          fill="none"
          stroke="var(--muted-foreground)"
          strokeWidth="2"
        />
        {[159, 519].map((x) => (
          <g key={x}>
            <circle
              cx={x}
              cy="185"
              r="48"
              fill="var(--background)"
              stroke="var(--muted-foreground)"
              strokeWidth="3"
            />
            <circle cx={x} cy="185" r="30" fill="var(--surface)" stroke="var(--foreground)" strokeWidth="4" />
            {[0, 60, 120].map((a) => (
              <path
                key={a}
                d={`M${x - 25} 185h50`}
                transform={`rotate(${a} ${x} 185)`}
                stroke="var(--foreground)"
                strokeWidth="5"
              />
            ))}
            <circle cx={x} cy="185" r="9" fill="var(--accent)" />
          </g>
        ))}
        <path
          d="m67 93 72-17 61 1M509 68l94 3v10l-83 2"
          fill="none"
          stroke="var(--foreground)"
          strokeWidth="7"
        />
      </g>
      <text x="680" y="67" textAnchor="end" fill="currentColor" className="art-jp">
        自作
      </text>
      <text x="680" y="92" textAnchor="end" fill="currentColor" className="art-caption">
        JI-SAKU / SELF-BUILT
      </text>
      <path d="M535 417h145m-120 9h120m-90 9h90" stroke="currentColor" opacity=".4" />
      <text x="36" y="438" fill="currentColor" className="art-caption">
        DSW ORIGINAL / CONCEPT ART
      </text>
    </svg>
  );
}
export function ProjectArt({ kind }: { kind: "wheel" | "pedals" | "box" }) {
  return (
    <svg
      viewBox="0 0 400 180"
      role="img"
      aria-label={`Ilustração conceitual: ${kind === "wheel" ? "volante" : kind === "pedals" ? "pedais" : "button box"}`}
      className="project-art"
    >
      <path d="M0 150h400M30 0v180M370 0v180" stroke="currentColor" opacity=".12" fill="none" />
      {kind === "wheel" ? (
        <g transform="translate(200 90)">
          <path
            d="m-37-35 45-18 61 29v62L18 62l-55-24z"
            fill="var(--elevated)"
            stroke="var(--muted-foreground)"
          />
          <circle cx="-13" cy="0" r="62" fill="var(--surface)" stroke="currentColor" strokeWidth="9" />
          <circle cx="-13" cy="0" r="18" fill="var(--accent)" />
          <path d="m-68-16 40 16-6 55M41-16 2 0l8 55" fill="none" stroke="currentColor" strokeWidth="8" />
          <path d="M-27-60H1" stroke="var(--accent)" strokeWidth="7" />
        </g>
      ) : kind === "pedals" ? (
        <g transform="translate(80 20)">
          <path d="m0 120 190 20 64-37-190-20z" fill="var(--elevated)" stroke="var(--muted-foreground)" />
          {[0, 75, 150].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path d="m30 106 14-57 22 6-13 58" fill="var(--muted-foreground)" />
              <rect
                x="30"
                y="7"
                width="43"
                height="56"
                rx="5"
                fill="var(--surface)"
                stroke="currentColor"
                strokeWidth="3"
              />
              <path d="M40 20h24M40 33h24M40 46h24" stroke="var(--accent)" strokeWidth="3" />
            </g>
          ))}
        </g>
      ) : (
        <g transform="translate(95 32) rotate(-8 100 60)">
          <rect
            width="210"
            height="120"
            rx="6"
            fill="var(--elevated)"
            stroke="var(--muted-foreground)"
            strokeWidth="2"
          />
          {[0, 1, 2, 3].map((x) =>
            [0, 1].map((y) => (
              <circle
                key={`${x}${y}`}
                cx={30 + x * 49}
                cy={30 + y * 55}
                r="12"
                fill={x === 0 ? "var(--accent)" : "var(--surface)"}
                stroke="currentColor"
                strokeWidth="2"
              />
            )),
          )}
        </g>
      )}
    </svg>
  );
}
