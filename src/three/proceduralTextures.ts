import * as THREE from 'three';
import { GiftCardProduct } from '@/src/types';
import {
  CRYPTO_VISUAL_ASSETS,
  GIFT_CARD_VISUAL_ASSETS,
  GiftCardVisualAssetDefinition,
  VisualTokenSymbol,
} from '@/src/three/assetRegistry';
import { QualityTierConfig } from '@/src/three/qualityTiers';

export interface CoinTextureSet {
  faceMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
}

export interface CardTextureSet {
  frontMap: THREE.CanvasTexture;
  backMap: THREE.CanvasTexture;
}

export interface CardFinishTextureSet {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  backRoughnessMap: THREE.CanvasTexture;
}

export interface CoinEdgeTextureSet {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

const coinTextureCache = new Map<string, CoinTextureSet>();
const cardTextureCache = new Map<string, CardTextureSet>();
const cardFinishCache = new Map<string, CardFinishTextureSet>();
const cardBackRoughnessCache = new Map<string, THREE.CanvasTexture>();
const coinEdgeCache = new Map<string, CoinEdgeTextureSet>();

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

function drawCoinEmblemShape(
  ctx: CanvasRenderingContext2D,
  symbol: VisualTokenSymbol,
  size: number,
  mode: 'color' | 'mask',
  maskColor = '#FFFFFF'
) {
  const s = size / 1024;
  const cx = size * 0.5;
  const cy = size * 0.5;

  if (symbol === 'BTC') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((14 * Math.PI) / 180);
    ctx.fillStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    ctx.font = `800 ${Math.round(520 * s)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₿', 0, 22 * s);
    ctx.restore();
  } else if (symbol === 'USDT') {
    ctx.fillStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    ctx.fillRect(298 * s, 272 * s, 428 * s, 78 * s);
    ctx.fillRect(466 * s, 318 * s, 92 * s, 404 * s);

    ctx.strokeStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    ctx.lineWidth = 34 * s;
    ctx.beginPath();
    ctx.ellipse(cx, 488 * s, 232 * s, 62 * s, 0, 0.24, Math.PI * 2 - 0.24);
    ctx.stroke();
  } else if (symbol === 'USDC') {
    ctx.strokeStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    ctx.lineWidth = 40 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 305 * s, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 305 * s, -Math.PI * 0.35, Math.PI * 0.35);
    ctx.stroke();

    ctx.fillStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    ctx.font = `700 ${Math.round(390 * s)}px Inter, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', cx, cy + 16 * s);
  } else if (symbol === 'BNB') {
    ctx.fillStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    const drawDiamond = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fill();
    };
    drawDiamond(cx, cy, 78 * s);
    drawDiamond(cx - 216 * s, cy, 76 * s);
    drawDiamond(cx + 216 * s, cy, 76 * s);

    ctx.beginPath();
    ctx.moveTo(cx, cy - 295 * s);
    ctx.lineTo(cx + 158 * s, cy - 137 * s);
    ctx.lineTo(cx + 96 * s, cy - 75 * s);
    ctx.lineTo(cx, cy - 171 * s);
    ctx.lineTo(cx - 96 * s, cy - 75 * s);
    ctx.lineTo(cx - 158 * s, cy - 137 * s);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx, cy + 295 * s);
    ctx.lineTo(cx + 158 * s, cy + 137 * s);
    ctx.lineTo(cx + 96 * s, cy + 75 * s);
    ctx.lineTo(cx, cy + 171 * s);
    ctx.lineTo(cx - 96 * s, cy + 75 * s);
    ctx.lineTo(cx - 158 * s, cy + 137 * s);
    ctx.closePath();
    ctx.fill();
  } else if (symbol === 'TRX') {
    ctx.strokeStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    ctx.lineWidth = 34 * s;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(255 * s, 255 * s);
    ctx.lineTo(750 * s, 380 * s);
    ctx.lineTo(490 * s, 790 * s);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(255 * s, 255 * s);
    ctx.lineTo(540 * s, 455 * s);
    ctx.lineTo(635 * s, 355 * s);
    ctx.moveTo(540 * s, 455 * s);
    ctx.lineTo(490 * s, 790 * s);
    ctx.moveTo(540 * s, 455 * s);
    ctx.lineTo(750 * s, 380 * s);
    ctx.stroke();
  } else if (symbol === 'XRP') {
    ctx.strokeStyle = mode === 'mask' ? maskColor : '#FFFFFF';
    ctx.lineWidth = 54 * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(250 * s, 290 * s);
    ctx.quadraticCurveTo(cx, 540 * s, 774 * s, 290 * s);
    ctx.moveTo(250 * s, 734 * s);
    ctx.quadraticCurveTo(cx, 484 * s, 774 * s, 734 * s);
    ctx.stroke();
  }
}

function drawRadialGuillocheDetail(
  ctx: CanvasRenderingContext2D,
  size: number,
  ringIntensity: number,
  streakAlpha: number
) {
  const cx = size * 0.5;
  const cy = size * 0.5;
  const s = size / 512;

  ctx.save();
  // Delicate concentric machined grain across medallion field (no harsh banding)
  for (let r = 72 * s; r < 236 * s; r += 2.2 * s) {
    const shade = Math.round(ringIntensity + Math.sin(r * 0.65) * 9);
    ctx.strokeStyle = `rgba(${shade}, ${shade}, ${shade}, ${streakAlpha})`;
    ctx.lineWidth = 0.9 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle radial brushed micro-variation
  for (let i = 0; i < 120; i++) {
    const angle = (i / 120) * Math.PI * 2;
    const tone = i % 2 === 0 ? 225 : 40;
    ctx.strokeStyle = `rgba(${tone}, ${tone}, ${tone}, 0.018)`;
    ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * 32 * s, cy + Math.sin(angle) * 32 * s);
    ctx.lineTo(cx + Math.cos(angle) * 236 * s, cy + Math.sin(angle) * 236 * s);
    ctx.stroke();
  }

  // Subtle recessed moat & outer collar
  ctx.strokeStyle = 'rgba(24, 24, 24, 0.52)';
  ctx.lineWidth = 5 * s;
  ctx.beginPath();
  ctx.arc(cx, cy, 232 * s, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(218, 218, 218, 0.55)';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.arc(cx, cy, 244 * s, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function drawMedallionBaseColor(
  ctx: CanvasRenderingContext2D,
  symbol: VisualTokenSymbol,
  size: number,
  includeProceduralEmblem: boolean
) {
  const s = size / 1024;
  const cx = size * 0.5;
  const cy = size * 0.5;

  if (symbol === 'BTC') {
    const grad = ctx.createRadialGradient(380 * s, 320 * s, 40 * s, cx, cy, 512 * s);
    grad.addColorStop(0, '#FFB542');
    grad.addColorStop(0.58, '#F7931A');
    grad.addColorStop(1, '#B86206');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    if (includeProceduralEmblem) drawCoinEmblemShape(ctx, 'BTC', size, 'color');
  } else if (symbol === 'USDT') {
    const grad = ctx.createRadialGradient(420 * s, 360 * s, 40 * s, cx, cy, 512 * s);
    grad.addColorStop(0, '#2FC397');
    grad.addColorStop(0.6, '#26A17B');
    grad.addColorStop(1, '#176D52');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    if (includeProceduralEmblem) drawCoinEmblemShape(ctx, 'USDT', size, 'color');
  } else if (symbol === 'USDC') {
    const grad = ctx.createRadialGradient(400 * s, 340 * s, 40 * s, cx, cy, 512 * s);
    grad.addColorStop(0, '#3B8CE6');
    grad.addColorStop(0.6, '#2775CA');
    grad.addColorStop(1, '#164E8E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    if (includeProceduralEmblem) drawCoinEmblemShape(ctx, 'USDC', size, 'color');
  } else if (symbol === 'BNB') {
    const grad = ctx.createRadialGradient(420 * s, 340 * s, 40 * s, cx, cy, 512 * s);
    grad.addColorStop(0, '#FAD05A');
    grad.addColorStop(0.65, '#F3BA2F');
    grad.addColorStop(1, '#BE860F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    if (includeProceduralEmblem) drawCoinEmblemShape(ctx, 'BNB', size, 'color');
  } else if (symbol === 'SOL') {
    const grad = ctx.createLinearGradient(120 * s, 880 * s, 900 * s, 140 * s);
    grad.addColorStop(0, '#DC1FFF');
    grad.addColorStop(0.5, '#03E1FF');
    grad.addColorStop(1, '#00FFA3');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  } else if (symbol === 'TRX') {
    const grad = ctx.createRadialGradient(400 * s, 340 * s, 40 * s, cx, cy, 512 * s);
    grad.addColorStop(0, '#F62244');
    grad.addColorStop(0.65, '#EB0029');
    grad.addColorStop(1, '#9E001B');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    if (includeProceduralEmblem) drawCoinEmblemShape(ctx, 'TRX', size, 'color');
  } else if (symbol === 'XRP') {
    const grad = ctx.createRadialGradient(420 * s, 340 * s, 40 * s, cx, cy, 512 * s);
    grad.addColorStop(0, '#222530');
    grad.addColorStop(1, '#08090D');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    if (includeProceduralEmblem) drawCoinEmblemShape(ctx, 'XRP', size, 'color');
  } else {
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#D4D9E6');
    grad.addColorStop(0.5, '#8A91A4');
    grad.addColorStop(1, '#3E4352');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
}

function buildCoinDataMaps(
  symbol: VisualTokenSymbol,
  detailSize: number,
  anisotropy: number,
  hasRasterArtwork: boolean
): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  applyArtworkMask: (img: HTMLImageElement, cropRadiusRatio: number, fallbackBgHex: string) => void;
} {
  const s = detailSize / 512;
  const cx = detailSize * 0.5;
  const cy = detailSize * 0.5;

  // 1. Bump / Embossed Relief Map (linear NoColorSpace)
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = detailSize;
  bumpCanvas.height = detailSize;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#7C7C7C';
  bCtx.fillRect(0, 0, detailSize, detailSize);
  drawRadialGuillocheDetail(bCtx, detailSize, 128, 0.045);

  if (symbol === 'SOL') {
    bCtx.strokeStyle = '#B0B0B0';
    bCtx.lineWidth = 4 * s;
    bCtx.beginPath();
    bCtx.arc(cx, cy, 212 * s, 0, Math.PI * 2);
    bCtx.stroke();
  } else if (symbol !== 'ETH' && !hasRasterArtwork) {
    bCtx.save();
    bCtx.shadowColor = '#282828';
    bCtx.shadowBlur = 5 * s;
    drawCoinEmblemShape(bCtx, symbol, detailSize, 'mask', '#E8E8E8');
    bCtx.restore();
    drawCoinEmblemShape(bCtx, symbol, detailSize, 'mask', '#EDEDED');
  }

  // 2. Roughness Map (linear NoColorSpace: higher baseline prevents blown-out mirror glare)
  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = detailSize;
  roughCanvas.height = detailSize;
  const rCtx = roughCanvas.getContext('2d')!;
  const isEnamel = symbol === 'USDT' || symbol === 'USDC' || symbol === 'TRX';
  const baseRoughVal = isEnamel ? '#6A6A6A' : symbol === 'XRP' ? '#848484' : '#787878';
  rCtx.fillStyle = baseRoughVal;
  rCtx.fillRect(0, 0, detailSize, detailSize);
  drawRadialGuillocheDetail(rCtx, detailSize, isEnamel ? 105 : 124, 0.04);

  rCtx.strokeStyle = '#525252';
  rCtx.lineWidth = 12 * s;
  rCtx.beginPath();
  rCtx.arc(cx, cy, 242 * s, 0, Math.PI * 2);
  rCtx.stroke();

  if (symbol !== 'ETH' && symbol !== 'SOL' && !hasRasterArtwork) {
    drawCoinEmblemShape(rCtx, symbol, detailSize, 'mask', '#565656');
  }

  // 3. Dual-Material Metalness Map (linear NoColorSpace: white=conductor, dark=enamel/lacquer)
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = detailSize;
  metalCanvas.height = detailSize;
  const mCtx = metalCanvas.getContext('2d')!;

  if (symbol === 'BTC' || symbol === 'BNB') {
    // Bullion gold brushed field + bright white/pearl satin emblem + mirror-gold rim
    mCtx.fillStyle = '#C6C6C6';
    mCtx.fillRect(0, 0, detailSize, detailSize);
    if (!hasRasterArtwork) {
      drawCoinEmblemShape(mCtx, symbol, detailSize, 'mask', '#424242');
    }
    mCtx.strokeStyle = '#EBEBEB';
    mCtx.lineWidth = 18 * s;
    mCtx.beginPath();
    mCtx.arc(cx, cy, 242 * s, 0, Math.PI * 2);
    mCtx.stroke();
  } else if (isEnamel) {
    // Cloisonne enamel core + gleaming metallic platinum emblem & collar
    mCtx.fillStyle = '#2A2A2A';
    mCtx.fillRect(0, 0, detailSize, detailSize);
    if (!hasRasterArtwork) {
      drawCoinEmblemShape(mCtx, symbol, detailSize, 'mask', '#DFDFDF');
    }
    mCtx.strokeStyle = '#E8E8E8';
    mCtx.lineWidth = 18 * s;
    mCtx.beginPath();
    mCtx.arc(cx, cy, 242 * s, 0, Math.PI * 2);
    mCtx.stroke();
  } else if (symbol === 'XRP') {
    // Anodized dark titanium field + mirror chrome emblem
    mCtx.fillStyle = '#6A6A6A';
    mCtx.fillRect(0, 0, detailSize, detailSize);
    if (!hasRasterArtwork) {
      drawCoinEmblemShape(mCtx, symbol, detailSize, 'mask', '#EBEBEB');
    }
    mCtx.strokeStyle = '#DEDEDE';
    mCtx.lineWidth = 18 * s;
    mCtx.beginPath();
    mCtx.arc(cx, cy, 242 * s, 0, Math.PI * 2);
    mCtx.stroke();
  } else {
    mCtx.fillStyle = '#BDBDBD';
    mCtx.fillRect(0, 0, detailSize, detailSize);
  }

  const configureDataTex = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.NoColorSpace;
    tex.anisotropy = anisotropy;
    tex.needsUpdate = true;
    return tex;
  };

  const bumpMap = configureDataTex(bumpCanvas);
  const roughnessMap = configureDataTex(roughCanvas);
  const metalnessMap = configureDataTex(metalCanvas);

  const applyArtworkMask = (
    img: HTMLImageElement,
    cropRadiusRatio: number,
    fallbackBgHex: string
  ) => {
    const sampleCanvas = document.createElement('canvas');
    sampleCanvas.width = detailSize;
    sampleCanvas.height = detailSize;
    const sCtx = sampleCanvas.getContext('2d')!;
    sCtx.fillStyle = fallbackBgHex;
    sCtx.fillRect(0, 0, detailSize, detailSize);

    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const radiusPx = side * cropRadiusRatio;
    const sx = img.naturalWidth * 0.5 - radiusPx;
    const sy = img.naturalHeight * 0.5 - radiusPx;
    const sw = radiusPx * 2;
    const sh = radiusPx * 2;
    sCtx.imageSmoothingEnabled = true;
    sCtx.imageSmoothingQuality = 'high';
    sCtx.drawImage(img, sx, sy, sw, sh, 0, 0, detailSize, detailSize);

    const src = sCtx.getImageData(0, 0, detailSize, detailSize).data;
    const bImg = bCtx.getImageData(0, 0, detailSize, detailSize);
    const rImg = rCtx.getImageData(0, 0, detailSize, detailSize);
    const mImg = mCtx.getImageData(0, 0, detailSize, detailSize);

    // Keep white/platinum emblems crisp in nocturnal studio lighting while giving crisp bump & specular contrast
    const targetBump = 232;
    const targetRough = 84;
    const targetMetal = symbol === 'BTC' ? 46 : symbol === 'USDC' ? 64 : 140;
    const maxRadiusSq = Math.pow(226 * s, 2);

    for (let y = 0; y < detailSize; y++) {
      const dy = y - cy;
      for (let x = 0; x < detailSize; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy > maxRadiusSq) continue;

        const idx = (y * detailSize + x) * 4;
        const minRgb = Math.min(src[idx], src[idx + 1], src[idx + 2]) / 255;
        const mask = smoothstep(0.32, 0.78, minRgb);
        if (mask <= 0.001) continue;

        const inv = 1 - mask;
        const bv = Math.round(bImg.data[idx] * inv + targetBump * mask);
        const rv = Math.round(rImg.data[idx] * inv + targetRough * mask);
        const mv = Math.round(mImg.data[idx] * inv + targetMetal * mask);

        bImg.data[idx] = bImg.data[idx + 1] = bImg.data[idx + 2] = bv;
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rv;
        mImg.data[idx] = mImg.data[idx + 1] = mImg.data[idx + 2] = mv;
      }
    }

    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
    mCtx.putImageData(mImg, 0, 0);
    bumpMap.needsUpdate = true;
    roughnessMap.needsUpdate = true;
    metalnessMap.needsUpdate = true;
  };

  return {
    bumpMap,
    roughnessMap,
    metalnessMap,
    applyArtworkMask,
  };
}

/**
 * Cached high-DPI cryptocurrency texture & PBR material-map factory.
 */
export function getCachedCoinTextureSet(
  symbol: VisualTokenSymbol,
  tierConfig: QualityTierConfig,
  maxSupportedAnisotropy: number
): CoinTextureSet {
  const anisotropy = Math.max(1, Math.min(tierConfig.anisotropyCap, maxSupportedAnisotropy));
  const key = `${symbol}:${tierConfig.tier}:${anisotropy}`;
  const existing = coinTextureCache.get(key);
  if (existing) return existing;

  const size = tierConfig.coinTextureSize;
  const s = size / 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size * 0.5;
  const cy = size * 0.5;
  const def = CRYPTO_VISUAL_ASSETS[symbol];
  const hasRasterArtwork = Boolean(def.cropRadiusRatio);

  drawMedallionBaseColor(ctx, symbol, size, !hasRasterArtwork);

  // Subtle concentric metallic sheen overlay on medallion faces
  if (symbol !== 'ETH') {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = 8 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, 484 * s, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(cx, cy, 464 * s, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const faceMap = new THREE.CanvasTexture(canvas);
  faceMap.colorSpace = THREE.SRGBColorSpace;
  faceMap.anisotropy = anisotropy;
  faceMap.needsUpdate = true;

  const dataMaps = buildCoinDataMaps(
    symbol,
    tierConfig.detailMapSize,
    anisotropy,
    hasRasterArtwork
  );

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

      // Repaint clean base gradient behind cropped artwork so transparent edges never reveal placeholders
      drawMedallionBaseColor(ctx, symbol, size, false);

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 504 * s, 0, Math.PI * 2);
      ctx.clip();
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, size, size);

      // Restrained metallic outer collar
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 8 * s;
      ctx.beginPath();
      ctx.arc(cx, cy, 484 * s, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.26)';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.arc(cx, cy, 464 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      faceMap.needsUpdate = true;
      dataMaps.applyArtworkMask(img, def.cropRadiusRatio!, def.material.primaryColor);
    };
  }

  const set: CoinTextureSet = {
    faceMap,
    bumpMap: dataMaps.bumpMap,
    roughnessMap: dataMaps.roughnessMap,
    metalnessMap: dataMaps.metalnessMap,
  };
  coinTextureCache.set(key, set);
  return set;
}

/**
 * Shared tileable coin reeding bump/roughness map for precision-milled bullion edges.
 */
export function getCachedCoinEdgeMaps(
  tierConfig: QualityTierConfig,
  maxSupportedAnisotropy: number
): CoinEdgeTextureSet {
  const anisotropy = Math.max(1, Math.min(tierConfig.anisotropyCap, maxSupportedAnisotropy));
  const key = `edge:${tierConfig.tier}:${anisotropy}`;
  const existing = coinEdgeCache.get(key);
  if (existing) return existing;

  const w = 256;
  const h = 64;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  const stripes = 16;
  const stripeW = w / stripes;
  for (let i = 0; i < stripes; i++) {
    const x = i * stripeW;
    const grad = bCtx.createLinearGradient(x, 0, x + stripeW, 0);
    grad.addColorStop(0, '#363636');
    grad.addColorStop(0.35, '#EAEAEA');
    grad.addColorStop(0.65, '#EAEAEA');
    grad.addColorStop(1, '#363636');
    bCtx.fillStyle = grad;
    bCtx.fillRect(x, 0, stripeW, h);

    const rGrad = rCtx.createLinearGradient(x, 0, x + stripeW, 0);
    rGrad.addColorStop(0, '#787878');
    rGrad.addColorStop(0.5, '#2A2A2A');
    rGrad.addColorStop(1, '#787878');
    rCtx.fillStyle = rGrad;
    rCtx.fillRect(x, 0, stripeW, h);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;
  bumpMap.repeat.set(16, 1);
  bumpMap.anisotropy = anisotropy;
  bumpMap.needsUpdate = true;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.repeat.set(16, 1);
  roughnessMap.anisotropy = anisotropy;
  roughnessMap.needsUpdate = true;

  const set = { bumpMap, roughnessMap };
  coinEdgeCache.set(key, set);
  return set;
}

/**
 * Cached portrait gift card front/back textures using authentic product artwork
 * without inventing chips, card numbers, serials, or fake PINs.
 */
export function getCachedGiftCardTextureSet(
  product: GiftCardProduct,
  tierConfig: QualityTierConfig,
  maxSupportedAnisotropy: number
): CardTextureSet {
  const anisotropy = Math.max(1, Math.min(tierConfig.anisotropyCap, maxSupportedAnisotropy));
  const key = `${product.id}:${tierConfig.tier}:${anisotropy}`;
  const existing = cardTextureCache.get(key);
  if (existing) return existing;

  const width = tierConfig.cardTextureWidth;
  const height = tierConfig.cardTextureHeight;
  const sxScale = width / 720;
  const syScale = height / 1044;
  const def = GIFT_CARD_VISUAL_ASSETS[product.id];
  const isLight = def?.rearTheme.mode === 'light';

  // Front texture
  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = width;
  frontCanvas.height = height;
  const fCtx = frontCanvas.getContext('2d')!;

  fCtx.fillStyle = isLight ? '#F5F6F8' : '#11131B';
  fCtx.fillRect(0, 0, width, height);

  fCtx.fillStyle = def?.rearTheme.accentColor ?? product.accentHex;
  fCtx.font = `700 ${Math.round(44 * sxScale)}px "Space Grotesk", sans-serif`;
  fCtx.textAlign = 'center';
  fCtx.textBaseline = 'middle';
  fCtx.fillText(product.brand, width * 0.5, height * 0.5 - 18 * syScale);

  fCtx.fillStyle = isLight ? '#6B7280' : '#9CA3AF';
  fCtx.font = `500 ${Math.round(22 * sxScale)}px "JetBrains Mono", monospace`;
  fCtx.fillText('Digital Gift Card', width * 0.5, height * 0.5 + 34 * syScale);

  const frontMap = new THREE.CanvasTexture(frontCanvas);
  frontMap.colorSpace = THREE.SRGBColorSpace;
  frontMap.anisotropy = anisotropy;
  frontMap.needsUpdate = true;

  if (def && typeof Image !== 'undefined') {
    const img = new Image();
    img.src = def.frontArtworkPath;
    img.onload = () => {
      const { sx, sy, sw, sh } = def.frontCropRect;
      fCtx.clearRect(0, 0, width, height);
      fCtx.imageSmoothingEnabled = true;
      fCtx.imageSmoothingQuality = 'high';
      fCtx.drawImage(
        img,
        sx * img.naturalWidth,
        sy * img.naturalHeight,
        sw * img.naturalWidth,
        sh * img.naturalHeight,
        0,
        0,
        width,
        height
      );

      // Subtle beveled hairline border framing authentic retail artwork
      fCtx.strokeStyle = isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.16)';
      fCtx.lineWidth = Math.max(2, 4 * sxScale);
      drawRoundedRect(
        fCtx,
        8 * sxScale,
        8 * syScale,
        width - 16 * sxScale,
        height - 16 * syScale,
        44 * sxScale
      );
      fCtx.stroke();

      frontMap.needsUpdate = true;
    };
  }

  // Back texture
  const backCanvas = document.createElement('canvas');
  backCanvas.width = width;
  backCanvas.height = height;
  const bCtx = backCanvas.getContext('2d')!;
  const accent = def?.rearTheme.accentColor ?? product.accentHex;

  bCtx.fillStyle = isLight ? '#F4F5F8' : '#101219';
  bCtx.fillRect(0, 0, width, height);

  bCtx.fillStyle = accent;
  bCtx.fillRect(0, 0, width, 16 * syScale);

  bCtx.fillStyle = isLight ? '#E5E7EB' : '#1C1F2B';
  drawRoundedRect(
    bCtx,
    56 * sxScale,
    120 * syScale,
    width - 112 * sxScale,
    130 * syScale,
    20 * sxScale
  );
  bCtx.fill();

  bCtx.fillStyle = isLight ? '#4B5563' : '#9CA3AF';
  bCtx.font = `600 ${Math.round(18 * sxScale)}px "JetBrains Mono", monospace`;
  bCtx.textAlign = 'center';
  bCtx.fillText('DIGITAL ISSUE · WHATSAPP CONFIRMED', width * 0.5, 178 * syScale);
  bCtx.font = `400 ${Math.round(15 * sxScale)}px "JetBrains Mono", monospace`;
  bCtx.fillText('Delivered privately after WhatsApp confirmation', width * 0.5, 212 * syScale);

  bCtx.textAlign = 'left';
  bCtx.fillStyle = isLight ? '#111827' : '#F3F4F6';
  bCtx.font = `700 ${Math.round(32 * sxScale)}px "Space Grotesk", sans-serif`;
  bCtx.fillText(product.name, 56 * sxScale, 360 * syScale);

  bCtx.fillStyle = accent;
  bCtx.font = `600 ${Math.round(20 * sxScale)}px "JetBrains Mono", monospace`;
  bCtx.fillText(`Regions: ${product.regions.join(' · ')}`, 56 * sxScale, 412 * syScale);

  bCtx.fillStyle = isLight ? '#4B5563' : '#A1A1B2';
  bCtx.font = `400 ${Math.round(22 * sxScale)}px Inter, sans-serif`;
  const lines = [
    '• Available for direct purchase through ProwlX.',
    '• Denominations & stock confirmed on WhatsApp.',
    '• ProwlX does not purchase gift cards back.',
    '• Never share redemption PINs with third parties.',
  ];
  lines.forEach((line, idx) => {
    bCtx.fillText(line, 56 * sxScale, (490 + idx * 46) * syScale);
  });

  bCtx.fillStyle = isLight ? '#1F2937' : '#D1D5DB';
  const barWidths = [4, 2, 6, 3, 2, 5, 4, 2, 6, 3, 4, 2, 5, 3, 6, 2, 4, 3];
  let bx = 56 * sxScale;
  for (const w of barWidths) {
    bCtx.fillRect(bx, 880 * syScale, w * sxScale, 72 * syScale);
    bx += (w + 8) * sxScale;
  }

  bCtx.textAlign = 'right';
  bCtx.fillStyle = isLight ? '#6B7280' : '#71717A';
  bCtx.font = `500 ${Math.round(18 * sxScale)}px "JetBrains Mono", monospace`;
  bCtx.fillText('PROWLX GIFT CARDS', width - 56 * sxScale, 926 * syScale);

  const backMap = new THREE.CanvasTexture(backCanvas);
  backMap.colorSpace = THREE.SRGBColorSpace;
  backMap.anisotropy = anisotropy;
  backMap.needsUpdate = true;

  const set = { frontMap, backMap };
  cardTextureCache.set(key, set);
  return set;
}

function getSharedCardBackRoughnessMap(
  size: number,
  anisotropy: number
): THREE.CanvasTexture {
  const key = `back:${size}:${anisotropy}`;
  const existing = cardBackRoughnessCache.get(key);
  if (existing) return existing;

  const backRoughCanvas = document.createElement('canvas');
  backRoughCanvas.width = size;
  backRoughCanvas.height = size;
  const brCtx = backRoughCanvas.getContext('2d')!;
  brCtx.fillStyle = '#B4B4B4';
  brCtx.fillRect(0, 0, size, size);

  const grainCount = Math.floor(size * 6);
  for (let i = 0; i < grainCount; i++) {
    const x = (((i * 733) % 997) / 997) * size;
    const y = (((i * 419) % 991) / 991) * size;
    const bright = i % 2 === 0 ? 255 : 0;
    brCtx.fillStyle = `rgba(${bright}, ${bright}, ${bright}, 0.065)`;
    brCtx.fillRect(x, y, 2, 2);
  }

  const t = new THREE.CanvasTexture(backRoughCanvas);
  t.colorSpace = THREE.NoColorSpace;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  cardBackRoughnessCache.set(key, t);
  return t;
}

/**
 * Cached surface finish micro-grain bump + roughness maps per Gift Card laminate style.
 */
export function getCachedCardFinishMaps(
  finish: GiftCardVisualAssetDefinition['material']['surfaceFinish'],
  tierConfig: QualityTierConfig,
  maxSupportedAnisotropy: number
): CardFinishTextureSet {
  const anisotropy = Math.max(1, Math.min(tierConfig.anisotropyCap, maxSupportedAnisotropy));
  const key = `${finish}:${tierConfig.tier}:${anisotropy}`;
  const existing = cardFinishCache.get(key);
  if (existing) return existing;

  const size = Math.min(320, tierConfig.detailMapSize);
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const isGloss = finish === 'high-gloss' || finish === 'gloss-pearl';
  const isMatte = finish === 'matte-slate' || finish === 'matte-obsidian' || finish === 'anodized-matte';

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = isGloss ? '#6A6A6A' : isMatte ? '#C8C8C8' : '#969696';
  rCtx.fillRect(0, 0, size, size);

  // Subtle deterministic polymer/cardstock micro-grain (kept delicate so art stays clean)
  const grainCount = isGloss ? Math.floor(size * 3) : Math.floor(size * 7);
  const grainAlpha = isGloss ? 0.025 : isMatte ? 0.075 : 0.045;
  for (let i = 0; i < grainCount; i++) {
    const x = ((i * 733) % 997) / 997 * size;
    const y = ((i * 419) % 991) / 991 * size;
    const bright = i % 2 === 0 ? 255 : 0;
    bCtx.fillStyle = `rgba(${bright}, ${bright}, ${bright}, ${grainAlpha})`;
    bCtx.fillRect(x, y, 2, 2);

    rCtx.fillStyle = `rgba(${bright}, ${bright}, ${bright}, ${grainAlpha * 0.85})`;
    rCtx.fillRect(x, y, 2, 2);
  }

  // Soft beveled frame contrast along card border
  rCtx.strokeStyle = isGloss ? '#4E4E4E' : '#787878';
  rCtx.lineWidth = Math.max(4, size * 0.03);
  rCtx.strokeRect(4, 4, size - 8, size - 8);

  const mkTex = (canvas: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.NoColorSpace;
    t.anisotropy = anisotropy;
    t.needsUpdate = true;
    return t;
  };

  const set: CardFinishTextureSet = {
    bumpMap: mkTex(bumpCanvas),
    roughnessMap: mkTex(roughCanvas),
    backRoughnessMap: getSharedCardBackRoughnessMap(size, anisotropy),
  };
  cardFinishCache.set(key, set);
  return set;
}

export function disposeAllProceduralTextures(): void {
  coinTextureCache.forEach((set) => {
    set.faceMap.dispose();
    set.bumpMap.dispose();
    set.roughnessMap.dispose();
    set.metalnessMap.dispose();
  });
  coinTextureCache.clear();

  cardTextureCache.forEach((set) => {
    set.frontMap.dispose();
    set.backMap.dispose();
  });
  cardTextureCache.clear();

  cardFinishCache.forEach((set) => {
    set.bumpMap.dispose();
    set.roughnessMap.dispose();
  });
  cardFinishCache.clear();

  cardBackRoughnessCache.forEach((tex) => {
    tex.dispose();
  });
  cardBackRoughnessCache.clear();

  coinEdgeCache.forEach((set) => {
    set.bumpMap.dispose();
    set.roughnessMap.dispose();
  });
  coinEdgeCache.clear();
}
