<script lang="ts">
  let { label, value, change, small = false, bipolar = false }: {
    label: string;
    value: number;
    change: (value: number) => void;
    small?: boolean;
    bipolar?: boolean;
  } = $props();
</script>

<div class={['knob', { small, bipolar }]} style:--value={value}>
  <i aria-hidden="true"></i>
  <input type="range" min="0" max="100" value={Math.round(value * 100)} aria-label={label}
    oninput={(event) => change(event.currentTarget.valueAsNumber / 100)} />
</div>

<style>
  .knob { position: relative; width: 92px; height: 92px; border-radius: 50%; flex: none; grid-row: 1/3;
    background: conic-gradient(from -135deg, var(--hot) calc(var(--value) * 270deg), var(--rule) 0 270deg, transparent 0); }
  .knob::before { content: ''; position: absolute; inset: 6px; border-radius: 50%; background: var(--paper); }
  i { position: absolute; inset: 13px; border-radius: 50%; background: var(--ink); transform: rotate(calc(var(--value) * 270deg - 135deg)); transition: transform .2s var(--spring); }
  i::after { content: ''; position: absolute; left: 50%; top: 5px; width: 3px; height: 36%; margin-left: -1.5px; background: var(--onink); }
  input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: ew-resize; }
  .knob:has(:focus-visible) { outline: 2px solid var(--hot); outline-offset: 3px; }
  .knob:has(:active) i { transform: rotate(calc(var(--value) * 270deg - 135deg)) scale(.92); }
  .small { width: 46px; height: 46px; grid-row: auto; }
  .small::before { inset: 4px; }
  .small i { inset: 8px; }
  .small i::after { width: 2px; margin-left: -1px; top: 3px; }
  .bipolar { background: conic-gradient(from calc(min(0, var(--value) - .5) * 270deg), var(--hot) calc(abs(var(--value) - .5) * 270deg), transparent 0), conic-gradient(from -135deg, var(--rule) 270deg, transparent 0); }
</style>
