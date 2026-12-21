<script lang="ts">
  let { label, value, change, step = 1 }: {
    label: string;
    value: number;
    change: (value: number) => void;
    step?: number;
  } = $props();
</script>

<input type="range" min="0" max="100" {step} {value} aria-label={label} style:--value={value + '%'}
  oninput={(event) => change(event.currentTarget.valueAsNumber)} />

<style>
  input { appearance: none; width: var(--slider-width, 120px); min-width: 0; height: var(--slider-height, 26px); flex: var(--slider-flex, none);
    background: linear-gradient(var(--slider-fill, var(--ink)), var(--slider-fill, var(--ink))) 0 50% / var(--value) 4px no-repeat, linear-gradient(var(--rule), var(--rule)) 0 50% / 100% 4px no-repeat; cursor: pointer; }
  input::-webkit-slider-thumb { appearance: none; width: var(--thumb-width, 12px); height: var(--thumb-height, 20px); border: 0; background: var(--thumb, var(--ink)); transition: transform .12s var(--spring); }
  input::-moz-range-thumb { width: var(--thumb-width, 12px); height: var(--thumb-height, 20px); border: 0; border-radius: 0; background: var(--thumb, var(--ink)); }
  input:active::-webkit-slider-thumb { transform: scaleY(1.25); }
</style>
