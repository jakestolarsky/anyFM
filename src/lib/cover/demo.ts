import { tracks } from '#lib/player/demo.js';

export const coverSize = 128;
export function demoCover(context: CanvasRenderingContext2D, trackIndex: number) {
  const size = coverSize;
  const seed = (index: number) => {
    const value = Math.sin((trackIndex * 7.3 + index) * 127.1 + (index * 3.1 + trackIndex) * 311.7) * 43758.5453;
    return value - Math.floor(value);
  };
  const color = (value: number) => {
    const hue = Math.round(seed(9) * 360 + (value > 140 ? 45 : 0)) % 360;
    const saturation = value > 236 || value < 24 ? 30 : 64;
    return `hsl(${hue} ${saturation}% ${Math.round(value / 2.55)}%)`;
  };

  const background = context.createLinearGradient(0, 0, seed(1) * 60, size);
  background.addColorStop(0, color(Math.floor(40 + seed(2) * 60)));
  background.addColorStop(1, color(Math.floor(170 + seed(3) * 70)));
  context.filter = 'none';
  context.fillStyle = background;
  context.fillRect(0, 0, size, size);
  context.filter = 'blur(1.2px)';

  function disc(x: number, y: number, radius: number, value: number) {
    context.fillStyle = color(value);
    context.beginPath();
    context.arc(x, y, radius, 0, 2 * Math.PI);
    context.fill();
  }

  switch (trackIndex % 5) {
    case 0:
      disc(40 + seed(4) * 48, 46, 22, 245);
      for (let y = 78; y < size; y += 7) {
        context.fillStyle = color(30 + (y - 78) * 2);
        context.fillRect(0, y, size, 3 + (y - 78) / 12);
      }
      break;
    case 1:
      context.fillStyle = color(20);
      context.fillRect(0, 0, size, size);
      context.fillStyle = color(235);
      context.font = '900 92px "Archivo Variable", sans-serif';
      context.fillText(tracks[trackIndex].artist.slice(0, 2), 4, 96);
      context.fillStyle = color(120);
      context.fillRect(8, 106, 112, 6);
      break;
    case 2:
      for (let radius = 86; radius > 4; radius -= 11) {
        disc(84, 52, radius, Math.floor(radius / 11) % 2 ? 225 : 35 + radius);
      }
      break;
    case 3:
      disc(92, 30, 11, 250);
      for (let ridge = 0; ridge < 4; ridge++) {
        context.fillStyle = color(150 - ridge * 42);
        context.beginPath();
        context.moveTo(0, size);
        for (let x = 0; x <= size; x += 4) {
          const height = 22 * Math.abs(Math.sin(x * .035 * (ridge + 1) + seed(ridge + 5) * 6));
          context.lineTo(x, 60 + ridge * 16 - height * (1 - ridge * .15));
        }
        context.lineTo(size, size);
        context.fill();
      }
      break;
    case 4: {
      const gradient = context.createRadialGradient(64, 50, 6, 64, 60, 90);
      gradient.addColorStop(0, color(210));
      gradient.addColorStop(1, color(25));
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
      for (const [y, width, height, start, end, value] of [
        [132, 50, 52, 0, 7, 12], [58, 21, 27, 0, 7, 232], [40, 23, 15, 3.14, 6.29, 60]
      ]) {
        context.fillStyle = color(value);
        context.beginPath();
        context.ellipse(64, y, width, height, 0, start, end);
        context.fill();
      }
      break;
    }
  }

  context.filter = 'none';
  return context.getImageData(0, 0, size, size);
}
