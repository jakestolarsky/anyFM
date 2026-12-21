<script lang="ts">
  const paths = {
    play: 'M6 4l14 8-14 8z',
    pause: 'M6 4h4v16H6zM14 4h4v16h-4z',
    previous: 'M5 4h3v16H5zM20 4v16L9 12z',
    next: 'M16 4h3v16h-3zM4 4l11 8-11 8z',
    left: 'M17 3v18L6 12z',
    right: 'M7 3v18l11-9z',
    down: 'M3 7h18l-9 11z',
    close: 'M5 3l7 7 7-7 2 2-7 7 7 7-2 2-7-7-7 7-2-2 7-7-7-7z',
    gear: 'M10 2h4v3l2 1 2-2 3 3-2 2 1 2h3v4h-3l-1 2 2 2-3 3-2-2-2 1v3h-4v-3l-2-1-2 2-3-3 2-2-1-2H2v-4h3l1-2-2-2 3-3 2 2 2-1zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
    'ambient-rain': 'M6 14h11a4 4 0 0 0 0-8 6 6 0 0 0-11 1 3.5 3.5 0 0 0 0 7zM8 17v3M12 17v3M16 17v3',
    'ambient-storm': 'M6 14h11a4 4 0 0 0 0-8 6 6 0 0 0-11 1 3.5 3.5 0 0 0 0 7zM13 14l-3 4h4l-3 4',
    'ambient-wind': 'M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
    'ambient-waves': 'M2 9c3-4 5-4 7 0s5 4 7 0 4-3 6-1M2 16c3-4 5-4 7 0s5 4 7 0 4-3 6-1',
    'ambient-stream': 'M2 6c4 0 4 3 8 3s4-3 8-3 3 2 4 2M2 12c4 0 4 3 8 3s4-3 8-3 3 2 4 2M8 19h8v-2h-6z',
    'ambient-birds': 'M3 9c2-3 4-3 5 0 1-3 3-3 5 0M11 17c2-3 4-3 5 0 1-3 3-3 5 0',
    'ambient-night': 'M16 4a8 8 0 1 0 4 12 6.5 6.5 0 0 1-4-12zM6 3v4M4 5h4',
    'ambient-train': 'M6 3h12v13H6zM6 9h12M9 12.5h1M14 12.5h1M8 16l-2 5M16 16l2 5M7 19h10',
    'ambient-crowd': 'M3 4h11v8H8l-3 3v-3H3zM17 9h4v8h-2v3l-3-3h-4v-2',
    'ambient-fire': 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9zM5 21h14',
    'ambient-crackle': 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    'ambient-noise': 'M4 6h2M10 6h4M18 6h2M6 10h3M13 10h2M4 14h3M11 14h2M16 14h4M7 18h2M13 18h4'
  };

  let { name }: { name: keyof typeof paths | `ambient-${string}` } = $props();
</script>

<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d={paths[name as keyof typeof paths]} /></svg>
