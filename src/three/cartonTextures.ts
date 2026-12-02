import * as THREE from 'three';

function drawOrangeSlice(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
) {
  ctx.save();
  ctx.translate(cx, cy);

  // Subtle ambient glow behind citrus slice
  const glow = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius * 1.45);
  glow.addColorStop(0, 'rgba(255, 130, 20, 0.35)');
  glow.addColorStop(1, 'rgba(255, 107, 0, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Two fresh emerald leaves tucked behind top-right of the slice
  const drawLeaf = (angle: number, scale: number) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.translate(0, -radius * 1.02);
    ctx.scale(scale, scale);

    const leafGrad = ctx.createLinearGradient(-35, -90, 35, 10);
    leafGrad.addColorStop(0, '#34d399');
    leafGrad.addColorStop(0.55, '#059669');
    leafGrad.addColorStop(1, '#064e3b');

    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(-48, -22, -40, -82, 0, -108);
    ctx.bezierCurveTo(40, -82, 48, -22, 0, 12);
    ctx.closePath();
    ctx.fill();

    // Leaf central vein
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, -94);
    ctx.stroke();
    ctx.restore();
  };

  drawLeaf(0.52, 0.95);
  drawLeaf(0.92, 0.72);

  // Drop shadow under slice
  ctx.shadowColor = 'rgba(0, 0, 0, 0.38)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;

  // Outer citrus rind
  const rindGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
  rindGrad.addColorStop(0, '#ffa928');
  rindGrad.addColorStop(0.5, '#ff6b00');
  rindGrad.addColorStop(1, '#d9480f');
  ctx.fillStyle = rindGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowColor = 'transparent';

  // White pith ring
  ctx.fillStyle = '#fff5e6';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.915, 0, Math.PI * 2);
  ctx.fill();

  // Inner juicy background ring
  ctx.fillStyle = '#ff922b';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.855, 0, Math.PI * 2);
  ctx.fill();

  // 10 crisp citrus segments
  const segments = 10;
  const innerHub = radius * 0.11;
  const outerSeg = radius * 0.835;
  const gapAngle = 0.045;

  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2 + gapAngle;
    const a1 = ((i + 1) / segments) * Math.PI * 2 - gapAngle;
    const mid = (a0 + a1) * 0.5;

    const segGrad = ctx.createRadialGradient(
      Math.cos(mid) * radius * 0.3,
      Math.sin(mid) * radius * 0.3,
      innerHub,
      0,
      0,
      outerSeg,
    );
    segGrad.addColorStop(0, '#ffba3b');
    segGrad.addColorStop(0.55, '#ff7b00');
    segGrad.addColorStop(1, '#e8590c');

    ctx.fillStyle = segGrad;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a0) * innerHub, Math.sin(a0) * innerHub);
    ctx.lineTo(Math.cos(a0) * outerSeg, Math.sin(a0) * outerSeg);
    ctx.arc(0, 0, outerSeg, a0, a1);
    ctx.lineTo(Math.cos(a1) * innerHub, Math.sin(a1) * innerHub);
    ctx.arc(0, 0, innerHub, a1, a0, true);
    ctx.closePath();
    ctx.fill();

    // Subtle pulp shimmer line inside each segment
    ctx.strokeStyle = 'rgba(255, 240, 205, 0.38)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, outerSeg * 0.72, a0 + 0.04, a1 - 0.04);
    ctx.stroke();
  }

  // Center white pith hub
  ctx.fillStyle = '#fff5e6';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Glossy specular sheen over top-left quadrant
  const sheen = ctx.createRadialGradient(
    -radius * 0.34,
    -radius * 0.34,
    radius * 0.05,
    -radius * 0.24,
    -radius * 0.24,
    radius * 0.75,
  );
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.85, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPaperFoldShading(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  isDark = false,
) {
  // Left/right edge fold shadow for realistic Tetra Pak laminated board depth
  const leftEdge = ctx.createLinearGradient(0, 0, 56, 0);
  leftEdge.addColorStop(0, isDark ? 'rgba(0,0,0,0.42)' : 'rgba(0,0,0,0.16)');
  leftEdge.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = leftEdge;
  ctx.fillRect(0, 0, 56, h);

  const rightEdge = ctx.createLinearGradient(w - 56, 0, w, 0);
  rightEdge.addColorStop(0, 'rgba(0,0,0,0)');
  rightEdge.addColorStop(1, isDark ? 'rgba(0,0,0,0.42)' : 'rgba(0,0,0,0.16)');
  ctx.fillStyle = rightEdge;
  ctx.fillRect(w - 56, 0, 56, h);

  // Subtle horizontal score crease near top & bottom
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(w, 22);
  ctx.moveTo(0, h - 22);
  ctx.lineTo(w, h - 22);
  ctx.stroke();

  // Subtle highlight bevel along edges
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(14, h);
  ctx.moveTo(w - 14, 0);
  ctx.lineTo(w - 14, h);
  ctx.stroke();
}

export interface CartonTextureSet {
  front: THREE.CanvasTexture;
  back: THREE.CanvasTexture;
  left: THREE.CanvasTexture;
  right: THREE.CanvasTexture;
  gableFront: THREE.CanvasTexture;
  gableBack: THREE.CanvasTexture;
  gableSide: THREE.CanvasTexture;
  fin: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCartonTextures(maxAnisotropy: number): CartonTextureSet {
  const prepTexture = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(maxAnisotropy, 16);
    tex.needsUpdate = true;
    return tex;
  };

  // 1. FRONT & BACK MAIN FACE (1024 x 1600)
  const buildMainFace = (isBack: boolean) => {
    const canvas = document.createElement('canvas');
    const w = 1024;
    const h = 1600;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Deep botanical emerald gradient base
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0a4a33');
    bg.addColorStop(0.45, '#073625');
    bg.addColorStop(1, '#042318');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Warm organic radial glow behind the citrus centerpiece
    const radGlow = ctx.createRadialGradient(w * 0.5, h * 0.58, 40, w * 0.5, h * 0.58, 480);
    radGlow.addColorStop(0, 'rgba(255, 128, 25, 0.25)');
    radGlow.addColorStop(0.55, 'rgba(16, 125, 82, 0.16)');
    radGlow.addColorStop(1, 'rgba(4, 35, 24, 0)');
    ctx.fillStyle = radGlow;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric framing line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 48, w - 96, h - 96);

    // Top small badge text (unboxed clean editorial Persian)
    ctx.fillStyle = '#ffd8a8';
    ctx.font = '700 34px "Vazirmatn", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillText('۱۰۰٪ طبیعی · بدون شکر افزوده', w * 0.5, 136);

    // Bold Brand Title: "آبمیوه"
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 198px "Vazirmatn", sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 8;
    ctx.fillText('آبمیوه', w * 0.5, 310);
    ctx.restore();

    // Accent bar under brand name
    const barGrad = ctx.createLinearGradient(w * 0.3, 0, w * 0.7, 0);
    barGrad.addColorStop(0, 'rgba(255,107,0,0)');
    barGrad.addColorStop(0.5, '#ff6b00');
    barGrad.addColorStop(1, 'rgba(255,107,0,0)');
    ctx.fillStyle = barGrad;
    ctx.fillRect(w * 0.26, 430, w * 0.48, 8);

    // Subtitle
    ctx.fillStyle = '#ffb36b';
    ctx.font = '800 48px "Vazirmatn", sans-serif';
    ctx.fillText('عصاره تازه پرتقال آفتابی', w * 0.5, 505);

    // Centerpiece illustrated orange slice
    drawOrangeSlice(ctx, w * 0.5, h * 0.61, isBack ? 245 : 295);

    if (isBack) {
      // Back panel adds editorial story lines below citrus graphic
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '500 34px "Vazirmatn", sans-serif';
      ctx.fillText('تهیه شده از پرتقال‌های دست‌چین باغ‌های شمال', w * 0.5, 1290);
      ctx.fillText('پرس سرد روزانه برای حفظ کامل ویتامین C', w * 0.5, 1348);
    } else {
      // Front face clean droplets & crisp volume line
      const droplets = [
        { x: w * 0.24, y: h * 0.48, r: 10 },
        { x: w * 0.78, y: h * 0.52, r: 13 },
        { x: w * 0.22, y: h * 0.75, r: 8 },
        { x: w * 0.79, y: h * 0.74, r: 11 },
      ];
      droplets.forEach((d) => {
        ctx.fillStyle = 'rgba(255, 179, 107, 0.75)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      });

      // Bottom band highlight
      ctx.fillStyle = '#ff6b00';
      ctx.fillRect(48, h - 190, w - 96, 142);

      ctx.fillStyle = '#111814';
      ctx.font = '900 46px "Vazirmatn", sans-serif';
      ctx.fillText('پرس سرد · ۱ لیتر خالص', w * 0.5, h - 118);
    }

    drawPaperFoldShading(ctx, w, h, true);
    return prepTexture(canvas);
  };

  // 2. SIDE PANELS (1024 x 1600)
  const buildSidePanel = (variant: 'nutrition' | 'story') => {
    const canvas = document.createElement('canvas');
    const w = 1024;
    const h = 1600;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Warm cream & citrus side contrast for authentic packaging look
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#083c2a');
    bg.addColorStop(0.28, '#062c1f');
    bg.addColorStop(1, '#042117');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 107, 0, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(52, 52, w - 104, h - 104);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 118px "Vazirmatn", sans-serif';
    ctx.fillText('آبمیوه', w * 0.5, 195);

    ctx.fillStyle = '#ff8c2e';
    ctx.font = '800 40px "Vazirmatn", sans-serif';
    ctx.fillText(
      variant === 'nutrition' ? 'جدول ارزش غذایی' : 'استاندارد طراوت طبیعی',
      w * 0.5,
      305,
    );

    if (variant === 'nutrition') {
      const rows = [
        ['انرژی (در ۲۰۰ میلی‌لیتر)', '۹۲ کیلوکالری'],
        ['ویتامین ث طبیعی', '۹۸٪ نیاز روزانه'],
        ['پروتئین گیاهی', '۱٫۴ گرم'],
        ['شکر افزوده', '۰ گرم'],
        ['مواد نگهدارنده', 'ندارد'],
        ['پالپ طبیعی پرتقال', 'غنی و تازه'],
      ];

      let y = 460;
      rows.forEach(([label, val], idx) => {
        ctx.fillStyle = idx % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)';
        ctx.fillRect(96, y - 50, w - 192, 104);

        ctx.textAlign = 'right';
        ctx.fillStyle = '#d1fae5';
        ctx.font = '600 36px "Vazirmatn", sans-serif';
        ctx.fillText(label, w - 128, y);

        ctx.textAlign = 'left';
        ctx.fillStyle = '#ff922b';
        ctx.font = '800 36px "Vazirmatn", sans-serif';
        ctx.fillText(val, 128, y);

        y += 126;
      });

      // Barcode graphic at bottom
      ctx.fillStyle = '#fffaf2';
      ctx.fillRect(w * 0.5 - 230, h - 290, 460, 170);
      ctx.fillStyle = '#111814';
      let bx = w * 0.5 - 200;
      const pattern = [6, 3, 10, 4, 2, 8, 5, 3, 12, 4, 6, 2, 9, 4, 3, 10, 5, 6, 3, 8, 4, 11, 3, 6];
      for (let i = 0; i < pattern.length; i++) {
        const bw = pattern[i] * 2.1;
        if (i % 2 === 0) {
          ctx.fillRect(bx, h - 270, bw, 110);
        }
        bx += bw + 4;
      }
      ctx.textAlign = 'center';
      ctx.font = '700 24px "Vazirmatn", sans-serif';
      ctx.fillText('۶ ۲ ۶ ۱ ۰ ۰ ۸ ۲ ۵ ۰ ۱ ۴ ۹', w * 0.5, h - 135);
    } else {
      drawOrangeSlice(ctx, w * 0.5, 620, 180);

      ctx.fillStyle = '#f8faf8';
      ctx.font = '800 44px "Vazirmatn", sans-serif';
      ctx.fillText('چرا آبمیوه متفاوت است؟', w * 0.5, 920);

      const points = [
        '۱. برداشت در اوج شیرینی طبیعی میوه',
        '۲. آبگیری با فشار سرد بدون حرارت‌دهی',
        '۳. بسته‌بندی چندلایه محافظ نور و طعم',
        '۴. نگهداری در دمای خنک تا لحظه تحویل',
      ];
      ctx.font = '500 35px "Vazirmatn", sans-serif';
      ctx.fillStyle = '#d1fae5';
      points.forEach((pt, idx) => {
        ctx.fillText(pt, w * 0.5, 1040 + idx * 96);
      });
    }

    drawPaperFoldShading(ctx, w, h, true);
    return prepTexture(canvas);
  };

  // 3. GABLE TOP ROOF SLOPE (1024 x 512)
  const buildGableSlope = (hasLogo: boolean) => {
    const canvas = document.createElement('canvas');
    const w = 1024;
    const h = 512;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#0e5b40');
    bg.addColorStop(1, '#083b29');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle orange stripe at top fold edge
    ctx.fillStyle = '#ff6b00';
    ctx.fillRect(0, 0, w, 24);

    if (hasLogo) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.direction = 'rtl';
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 84px "Vazirmatn", sans-serif';
      ctx.fillText('آبمیوه', w * 0.34, h * 0.56);

      ctx.fillStyle = '#ffd8a8';
      ctx.font = '700 32px "Vazirmatn", sans-serif';
      ctx.fillText('تازه بنوشید', w * 0.34, h * 0.78);
    }

    drawPaperFoldShading(ctx, w, h, true);
    return prepTexture(canvas);
  };

  // 4. GABLE SIDE GUSSET (512 x 512)
  const buildGableSide = () => {
    const canvas = document.createElement('canvas');
    const w = 512;
    const h = 512;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#05291c');
    bg.addColorStop(0.5, '#09432f');
    bg.addColorStop(1, '#042016');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Diagonal fold crease shading for gusset triangle
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.lineTo(w * 0.5, 0);
    ctx.lineTo(w, h);
    ctx.stroke();

    return prepTexture(canvas);
  };

  // 5. TOP CRIMPED FIN SEAL (1024 x 256)
  const buildFin = () => {
    const canvas = document.createElement('canvas');
    const w = 1024;
    const h = 256;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = '#0c4e36';
    ctx.fillRect(0, 0, w, h);

    // Vertical crimp ribs
    for (let x = 0; x < w; x += 24) {
      ctx.fillStyle = x % 48 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, 0, 12, h);
    }

    ctx.fillStyle = '#ff6b00';
    ctx.fillRect(0, h - 32, w, 32);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.fillStyle = '#fff5e6';
    ctx.font = '800 54px "Vazirmatn", sans-serif';
    ctx.fillText('آبمیوه · ۱۰۰٪ طبیعی', w * 0.5, h * 0.44);

    return prepTexture(canvas);
  };

  const front = buildMainFace(false);
  const back = buildMainFace(true);
  const left = buildSidePanel('story');
  const right = buildSidePanel('nutrition');
  const gableFront = buildGableSlope(true);
  const gableBack = buildGableSlope(false);
  const gableSide = buildGableSide();
  const fin = buildFin();

  return {
    front,
    back,
    left,
    right,
    gableFront,
    gableBack,
    gableSide,
    fin,
    dispose: () => {
      front.dispose();
      back.dispose();
      left.dispose();
      right.dispose();
      gableFront.dispose();
      gableBack.dispose();
      gableSide.dispose();
      fin.dispose();
    },
  };
}
