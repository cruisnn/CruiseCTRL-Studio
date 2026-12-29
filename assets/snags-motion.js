// Renderer from visual/snags-2d-master.html, sections 1 to 5. Playback lives in app.js.
const SnagsLogo = (() => {
  /* ==========================================================================
   * 1. APPROVED 04 KINETIC AXIS & OUTFIT 800 CONSTANTS (6.60s PERPETUAL LOOP)
   * ========================================================================== */
  const DURATION = 6.60;
  const SAFE_W = 5.4;
  const SAFE_H = 2.9;
  const BADGE_SCALE = 0.0152;
  const REST_R = 6.5 * BADGE_SCALE;      // 0.0988
  const DOT_REST_R = 7.0 * BADGE_SCALE;  // 0.1064
  const DOT_REST = {
    x: (75.6 - 50) * BADGE_SCALE,        // +0.38912
    y: (50 - 75.0) * BADGE_SCALE         // -0.38000
  };

  const TUBE_R = 0.102;
  const TRACK_R = 0.115;
  const TRACK_X_LEFT = -0.88;
  const TRACK_X_RIGHT = 0.88;
  const TRACK_LEN = TRACK_X_RIGHT - TRACK_X_LEFT; // 1.76
  const U_TURN_R = 0.17;
  const U_TURN_X = TRACK_X_RIGHT - U_TURN_R;      // 0.71
  const UI_PILL_LEN = 0.62;
  const UI_TRACK_Y = [0.34, 0.00, -0.34];

  const BBQ_HW = 1.44;
  const BBQ_R = 0.62;      // Plump semi-circular dome radius
  const BBQ_BASE_H = 0.16; // Cast-iron firebowl skirt depth
  const BBQ_ROLL_PY = 0.16;
  const BBQ_YAW0 = -0.26;
  const BBQ_PITCH0 = 0.34;
  const BBQ_CY0 = -0.38;
  const BBQ_3D_START = 3.56;
  const SNAG_LX = [-0.68, 0.0, 0.68];
  const SNAG_LY = 0.092;
  const SNAG_LZ = 0.00;
  const SNAG_R  = 0.088;
  const SNAG_FLAT_ANG = 1.20; // ~68.8 deg: u=-1 front-left (+Z), u=+1 back-right (-Z)
  const SNAG_HALF_L = 0.44;
  const SNAG_BEND = 0.085;    // subtle C-curve lying FLAT in horizontal (X, Z) plane
  const SNAG_TX = Math.cos(SNAG_FLAT_ANG);
  const SNAG_TZ = -Math.sin(SNAG_FLAT_ANG);
  const SNAG_NX = Math.sin(SNAG_FLAT_ANG);  // horizontal normal bowing belly gently front-right
  const SNAG_NZ = Math.cos(SNAG_FLAT_ANG);
  const SNAG_SEGS = 14;

  function snagLocalPt(sx0, u, ly = SNAG_LY) {
    const bendAmt = (0.5 - u * u) * SNAG_BEND;
    return [
      sx0 + u * SNAG_HALF_L * SNAG_TX + bendAmt * SNAG_NX,
      ly,
      SNAG_LZ + u * SNAG_HALF_L * SNAG_TZ + bendAmt * SNAG_NZ
    ];
  }

  const WIN_P0 = 17 * Math.PI / 180;
  const WIN_P1 = 68 * Math.PI / 180;
  const HANDLE_PHI = 5 * Math.PI / 180; // Cleanly 12 deg below glass window!
  const GRATE_Z_FRAC = [-0.66, -0.33, 0.0, 0.33, 0.66];
  const GRATE_HALF_W = 0.026;
  const GRATE_V = GRATE_Z_FRAC.map(f => 0.5 * (1 - f));
  const GRATE_DV_HALF = GRATE_HALF_W / (2 * BBQ_R);

  function projectBBQPt(lx, ly, lz, rollAng, yaw, pitch, cx, cy) {
    const cr = Math.cos(rollAng), sr = Math.sin(rollAng);
    const dy = ly - BBQ_ROLL_PY;
    const ly1 = BBQ_ROLL_PY + dy * cr - lz * sr;
    const lz1 = dy * sr + lz * cr;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const rx = lx * cyw + lz1 * syw;
    const rz = -lx * syw + lz1 * cyw;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const sy = ly1 * cp - rz * sp;
    const sz = ly1 * sp + rz * cp;
    return [cx + rx, cy + sy, sz];
  }
  function projectBBQNorm(nx, ny, nz, rollAng, yaw, pitch) {
    const cr = Math.cos(rollAng), sr = Math.sin(rollAng);
    const ny1 = ny * cr - nz * sr;
    const nz1 = ny * sr + nz * cr;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw);
    const rx = nx * cyw + nz1 * syw;
    const rz = -nx * syw + nz1 * cyw;
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const sy = ny1 * cp - rz * sp;
    const sz = ny1 * sp + rz * cp;
    return [rx, sy, sz];
  }
  function hoodPt(lx, phi, rDomDeck, rHood, openAng, rExtra = 0) {
    const rEff = rHood + rExtra;
    const lzC = rEff * Math.cos(phi);
    const lyC = rEff * Math.sin(phi);
    const dz = lzC + rHood;
    const co = Math.cos(openAng), so = Math.sin(openAng);
    return [lx, dz * so + lyC * co, -rDomDeck + dz * co - lyC * so];
  }
  function hoodNorm(phi, openAng) {
    const nzC = Math.cos(phi), nyC = Math.sin(phi);
    const co = Math.cos(openAng), so = Math.sin(openAng);
    return [0, nzC * so + nyC * co, nzC * co - nyC * so];
  }

  const FL_2D = projectBBQPt(-BBQ_HW, 0,  BBQ_R, 0, BBQ_YAW0, BBQ_PITCH0, 0, BBQ_CY0).slice(0, 2);
  const FR_2D = projectBBQPt( BBQ_HW, 0,  BBQ_R, 0, BBQ_YAW0, BBQ_PITCH0, 0, BBQ_CY0).slice(0, 2);
  const BR_2D = projectBBQPt( BBQ_HW, 0, -BBQ_R, 0, BBQ_YAW0, BBQ_PITCH0, 0, BBQ_CY0).slice(0, 2);
  const BL_2D = projectBBQPt(-BBQ_HW, 0, -BBQ_R, 0, BBQ_YAW0, BBQ_PITCH0, 0, BBQ_CY0).slice(0, 2);
  const REST_SNAG_SPINES = SNAG_LX.map(sx0 =>
    Array.from({ length: SNAG_SEGS + 1 }, (_, k) => {
      const lp = snagLocalPt(sx0, -1 + (2 * k) / SNAG_SEGS, SNAG_LY);
      return projectBBQPt(lp[0], lp[1], lp[2], 0, BBQ_YAW0, BBQ_PITCH0, 0, BBQ_CY0).slice(0, 2);
    })
  );
  const REST_SNAG_SHADOWS = SNAG_LX.map(sx0 =>
    Array.from({ length: SNAG_SEGS + 1 }, (_, k) => {
      const lp = snagLocalPt(sx0, -1 + (2 * k) / SNAG_SEGS, 0.014);
      return projectBBQPt(lp[0], lp[1], lp[2], 0, BBQ_YAW0, BBQ_PITCH0, 0, BBQ_CY0).slice(0, 2);
    })
  );
  const GRILL_X_2D = REST_SNAG_SPINES.map(sp => sp[SNAG_SEGS >> 1][0]);
  const GRILL_Y_2D = REST_SNAG_SPINES.map(sp => sp[SNAG_SEGS >> 1][1]);
  const BBQ_DECK_SKIRT_DROP = BBQ_BASE_H * Math.cos(BBQ_PITCH0);

  const COL_INK      = [ 20,  24,  30]; // #14181E Ironbark Charcoal
  const COL_DECK     = [ 27,  34,  42]; // #1B222A Cast Iron
  const COL_SAND     = [250, 248, 244]; // #FAF8F4 Warm Sandstone
  const COL_OCHRE    = [229, 149,  34]; // #E59522 Solar Ochre
  const COL_TRACK    = [ 35,  43,  52]; // #232B34 Recessed Groove
  const COL_CORAL    = [223,  74,  60]; // #DF4A3C Problem Snag
  const COL_SLATE    = [ 61,  99,  94]; // #3D635E Rich Eucalyptus
  const COL_GREEN    = [ 31, 168, 102]; // #1FA866 Solved Green
  const COL_SNAG     = [224,  98,  27]; // #E0621B Cooked Snag
  const COL_KNOT     = [184,  66,  20]; // #B84214 Twisted Casing Knot
  const PILL_INIT    = [COL_CORAL, COL_SLATE, COL_OCHRE];

  // Exact Outfit 800 unioned glyph paths (UPM = 1000, Y-up)
  const GLYPHS = {
    s: { adv: 471, d: 'M237 -14Q192 -14 148.5 -2.0Q105 10 67.5 30.5Q30 51 4 78L99 175Q123 150 156.5 136.0Q190 122 228 122Q250 122 261.5 128.0Q273 134 273 145Q273 161 256.5 169.5Q240 178 213.5 184.5Q187 191 158.0 200.5Q129 210 102.0 226.0Q75 242 58.5 271.0Q42 300 42 345Q42 392 67.5 427.5Q93 463 139.0 483.5Q185 504 247 504Q310 504 367.0 482.5Q424 461 459 418L363 321Q339 348 310.0 358.5Q281 369 257 369Q234 369 224.0 362.5Q214 356 214 345Q214 332 230.5 324.0Q247 316 273.5 309.5Q300 303 328.5 293.0Q357 283 383.5 265.5Q410 248 426.5 219.0Q443 190 443 144Q443 71 387.0 28.5Q331 -14 237 -14Z' },
    n: { adv: 583, d: 'M51 0V489H225V456.7Q238.6 467.3 254.5 475.5Q300 499 358 499Q411 499 452.5 474.5Q494 450 518.0 409.0Q542 368 542 316V0H368V276Q368 310 348.0 329.5Q328 349 297 349Q276 349 259.5 340.0Q243 331 234.0 315.0Q225 299 225 276V0Z' },
    a: { adv: 603, d: 'M552 0V489H381V456.8Q362.6 472.3 339.0 482.5Q301 499 255 499Q187 499 134.0 466.5Q81 434 51.0 376.0Q21 318 21 244Q21 171 51.0 113.5Q81 56 134.0 23.0Q187 -10 255 -10Q301 -10 339.0 7.0Q362.6 17.6 381.0 32.9V0ZM292 145Q335 145 361.5 173.0Q388 201 388 245Q388 274 376.0 296.0Q364 318 342.5 331.0Q321 344 293 344Q265 344 243.5 331.0Q222 318 209.5 295.5Q197 273 197 245Q197 216 209.0 193.5Q221 171 243.0 158.0Q265 145 292 145Z' },
    g: { adv: 588, d: 'M538 489H367V465.2Q352.7 475.1 335.5 482.5Q297 499 251 499Q183 499 130.5 467.0Q78 435 48.0 381.0Q18 327 18 259Q18 191 48.0 136.0Q78 81 130.5 49.5Q183 18 251 18Q297 18 335.0 34.5Q350.6 41.3 364.0 50.3V28Q364 -20 333.5 -45.5Q303 -71 251 -71Q208 -71 178.0 -55.5Q148 -40 123 -13L18 -117Q53 -167 115.5 -194.5Q178 -222 259 -222Q339 -222 402.0 -190.5Q465 -159 501.5 -101.5Q538 -44 538 34V489ZM283 169Q311 169 331.5 181.5Q352 194 363.0 214.5Q374 235 374 259Q374 284 363.0 304.0Q352 324 332.0 336.5Q312 349 284 349Q257 349 236.5 336.5Q216 324 205.0 303.5Q194 283 194 259Q194 236 205.0 215.5Q216 195 236.0 182.0Q256 169 283 169Z' }
  };
  const GLYPH_PATHS = {
    s: new Path2D(GLYPHS.s.d),
    n: new Path2D(GLYPHS.n.d),
    a: new Path2D(GLYPHS.a.d),
    g: new Path2D(GLYPHS.g.d)
  };
  const WORD_SEQ = ['s', 'n', 'a', 'g', 's'];
  const FONT_SCALE = 0.00160;
  const TRACKING = -32;
  const WORD_BASE_Y = -0.22;
  const WORD_MID_OFFSET = 0.40;
  const WORD_MID_Y = WORD_BASE_Y + WORD_MID_OFFSET; // +0.18

  const WORD_LAYOUT = (() => {
    let cursor = 0;
    const items = [];
    for (let i = 0; i < WORD_SEQ.length; i++) {
      const ch = WORD_SEQ[i];
      items.push({ ch, xFont: cursor, adv: GLYPHS[ch].adv });
      cursor += GLYPHS[ch].adv + (i < WORD_SEQ.length - 1 ? TRACKING : 0);
    }
    const dotRadius = 90 * FONT_SCALE; // 0.144
    const dotXFont = cursor + 28 + 90;
    const dotYFont = 86;
    const centerOffset = -((4 + cursor + 208) * 0.5) * FONT_SCALE;
    return {
      letters: items.map(it => ({
        ch: it.ch,
        x: it.xFont * FONT_SCALE + centerOffset,
        wx: (it.xFont + it.adv * 0.5) * FONT_SCALE + centerOffset,
        adv: it.adv,
        y: WORD_MID_Y
      })),
      dotX: dotXFont * FONT_SCALE + centerOffset,
      dotY: WORD_BASE_Y + dotYFont * FONT_SCALE,
      dotR: dotRadius
    };
  })();

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, u) => a + (b - a) * u;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
  const smooth = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const easeInCubic = u => { u = clamp(u, 0, 1); return u * u * u; };
  const easeOutCubic = u => { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 3); };
  const easeOutQuart = u => { u = clamp(u, 0, 1); return 1 - Math.pow(1 - u, 4); };
  const easeInOutCubic = u => { u = clamp(u, 0, 1); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; };
  const easeInOutSine = u => 0.5 - 0.5 * Math.cos(clamp(u, 0, 1) * Math.PI);
  const easeInOutQuart = u => { u = clamp(u, 0, 1); return u < 0.5 ? 8 * u * u * u * u : 1 - Math.pow(-2 * u + 2, 4) / 2; };
  const easeOutBack = (u, s = 1.6) => {
    u = clamp(u, 0, 1);
    const t = u - 1;
    return 1 + (s + 1) * t * t * t + s * t * t;
  };
  const seg = (t, a, b) => smooth(invLerp(a, b, t));

  function rgbCss(c, c1, u) {
    if (!c1 || u === undefined) return `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
    const t = clamp(u, 0, 1);
    return `rgb(${Math.round(lerp(c[0], c1[0], t))},${Math.round(lerp(c[1], c1[1], t))},${Math.round(lerp(c[2], c1[2], t))})`;
  }
  function mixCol(out, c0, c1, u) {
    const t = clamp(u, 0, 1);
    out[0] = lerp(c0[0], c1[0], t);
    out[1] = lerp(c0[1], c1[1], t);
    out[2] = lerp(c0[2], c1[2], t);
    return out;
  }

  /* ==========================================================================
   * 2. CUBIC C1 SPLINE & TRIM-PATH ENGINE
   * ========================================================================== */
  const toW = (sx, sy) => [(sx - 50) * BADGE_SCALE, (50 - sy) * BADGE_SCALE];
  const cbez = (p0, p1, p2, p3, t) => {
    const u = 1 - t;
    return [
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
    ];
  };
  function tangentEnd(c) {
    const dx = c[3][0] - c[2][0], dy = c[3][1] - c[2][1];
    const len = Math.max(1e-9, Math.hypot(dx, dy));
    return [dx / len, dy / len];
  }
  function c1Seg(prev, h1, p2, p3) {
    const end = prev[3], dir = tangentEnd(prev);
    return [end, [end[0] + dir[0] * h1, end[1] + dir[1] * h1], p2, p3];
  }
  function buildSpline(curves, stepsPerCurve = 100) {
    const dense = [];
    for (const c of curves) {
      for (let i = 0; i < stepsPerCurve; i++) {
        dense.push(cbez(c[0], c[1], c[2], c[3], i / stepsPerCurve));
      }
    }
    dense.push(curves[curves.length - 1][3]);
    const cum = new Float64Array(dense.length);
    cum[0] = 0;
    for (let i = 1; i < dense.length; i++) {
      cum[i] = cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]);
    }
    return { dense, cum, total: cum[dense.length - 1] };
  }
  function sampleAtS(sp, s) {
    const sc = clamp(s, 0, sp.total);
    const { dense, cum } = sp;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= sc) lo = mid;
      else hi = mid;
    }
    const f = (sc - cum[lo]) / Math.max(1e-9, cum[hi] - cum[lo]);
    return [lerp(dense[lo][0], dense[hi][0], f), lerp(dense[lo][1], dense[hi][1], f)];
  }
  function sampleSlice(sp, s0, s1, outPts, segCount) {
    const a = clamp(s0, 0, sp.total);
    const b = clamp(Math.max(a + 1e-4, s1), 0, sp.total);
    for (let k = 0; k <= segCount; k++) {
      const pt = sampleAtS(sp, lerp(a, b, k / segCount));
      outPts[k][0] = pt[0];
      outPts[k][1] = pt[1];
    }
  }

  // Verified 19-cubic 100% static C1 Midpoint-Meeting Master Trim-Path:
  // Wave Crest (+0.19, +0.28) meets Sun zenith (+0.61) with clean sky clearance under crest hang (t ~ 1.10s)
  const RIBBON_SEGS = 96;
  const HALF_SEGS = 42;
  const STRAIGHT_SEGS = HALF_SEGS - 6;

  const S_CURVES = [
    [toW(65.8, 27.2), toW(61.8, 24.4), toW(56.2, 23.6), toW(50.0, 23.6)],
    [toW(50.0, 23.6), toW(38.8, 23.6), toW(31.0, 29.0), toW(29.6, 36.6)],
    [toW(29.6, 36.6), toW(28.3, 43.8), toW(33.8, 47.4), toW(44.0, 49.8)],
    [toW(44.0, 49.8), toW(54.5, 52.2), toW(60.0, 55.6), toW(58.7, 63.0)],
    [toW(58.7, 63.0), toW(57.4, 70.6), toW(49.6, 76.2), toW(38.4, 76.2)],
    [toW(38.4, 76.2), toW(32.2, 76.2), toW(27.2, 74.6), toW(23.8, 71.2)]
  ];
  const m0 = c1Seg(S_CURVES[5], 0.34, [-0.74,  0.03], [-0.98,  0.03]);
  const m1 = c1Seg(m0,          0.28, [-1.26, -0.07], [-1.26, -0.24]);
  const m2 = c1Seg(m1,          0.17, [-1.18, -0.49], [-0.88, -0.49]);
  const m3 = c1Seg(m2,          0.37, [-0.34, -0.41], [-0.08,  0.14]);
  const m4 = c1Seg(m3,          0.23, [ 0.48,  0.33], [ 0.48,  0.02]);
  const m5 = c1Seg(m4,          0.19, [ 0.37, -0.19], [ 0.08, -0.19]);
  const m6 = c1Seg(m5,          0.30, [-0.32, -0.18], [-0.68, -0.12]);
  const m7 = c1Seg(m6,          0.20, [-0.95, -0.04], [-0.95,  0.12]);
  const m8 = c1Seg(m7,          0.14, [-0.95,  0.34], [-0.88,  0.34]);
  const MID_CURVES = [m0, m1, m2, m3, m4, m5, m6, m7, m8];

  const KAPPA = 0.55228475 * U_TURN_R;
  const U_CURVES = [
    [[TRACK_X_LEFT, UI_TRACK_Y[0]], [-0.35, UI_TRACK_Y[0]], [0.18, UI_TRACK_Y[0]], [U_TURN_X, UI_TRACK_Y[0]]],
    [[U_TURN_X, UI_TRACK_Y[0]], [U_TURN_X + KAPPA, UI_TRACK_Y[0]], [TRACK_X_RIGHT, U_TURN_R + KAPPA], [TRACK_X_RIGHT, U_TURN_R]],
    [[TRACK_X_RIGHT, U_TURN_R], [TRACK_X_RIGHT, U_TURN_R - KAPPA], [U_TURN_X + KAPPA, UI_TRACK_Y[1]], [U_TURN_X, UI_TRACK_Y[1]]],
    [[U_TURN_X, UI_TRACK_Y[1]], [0.18, UI_TRACK_Y[1]], [-0.35, UI_TRACK_Y[1]], [TRACK_X_LEFT, UI_TRACK_Y[1]]]
  ];

  const MASTER_SPLINE = buildSpline([...S_CURVES, ...MID_CURVES, ...U_CURVES], 110);
  const L_S        = buildSpline(S_CURVES, 110).total;
  const S_U        = buildSpline([...S_CURVES, ...MID_CURVES], 110).total;
  const S_T1_END   = buildSpline([...S_CURVES, ...MID_CURVES, U_CURVES[0]], 110).total;
  const S_T2_START = buildSpline([...S_CURVES, ...MID_CURVES, U_CURVES[0], U_CURVES[1], U_CURVES[2]], 110).total;
  const L_TOT      = MASTER_SPLINE.total;

  // Midpoint-aligned Sun arc (Sunrise East -> Dead-Center 12pm Apex -> Sunset West -> L->R Line)
  const SUN_PATH = (() => {
    const sp = buildSpline([
      [[DOT_REST.x, DOT_REST.y], [1.28, -0.32], [1.41, 0.35], [0.96, 0.575]],
      [[0.96, 0.575], [0.56, 0.62], [-0.54, 0.62], [-1.02, 0.575]],
      [[-1.02, 0.575], [-1.45, 0.46], [-1.45, -0.34], [TRACK_X_LEFT, UI_TRACK_Y[2]]]
    ], 150);
    return { sp, L_SUN: sp.total, L_PROJ: TRACK_LEN, L_TOTAL: sp.total + TRACK_LEN };
  })();

  function sampleSun(g) {
    const dist = clamp(g, 0, 1) * SUN_PATH.L_TOTAL;
    if (dist <= SUN_PATH.L_SUN) {
      const pt = sampleAtS(SUN_PATH.sp, dist);
      return { x: pt[0], y: pt[1], len: 0, projFrac: 0 };
    }
    const proj = clamp(dist - SUN_PATH.L_SUN, 0, SUN_PATH.L_PROJ);
    return {
      x: TRACK_X_LEFT + proj * 0.5,
      y: UI_TRACK_Y[2],
      len: proj,
      projFrac: proj / SUN_PATH.L_PROJ
    };
  }

  // Ocean Wave Swell -> Gravity Hang at Crest -> Barrel Crash Surge LUT (400 steps)
  const MOM_LUT = (() => {
    const N = 400;
    const vel = u => {
      const startE = smooth(u / 0.11);
      const endE   = smooth((1.0 - u) / 0.16);
      const base   = 0.70;
      const swell  = 0.56 * Math.exp(-Math.pow((u - 0.205) / 0.105, 2));
      const hang   = -0.50 * Math.exp(-Math.pow((u - 0.450) / 0.095, 2));
      const crash  = 1.78 * Math.exp(-Math.pow((u - 0.690) / 0.115, 2));
      return Math.max(0.02, (base + swell + hang + crash) * startE * endE);
    };
    const vals = new Float64Array(N + 1);
    vals[0] = 0;
    for (let i = 1; i <= N; i++) vals[i] = vals[i - 1] + vel((i - 0.5) / N) / N;
    const tot = vals[N];
    for (let i = 0; i <= N; i++) vals[i] /= tot;
    return vals;
  })();

  function evalWaveMomentum(u) {
    const uc = clamp(u, 0, 1) * 400;
    const idx = Math.min(399, Math.floor(uc));
    return lerp(MOM_LUT[idx], MOM_LUT[idx + 1], uc - idx);
  }

  function getTrimWindow(g) {
    const gc = clamp(g, 0, 1);
    const sHead = L_S + gc * (L_TOT - L_S);
    const u = clamp(gc / 0.87, 0, 1);
    const om = 1 - u;
    const fu = 4 * u * om * om * om * 0.36 +
               6 * u * u * om * om * 0.60 +
               4 * u * u * u * om * 0.88 +
               u * u * u * u;
    return { sTail: S_U * fu, sHead };
  }

  // Beat 3: 4 Trim-Path Flowing Smoke Wisp Splines (above the 3 curved grill snags)
  const SMOKE_SPLINES = GRILL_X_2D.map((gx, i) => {
    const gy = GRILL_Y_2D[i] + 0.14;
    const sgn = i === 1 ? -1 : 1;
    const cA = [[gx + (i === 0 ? 0.06 : 0), gy], [gx - sgn * 0.08, gy + 0.14], [gx + sgn * 0.11, gy + 0.24], [gx - sgn * 0.03, gy + 0.42]];
    return buildSpline([cA], 48);
  }).concat([
    buildSpline([[[GRILL_X_2D[1] + 0.24, GRILL_Y_2D[1] + 0.15], [GRILL_X_2D[1] + 0.34, GRILL_Y_2D[1] + 0.27], [GRILL_X_2D[1] + 0.18, GRILL_Y_2D[1] + 0.38], [GRILL_X_2D[1] + 0.28, GRILL_Y_2D[1] + 0.52]]], 48)
  ]);

  // Beat 3 -> 4: Twin pressurized side-seam trim-path steam puffs on BBQ lid latch (4.48s -> 4.80s)
  const LATCH_PUFF_SPLINES = [
    buildSpline([[[-1.58, -0.44], [-1.72, -0.36], [-1.86, -0.26], [-1.96, -0.10]]], 40),
    buildSpline([[[ 1.30, -0.68], [ 1.46, -0.58], [ 1.62, -0.46], [ 1.74, -0.28]]], 40)
  ];

  // Pure-JS Outfit 800 SVG path parser + arc-length resampler + cyclic ring aligner
  const MORPH_OUT_N = 112;
  const MORPH_HOLE_N = 40;

  function parseSvgSubpaths(d, qSteps = 8, lSteps = 4) {
    const tokens = d.match(/[MLHVQZ]|-?\d+(?:\.\d+)?/g) || [];
    const subpaths = [];
    let cur = [], cx = 0, cy = 0, sx = 0, sy = 0, i = 0, cmd = '';
    while (i < tokens.length) {
      if (/^[MLHVQZ]$/.test(tokens[i])) {
        cmd = tokens[i++];
        if (cmd === 'Z') {
          if (cur.length && Math.hypot(cur[cur.length - 1][0] - sx, cur[cur.length - 1][1] - sy) > 1e-3) {
            for (let k = 1; k <= lSteps; k++) {
              const f = k / lSteps;
              cur.push([cx + (sx - cx) * f, cy + (sy - cy) * f]);
            }
          }
          if (cur.length) subpaths.push(cur);
          cur = [];
          cx = sx; cy = sy;
        }
        continue;
      }
      if (cmd === 'M') {
        cx = parseFloat(tokens[i++]); cy = parseFloat(tokens[i++]);
        sx = cx; sy = cy; cur = [[cx, cy]]; cmd = 'L';
      } else if (cmd === 'L') {
        const nx = parseFloat(tokens[i++]), ny = parseFloat(tokens[i++]);
        for (let k = 1; k <= lSteps; k++) {
          const f = k / lSteps;
          cur.push([cx + (nx - cx) * f, cy + (ny - cy) * f]);
        }
        cx = nx; cy = ny;
      } else if (cmd === 'H') {
        const nx = parseFloat(tokens[i++]);
        for (let k = 1; k <= lSteps; k++) cur.push([cx + (nx - cx) * (k / lSteps), cy]);
        cx = nx;
      } else if (cmd === 'V') {
        const ny = parseFloat(tokens[i++]);
        for (let k = 1; k <= lSteps; k++) cur.push([cx, cy + (ny - cy) * (k / lSteps)]);
        cy = ny;
      } else if (cmd === 'Q') {
        const qx = parseFloat(tokens[i++]), qy = parseFloat(tokens[i++]);
        const nx = parseFloat(tokens[i++]), ny = parseFloat(tokens[i++]);
        for (let k = 1; k <= qSteps; k++) {
          const t = k / qSteps, om = 1 - t;
          cur.push([om * om * cx + 2 * om * t * qx + t * t * nx, om * om * cy + 2 * om * t * qy + t * t * ny]);
        }
        cx = nx; cy = ny;
      }
    }
    return subpaths;
  }

  function resampleClosed(pts, N) {
    const src = pts.slice();
    if (Math.hypot(src[src.length - 1][0] - src[0][0], src[src.length - 1][1] - src[0][1]) > 1e-3) {
      src.push(src[0]);
    }
    const cum = new Float64Array(src.length);
    for (let i = 1; i < src.length; i++) {
      cum[i] = cum[i - 1] + Math.hypot(src[i][0] - src[i - 1][0], src[i][1] - src[i - 1][1]);
    }
    const tot = cum[src.length - 1];
    const out = [];
    let j = 0;
    for (let k = 0; k < N; k++) {
      const target = (tot * k) / N;
      while (j < cum.length - 2 && cum[j + 1] < target) j++;
      const f = (target - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j]);
      out.push([lerp(src[j][0], src[j + 1][0], f), lerp(src[j][1], src[j + 1][1], f)]);
    }
    return out;
  }

  function signedArea(pts) {
    let a = 0;
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % pts.length];
      a += p0[0] * p1[1] - p1[0] * p0[1];
    }
    return 0.5 * a;
  }

  function ensureCCW(pts) {
    return signedArea(pts) < 0 ? pts.slice().reverse() : pts;
  }

  function sampleAsymRoundedRect(x0, x1, y0, y1, rL, rR, N) {
    const maxR = Math.min((x1 - x0) * 0.48, (y1 - y0) * 0.48);
    const rl = Math.max(0, Math.min(rL, maxR));
    const rr = Math.max(0, Math.min(rR, maxR));
    const pts = [];
    const pushArc = (cx, cy, r, a0, a1) => {
      if (r <= 1e-4) { pts.push([cx, cy]); return; }
      for (let k = 0; k <= 12; k++) {
        const a = lerp(a0, a1, k / 12);
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
      }
    };
    pushArc(x1 - rr, y0 + rr, rr, -Math.PI * 0.5, 0);
    pushArc(x1 - rr, y1 - rr, rr, 0, Math.PI * 0.5);
    pushArc(x0 + rl, y1 - rl, rl, Math.PI * 0.5, Math.PI);
    pushArc(x0 + rl, y0 + rl, rl, Math.PI, Math.PI * 1.5);
    return ensureCCW(resampleClosed(pts, N));
  }

  function alignRings(src, dst) {
    const N = src.length;
    let bestShift = 0, bestDist = 1e18;
    for (let s = 0; s < N; s++) {
      let d = 0;
      for (let i = 0; i < N; i++) {
        const p = src[(i + s) % N], q = dst[i];
        d += (p[0] - q[0]) * (p[0] - q[0]) + (p[1] - q[1]) * (p[1] - q[1]);
      }
      if (d < bestDist) { bestDist = d; bestShift = s; }
    }
    const out = new Array(N);
    for (let i = 0; i < N; i++) out[i] = src[(i + bestShift) % N];
    return out;
  }

  const BAR_CUTS = [-2.23, -1.4808, -0.6464, 0.2568, 1.1360, 1.88];
  const BAR_CX = (-2.23 + 1.88) * 0.5;   // -0.175
  const BAR_HW = (1.88 - (-2.23)) * 0.5; //  2.055
  const BAR_Y0 = 0.06, BAR_Y1 = 0.24, BAR_R = 0.09;   // Mode A thin rolled bar (h = 0.18, cy = 0.15)
  const BLK_Y0 = -0.12, BLK_Y1 = 0.44, BLK_R = 0.26;  // Mode B plump block    (h = 0.56, cy = 0.16)

  const MORPH_GLYPHS = WORD_LAYOUT.letters.map((it, idx) => {
    const sps = parseSvgSubpaths(GLYPHS[it.ch].d);
    const outerWorld = ensureCCW(resampleClosed(sps[0], MORPH_OUT_N).map(p => [
      it.x + p[0] * FONT_SCALE,
      WORD_BASE_Y + p[1] * FONT_SCALE
    ]));

    const cx0 = idx === 0 ? BAR_CUTS[0] : BAR_CUTS[idx] - 0.008;
    const cx1 = idx === 4 ? BAR_CUTS[5] : BAR_CUTS[idx + 1] + 0.008;
    const barCellRing = alignRings(
      sampleAsymRoundedRect(cx0, cx1, BAR_Y0, BAR_Y1, idx === 0 ? BAR_R : 0, idx === 4 ? BAR_R : 0, MORPH_OUT_N),
      outerWorld
    );
    const blockCellRing = alignRings(
      sampleAsymRoundedRect(cx0, cx1, BLK_Y0, BLK_Y1, idx === 0 ? BLK_R : 0, idx === 4 ? BLK_R : 0, MORPH_OUT_N),
      outerWorld
    );

    let holeRing = null, holeCenter = null;
    if (sps.length > 1) {
      holeRing = resampleClosed(sps[1], MORPH_HOLE_N).map(p => [
        it.x + p[0] * FONT_SCALE,
        WORD_BASE_Y + p[1] * FONT_SCALE
      ]);
      const hcX = holeRing.reduce((acc, p) => acc + p[0], 0) / MORPH_HOLE_N;
      const hcY = holeRing.reduce((acc, p) => acc + p[1], 0) / MORPH_HOLE_N;
      holeCenter = [hcX, hcY];
    }

    return { ch: it.ch, wx: it.wx, x: it.x, adv: it.adv, barCellRing, blockCellRing, outerRing: outerWorld, holeRing, holeCenter };
  });

  const BADGE_S_RING = (() => {
    const N = 48;
    const pts = Array.from({ length: N + 1 }, () => [0, 0]);
    sampleSlice(MASTER_SPLINE, 0, L_S, pts, N);
    const left = [], right = [], tans = [];
    for (let k = 0; k <= N; k++) {
      const p = Math.max(0, k - 1), nx = Math.min(N, k + 1);
      const tx = pts[nx][0] - pts[p][0], ty = pts[nx][1] - pts[p][1];
      const inv = 1 / Math.max(1e-6, Math.hypot(tx, ty));
      const ux = tx * inv, uy = ty * inv;
      tans.push([ux, uy]);
      left.push([pts[k][0] - uy * REST_R, pts[k][1] + ux * REST_R]);
      right.push([pts[k][0] + uy * REST_R, pts[k][1] - ux * REST_R]);
    }
    const outline = [...left];
    const tEnd = tans[N], ePt = pts[N];
    for (let c = 1; c < 8; c++) {
      const a = Math.PI * 0.5 - (c / 8) * Math.PI;
      outline.push([ePt[0] + (Math.cos(a) * tEnd[0] - Math.sin(a) * tEnd[1]) * REST_R,
                    ePt[1] + (Math.cos(a) * tEnd[1] + Math.sin(a) * tEnd[0]) * REST_R]);
    }
    for (let k = N; k >= 0; k--) outline.push(right[k]);
    const tSt = tans[0], sPt = pts[0];
    for (let c = 1; c < 8; c++) {
      const a = -Math.PI * 0.5 - (c / 8) * Math.PI;
      outline.push([sPt[0] + (Math.cos(a) * tSt[0] - Math.sin(a) * tSt[1]) * REST_R,
                    sPt[1] + (Math.cos(a) * tSt[1] + Math.sin(a) * tSt[0]) * REST_R]);
    }
    return ensureCCW(resampleClosed(outline, MORPH_OUT_N));
  })();
  const OUTFIT_S_TO_BADGE = alignRings(MORPH_GLYPHS[0].outerRing, BADGE_S_RING);

  const fullPts   = Array.from({ length: RIBBON_SEGS + 1 }, () => [0, 0]);
  const fullRads  = new Float32Array(RIBBON_SEGS + 1).fill(1.0);
  const upperPts  = Array.from({ length: HALF_SEGS + 1 }, () => [0, 0]);
  const lowerPts  = Array.from({ length: HALF_SEGS + 1 }, () => [0, 0]);
  const upperRads = new Float32Array(HALF_SEGS + 1).fill(1.0);
  const lowerRads = new Float32Array(HALF_SEGS + 1).fill(1.0);

  const puffPts   = Array.from({ length: 15 }, () => [0, 0]);
  const puffRads  = new Float32Array(15);
  const smokePts  = Array.from({ length: 19 }, () => [0, 0]);
  const smokeRads = new Float32Array(19);

  function sampleDualSpines(waveG, detachU, coilAmt) {
    const { sTail, sHead } = getTrimWindow(waveG);
    const d = clamp(detachU, 0, 1);

    if (d <= 0.0005) {
      sampleSlice(MASTER_SPLINE, sTail, sHead, fullPts, RIBBON_SEGS);
      fullRads.fill(1.0);
      if (coilAmt > 0.001) {
        const sc = 1 - coilAmt * 0.035;
        const ang = coilAmt * 0.045;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        for (let k = 0; k <= RIBBON_SEGS; k++) {
          const x = fullPts[k][0] * sc, y = fullPts[k][1] * sc;
          fullPts[k][0] = x * ca - y * sa;
          fullPts[k][1] = x * sa + y * ca;
        }
      }
      return;
    }

    const uEase = smooth(d);
    const bendRemain = (1 - uEase) * (Math.PI * 0.5);
    const bendLen = lerp(U_TURN_R * Math.PI * 0.5, U_TURN_R, uEase);
    const stepLen = bendLen / 6;

    for (let k = 0; k <= STRAIGHT_SEGS; k++) {
      const pt = sampleAtS(MASTER_SPLINE, lerp(sTail, S_T1_END, k / STRAIGHT_SEGS));
      upperPts[k][0] = pt[0];
      upperPts[k][1] = pt[1];
    }
    for (let j = 0; j < 6; j++) {
      const th = -((j + 0.5) / 6) * bendRemain;
      const idx = STRAIGHT_SEGS + 1 + j;
      upperPts[idx][0] = upperPts[idx - 1][0] + Math.cos(th) * stepLen;
      upperPts[idx][1] = upperPts[idx - 1][1] + Math.sin(th) * stepLen;
    }

    for (let k = 0; k <= STRAIGHT_SEGS; k++) {
      const pt = sampleAtS(MASTER_SPLINE, lerp(S_T2_START, Math.max(S_T2_START, sHead), k / STRAIGHT_SEGS));
      lowerPts[6 + k][0] = pt[0];
      lowerPts[6 + k][1] = pt[1];
    }
    for (let j = 0; j < 6; j++) {
      const th = ((j + 0.5) / 6) * bendRemain;
      const idx = 5 - j;
      lowerPts[idx][0] = lowerPts[idx + 1][0] + Math.cos(th) * stepLen;
      lowerPts[idx][1] = lowerPts[idx + 1][1] + Math.sin(th) * stepLen;
    }

    const dPinch = Math.sin(clamp(d * 1.6, 0, 1) * Math.PI) * 0.16;
    for (let k = 0; k <= HALF_SEGS; k++) {
      const tipWtU = Math.pow(clamp((k - (HALF_SEGS - 7)) / 7, 0, 1), 1.4);
      const tipWtL = Math.pow(clamp((7 - k) / 7, 0, 1), 1.4);
      upperRads[k] = 1 - dPinch * tipWtU;
      lowerRads[k] = 1 - dPinch * tipWtL;
    }
  }

  /* ==========================================================================
   * 3. FULL 6.60s STORYBOARD EVALUATOR (A · ROLL MORPH | B · BLOCK BLOOM)
   * ========================================================================== */
  const END_START = 5.80;
  const barColors = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const knotColors = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];

  function evalFullStory(t, transMode, endMode = 'sweep') {
    const w = ((t % DURATION) + DURATION) % DURATION;
    const isRoll = transMode !== 'morph';
    const endingActive = w >= END_START;

    // --- BEAT 1 (0.00 -> 2.00s, +20% Faster): Midpoint-Meeting Wave + Swell/Hang/Crash + Sun ---
    const coilAmt = w < 0.85 ? Math.sin(clamp(invLerp(0.08, 0.18, w), 0, 1) * Math.PI) : 0;
    const beat1U = w < 3.5 ? invLerp(0.18, 1.85, w) : 0;
    const beat1G = w < 3.5 ? evalWaveMomentum(beat1U) : 0;
    const detachU = w < 3.5 ? invLerp(0.87, 1.00, beat1G) : 0;
    const detachCapScale = smooth(invLerp(0.06, 0.45, detachU));
    const pinchNeckAmt = Math.sin(clamp(invLerp(0.0, 0.82, detachU), 0, 1) * Math.PI);

    const enterUI = easeOutQuart(invLerp(0.13, 0.60, w));
    const grillFlowU = easeInOutQuart(invLerp(3.00, 3.42, w));
    const trackGreyU = w < 3.5 ? Math.pow(smooth(invLerp(1.82, 1.98, w)), 0.78) : 0;
    const trackExitFade = 1 - smooth(invLerp(2.98, 3.12, w));

    const sun = sampleSun(w < 3.5 ? beat1G : 0);

    const sRibbonVisible = !endingActive && w < 3.14 && trackExitFade > 0.01;
    const sRibbonAlpha = trackExitFade;

    // --- BEAT 2 (1.98 -> 3.04s): Trim-Path Pill Launch, Friction Snag & Solve Sweep ---
    const pillLaunchStarts = [1.98, 2.02, 2.06];
    const slideTargets1 = [-0.46, 0.42, -0.34];
    const slideTargets2 = [ 0.28, -0.30, 0.24];
    const snapStarts = [2.54, 2.58, 2.62];

    function evalSlideX(ts, idx) {
      const s1 = easeInOutQuart(invLerp(2.18, 2.40, ts));
      const s2 = easeInOutQuart(invLerp(2.40, 2.60, ts));
      const sn = easeOutBack(invLerp(snapStarts[idx], snapStarts[idx] + 0.18, ts), 1.40);
      const jEnv = Math.sin(clamp(invLerp(2.14, 2.34, ts), 0, 1) * Math.PI);
      const jit = idx === 0 ? Math.sin(ts * 58) * 0.036 * jEnv * (1 - s1) : 0;
      const p1 = lerp(slideTargets1[idx], slideTargets2[idx], s2);
      const p0 = lerp(idx === 0 ? -0.44 : (idx === 1 ? 0.40 : -0.32), p1, s1);
      return lerp(p0, 0, sn) + jit;
    }

    const toOchre0 = seg(w, 2.36, 2.54);
    const greenWaves = [seg(w, 2.54, 2.72), seg(w, 2.58, 2.76), seg(w, 2.62, 2.80)];

    // Trim-path Checkmark Badge (2.70 -> 3.04s)
    const badgeScale = easeOutBack(invLerp(2.70, 2.82, w), 1.35) * (1 - smooth(invLerp(2.98, 3.08, w)));
    const tickTrimEnd = smooth(invLerp(2.74, 2.88, w));
    const tickTrimStart = smooth(invLerp(2.94, 3.04, w));
    const checkRingPulse = Math.sin(clamp(invLerp(2.72, 3.00, w), 0, 1) * Math.PI);

    // --- BEAT 3 (3.00 -> 4.10s): BBQ Deck, Curved Knotted Snags & Plump Glass Hood Close ---
    const cookMix = smooth(invLerp(3.04, 3.44, w));
    const grillDetailU = smooth(invLerp(3.12, 3.42, w));
    const sizzleAmt = smooth(invLerp(3.34, 3.50, w)) * (1 - smooth(invLerp(3.78, 3.94, w)));
    const smokeAmt = smooth(invLerp(3.30, 3.48, w)) * (1 - smooth(invLerp(3.92, 4.06, w)));
    const grillShow = w < BBQ_3D_START ? clamp(grillDetailU, 0, 1) : 0;

    // --- BEAT 4 (3.56 -> 5.80s): 3D-in-2D Glass-Windowed BBQ -> Rounded Forward Roll -> snags. ---
    const bbqCutT = isRoll ? 4.52 : 4.54;
    const bbq3DActive = w >= BBQ_3D_START && w < bbqCutT;
    const cardActive = w < BBQ_3D_START ? 1.0 : 0.0;

    const lidUnfurl = easeOutCubic(invLerp(3.56, 3.74, w));
    const closeU = invLerp(3.66, 4.10, w);
    const closeF = Math.pow(closeU, 1.55);
    const openAng = w < 4.10 ? (86 * Math.PI / 180) * (1 - closeF) : 0;

    const ru = invLerp(4.10, bbqCutT, w);
    const rollU = w >= 4.10 ? (0.92 * ru + 0.36 * ru * ru - 0.28 * ru * ru * ru) : 0;
    const rollAng = Math.PI * rollU;
    const eRoll = smooth(ru);
    const eRollWidth = smooth(invLerp(4.24, bbqCutT, w));
    const bbqYaw = lerp(BBQ_YAW0, 0, eRoll);
    const bbqPitch = lerp(BBQ_PITCH0, 0, eRoll);
    const bbqCx = lerp(0, BAR_CX, eRollWidth);
    const bbqCyEnd = isRoll ? -0.15 : -0.16;
    const bbqCy = lerp(BBQ_CY0, bbqCyEnd, eRoll) + Math.sin(eRoll * Math.PI) * (isRoll ? 0.22 : 0.14);
    const bbqHw = lerp(BBQ_HW, BAR_HW, eRollWidth);

    const taper = isRoll ? smooth(invLerp(4.36, 4.52, w)) : smooth(invLerp(4.38, 4.54, w));
    const rDom = isRoll ? lerp(BBQ_R, 0.11, taper) : lerp(BBQ_R, 0.28, taper);
    const baseH = isRoll
      ? lerp(BBQ_BASE_H, 0.07, smooth(invLerp(4.30, 4.52, w)))
      : lerp(BBQ_BASE_H, 0.28, smooth(invLerp(4.38, 4.54, w)));
    const clipU = isRoll ? smooth(invLerp(4.36, 4.52, w)) : smooth(invLerp(4.38, 4.54, w));
    const blockBlend = isRoll ? smooth(invLerp(4.44, 4.52, w)) : smooth(invLerp(4.46, 4.54, w));

    const latchPuffAmt = smooth(invLerp(4.08, 4.15, w)) * (1 - smooth(invLerp(4.28, 4.40, w)));
    const latchPuffU = invLerp(4.08, 4.40, w);

    const cardToGrill = w < BBQ_3D_START ? grillFlowU : 0;
    const cardSwoopY = w < BBQ_3D_START ? Math.sin(cardToGrill * Math.PI) * 0.06 : 0;
    const cardScaleX = w < BBQ_3D_START ? lerp(1.0, 2.04, clamp(enterUI, 0, 1)) : 1.0;

    // Continuous Roll -> Outfit 800 `snags.` (4.52 -> 5.80s; Ending handled cleanly by drawEndingReturn)
    const rollStagger  = [0.00, 0.028, 0.056, 0.084, 0.112];
    const morphOffsets = [0.06, 0.03, 0.00, 0.03, 0.06];

    const glyphDrawActive = w >= bbqCutT && !endingActive;
    const letterMorphs = MORPH_GLYPHS.map((_, idx) => {
      if (w < bbqCutT) return 0;
      if (w < END_START) {
        return isRoll
          ? clamp((w - (4.52 + rollStagger[idx])) / 0.38, 0, 1)
          : clamp((w - (4.54 + morphOffsets[idx])) / 0.40, 0, 1);
      }
      return 1;
    });

    // Zero-Collision Solar Ochre Period Dot Hop & Bounce (spawns ONLY after roll at open lane WORD_LAYOUT.dotX)
    const dotAppearT  = bbqCutT + 0.08;
    const dropLandT   = bbqCutT + 0.44;
    const dotDropActU = easeInOutQuart(invLerp(dotAppearT, dropLandT, w));
    const dropImpact  = invLerp(dropLandT, dropLandT + 0.26, w);
    const dotBounce   = Math.abs(Math.sin(dropImpact * Math.PI * 1.3)) * Math.exp(-dropImpact * 3.8) * 0.095;
    const fallStretch = Math.sin(clamp(invLerp(dotAppearT, dropLandT, w), 0, 1) * Math.PI) * 0.18;
    const landWobble  = (dropImpact > 0 && dropImpact < 1) ? Math.sin(dropImpact * Math.PI * 2.5) * Math.exp(-dropImpact * 3.8) * 0.18 : 0;
    const dotSquashY  = clamp(1.0 + fallStretch - landWobble, 0.80, 1.24);
    const dotSquashX  = clamp(1.0 - fallStretch * 0.72 + landWobble * 0.85, 0.80, 1.24);
    const holdPulse   = 1 + Math.sin(clamp(invLerp(5.12, END_START, w), 0, 1) * Math.PI * 2) * 0.032;

    // Pills / Snags / Period bar states
    const pillArcHeights = [0.22, 0.26, 0.20];
    const pillArc = Math.sin(grillFlowU * Math.PI);
    const landSettle = Math.sin(clamp(invLerp(3.34, 3.52, w), 0, 1) * Math.PI) * 0.045;

    const bars = [0, 1, 2].map(i => {
      const col = barColors[i];
      const knotC = knotColors[i];
      mixCol(col, PILL_INIT[i], PILL_INIT[i], 0);
      mixCol(knotC, COL_KNOT, COL_KNOT, 0);

      if (w < 3.42) {
        if (i === 0) {
          mixCol(col, COL_CORAL, COL_OCHRE, toOchre0);
          mixCol(col, col, COL_GREEN, greenWaves[0]);
        } else {
          mixCol(col, PILL_INIT[i], COL_GREEN, greenWaves[i]);
        }
      } else {
        mixCol(col, COL_SNAG, COL_SNAG, 0);
      }

      const launchU = easeOutCubic(invLerp(pillLaunchStarts[i], pillLaunchStarts[i] + 0.18, w));
      const targetStartX = i === 0 ? -0.44 : (i === 1 ? 0.40 : -0.32);
      const grooveStartLeft = -0.88 + UI_PILL_LEN * 0.5 + 0.02;
      let x = lerp(grooveStartLeft, targetStartX, launchU);
      let y = UI_TRACK_Y[i];
      let rotZ = 0;
      let len = lerp(0.02, UI_PILL_LEN, easeOutCubic(clamp(launchU * 1.15, 0, 1)));
      let visible = i < 2
        ? (w >= pillLaunchStarts[i] && w < BBQ_3D_START)
        : ((w >= pillLaunchStarts[2] && w < BBQ_3D_START) || (w >= dotAppearT && !endingActive));
      let scaleY = lerp(0.55, 1.0, smooth(clamp(launchU * 1.3, 0, 1)));
      let sausageShape = cookMix;
      let texMix = cookMix;

      if (w >= 2.14 && w < 3.00) {
        x = evalSlideX(w, i);
        const xPrev = evalSlideX(w - 0.016, i);
        const vx = clamp((x - xPrev) / 0.016, -6, 6);
        const env = smooth(invLerp(2.14, 2.22, w)) * (1 - smooth(invLerp(2.64, 2.82, w)));
        len += Math.abs(vx) * 0.026 * env;
        scaleY *= 1 - Math.abs(vx) * 0.020 * env;
      }

      const sizzleTremor = sizzleAmt * Math.sin(w * 48 + i * 2.1) * 0.004;
      if (w >= 3.00 && w < BBQ_3D_START) {
        x = lerp(0, GRILL_X_2D[i], grillFlowU);
        y = lerp(UI_TRACK_Y[i], GRILL_Y_2D[i], grillFlowU) + pillArc * pillArcHeights[i] + sizzleTremor;
        rotZ = 0;
        len = UI_PILL_LEN;
        scaleY = 1.0;
      }

      if (i === 2 && w >= dotAppearT && !endingActive) {
        visible = true;
        sausageShape = 0; texMix = 0;
        mixCol(col, COL_OCHRE, COL_OCHRE, 0);
        const uPos = smooth(invLerp(dotAppearT, dropLandT, w));
        x = WORD_LAYOUT.dotX;
        const apexY = 0.18 + Math.sin(uPos * Math.PI) * 0.28;
        y = lerp(apexY, WORD_LAYOUT.dotY, dotDropActU) + dotBounce;
        rotZ = 0; len = 0;
      }

      return { x, y, rotZ, len, scaleY, visible, col, knotC, sausageShape, texMix, hopY: pillArc * pillArcHeights[i], sizzleTremor };
    });

    const showPureDot = w >= dotAppearT && !endingActive;
    const pureDotR = lerp(0.015, WORD_LAYOUT.dotR, easeOutBack(invLerp(dotAppearT, dotAppearT + 0.22, w), 1.25));

    // Phase caption & beat indicator
    let caption = '0.00s — Wrapped 04 Kinetic Axis';
    let beatIdx = 0;
    if (w < 0.18) { caption = `${w.toFixed(2)}s — Wrapped 04 Kinetic Axis (s.)`; beatIdx = 0; }
    else if (w < 0.80) { caption = `${w.toFixed(2)}s — Swell Builds Into Crest`; beatIdx = 0; }
    else if (w < 1.06) { caption = `${w.toFixed(2)}s — Crest Hangs Cleanly Under Sun`; beatIdx = 0; }
    else if (w < 1.52) { caption = `${w.toFixed(2)}s — Barrel Crash & Sun East→West`; beatIdx = 0; }
    else if (w < 1.98) { caption = `${w.toFixed(2)}s — Counter-Flow Tracks & Split Lock`; beatIdx = 0; }
    else if (w < 3.00) { caption = `${w.toFixed(2)}s — Trim-Path Solve: Snags Resolved → Green`; beatIdx = 1; }
    else if (w < 4.10) { caption = `${w.toFixed(2)}s — Glass-Windowed Semi-Circular Hood Closes`; beatIdx = 2; }
    else if (w < bbqCutT) { caption = `${w.toFixed(2)}s — Entire BBQ & Snags Roll Forward`; beatIdx = 3; }
    else if (w < 5.02) { caption = `${w.toFixed(2)}s — ${isRoll ? 'Rolled Bar Morphs Wave-Style Into snags.' : 'BBQ Block Blooms Center-Out Into snags.'}`; beatIdx = 3; }
    else if (w < END_START) { caption = `${w.toFixed(2)}s — snags. — Outfit 800 Brand Hold`; beatIdx = 3; }
    else if (endMode === 'flip') { caption = `${w.toFixed(2)}s — Monogram Distill → 180° Card Flip s.`; beatIdx = 3; }
    else if (endMode === 'drop') { caption = `${w.toFixed(2)}s — Editorial Curtain → Trim-Path s.`; beatIdx = 3; }
    else { caption = `${w.toFixed(2)}s — Ochre Dot Sweep → Inverted s. Badge`; beatIdx = 3; }

    return {
      t: w, isRoll, endMode, endingActive, beatIdx, caption,
      coilAmt, beat1G, detachU, detachCapScale, pinchNeckAmt,
      sRibbonVisible, sRibbonAlpha, trackGreyU, trackExitFade,
      sun, sunAlpha: w < 3.5 ? trackExitFade : 0,
      badgeScale, tickTrimStart, tickTrimEnd, checkRingPulse,
      grillFlowU, cookMix, grillDetailU, sizzleAmt, smokeAmt, grillShow, landSettle,
      bbq3DActive, lidUnfurl, openAng, rollAng, bbqYaw, bbqPitch, bbqCx, bbqCy, bbqHw, rDom, baseH, taper, clipU, blockBlend,
      latchPuffAmt, latchPuffU,
      cardActive, cardToGrill, cardSwoopY, cardScaleX, bbqCutT,
      glyphDrawActive, letterMorphs,
      showPureDot, pureDotR, dotSquashX, dotSquashY, holdPulse,
      bars
    };
  }

  /* ==========================================================================
   * 4. PURE 2D VECTOR DRAWING PRIMITIVES
   * ========================================================================== */
  function drawVariableRibbon2D(ctx, pts, baseR, rads, capStartSc, capEndSc, toPxX, toPxY, scale) {
    const n = pts.length - 1;
    if (n < 1) return;
    const leftX = new Float32Array(n + 1);
    const leftY = new Float32Array(n + 1);
    const rightX = new Float32Array(n + 1);
    const rightY = new Float32Array(n + 1);
    const tans = new Array(n + 1);

    for (let k = 0; k <= n; k++) {
      const p = Math.max(0, k - 1), nx = Math.min(n, k + 1);
      const tx = pts[nx][0] - pts[p][0];
      const ty = pts[nx][1] - pts[p][1];
      const inv = 1 / Math.max(1e-6, Math.hypot(tx, ty));
      const ux = tx * inv, uy = ty * inv;
      tans[k] = [ux, uy];
      const r = Math.max(0.002, baseR * (rads ? rads[k] : 1));
      const nxW = -uy, nyW = ux;
      leftX[k]  = toPxX(pts[k][0] + nxW * r);
      leftY[k]  = toPxY(pts[k][1] + nyW * r);
      rightX[k] = toPxX(pts[k][0] - nxW * r);
      rightY[k] = toPxY(pts[k][1] - nyW * r);
    }

    ctx.beginPath();
    ctx.moveTo(leftX[0], leftY[0]);
    for (let k = 1; k <= n; k++) ctx.lineTo(leftX[k], leftY[k]);

    const rEndPx = Math.max(0.5, baseR * (rads ? rads[n] : 1) * scale);
    const tEnd = tans[n];
    const ex = toPxX(pts[n][0]), ey = toPxY(pts[n][1]);
    for (let c = 1; c < 10; c++) {
      const a = Math.PI * 0.5 - (c / 10) * Math.PI;
      ctx.lineTo(
        ex + (Math.cos(a) * tEnd[0] * capEndSc - Math.sin(a) * tEnd[1]) * rEndPx,
        ey - (Math.cos(a) * tEnd[1] * capEndSc + Math.sin(a) * tEnd[0]) * rEndPx
      );
    }

    for (let k = n; k >= 0; k--) ctx.lineTo(rightX[k], rightY[k]);

    const rStartPx = Math.max(0.5, baseR * (rads ? rads[0] : 1) * scale);
    const tStart = tans[0];
    const sx = toPxX(pts[0][0]), sy = toPxY(pts[0][1]);
    for (let c = 1; c < 10; c++) {
      const a = -Math.PI * 0.5 - (c / 10) * Math.PI;
      ctx.lineTo(
        sx + (Math.cos(a) * tStart[0] * capStartSc - Math.sin(a) * tStart[1]) * rStartPx,
        sy - (Math.cos(a) * tStart[1] * capStartSc + Math.sin(a) * tStart[0]) * rStartPx
      );
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawRoundedQuad(ctx, p0, p1, p2, p3, cornerR, toPxX, toPxY) {
    const corners = [p0, p1, p2, p3];
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const prev = corners[(i + 3) % 4];
      const curr = corners[i];
      const next = corners[(i + 1) % 4];
      let u1x = prev[0] - curr[0], u1y = prev[1] - curr[1];
      const l1 = Math.max(1e-5, Math.hypot(u1x, u1y));
      u1x /= l1; u1y /= l1;
      let u2x = next[0] - curr[0], u2y = next[1] - curr[1];
      const l2 = Math.max(1e-5, Math.hypot(u2x, u2y));
      u2x /= l2; u2y /= l2;
      const cr = Math.min(cornerR, l1 * 0.45, l2 * 0.45);
      const ax = curr[0] + cr * u1x, ay = curr[1] + cr * u1y;
      const bx = curr[0] + cr * u2x, by = curr[1] + cr * u2y;
      if (i === 0) ctx.moveTo(toPxX(ax), toPxY(ay));
      else ctx.lineTo(toPxX(ax), toPxY(ay));
      ctx.quadraticCurveTo(toPxX(curr[0]), toPxY(curr[1]), toPxX(bx), toPxY(by));
    }
    ctx.closePath();
  }

  function drawQuad(ctx, q0, q1, q2, q3, toPxX, toPxY) {
    ctx.beginPath();
    ctx.moveTo(toPxX(q0[0]), toPxY(q0[1]));
    ctx.lineTo(toPxX(q1[0]), toPxY(q1[1]));
    ctx.lineTo(toPxX(q2[0]), toPxY(q2[1]));
    ctx.lineTo(toPxX(q3[0]), toPxY(q3[1]));
    ctx.closePath();
    ctx.fill();
  }

  function drawRoundedCapsule(ctx, cx, cy, len, r, toPxX, toPxY, scale) {
    const sl = Math.max(0, len);
    const rx = (sl * 0.5 + r) * scale;
    const ry = r * scale;
    const x = toPxX(cx) - rx, y = toPxY(cy) - ry;
    const w = rx * 2, h = ry * 2;
    const cr = Math.min(ry, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + cr, y);
    ctx.lineTo(x + w - cr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + cr);
    ctx.lineTo(x + w, y + h - cr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - cr, y + h);
    ctx.lineTo(x + cr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - cr);
    ctx.lineTo(x, y + cr);
    ctx.quadraticCurveTo(x, y, x + cr, y);
    ctx.closePath();
    ctx.fill();
  }

  const snagPtsTmp = Array.from({ length: SNAG_SEGS + 1 }, () => [0, 0]);
  const snagShadowTmp = Array.from({ length: SNAG_SEGS + 1 }, () => [0, 0]);
  const snagRadsTmp = new Float32Array(SNAG_SEGS + 1);
  const snagColTmp = [0, 0, 0];

  function drawProjectedSnag2D(ctx, pts, shadowPts, shadowAlpha, baseR, sausageShape, texMix, col, knotC, toPxX, toPxY, scale) {
    const N = pts.length - 1;
    if (N < 1) return;

    for (let k = 0; k <= N; k++) {
      const u = lerp(-1, 1, k / N);
      snagRadsTmp[k] = 1 + sausageShape * 0.16 * (1 - u * u * 0.85);
    }

    // 1. Grounding shadow directly on the grill grates
    if (shadowPts && shadowAlpha > 0.01 && sausageShape > 0.25) {
      const shA = shadowAlpha * smooth(invLerp(0.25, 0.75, sausageShape));
      if (shA > 0.01) {
        ctx.save();
        ctx.globalAlpha *= shA * 0.42;
        ctx.fillStyle = '#0A0E12';
        drawVariableRibbon2D(ctx, shadowPts, baseR * 0.94, snagRadsTmp, 1.0, 1.0, toPxX, toPxY, scale);
        ctx.restore();
      }
    }

    // 2. Twisted casing knots aligned along the flat projected spine end-tangents
    const knotSc = easeOutBack(clamp((sausageShape - 0.22) / 0.78, 0, 1), 1.3);
    if (knotSc > 0.02) {
      const drawEndKnot = (pEnd, pIn, rEnd) => {
        const tx = pEnd[0] - pIn[0], ty = pEnd[1] - pIn[1];
        const tLen = Math.max(1e-5, Math.hypot(tx, ty));
        const ux = tx / tLen, uy = ty / tLen;
        const kx = pEnd[0] + ux * (rEnd * 0.85);
        const ky = pEnd[1] + uy * (rEnd * 0.85);
        ctx.save();
        ctx.translate(toPxX(kx), toPxY(ky));
        ctx.rotate(Math.atan2(-uy, ux));
        ctx.scale(knotSc * scale, knotSc * scale);
        ctx.beginPath();
        ctx.moveTo(0, -0.018);
        ctx.lineTo(0.058, -0.042);
        ctx.quadraticCurveTo(0.072, 0, 0.058, 0.042);
        ctx.lineTo(0, 0.018);
        ctx.closePath();
        ctx.fillStyle = rgbCss(knotC);
        ctx.fill();
        ctx.restore();
      };
      drawEndKnot(pts[0], pts[1], baseR * snagRadsTmp[0]);
      drawEndKnot(pts[N], pts[N - 1], baseR * snagRadsTmp[N]);
    }

    // 3. Plump casing body
    mixCol(snagColTmp, col, COL_SNAG, texMix);
    ctx.fillStyle = rgbCss(snagColTmp);
    drawVariableRibbon2D(ctx, pts, baseR, snagRadsTmp, 1.0, 1.0, toPxX, toPxY, scale);

    // 4. 4 crisp dark-caramelized grill sear wedges perpendicular to spine tangent
    if (texMix > 0.25 && sausageShape > 0.15) {
      const wmSc = clamp((texMix - 0.2) * 1.25, 0, 1);
      ctx.fillStyle = '#6E1E06';
      [-0.46, -0.15, 0.15, 0.46].forEach(u => {
        const fIdx = clamp((u + 1) * 0.5, 0, 1) * N;
        const i0 = Math.min(N - 1, Math.floor(fIdx));
        const f = fIdx - i0;
        const px = lerp(pts[i0][0], pts[i0 + 1][0], f);
        const py = lerp(pts[i0][1], pts[i0 + 1][1], f);
        const pPrev = pts[Math.max(0, i0 - 1)];
        const pNext = pts[Math.min(N, i0 + 2)];
        const tx = pNext[0] - pPrev[0], ty = pNext[1] - pPrev[1];
        const inv = 1 / Math.max(1e-5, Math.hypot(tx, ty));
        const ux = tx * inv, uy = ty * inv;
        let nx = -uy, ny = ux;
        if (ny < 0) { nx = -nx; ny = -ny; }
        const rHere = baseR * (1 + sausageShape * 0.16 * (1 - u * u * 0.85));
        const topX = px + nx * rHere * 0.92, topY = py + ny * rHere * 0.92;
        const botX = px - nx * rHere * 0.18, botY = py - ny * rHere * 0.18;
        const halfW = 0.022 * wmSc;
        ctx.beginPath();
        ctx.moveTo(toPxX(topX - ux * halfW), toPxY(topY - uy * halfW));
        ctx.lineTo(toPxX(botX), toPxY(botY));
        ctx.lineTo(toPxX(topX + ux * halfW), toPxY(topY + uy * halfW));
        ctx.closePath();
        ctx.fill();
      });
    }
  }

  function shadeIronbark3D(nz, ny, taper) {
    const lit = clamp(0.45 * Math.max(0, ny) + 0.55 * Math.max(0, nz), 0, 1);
    const r = Math.round(lerp(lerp(18, 44, lit), 20, taper));
    const g = Math.round(lerp(lerp(22, 54, lit), 24, taper));
    const b = Math.round(lerp(lerp(28, 66, lit), 30, taper));
    return `rgb(${r},${g},${b})`;
  }

  function drawRollingBBQ2D(ctx, s, toPxX, toPxY, scale) {
    const hw = s.bbqHw, rDom = s.rDom, baseH = s.baseH, taper = s.taper;
    const openAng = s.openAng, rollAng = s.rollAng;
    const yaw = s.bbqYaw, pitch = s.bbqPitch, cx = s.bbqCx, cy = s.bbqCy;
    const P = (lx, ly, lz) => projectBBQPt(lx, ly, lz, rollAng, yaw, pitch, cx, cy);
    const N = (nx, ny, nz) => projectBBQNorm(nx, ny, nz, rollAng, yaw, pitch);

    const N_PHI = 32;
    const hSc = s.lidUnfurl;
    const rHood = rDom * hSc;
    const WIN_XL = -0.74 * hw, WIN_XR = 0.74 * hw;

    // Rounded capsule/block clip at the end of the roll eliminates flat-plank corners cleanly
    let didClip = false;
    if (s.clipU > 0.01) {
      let yLo = 1e9, yHi = -1e9;
      [[0, -baseH, rDom], [0, -baseH, -rDom], [0, 0, rDom], [0, 0, -rDom],
       [0, rDom, 0], [0, rDom * 0.707, rDom * 0.707], [0, rDom * 0.707, -rDom * 0.707]].forEach(([px, py, pz]) => {
        const pt = P(px, py, pz);
        if (pt[1] < yLo) yLo = pt[1];
        if (pt[1] > yHi) yHi = pt[1];
      });
      const xL0 = cx - hw - 0.012, xR0 = cx + hw + 0.012;
      const xL = lerp(xL0, -2.23, s.clipU);
      const xR = lerp(xR0,  1.88, s.clipU);
      const yB = lerp(yLo, s.isRoll ? BAR_Y0 : BLK_Y0, s.clipU);
      const yT = lerp(yHi, s.isRoll ? BAR_Y1 : BLK_Y1, s.clipU);
      const cr = (s.isRoll ? BAR_R : BLK_R) * s.clipU;
      ctx.save();
      drawRoundedQuad(ctx, [xL, yB], [xR, yB], [xR, yT], [xL, yT], cr, toPxX, toPxY);
      ctx.clip();
      didClip = true;
    }

    const drawHoodShell = frontPass => {
      if (hSc <= 0.005) return;
      const xBands = [[-hw, WIN_XL, false], [WIN_XL, WIN_XR, true], [WIN_XR, hw, false]];
      const cutWindow = taper < 0.82 && (openAng > 0.05 || rollAng < 1.35);
      for (let i = 0; i < N_PHI; i++) {
        const p0 = (Math.PI * i) / N_PHI;
        const p1 = (Math.PI * (i + 1)) / N_PHI;
        const pm = 0.5 * (p0 + p1);
        const nLoc = hoodNorm(pm, openAng);
        const [, nsy, nsz] = N(nLoc[0], nLoc[1], nLoc[2]);
        const isFront = nsz >= 0;
        if (isFront !== frontPass) continue;

        const inWinPhi = cutWindow && pm >= WIN_P0 && pm <= WIN_P1;
        const p1Ov = Math.min(Math.PI, p1 + 0.009);
        ctx.fillStyle = frontPass ? shadeIronbark3D(Math.abs(nsz), Math.max(0, nsy), taper) : '#10141A';

        for (let b = 0; b < 3; b++) {
          const [xa0, xb0, isWinX] = xBands[b];
          if (isWinX && inWinPhi) continue;
          const xa = !inWinPhi && b > 0 ? xa0 - 0.008 : xa0;
          const xb = !inWinPhi && b < 2 ? xb0 + 0.008 : xb0;
          const hp0 = hoodPt(xa, p0, rDom, rHood, openAng);
          const hp1 = hoodPt(xb, p0, rDom, rHood, openAng);
          const hp2 = hoodPt(xb, p1Ov, rDom, rHood, openAng);
          const hp3 = hoodPt(xa, p1Ov, rDom, rHood, openAng);
          drawQuad(ctx, P(hp0[0], hp0[1], hp0[2]), P(hp1[0], hp1[1], hp1[2]),
                   P(hp2[0], hp2[1], hp2[2]), P(hp3[0], hp3[1], hp3[2]), toPxX, toPxY);
        }
      }

      // Semi-circular end-caps (true rotated D-shaped lid cheeks at every angle!)
      [[-hw, -1], [hw, 1]].forEach(([sideX, nxS]) => {
        const [, , ensz] = N(nxS, 0, 0);
        if ((ensz >= 0) !== frontPass) return;
        ctx.beginPath();
        for (let i = 0; i <= N_PHI; i++) {
          const phi = (Math.PI * i) / N_PHI;
          const hp = hoodPt(sideX, phi, rDom, rHood, openAng);
          const pt = P(hp[0], hp[1], hp[2]);
          if (i === 0) ctx.moveTo(toPxX(pt[0]), toPxY(pt[1]));
          else ctx.lineTo(toPxX(pt[0]), toPxY(pt[1]));
        }
        ctx.closePath();
        const capCol = (frontPass && sideX > 0) ? '#1D252F' : '#14181E';
        ctx.fillStyle = capCol;
        ctx.fill();
        if (openAng < 0.12) {
          ctx.strokeStyle = capCol;
          ctx.lineWidth = 0.004 * scale;
          ctx.stroke();
        }
      });
    };

    const drawHoodWindow = frontPass => {
      if (hSc <= 0.005 || taper >= 0.82) return;
      const wNormLoc = hoodNorm(0.5 * (WIN_P0 + WIN_P1), openAng);
      const [, , wNsz] = N(wNormLoc[0], wNormLoc[1], wNormLoc[2]);
      if ((wNsz >= 0) !== frontPass) return;

      const gFade = 1 - smooth(invLerp(0.30, 0.82, taper));
      const N_W = 10;
      ctx.save();
      ctx.fillStyle = `rgba(192,224,236,${(0.22 * gFade).toFixed(3)})`;
      for (let i = 0; i < N_W; i++) {
        const pa = lerp(WIN_P0, WIN_P1, i / N_W);
        const pb = lerp(WIN_P0, WIN_P1, (i + 1) / N_W);
        const w0 = hoodPt(WIN_XL, pa, rDom, rHood, openAng), w1 = hoodPt(WIN_XR, pa, rDom, rHood, openAng);
        const w2 = hoodPt(WIN_XR, pb, rDom, rHood, openAng), w3 = hoodPt(WIN_XL, pb, rDom, rHood, openAng);
        drawQuad(ctx, P(w0[0], w0[1], w0[2]), P(w1[0], w1[1], w1[2]), P(w2[0], w2[1], w2[2]), P(w3[0], w3[1], w3[2]), toPxX, toPxY);
      }

      // Two crisp diagonal specular sheen reflections across glass pane
      ctx.fillStyle = `rgba(255,255,255,${(0.28 * gFade).toFixed(3)})`;
      [[-0.48, 0.13], [-0.22, 0.06]].forEach(([gx0, gw]) => {
        const g0 = hoodPt(gx0 * hw, WIN_P0 + 0.02, rDom, rHood, openAng, 0.004 * hSc);
        const g1 = hoodPt((gx0 + gw) * hw, WIN_P0 + 0.02, rDom, rHood, openAng, 0.004 * hSc);
        const g2 = hoodPt((gx0 + gw + 0.15) * hw, WIN_P1 - 0.02, rDom, rHood, openAng, 0.004 * hSc);
        const g3 = hoodPt((gx0 + 0.15) * hw, WIN_P1 - 0.02, rDom, rHood, openAng, 0.004 * hSc);
        drawQuad(ctx, P(g0[0], g0[1], g0[2]), P(g1[0], g1[1], g1[2]), P(g2[0], g2[1], g2[2]), P(g3[0], g3[1], g3[2]), toPxX, toPxY);
      });

      // Crisp Eucalyptus window gasket frame
      ctx.beginPath();
      for (let i = 0; i <= N_W; i++) {
        const hp = hoodPt(WIN_XL, lerp(WIN_P0, WIN_P1, i / N_W), rDom, rHood, openAng, 0.005 * hSc);
        const pt = P(hp[0], hp[1], hp[2]);
        if (i === 0) ctx.moveTo(toPxX(pt[0]), toPxY(pt[1]));
        else ctx.lineTo(toPxX(pt[0]), toPxY(pt[1]));
      }
      for (let i = N_W; i >= 0; i--) {
        const hp = hoodPt(WIN_XR, lerp(WIN_P0, WIN_P1, i / N_W), rDom, rHood, openAng, 0.005 * hSc);
        const pt = P(hp[0], hp[1], hp[2]);
        ctx.lineTo(toPxX(pt[0]), toPxY(pt[1]));
      }
      ctx.closePath();
      ctx.strokeStyle = `rgba(75,114,109,${(0.94 * gFade).toFixed(3)})`;
      ctx.lineWidth = 0.022 * hSc * scale;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    };

    const drawHoodHandle = frontPass => {
      if (hSc <= 0.005) return;
      const hNormLoc = hoodNorm(HANDLE_PHI, openAng);
      const [, , hNsz] = N(hNormLoc[0], hNormLoc[1], hNormLoc[2]);
      if ((hNsz >= 0) !== frontPass) return;

      const postOut = 0.11 * hSc * (1 - taper);
      const postIn = -0.015 * hSc;
      const lipFade = 1 - smooth(invLerp(0.30, 0.85, taper));
      ctx.save();
      ctx.lineCap = 'round';

      if (lipFade > 0.01) {
        const lip0 = hoodPt(-hw, 0, rDom, rHood, openAng, 0.008 * hSc);
        const lip1 = hoodPt( hw, 0, rDom, rHood, openAng, 0.008 * hSc);
        const lp0 = P(lip0[0], lip0[1], lip0[2]), lp1 = P(lip1[0], lip1[1], lip1[2]);
        ctx.strokeStyle = `rgba(75,114,109,${lipFade.toFixed(3)})`;
        ctx.lineWidth = 0.032 * hSc * scale;
        ctx.beginPath();
        ctx.moveTo(toPxX(lp0[0]), toPxY(lp0[1]));
        ctx.lineTo(toPxX(lp1[0]), toPxY(lp1[1]));
        ctx.stroke();
      }

      if (postOut > 0.002) {
        // Twin standoff posts & wide brushed-steel grab bar welded rigidly to hood
        ctx.strokeStyle = '#7A8A9A';
        ctx.lineWidth = 0.030 * hSc * scale;
        [-0.40 * hw, 0.40 * hw].forEach(sx => {
          const hi = hoodPt(sx, HANDLE_PHI, rDom, rHood, openAng, postIn);
          const ho = hoodPt(sx, HANDLE_PHI, rDom, rHood, openAng, postOut);
          const pi = P(hi[0], hi[1], hi[2]), po = P(ho[0], ho[1], ho[2]);
          ctx.beginPath();
          ctx.moveTo(toPxX(pi[0]), toPxY(pi[1]));
          ctx.lineTo(toPxX(po[0]), toPxY(po[1]));
          ctx.stroke();
        });

        const hb0 = hoodPt(-0.48 * hw, HANDLE_PHI, rDom, rHood, openAng, postOut);
        const hb1 = hoodPt( 0.48 * hw, HANDLE_PHI, rDom, rHood, openAng, postOut);
        const bp0 = P(hb0[0], hb0[1], hb0[2]), bp1 = P(hb1[0], hb1[1], hb1[2]);
        ctx.strokeStyle = '#B6C6D4';
        ctx.lineWidth = 0.052 * hSc * (1 - taper * 0.4) * scale;
        ctx.beginPath();
        ctx.moveTo(toPxX(bp0[0]), toPxY(bp0[1]));
        ctx.lineTo(toPxX(bp1[0]), toPxY(bp1[1]));
        ctx.stroke();

        const hlAlpha = 1 - taper;
        if (hlAlpha > 0.02) {
          ctx.strokeStyle = `rgba(216,228,238,${hlAlpha.toFixed(3)})`;
          ctx.lineWidth = 0.016 * hSc * scale;
          ctx.beginPath();
          ctx.moveTo(toPxX(bp0[0]), toPxY(bp0[1]) - 0.008 * hSc * scale);
          ctx.lineTo(toPxX(bp1[0]), toPxY(bp1[1]) - 0.008 * hSc * scale);
          ctx.stroke();
        }
      }
      ctx.restore();
    };

    // PASS 1: Back-facing handle (occluded during roll) -> interior hood -> interior glass
    drawHoodHandle(false);
    drawHoodShell(false);
    drawHoodWindow(false);

    // PASS 2: Cast-iron firebowl (rounded-belly bevel during roll) + embers + grates + 3 forward-angled curved knotted seared sausages
    const rollBevelU = Math.sin(clamp(rollAng / Math.PI, 0, 1) * Math.PI);
    const zBot = rDom * (1 - 0.34 * rollBevelU);
    const baseFaces = [
      { v: [[-hw, -baseH,  zBot], [ hw, -baseH,  zBot], [ hw, 0,  rDom], [-hw, 0,  rDom]], n: [0, 0, 1],  col: '#14181E', kind: 'front' },
      { v: [[ hw, -baseH, -zBot], [-hw, -baseH, -zBot], [-hw, 0, -rDom], [ hw, 0, -rDom]], n: [0, 0, -1], col: '#14181E', kind: 'back' },
      { v: [[ hw, -baseH,  zBot], [ hw, -baseH, -zBot], [ hw, 0, -rDom], [ hw, 0,  rDom]], n: [1, 0, 0],  col: '#1B222A', kind: 'right' },
      { v: [[-hw, -baseH, -zBot], [-hw, -baseH,  zBot], [-hw, 0,  rDom], [-hw, 0, -rDom]], n: [-1, 0, 0], col: '#12161C', kind: 'left' },
      { v: [[-hw, -baseH, -zBot], [ hw, -baseH, -zBot], [ hw, -baseH, zBot], [-hw, -baseH, zBot]], n: [0, -1, 0], col: '#14181E', kind: 'bot' },
      { v: [[-hw, 0, rDom], [ hw, 0, rDom], [ hw, 0, -rDom], [-hw, 0, -rDom]], n: [0, 1, 0], col: '#1B222A', kind: 'top' }
    ];
    const visFaces = [];
    baseFaces.forEach(f => {
      const [, , fsz] = N(f.n[0], f.n[1], f.n[2]);
      if (fsz > -0.05) {
        const pv = f.v.map(pt => P(pt[0], pt[1], pt[2]));
        const avgZ = (pv[0][2] + pv[1][2] + pv[2][2] + pv[3][2]) * 0.25;
        visFaces.push({ avgZ, pv, col: f.col, kind: f.kind });
      }
    });
    visFaces.sort((a, b) => a.avgZ - b.avgZ);
    visFaces.forEach(f => {
      ctx.fillStyle = f.col;
      drawQuad(ctx, f.pv[0], f.pv[1], f.pv[2], f.pv[3], toPxX, toPxY);
      if (f.kind === 'front' && taper < 0.78) {
        const ew = 0.84 * hw;
        const emberA = (1 - smooth(invLerp(0.15, 0.78, taper))) * (0.76 + Math.sin(s.t * 8) * 0.16);
        const zLo = lerp(rDom, zBot, 0.72) + 0.005;
        const zHi = lerp(rDom, zBot, 0.30) + 0.005;
        ctx.save();
        ctx.globalAlpha *= emberA;
        ctx.fillStyle = '#E59522';
        drawQuad(ctx, P(-ew, -baseH * 0.72, zLo), P(ew, -baseH * 0.72, zLo),
                 P(ew, -baseH * 0.30, zHi), P(-ew, -baseH * 0.30, zHi), toPxX, toPxY);
        ctx.restore();
      }
      if (f.kind === 'top' && taper < 0.78) {
        const gA = 1 - smooth(invLerp(0.15, 0.78, taper));
        ctx.save();
        ctx.globalAlpha *= gA;
        ctx.fillStyle = '#3D635E';
        GRATE_Z_FRAC.forEach(frac => {
          const gz = frac * rDom;
          const gh = GRATE_HALF_W * (rDom / BBQ_R);
          drawQuad(ctx, P(-hw * 0.86, 0, gz - gh), P(hw * 0.86, 0, gz - gh),
                   P(hw * 0.86, 0, gz + gh), P(-hw * 0.86, 0, gz + gh), toPxX, toPxY);
        });
        ctx.restore();
      }
    });

    // 3 flat-on-grill curved knotted seared sausages pointing forward-left (visible open & through glass window during roll!)
    if (rollAng < 106 * Math.PI / 180) {
      const snagA = clamp(1 - invLerp(82 * Math.PI / 180, 106 * Math.PI / 180, rollAng), 0, 1);
      const baseR = SNAG_R * clamp(0.50 + 0.50 * Math.cos(rollAng * 0.72), 0.38, 1.0);
      const shAlpha = 1 - smooth(invLerp(0.15, 0.85, rollAng));
      ctx.save();
      ctx.globalAlpha *= snagA;
      SNAG_LX.forEach((sx0, idx) => {
        const sizzleTremor = s.sizzleAmt * Math.sin(s.t * 48 + idx * 2.1) * 0.004;
        for (let k = 0; k <= SNAG_SEGS; k++) {
          const u = -1 + (2 * k) / SNAG_SEGS;
          const lp = snagLocalPt(sx0, u, SNAG_LY);
          const pp = P(lp[0], lp[1], lp[2]);
          snagPtsTmp[k][0] = pp[0];
          snagPtsTmp[k][1] = pp[1] + sizzleTremor;
          if (shAlpha > 0.01) {
            const sp = snagLocalPt(sx0, u, 0.014);
            const pSh = P(sp[0], sp[1], sp[2]);
            snagShadowTmp[k][0] = pSh[0];
            snagShadowTmp[k][1] = pSh[1];
          }
        }
        drawProjectedSnag2D(
          ctx, snagPtsTmp, shAlpha > 0.01 ? snagShadowTmp : null, shAlpha,
          baseR, 1, 1, COL_SNAG, COL_KNOT, toPxX, toPxY, scale
        );
      });
      ctx.restore();
    }

    // PASS 3: Front-facing exterior semi-circular hood (with genuine cutout window!)
    drawHoodShell(true);

    // PASS 4: Translucent Front Glass Viewing Window + Specular Glare + Eucalyptus Gasket Frame
    drawHoodWindow(true);

    // PASS 5: Front Eucalyptus Lip Trim + Completely Unobstructed Brushed-Steel Handle BELOW Window (phi = 5 deg)
    drawHoodHandle(true);

    // Final seamless blend into rounded bar (Mode A) or 5-cell block (Mode B) [-2.23, +1.88]
    if (s.blockBlend > 0.01) {
      ctx.save();
      ctx.globalAlpha *= s.blockBlend;
      ctx.fillStyle = '#14181E';
      const by0 = s.isRoll ? BAR_Y0 : BLK_Y0;
      const by1 = s.isRoll ? BAR_Y1 : BLK_Y1;
      const br  = s.isRoll ? BAR_R  : BLK_R;
      drawRoundedQuad(ctx, [-2.23, by0], [1.88, by0], [1.88, by1], [-2.23, by1], br, toPxX, toPxY);
      ctx.fill();
      ctx.restore();
    }
    if (didClip) ctx.restore();
  }

  /* ==========================================================================
   * 5. MODULAR ENDING RETURN & MASTER 2D CANVAS FRAME RENDERER
   * ========================================================================== */
  const HERO_SX = -0.08;
  const HERO_SY = 0.00;
  const HERO_SCALE = 1.14;

  function drawBadgeCard(ctx, toPxX, toPxY, cx = 0, cy = 0, fillStyle = '#14181E', strokeStyle = null, lw = 0) {
    drawRoundedQuad(
      ctx,
      [cx - 0.76, cy - 0.76], [cx + 0.76, cy - 0.76],
      [cx + 0.76, cy + 0.76], [cx - 0.76, cy + 0.76],
      0.365, toPxX, toPxY
    );
    ctx.fillStyle = fillStyle;
    ctx.fill();
    if (strokeStyle && lw > 0) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  function drawBadgeS(ctx, headLen, toPxX, toPxY, scale, fillCol = COL_SAND) {
    sampleSlice(MASTER_SPLINE, 0, Math.max(0.02 * L_S, clamp(headLen, 0, L_S)), fullPts, RIBBON_SEGS);
    fullRads.fill(1.0);
    ctx.fillStyle = rgbCss(fillCol);
    drawVariableRibbon2D(ctx, fullPts, REST_R, null, 1.0, 1.0, toPxX, toPxY, scale);
  }

  function drawMorphHeroS(ctx, u, toPxX, toPxY, scale) {
    if (u <= 0.001) {
      ctx.fillStyle = '#14181E';
      drawOutfitLetter(ctx, MORPH_GLYPHS[0], MORPH_GLYPHS[0].wx, WORD_MID_Y, 1.0, 1.0, toPxX, toPxY, scale);
      return;
    }
    if (u >= 0.999) {
      drawBadgeS(ctx, L_S, toPxX, toPxY, scale, COL_INK);
      return;
    }
    ctx.fillStyle = '#14181E';
    ctx.beginPath();
    for (let k = 0; k < MORPH_OUT_N; k++) {
      const px = lerp(OUTFIT_S_TO_BADGE[k][0], BADGE_S_RING[k][0], u);
      const py = lerp(OUTFIT_S_TO_BADGE[k][1], BADGE_S_RING[k][1], u);
      if (k === 0) ctx.moveTo(toPxX(px), toPxY(py));
      else ctx.lineTo(toPxX(px), toPxY(py));
    }
    ctx.closePath();
    ctx.fill();
  }

  function drawOutfitLetter(ctx, mg, wx, wy, scX, scY, toPxX, toPxY, scale) {
    ctx.save();
    ctx.translate(toPxX(wx), toPxY(wy));
    ctx.scale(scX * FONT_SCALE * scale, -scY * FONT_SCALE * scale);
    ctx.translate(-mg.adv * 0.5, -WORD_MID_OFFSET / FONT_SCALE);
    ctx.fill(GLYPH_PATHS[mg.ch], 'evenodd');
    ctx.restore();
  }

  function drawOchreDot(ctx, wx, wy, r, sqX, sqY, toPxX, toPxY, scale) {
    ctx.save();
    ctx.translate(toPxX(wx), toPxY(wy));
    ctx.scale(r * sqX * scale, r * sqY * scale);
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fillStyle = rgbCss(COL_OCHRE);
    ctx.fill();
    ctx.restore();
  }

  function drawEndingReturn(ctx, s, w, h, toPxX, toPxY, scale) {
    const t = s.t;
    const mode = s.endMode;

    if (mode === 'flip') {
      // Mode 2 · Card Flip: domino monogram distill -> 180° 2.5D card flip
      if (t < 6.14) {
        const flipWindows = [null, [5.89, 6.00], [5.86, 5.97], [5.83, 5.94], [5.80, 5.91]];
        const glideU = easeInOutCubic(invLerp(5.94, 6.14, t));
        const dotU = easeInOutCubic(invLerp(5.92, 6.14, t));
        const cardFade = smooth(invLerp(6.02, 6.14, t));
        if (cardFade > 0.01) {
          drawBadgeCard(
            ctx, toPxX, toPxY, 0, 0, '#FAF8F4',
            `rgba(20,24,30,${(0.16 * cardFade).toFixed(3)})`, 0.014 * scale
          );
        }
        ctx.fillStyle = '#14181E';
        for (let idx = 1; idx < MORPH_GLYPHS.length; idx++) {
          const fw = flipWindows[idx];
          const fU = smooth(invLerp(fw[0], fw[1], t));
          if (fU >= 0.99) continue;
          const scX = Math.cos(fU * Math.PI * 0.5);
          drawOutfitLetter(ctx, MORPH_GLYPHS[idx], MORPH_GLYPHS[idx].wx, WORD_MID_Y, scX, 1.0, toPxX, toPxY, scale);
        }
        drawMorphHeroS(ctx, glideU, toPxX, toPxY, scale);

        const dX = lerp(WORD_LAYOUT.dotX, DOT_REST.x, dotU);
        const dY = lerp(WORD_LAYOUT.dotY, DOT_REST.y, dotU);
        const dR = lerp(WORD_LAYOUT.dotR, DOT_REST_R, dotU);
        drawOchreDot(ctx, dX, dY, dR, 1.0, 1.0, toPxX, toPxY, scale);
      } else if (t < 6.54) {
        const uFlip = easeInOutSine(invLerp(6.14, 6.54, t));
        const flipAng = uFlip * Math.PI;
        const sx = Math.max(0.055, Math.abs(Math.cos(flipAng)));
        const sy = 1 + Math.sin(flipAng) * 0.05;
        const liftY = Math.sin(flipAng) * 0.10;
        const edgeOff = Math.sin(flipAng) * 0.032 * (flipAng < Math.PI * 0.5 ? 1 : -1);

        // Cast-iron card thickness rim behind turning face
        ctx.save();
        ctx.translate(toPxX(edgeOff), toPxY(liftY));
        ctx.scale(sx, sy);
        ctx.translate(-toPxX(0), -toPxY(0));
        drawBadgeCard(ctx, toPxX, toPxY, 0, 0, '#2A333E');
        ctx.restore();

        // Turning card face (front Sandstone 04 Kinetic Axis s. -> back Ironbark 04 Kinetic Axis s.)
        ctx.save();
        ctx.translate(toPxX(0), toPxY(liftY));
        ctx.scale(sx, sy);
        ctx.translate(-toPxX(0), -toPxY(0));
        if (flipAng < Math.PI * 0.5) {
          drawBadgeCard(ctx, toPxX, toPxY, 0, 0, '#FAF8F4', 'rgba(20,24,30,0.16)', 0.014 * scale);
          drawBadgeS(ctx, L_S, toPxX, toPxY, scale, COL_INK);
        } else {
          drawBadgeCard(ctx, toPxX, toPxY);
          drawBadgeS(ctx, L_S, toPxX, toPxY, scale, COL_SAND);
        }
        drawOchreDot(ctx, DOT_REST.x, DOT_REST.y, DOT_REST_R, 1.0, 1.0, toPxX, toPxY, scale);
        ctx.restore();
      } else {
        drawBadgeCard(ctx, toPxX, toPxY);
        drawBadgeS(ctx, L_S, toPxX, toPxY, scale, COL_SAND);
        drawOchreDot(ctx, DOT_REST.x, DOT_REST.y, DOT_REST_R, 1.0, 1.0, toPxX, toPxY, scale);
      }
      return;
    }

    if (mode === 'drop') {
      // Mode 3 · Editorial: baseline curtain drop -> badge slot rise -> trim-path s + dot arc
      const dropWindows = [
        [5.90, 6.08], [5.87, 6.05], [5.84, 6.02], [5.82, 6.00], [5.80, 5.98]
      ];
      if (t < 6.08) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, toPxY(-0.62));
        ctx.clip();
        ctx.fillStyle = '#14181E';
        MORPH_GLYPHS.forEach((mg, idx) => {
          const dw = dropWindows[idx];
          const dU = easeInCubic(invLerp(dw[0], dw[1], t));
          if (dU >= 0.999) return;
          drawOutfitLetter(ctx, mg, mg.wx, WORD_MID_Y - 1.45 * dU, 1.0, 1.0, toPxX, toPxY, scale);
        });
        ctx.restore();
      }

      if (t >= 6.02) {
        const riseU = easeOutBack(invLerp(6.02, 6.28, t), 1.10);
        const cy = lerp(-1.56, 0.00, riseU);
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, w, toPxY(-0.78));
        ctx.clip();
        drawBadgeCard(ctx, toPxX, toPxY, 0, cy);
        if (t >= 6.20) {
          ctx.save();
          ctx.translate(0, -cy * scale);
          const headLen = lerp(0.03 * L_S, L_S, easeOutQuart(invLerp(6.20, 6.54, t)));
          drawBadgeS(ctx, headLen, toPxX, toPxY, scale, COL_SAND);
          ctx.restore();
        }
        ctx.restore();
      }

      const arcU = easeInOutQuart(invLerp(5.92, 6.54, t));
      const om = 1 - arcU;
      const ctrlX = lerp(WORD_LAYOUT.dotX, DOT_REST.x, 0.45);
      const ctrlY = 0.58;
      const dX = om * om * WORD_LAYOUT.dotX + 2 * om * arcU * ctrlX + arcU * arcU * DOT_REST.x;
      const dY = om * om * WORD_LAYOUT.dotY + 2 * om * arcU * ctrlY + arcU * arcU * DOT_REST.y;
      const dR = lerp(WORD_LAYOUT.dotR, DOT_REST_R, arcU);
      drawOchreDot(ctx, dX, dY, dR, 1.0, 1.0, toPxX, toPxY, scale);
      return;
    }

    // Mode 1 · Dot Sweep (default): pull-back -> R->L sweep clearing n a g s -> L->R badge wipe & live s invert -> settle
    if (t < 5.88) {
      const pullU = smooth(invLerp(5.80, 5.88, t));
      ctx.fillStyle = '#14181E';
      MORPH_GLYPHS.forEach(mg => {
        drawOutfitLetter(ctx, mg, mg.wx, WORD_MID_Y, 1.0, 1.0, toPxX, toPxY, scale);
      });
      drawOchreDot(ctx, WORD_LAYOUT.dotX + 0.12 * pullU, WORD_LAYOUT.dotY, WORD_LAYOUT.dotR, 1.0, 1.0, toPxX, toPxY, scale);
    } else if (t < 6.12) {
      const uL = easeInOutCubic(invLerp(5.88, 6.12, t));
      const dotX = lerp(WORD_LAYOUT.dotX + 0.12, -1.74, uL);
      const dotY = lerp(WORD_LAYOUT.dotY, 0.0, uL) + Math.sin(uL * Math.PI) * 0.12;
      const dotR = lerp(WORD_LAYOUT.dotR, 0.122, uL);
      const sqX = 1 + Math.sin(uL * Math.PI) * 0.32;
      const sqY = 1 - Math.sin(uL * Math.PI) * 0.22;

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, toPxX(dotX), h);
      ctx.clip();
      ctx.fillStyle = '#14181E';
      for (let idx = 1; idx < MORPH_GLYPHS.length; idx++) {
        const mg = MORPH_GLYPHS[idx];
        const nudge = -0.08 * smooth(invLerp(mg.wx + 0.36, mg.wx - 0.16, dotX));
        drawOutfitLetter(ctx, mg, mg.wx + nudge, WORD_MID_Y, 1.0, 1.0, toPxX, toPxY, scale);
      }
      ctx.restore();

      drawMorphHeroS(ctx, uL, toPxX, toPxY, scale);
      drawOchreDot(ctx, dotX, dotY, dotR, sqX, sqY, toPxX, toPxY, scale);
    } else if (t < 6.44) {
      const uR = easeInOutCubic(invLerp(6.12, 6.44, t));
      const dotX = lerp(-1.74, 0.76, uR);
      const dotY = lerp(0.0, -0.22, uR) + Math.sin(uR * Math.PI) * 0.10;
      const dotR = lerp(0.122, DOT_REST_R, uR);
      const sqX = 1 + Math.sin(uR * Math.PI) * 0.26;
      const sqY = 1 - Math.sin(uR * Math.PI) * 0.18;
      const wipeX = clamp(dotX, -0.76, 0.76);

      // Right of wipeX: dark Ironbark 04 Kinetic Axis s (pixel-identical to left side!)
      ctx.save();
      ctx.beginPath();
      ctx.rect(toPxX(wipeX), 0, w, h);
      ctx.clip();
      drawBadgeS(ctx, L_S, toPxX, toPxY, scale, COL_INK);
      ctx.restore();

      // Left of wipeX: Ironbark rounded square + Warm Sandstone 04 Kinetic Axis s + Ochre leading edge
      if (wipeX > -0.758) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, toPxX(wipeX), h);
        ctx.clip();
        drawBadgeCard(ctx, toPxX, toPxY);
        ctx.save();
        drawRoundedQuad(ctx, [-0.76, -0.76], [0.76, -0.76], [0.76, 0.76], [-0.76, 0.76], 0.365, toPxX, toPxY);
        ctx.clip();
        drawBadgeS(ctx, L_S, toPxX, toPxY, scale, COL_SAND);
        const barAlpha = Math.sin(invLerp(-0.76, 0.76, wipeX) * Math.PI) * 0.85;
        if (barAlpha > 0.02) {
          ctx.fillStyle = `rgba(229,149,34,${barAlpha.toFixed(3)})`;
          drawQuad(ctx, [wipeX - 0.022, -0.76], [wipeX, -0.76], [wipeX, 0.76], [wipeX - 0.022, 0.76], toPxX, toPxY);
        }
        ctx.restore();
        ctx.restore();
      }
      drawOchreDot(ctx, dotX, dotY, dotR, sqX, sqY, toPxX, toPxY, scale);
    } else {
      const uSettle = easeOutBack(invLerp(6.44, 6.55, t), 1.15);
      drawBadgeCard(ctx, toPxX, toPxY);
      drawBadgeS(ctx, L_S, toPxX, toPxY, scale, COL_SAND);
      const om = 1 - uSettle;
      const ctrlX = lerp(0.76, DOT_REST.x, 0.55);
      const ctrlY = Math.min(-0.22, DOT_REST.y) - 0.08;
      const dX = om * om * 0.76 + 2 * om * uSettle * ctrlX + uSettle * uSettle * DOT_REST.x;
      const dY = om * om * (-0.22) + 2 * om * uSettle * ctrlY + uSettle * uSettle * DOT_REST.y;
      drawOchreDot(ctx, dX, dY, DOT_REST_R, 1.0, 1.0, toPxX, toPxY, scale);
    }
  }

  function drawFrame(ctx, w, h, t, transMode, endMode = 'sweep') {
    const s = evalFullStory(t, transMode, endMode);
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#FAF8F4';
    ctx.fillRect(0, 0, w, h);

    const scale = Math.min(w / SAFE_W, h / SAFE_H);
    const toPxX = wx => w * 0.5 + wx * scale;
    const toPxY = wy => h * 0.5 - wy * scale;

    // 1. Ironbark Charcoal Card -> Cast-Iron BBQ Deck
    let cardP0, cardP1, cardP2, cardP3, cornerR;
    if (s.cardActive > 0.01) {
      const breath = 1 + 0.035 * Math.sin(s.cardToGrill * Math.PI);
      const hw = 0.76 * s.cardScaleX * breath;
      const hh = 0.76;
      const tg = s.cardToGrill;
      const dy = s.cardSwoopY;
      cardP0 = [lerp(-hw, FL_2D[0], tg), lerp(-hh, FL_2D[1], tg) + dy];
      cardP1 = [lerp( hw, FR_2D[0], tg), lerp(-hh, FR_2D[1], tg) + dy];
      cardP2 = [lerp( hw, BR_2D[0], tg), lerp( hh, BR_2D[1], tg) + dy];
      cardP3 = [lerp(-hw, BL_2D[0], tg), lerp( hh, BL_2D[1], tg) + dy];
      cornerR = lerp(0.365, 0.0, easeOutCubic(tg));

      // Cast-iron skirts & glowing embers (drawn behind deck; exact zero-jump into 3D-in-2D BBQ)
      const skirtDrop = BBQ_DECK_SKIRT_DROP * smooth(invLerp(0.0, 0.35, s.cardToGrill));
      const showDetails = s.t < BBQ_3D_START && skirtDrop > 0.004 && s.grillShow > 0.01;
      if (showDetails) {
        const detAlpha = s.cardActive * smooth(invLerp(0.08, 0.35, s.grillShow));
        ctx.save();
        ctx.globalAlpha = detAlpha;
        ctx.fillStyle = '#14181E';
        drawQuad(ctx, [cardP0[0], cardP0[1] - skirtDrop], [cardP1[0], cardP1[1] - skirtDrop], cardP1, cardP0, toPxX, toPxY);
        ctx.fillStyle = '#1B222A';
        drawQuad(ctx, [cardP1[0], cardP1[1] - skirtDrop], [cardP2[0], cardP2[1] - skirtDrop], cardP2, cardP1, toPxX, toPxY);
        ctx.restore();

        const ea0x = lerp(cardP0[0], cardP1[0], 0.08), ea0y = lerp(cardP0[1], cardP1[1], 0.08);
        const ea1x = lerp(cardP0[0], cardP1[0], 0.92), ea1y = lerp(cardP0[1], cardP1[1], 0.92);
        ctx.save();
        ctx.globalAlpha = s.grillShow * (0.76 + Math.sin(s.t * 8) * 0.16);
        ctx.fillStyle = '#E59522';
        drawQuad(
          ctx,
          [ea0x, ea0y - skirtDrop * 0.72], [ea1x, ea1y - skirtDrop * 0.72],
          [ea1x, ea1y - skirtDrop * 0.30], [ea0x, ea0y - skirtDrop * 0.30],
          toPxX, toPxY
        );
        ctx.restore();
      }

      const ironMix = s.t < BBQ_3D_START ? s.grillDetailU : 0;
      ctx.save();
      ctx.globalAlpha = s.cardActive;
      ctx.fillStyle = rgbCss(COL_INK, COL_DECK, ironMix);
      drawRoundedQuad(ctx, cardP0, cardP1, cardP2, cardP3, cornerR, toPxX, toPxY);
      ctx.fill();
      ctx.restore();

      // Eucalyptus cast-iron grates
      const grateAlpha = s.t < BBQ_3D_START ? s.grillShow : 0;
      if (grateAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = grateAlpha;
        ctx.fillStyle = '#3D635E';
        GRATE_V.forEach(dv => {
          const lx = lerp(cardP0[0], cardP3[0], dv), ly = lerp(cardP0[1], cardP3[1], dv);
          const rx = lerp(cardP1[0], cardP2[0], dv), ry = lerp(cardP1[1], cardP2[1], dv);
          const ddx = (cardP3[0] - cardP0[0]) * GRATE_DV_HALF, ddy = (cardP3[1] - cardP0[1]) * GRATE_DV_HALF;
          const xL = lerp(lx, rx, 0.07), yL = lerp(ly, ry, 0.07);
          const xR = lerp(lx, rx, 0.93), yR = lerp(ly, ry, 0.93);
          drawQuad(ctx, [xL - ddx, yL - ddy], [xR - ddx, yR - ddy], [xR + ddx, yR + ddy], [xL + ddx, yL + ddy], toPxX, toPxY);
        });
        ctx.restore();
      }
    }

    // 1B. Clean 2-Pass 3D-in-2D Plump Semi-Circular Glass-Windowed BBQ + Continuous Forward Roll (3.96s -> bbqCutT)
    if (s.bbq3DActive) {
      drawRollingBBQ2D(ctx, s, toPxX, toPxY, scale);
    }

    // 2. Beat 1 Flowing Trim-Path Ribbon & Grooves
    if (s.sRibbonVisible) {
      sampleDualSpines(s.beat1G, s.detachU, s.coilAmt);
      const ribR = lerp(REST_R, TRACK_R, smooth(invLerp(0.0, 0.87, s.beat1G)));

      ctx.save();
      ctx.globalAlpha = s.sRibbonAlpha;
      ctx.fillStyle = rgbCss(COL_SAND, COL_TRACK, s.trackGreyU);

      if (s.detachU <= 0.0005) {
        drawVariableRibbon2D(ctx, fullPts, ribR, fullRads, 1.0, 1.0, toPxX, toPxY, scale);
      } else {
        const capSc = Math.max(0.38, s.detachCapScale);
        drawVariableRibbon2D(ctx, upperPts, ribR, upperRads, 1.0, capSc, toPxX, toPxY, scale);
        drawVariableRibbon2D(ctx, lowerPts, ribR, lowerRads, capSc, 1.0, toPxX, toPxY, scale);

        if (s.pinchNeckAmt > 0.02) {
          const ax = upperPts[HALF_SEGS][0], ay = upperPts[HALF_SEGS][1];
          const bx = lowerPts[0][0], by = lowerPts[0][1];
          const dx = bx - ax, dy = by - ay, dist = Math.hypot(dx, dy);
          if (dist > 0.008) {
            const nx = -dy / dist, ny = dx / dist;
            const rA = ribR * upperRads[HALF_SEGS] * 0.76 * (1 - s.detachU * 0.35);
            const rB = ribR * lowerRads[0] * 0.76 * (1 - s.detachU * 0.35);
            const rMid = lerp(rA, rB, 0.5) * (0.28 + 0.30 * (1 - s.detachU)) * s.pinchNeckAmt;
            const mx = (ax + bx) * 0.5, my = (ay + by) * 0.5;
            ctx.beginPath();
            ctx.moveTo(toPxX(ax + nx * rA), toPxY(ay + ny * rA));
            ctx.lineTo(toPxX(mx + nx * rMid), toPxY(my + ny * rMid));
            ctx.lineTo(toPxX(bx + nx * rB), toPxY(by + ny * rB));
            ctx.lineTo(toPxX(bx - nx * rB), toPxY(by - ny * rB));
            ctx.lineTo(toPxX(mx - nx * rMid), toPxY(my - ny * rMid));
            ctx.lineTo(toPxX(ax - nx * rA), toPxY(ay - ny * rA));
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.restore();
    }

    // 3. Beat 1 Solar Ochre Sun -> Track 3 Line -> Groove 3
    if (s.sunAlpha > 0.01) {
      const sunR = lerp(DOT_REST_R, TRACK_R, smooth(s.sun.projFrac));
      ctx.save();
      ctx.globalAlpha = s.sunAlpha;
      ctx.fillStyle = rgbCss(COL_OCHRE, COL_TRACK, s.trackGreyU);
      const sx = s.sun.x;
      const sy = s.sun.y - (s.t < 0.24 ? s.coilAmt * 0.022 : 0);
      if (s.sun.len < 0.004) {
        ctx.beginPath();
        ctx.arc(toPxX(sx), toPxY(sy), sunR * scale, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawRoundedCapsule(ctx, sx, sy, s.sun.len, sunR, toPxX, toPxY, scale);
      }
      ctx.restore();
    }

    // 4. Trim-Path Checkmark Badge (Beat 2 Solved!)
    if (s.badgeScale > 0.01 || s.checkRingPulse > 0.01) {
      const bx = 1.32;
      if (s.checkRingPulse > 0.01) {
        ctx.save();
        ctx.globalAlpha = s.checkRingPulse * 0.78;
        ctx.strokeStyle = '#1FA866';
        ctx.lineWidth = 0.036 * scale;
        ctx.beginPath();
        ctx.arc(toPxX(bx), toPxY(0), 0.195 * (0.88 + s.checkRingPulse * 0.44) * scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      if (s.badgeScale > 0.01) {
        ctx.save();
        ctx.translate(toPxX(bx), toPxY(0));
        ctx.scale(s.badgeScale, s.badgeScale);
        ctx.beginPath();
        ctx.arc(0, 0, 0.16 * scale, 0, Math.PI * 2);
        ctx.fillStyle = '#1FA866';
        ctx.fill();

        if (s.tickTrimEnd > s.tickTrimStart + 0.01) {
          const pA = [-0.068, 0.000], pB = [-0.016, -0.052], pC = [0.072, 0.052];
          const l1 = Math.hypot(pB[0] - pA[0], pB[1] - pA[1]);
          const l2 = Math.hypot(pC[0] - pB[0], pC[1] - pB[1]);
          const lTot = l1 + l2;
          const sampTick = frac => {
            const d = frac * lTot;
            if (d <= l1) return [lerp(pA[0], pB[0], d / l1), lerp(pA[1], pB[1], d / l1)];
            return [lerp(pB[0], pC[0], (d - l1) / l2), lerp(pB[1], pC[1], (d - l1) / l2)];
          };
          ctx.strokeStyle = '#FAF8F4';
          ctx.lineWidth = 0.032 * scale;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          const st = sampTick(s.tickTrimStart);
          ctx.moveTo(st[0] * scale, -st[1] * scale);
          if (s.tickTrimStart < l1 / lTot && s.tickTrimEnd > l1 / lTot) {
            ctx.lineTo(pB[0] * scale, -pB[1] * scale);
          }
          const en = sampTick(s.tickTrimEnd);
          ctx.lineTo(en[0] * scale, -en[1] * scale);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 5. Trim-Path Flowing Smoke Wisps (Beat 3)
    if (s.smokeAmt > 0.01) {
      SMOKE_SPLINES.forEach((sp, idx) => {
        for (let wave = 0; wave < 2; wave++) {
          const phase = ((s.t - 3.30) * 0.95 + idx * 0.24 + wave * 0.5) % 1;
          if (phase < 0.02 || phase > 0.96) continue;
          const lenF = 0.42;
          const uTail = Math.max(0, phase - lenF * 0.5);
          const uHead = Math.min(1, phase + lenF * 0.5);
          if (uHead <= uTail + 0.04) continue;
          sampleSlice(sp, uTail * sp.total, uHead * sp.total, smokePts, 18);
          for (let k = 0; k <= 18; k++) smokeRads[k] = Math.sin((k / 18) * Math.PI) * 0.95 + 0.15;
          ctx.save();
          ctx.globalAlpha = s.smokeAmt * Math.sin(phase * Math.PI) * 0.52;
          ctx.fillStyle = '#7A736A';
          drawVariableRibbon2D(ctx, smokePts, 0.014, smokeRads, 1.0, 1.0, toPxX, toPxY, scale);
          ctx.restore();
        }
      });
    }

    // 6. Sizzle Sparks (Beat 3)
    if (s.sizzleAmt > 0.04) {
      ctx.save();
      ctx.fillStyle = '#F5B041';
      for (let idx = 0; idx < 9; idx++) {
        const phase = (s.t * 1.85 + idx * 0.21) % 1;
        const snagI = idx % 3;
        const xOff = (snagI - 1) * 0.18 + Math.sin(idx * 3.1) * 0.05;
        const dropX = GRILL_X_2D[snagI] + xOff;
        const dropY = GRILL_Y_2D[snagI] + 0.04 + Math.sin(phase * Math.PI) * 0.12;
        const r = 0.018 * Math.sin(phase * Math.PI) * s.sizzleAmt;
        if (r > 0.002) {
          ctx.beginPath();
          ctx.arc(toPxX(dropX), toPxY(dropY), r * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // 7. Bars / Sliders / Flat-Projected Curved Snags / Period Dot
    s.bars.forEach((b, idx) => {
      if (!b.visible) return;
      if (idx === 2 && s.showPureDot) {
        ctx.save();
        ctx.translate(toPxX(b.x), toPxY(b.y));
        const rDot = s.pureDotR;
        const pulse = s.holdPulse;
        const sqX = s.dotSquashX;
        const sqY = s.dotSquashY;
        ctx.scale(rDot * sqX * pulse * scale, rDot * sqY * pulse * scale);
        ctx.beginPath();
        ctx.arc(0, 0, 1, 0, Math.PI * 2);
        ctx.fillStyle = rgbCss(b.col);
        ctx.fill();
        ctx.restore();
        return;
      }
      if (s.t >= 3.00 && s.t < BBQ_3D_START) {
        const gf = s.grillFlowU;
        const shAlpha = smooth(invLerp(0.72, 1.0, gf));
        const baseR = lerp(TUBE_R, SNAG_R, gf) * (1 - s.landSettle);
        for (let k = 0; k <= SNAG_SEGS; k++) {
          const px0 = lerp(-UI_PILL_LEN * 0.5, UI_PILL_LEN * 0.5, k / SNAG_SEGS);
          const py0 = UI_TRACK_Y[idx];
          snagPtsTmp[k][0] = lerp(px0, REST_SNAG_SPINES[idx][k][0], gf);
          snagPtsTmp[k][1] = lerp(py0, REST_SNAG_SPINES[idx][k][1] + b.sizzleTremor, gf) + b.hopY;
        }
        drawProjectedSnag2D(
          ctx, snagPtsTmp, shAlpha > 0.01 ? REST_SNAG_SHADOWS[idx] : null, shAlpha,
          baseR, b.sausageShape, b.texMix, b.col, b.knotC, toPxX, toPxY, scale
        );
      } else {
        ctx.fillStyle = rgbCss(b.col);
        drawRoundedCapsule(ctx, b.x, b.y, b.len, TUBE_R * b.scaleY, toPxX, toPxY, scale);
      }
    });

    // Twin pressurized side-seam trim-path steam puffs on BBQ lid latch (4.48 -> 4.80s)
    if (s.latchPuffAmt > 0.01) {
      const uTail = smooth(invLerp(0.24, 1.00, s.latchPuffU));
      const uHead = Math.max(uTail + 0.04, smooth(invLerp(0.00, 0.72, s.latchPuffU)));
      LATCH_PUFF_SPLINES.forEach(sp => {
        sampleSlice(sp, uTail * sp.total, Math.min(1, uHead) * sp.total, puffPts, 14);
        for (let k = 0; k <= 14; k++) puffRads[k] = Math.sin((k / 14) * Math.PI) * 0.90 + 0.15;
        ctx.save();
        ctx.globalAlpha = s.latchPuffAmt * 0.62;
        ctx.fillStyle = '#7A736A';
        drawVariableRibbon2D(ctx, puffPts, 0.015, puffRads, 1.0, 1.0, toPxX, toPxY, scale);
        ctx.restore();
      });
    }

    // 8. Continuous Roll -> Zero-Line Outfit 800 `snags.` (A · Roll Morph | B · Block Bloom)
    if (s.glyphDrawActive) {
      ctx.save();
      ctx.fillStyle = '#14181E';
      MORPH_GLYPHS.forEach((mg, idx) => {
        const m = s.letterMorphs[idx];

        if (m >= 0.998) {
          drawOutfitLetter(ctx, mg, mg.wx, WORD_MID_Y, 1.0, 1.0, toPxX, toPxY, scale);
        } else {
          const srcRing = s.isRoll ? mg.barCellRing : mg.blockCellRing;
          const eX = easeOutQuart(m);
          const eY = easeOutBack(m, s.isRoll ? 0.85 : 0.65);
          const lift = Math.sin(smooth(m) * Math.PI) * (s.isRoll ? 0.065 : 0.08);
          ctx.beginPath();
          for (let k = 0; k < MORPH_OUT_N; k++) {
            const px = lerp(srcRing[k][0], mg.outerRing[k][0], eX);
            const py = lerp(srcRing[k][1], mg.outerRing[k][1], eY) + lift;
            if (k === 0) ctx.moveTo(toPxX(px), toPxY(py));
            else ctx.lineTo(toPxX(px), toPxY(py));
          }
          ctx.closePath();
          if (mg.holeRing && m > 0.22) {
            const hm = easeOutBack(clamp((m - 0.22) / 0.66, 0, 1), 0.65);
            for (let k = 0; k < MORPH_HOLE_N; k++) {
              const hx = mg.holeCenter[0] + (mg.holeRing[k][0] - mg.holeCenter[0]) * hm;
              const hy = mg.holeCenter[1] + (mg.holeRing[k][1] - mg.holeCenter[1]) * hm + lift;
              if (k === 0) ctx.moveTo(toPxX(hx), toPxY(hy));
              else ctx.lineTo(toPxX(hx), toPxY(hy));
            }
            ctx.closePath();
          }
          ctx.fill('evenodd');
        }
      });
      ctx.restore();
    }

    // 9. Modular Loop Ending Return (5.80s -> 6.60s)
    if (s.endingActive) {
      drawEndingReturn(ctx, s, w, h, toPxX, toPxY, scale);
    }

    return s;
  }
  return { DURATION, drawFrame };
})();
