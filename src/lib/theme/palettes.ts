export type Color = [red: number, green: number, blue: number];
export type Scheme = 'light' | 'dark';

export const palettes = {
  light: [
    { name: 'Cobalt', paper: '#EAE4D0', ink: '#1B46C2', hot: '#EE3F86' },
    { name: 'Forest', paper: '#E9E6D2', ink: '#1F5A3A', hot: '#F07A1A' },
    { name: 'Ink', paper: '#EFE9DA', ink: '#1A1A1A', hot: '#F04E12' },
    { name: 'Riso', paper: '#F2EEE3', ink: '#D8351E', hot: '#2D5BD0' },
    { name: 'Aged paper', paper: '#F1E5B4', ink: '#3B2F8F', hot: '#E0452B' }
  ],
  dark: [
    { name: 'Night', paper: '#14163A', ink: '#8CA6FF', hot: '#FF5C9D' },
    { name: 'Terminal', paper: '#070707', ink: '#FF6A2B', hot: '#7EE8C8' },
    { name: 'Moss', paper: '#0E1A14', ink: '#7FD6A0', hot: '#F2C94C' },
    { name: 'Synth', paper: '#18181B', ink: '#A98BFF', hot: '#FF7A3D' },
    { name: 'Graphite', paper: '#2B2B2A', ink: '#E6DBAE', hot: '#FF5A3C' }
  ]
};

const black: Color = [0, 0, 0];
const white: Color = [255, 255, 255];
const fromHex = (hex: string): Color => [
  parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)
];
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const mixColor = (from: Color, to: Color, amount: number): Color => [
  Math.round(mix(from[0], to[0], amount)),
  Math.round(mix(from[1], to[1], amount)),
  Math.round(mix(from[2], to[2], amount))
];
export const luminance = (red: number, green: number, blue: number) => .299 * red + .587 * green + .114 * blue;

export function paletteColors(scheme: Scheme, index: number) {
  const palette = palettes[scheme][index];
  const paper = fromHex(palette.paper);
  const ink = fromHex(palette.ink);
  const hot = fromHex(palette.hot);
  const dark = scheme === 'dark';
  const text = dark ? mixColor(ink, white, .7) : mixColor(ink, black, .55);
  const back = dark ? mixColor(paper, black, .45) : ink;
  const colors = {
    paper, ink, hot, text, back,
    soft: mixColor(text, paper, .4),
    rule: mixColor(ink, paper, dark ? .72 : .62),
    onink: dark ? back : paper,
    onhot: luminance(...hot) > 150 ? [17, 17, 17] : white
  };
  return {
    style: Object.entries(colors).map(([name, color]) => `--${name}:rgb(${color.join(' ')})`).join(';'),
    ramp: dark ? [back, mixColor(ink, paper, .62), ink, text] : [text, ink, mixColor(ink, paper, .55), paper]
  };
}
