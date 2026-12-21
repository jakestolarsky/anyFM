export const playlists = [
  { name: 'Deep work', count: 24 },
  { name: 'Night drive', count: 31 },
  { name: 'Rainy mornings', count: 18 },
  { name: 'Code and coffee', count: 42 },
  { name: 'For reading', count: 15 },
  { name: "Dad's old vinyl", count: 27 }
];

export const stations = [
  { name: 'Focus FM', frequency: '88.4', playlist: 0 },
  { name: 'Night FM', frequency: '92.1', playlist: 1 },
  { name: 'Rain FM', frequency: '96.7', playlist: 2 },
  { name: 'Vinyl FM', frequency: '101.3', playlist: 5 }
];

export const tracks = [
  { title: 'Fog over the river', artist: 'Halny', duration: 252 },
  { title: 'Slow Tide', artist: 'Mira Vale', duration: 318 },
  { title: 'Paper lanterns', artist: 'Otto Kei', duration: 207 },
  { title: 'Courtyard window', artist: 'Linden 12', duration: 284 },
  { title: 'Low Sun, Long Road', artist: 'Harbor Static', duration: 341 },
  { title: 'Glass', artist: 'Nela Wrona', duration: 196 },
  { title: 'Chalk', artist: 'Halny', duration: 229 },
  { title: 'Afterimage', artist: 'Mira Vale', duration: 263 },
  { title: 'Last tram', artist: 'Linden 12', duration: 301 },
  { title: 'Field Notes', artist: 'Otto Kei', duration: 178 }
];

export function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = Math.floor(seconds % 60);
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}
