// The Tigo-a! bubble on its tomato-red tile, drawn inline so it stays sharp.
// Brand colours are fixed here: the logo keeps them when the palette changes.
export default function TigoaLogo({ size = 96, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label="Tigu-Tiguay logo: a speech bubble that says Tigo-a!"
      className={className}
    >
      <rect width="200" height="200" rx="44" fill="#E94F37" />
      <path
        d="M73 44 H127 A43 43 0 0 1 127 130 H92 L56 156 L66 129.4 A43 43 0 0 1 73 44 Z"
        fill="#F5EBD7"
        stroke="#264C78"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      <text
        x="100"
        y="98"
        textAnchor="middle"
        fontFamily="Fraunces, serif"
        fontStyle="italic"
        fontWeight="600"
        fontSize="34"
        fill="#264C78"
      >
        Tigo-a!
      </text>
    </svg>
  );
}
