<script lang="ts">
  let { playing }: { playing: boolean } = $props();
</script>

<span class="mark" aria-hidden="true">
  <svg class={{ playing }} viewBox="0 0 36 12">
    <path d="M0 0h12v4H0zM0 4h2v2H0zM4 4h2v2H4zM8 4h2v2H8zM2 6h2v2H2zM6 6h2v2H6zM10 6h2v2h-2zM0 8h2v2H0zM8 8h2v2H8zM4 10h2v2H4z" />
    <path transform="translate(12 0)" d="M0 0h12v4H0zM2 4h2v2H2zM6 4h2v2H6zM10 4h2v2h-2zM0 6h2v2H0zM4 6h2v2H4zM8 6h2v2H8zM2 8h2v2H2zM10 8h2v2h-2zM6 10h2v2H6z" />
    <path transform="translate(24 0)" d="M0 0h12v4H0zM0 4h2v2H0zM4 4h2v2H4zM8 4h2v2H8zM2 6h2v2H2zM6 6h2v2H6zM10 6h2v2h-2zM4 8h2v2H4zM6 8h2v2H6zM10 10h2v2h-2z" />
  </svg>
</span>

<style>
  .mark { width: 24px; height: 24px; margin: 0 3px; overflow: hidden; color: var(--hot); flex: none; }
  svg { width: 72px; height: 24px; shape-rendering: crispEdges; }
  .playing { animation: frames 1.2s steps(3) infinite; }
  @keyframes frames { to { transform: translateX(-72px); } }
</style>
