export type FilterType = 'lp' | 'hp';
export type ReverbType = 'tiles' | 'hall' | 'outdoor' | 'space';
export type Effect = 'fOn' | 'rOn' | 'dOn' | 'pOn' | 'bOn';

export interface Parameters {
  mix: number;
  fOn: number;
  fType: FilterType;
  f: number;
  rOn: number;
  rType: ReverbType;
  rev: number;
  dOn: number;
  dTime: number;
  dFb: number;
  pOn: number;
  pLink: number;
  pitch: number;
  speed: number;
  wow: number;
  bOn: number;
  bg: Record<string, number>;
}

export type Preset = Partial<Parameters> & { name: string; description: string };
