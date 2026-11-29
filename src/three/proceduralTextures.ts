import * as THREE from 'three';
import { GiftCardProduct } from '@/src/types';
import {
  CRYPTO_VISUAL_ASSETS,
  GIFT_CARD_VISUAL_ASSETS,
  VisualTokenSymbol,
} from '@/src/three/assetRegistry';

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * High-DPI front-face cryptocurrency medallion textures powered by assetRegistry definitions.
 * Composites authentic reference assets cleanly inside circular bezels where high-res sources exist,
 * while rendering crisp high-DPI vector geometry matched to official references.
 */
export function createAuthenticCoinFaceTexture(
  symbol: VisualTokenSymbol
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const cx = 512;
  const cy = 512;
  const def = CRYPTO_VISUAL_ASSETS[symbol];

  // Immediate high-DPI vector base (ensures instant frame-0 crispness)
  if (symbol === 'BTC') {
    const grad = ctx.createRadialGradient(380, 320, 40, cx, cy, 512);
    grad.addColorStop(0, '#FFA826');
    grad.addColorStop(0.6, '#F7931A');
    grad.addColorStop(1, '#C46C08');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((14 * Math.PI) / 180);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 520px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₿', 0, 22);
    ctx.restore();
  } else if (symbol === 'USDT') {
    const grad = ctx.createRadialGradient(420, 360, 40, cx, cy, 512);
    grad.addColorStop(0, '#2EBA90');
    grad.addColorStop(0.6, '#26A17B');
    grad.addColorStop(1, '#197558');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(298, 272, 428, 78);
    ctx.fillRect(466, 318, 92, 404);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 34;
    ctx.beginPath();
    ctx.ellipse(cx, 488, 232, 62, 0, 0.24, Math.PI * 2 - 0.24);
    ctx.stroke();
  } else if (symbol === 'USDC') {
    const grad = ctx.createRadialGradient(400, 340, 40, cx, cy, 512);
    grad.addColorStop(0, '#3686E2');
    grad.addColorStop(0.6, '#2775CA');
    grad.addColorStop(1, '#195498');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 40;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 305, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 305, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 390px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', cx, cy + 16);
  } else if (symbol === 'BNB') {
    const grad = ctx.createRadialGradient(420, 340, 40, cx, cy, 512);
    grad.addColorStop(0, '#F6C643');
    grad.addColorStop(0.65, '#F3BA2F');
    grad.addColorStop(1, '#CC9214');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.fillStyle = '#FFFFFF';
    const drawDiamond = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fill();
    };
    drawDiamond(cx, cy, 78);
    drawDiamond(cx - 216, cy, 76);
    drawDiamond(cx + 216, cy, 76);

    ctx.beginPath();
    ctx.moveTo(cx, cy - 295);
    ctx.lineTo(cx + 158, cy - 137);
    ctx.lineTo(cx + 96, cy - 75);
    ctx.lineTo(cx, cy - 171);
    ctx.lineTo(cx - 96, cy - 75);
    ctx.lineTo(cx - 158, cy - 137);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy + 295);
    ctx.lineTo(cx + 158, cy + 137);
    ctx.lineTo(cx + 96, cy + 75);
    ctx.lineTo(cx, cy + 171);
    ctx.lineTo(cx - 96, cy + 75);
    ctx.lineTo(cx - 158, cy + 137);
    ctx.closePath();
    ctx.fill();
  } else if (symbol === 'SOL') {
    const grad = ctx.createLinearGradient(120, 880, 900, 140);
    grad.addColorStop(0, '#DC1FFF');
    grad.addColorStop(0.5, '#03E1FF');
    grad.addColorStop(1, '#00FFA3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);
  } else if (symbol === 'TRX') {
    const grad = ctx.createRadialGradient(400, 340, 40, cx, cy, 512);
    grad.addColorStop(0, '#F5183C');
    grad.addColorStop(0.65, '#EB0029');
    grad.addColorStop(1, '#A4001D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 34;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(255, 255);
    ctx.lineTo(750, 380);
    ctx.lineTo(490, 790);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(255, 255);
    ctx.lineTo(540, 455);
    ctx.lineTo(635, 355);
    ctx.moveTo(540, 455);
    ctx.lineTo(490, 790);
    ctx.moveTo(540, 455);
    ctx.lineTo(750, 380);
    ctx.stroke();
  } else if (symbol === 'XRP') {
    const grad = ctx.createRadialGradient(420, 340, 40, cx, cy, 512);
    grad.addColorStop(0, '#1B1D24');
    grad.addColorStop(1, '#07080B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 54;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(250, 290);
    ctx.quadraticCurveTo(512, 540, 774, 290);
    ctx.moveTo(250, 734);
    ctx.quadraticCurveTo(512, 484, 774, 734);
    ctx.stroke();
  } else {
    // ETH metallic faceted gradient inspired by official Ethereum reference
    const grad = ctx.createLinearGradient(0, 0, 1024, 1024);
    grad.addColorStop(0, '#AEB2BE');
    grad.addColorStop(0.5, '#737784');
    grad.addColorStop(1, '#343740');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  // Composite high-res authentic reference artwork cleanly inside the circular coin bezel
  if (def.cropRadiusRatio && typeof Image !== 'undefined') {
    const img = new Image();
    img.src = def.frontArtworkPath;
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const radiusPx = side * def.cropRadiusRatio!;
      const sx = img.naturalWidth * 0.5 - radiusPx;
      const sy = img.naturalHeight * 0.5 - radiusPx;
      const sw = radiusPx * 2;
      const sh = radiusPx * 2;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 504, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, 1024, 1024);

      // Subtle milled specular ring along outer edge
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 484, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      texture.needsUpdate = true;
    };
  }

  return texture;
}

/**
 * Brand-authentic portrait gift card front texture using official reference attachments
 * via GIFT_CARD_VISUAL_ASSETS, cleanly cropped so zero photo studio borders appear.
 */
export function createGiftCardFrontTexture(product: GiftCardProduct): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1044;
  const ctx = canvas.getContext('2d')!;
  const def = GIFT_CARD_VISUAL_ASSETS[product.id];

  // Clean brand-matched immediate fallback until local image finishes decoding (<5ms)
  const isLight = def?.rearTheme.mode === 'light';
  ctx.fillStyle = isLight ? '#F5F6F8' : '#11131B';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = def?.rearTheme.accentColor ?? product.accentHex;
  ctx.font = '700 44px "Space Grotesk", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(product.brand, canvas.width / 2, canvas.height / 2 - 18);

  ctx.fillStyle = isLight ? '#6B7280' : '#9CA3AF';
  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillText('Digital Gift Card', canvas.width / 2, canvas.height / 2 + 34);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;

  if (def && typeof Image !== 'undefined') {
    const img = new Image();
    img.src = def.frontArtworkPath;
    img.onload = () => {
      const { sx, sy, sw, sh } = def.frontCropRect;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(
        img,
        sx * img.naturalWidth,
        sy * img.naturalHeight,
        sw * img.naturalWidth,
        sh * img.naturalHeight,
        0,
        0,
        canvas.width,
        canvas.height
      );

      // Subtle beveled border frame
      ctx.strokeStyle = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 4;
      drawRoundedRect(ctx, 8, 8, canvas.width - 16, canvas.height - 16, 44);
      ctx.stroke();

      texture.needsUpdate = true;
    };
  }

  return texture;
}

/**
 * Clean brand-matched portrait rear card surface without bank chips, account numbers, or fake PINs.
 */
export function createGiftCardBackTexture(product: GiftCardProduct): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 720;
  canvas.height = 1044;
  const ctx = canvas.getContext('2d')!;

  const def = GIFT_CARD_VISUAL_ASSETS[product.id];
  const isLight = def?.rearTheme.mode === 'light';
  const accent = def?.rearTheme.accentColor ?? product.accentHex;

  ctx.fillStyle = isLight ? '#F4F5F8' : '#101219';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle top accent band
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, canvas.width, 16);

  // Non-redeemable digital code placeholder panel
  ctx.fillStyle = isLight ? '#E5E7EB' : '#1C1F2B';
  drawRoundedRect(ctx, 56, 120, canvas.width - 112, 130, 20);
  ctx.fill();

  ctx.fillStyle = isLight ? '#4B5563' : '#9CA3AF';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('DIGITAL ISSUE · OPERATOR CONFIRMED', canvas.width / 2, 178);
  ctx.font = '400 15px "JetBrains Mono", monospace';
  ctx.fillText('Delivered privately after WhatsApp settlement', canvas.width / 2, 212);

  ctx.textAlign = 'left';
  ctx.fillStyle = isLight ? '#111827' : '#F3F4F6';
  ctx.font = '700 32px "Space Grotesk", sans-serif';
  ctx.fillText(product.name, 56, 360);

  ctx.fillStyle = accent;
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(`Regions: ${product.regions.join(' · ')}`, 56, 412);

  ctx.fillStyle = isLight ? '#4B5563' : '#A1A1B2';
  ctx.font = '400 22px Inter, sans-serif';
  const lines = [
    '• Available for direct purchase through ProwlX.',
    '• Denominations & stock confirmed by operator.',
    '• ProwlX does not purchase gift cards back.',
    '• Never share redemption PINs with third parties.',
  ];
  lines.forEach((line, idx) => {
    ctx.fillText(line, 56, 490 + idx * 46);
  });

  // Subtle decorative retail barcode (non-numeric)
  ctx.fillStyle = isLight ? '#1F2937' : '#D1D5DB';
  const barWidths = [4, 2, 6, 3, 2, 5, 4, 2, 6, 3, 4, 2, 5, 3, 6, 2, 4, 3];
  let bx = 56;
  for (const w of barWidths) {
    ctx.fillRect(bx, 880, w, 72);
    bx += w + 8;
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = isLight ? '#6B7280' : '#71717A';
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.fillText('PROWLX SHOWROOM', canvas.width - 56, 926);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
