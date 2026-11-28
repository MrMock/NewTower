export const theme = {
  /** Niebo. Widać je tam, gdzie scena nie rysuje własnego tła. */
  bg: 0x8ec8ef,
  /** Jasny tekst na drewnianych panelach. */
  parchment: 0xfff8ea,
  muted: 0xf3e2c2,
  gold: 0xf2c14d,
  path: 0xf0d090,
  pathLine: 0xc4894a,
  grassA: 0x7dcc4e,
  grassB: 0x69b83e,
  spawn: 0xfff4c8,
  base: 0xd25b45,
  /** Ciepłe drewno pasków i narzędzi. */
  hud: 0x6b4124,
  /** Ciemny brąz napisów leżących wprost na niebie albo na pergaminie. */
  ink: 0x4a3018,
} as const;

export const font = {
  display: 'Cinzel, Palatino Linotype, Palatino, Georgia, serif',
  body: 'Source Sans 3, Segoe UI, sans-serif',
} as const;
