/**
 * =====================================================================
 *  GENERATOR PARTIKEL PROSEDURAL 3D — "THE DANCE OF FOREVER"
 * =====================================================================
 *  Seluruh bentuk kotak musik dibangun murni dari koordinat matematika
 *  (tanpa file model 3D eksternal):
 *    - Bingkai bawah, dinding kisi diamond lattice, ukiran sudut filigree
 *    - Aksen permata ruby, pengait depan bercahaya, kaki & engsel kuningan
 *    - 7 roda gigi mekanis (clockwork) konsentris yang saling mengait
 *    - Tutup dengan ukiran luar & pola mandala sunburst 24 sinar di dalam
 *    - Figur tengah ("couple" waltz / "ballerina" / "monogram") + pita cahaya
 *    - Debu bintang & pantulan lembut lantai obsidian
 *
 *  Kepadatan sudah ditebalkan agar siluet emas & ruby tampak solid,
 *  berkilau hangat, namun tetap tajam dan tidak pecah menjadi putih silau.
 */

(function () {
  const BOX_W = 5.4;
  const BOX_H = 2.08;
  const BOX_D = 3.85;
  const LID_H = 0.46;
  const FOOT_H = 0.25;

  // Palet Warna Utama
  const COL = {
    champagne: [0.96, 0.84, 0.56], // #F5D78E
    gold:      [0.85, 0.64, 0.26], // #D9A441
    amber:     [0.78, 0.49, 0.16], // #C87D28
    ivory:     [1.00, 0.96, 0.88], // #FFF6E0
    rubyCore:  [0.89, 0.25, 0.31], // #E3404F
    rubyDeep:  [0.64, 0.11, 0.18], // #A31C2E
    bronze:    [0.66, 0.43, 0.18], // #A86E2E
    roseGold:  [0.95, 0.72, 0.56]  // #F2B88F
  };

  function jitter(amp) {
    return (Math.random() - 0.5) * 2 * amp;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixColor(c1, c2, t) {
    return [
      c1[0] + (c2[0] - c1[0]) * t,
      c1[1] + (c2[1] - c1[1]) * t,
      c1[2] + (c2[2] - c1[2]) * t
    ];
  }

  /**
   * Helper penampung atribut partikel dinamis
   */
  class ParticleBuilder {
    constructor(densityFactor) {
      this.d = Math.max(0.4, densityFactor || 1.0);
      this.pos = [];
      this.col = [];
      this.size = [];
      this.alpha = [];
      this.birth = [];
      this.phase = [];
      this.scatter = [];
    }

    count(n) {
      return Math.max(1, Math.round(n * this.d));
    }

    add(x, y, z, color, size, alpha, birth, scatterScale = 1.6) {
      this.pos.push(x, y, z);
      this.col.push(color[0], color[1], color[2]);
      this.size.push(size);
      this.alpha.push(alpha);
      this.birth.push(Math.max(0.0, Math.min(0.98, birth)));
      this.phase.push(Math.random() * Math.PI * 2);

      // Arah hambur lembut saat perakitan awal
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = (0.65 + Math.random() * 1.45) * scatterScale;
      this.scatter.push(
        Math.sin(phi) * Math.cos(theta) * r,
        Math.cos(phi) * r + 0.85,
        Math.sin(phi) * Math.sin(theta) * r
      );
    }

    addLine(x1, y1, z1, x2, y2, z2, numPts, colorA, colorB, size, alpha, birthA, birthB, j = 0.014, scatterScale = 1.5) {
      const n = this.count(numPts);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const c = colorB ? mixColor(colorA, colorB, t) : colorA;
        const b = birthB !== undefined ? lerp(birthA, birthB, t) : birthA;
        this.add(
          lerp(x1, x2, t) + jitter(j),
          lerp(y1, y2, t) + jitter(j),
          lerp(z1, z2, t) + jitter(j),
          c,
          size * (0.85 + Math.random() * 0.35),
          alpha * (0.82 + Math.random() * 0.32),
          b,
          scatterScale
        );
      }
    }

    addRectFrame(cx, cy, cz, w, d, nPerUnit, yAmp, color, size, alpha, bStart, bEnd, j = 0.015) {
      const hw = w * 0.5;
      const hd = d * 0.5;
      this.addLine(cx - hw, cy, cz + hd, cx + hw, cy, cz + hd, Math.round(w * nPerUnit), color, COL.champagne, size, alpha, bStart, bStart + (bEnd - bStart) * 0.25, j);
      this.addLine(cx + hw, cy, cz + hd, cx + hw, cy, cz - hd, Math.round(d * nPerUnit), color, COL.ivory, size, alpha, bStart + (bEnd - bStart) * 0.25, bStart + (bEnd - bStart) * 0.5, j);
      this.addLine(cx + hw, cy, cz - hd, cx - hw, cy, cz - hd, Math.round(w * nPerUnit), color, COL.champagne, size, alpha, bStart + (bEnd - bStart) * 0.5, bStart + (bEnd - bStart) * 0.75, j);
      this.addLine(cx - hw, cy, cz - hd, cx - hw, cy, cz + hd, Math.round(d * nPerUnit), color, COL.gold, size, alpha, bStart + (bEnd - bStart) * 0.75, bEnd, j);
      if (yAmp > 0) {
        const extra = this.count(Math.round((w + d) * 4));
        for (let i = 0; i < extra; i++) {
          const edge = Math.floor(Math.random() * 4);
          const u = (Math.random() - 0.5);
          const yy = cy + jitter(yAmp);
          let px = cx, pz = cz;
          if (edge === 0) { px = cx + u * w; pz = cz + hd; }
          else if (edge === 1) { px = cx + u * w; pz = cz - hd; }
          else if (edge === 2) { px = cx + hw; pz = cz + u * d; }
          else { px = cx - hw; pz = cz + u * d; }
          this.add(px + jitter(j), yy, pz + jitter(j), mixColor(COL.amber, COL.ivory, Math.random() * 0.75), size * 0.9, alpha * 0.72, lerp(bStart, bEnd, Math.random()));
        }
      }
    }

    buildGeometry() {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
      geo.setAttribute("aColor", new THREE.Float32BufferAttribute(this.col, 3));
      geo.setAttribute("aSize", new THREE.Float32BufferAttribute(this.size, 1));
      geo.setAttribute("aAlpha", new THREE.Float32BufferAttribute(this.alpha, 1));
      geo.setAttribute("aBirth", new THREE.Float32BufferAttribute(this.birth, 1));
      geo.setAttribute("aPhase", new THREE.Float32BufferAttribute(this.phase, 1));
      geo.setAttribute("aScatter", new THREE.Float32BufferAttribute(this.scatter, 3));
      return geo;
    }
  }

  /**
   * Membangun panel dinding kotak musik lengkap dengan kisi diamond lattice,
   * frame ganda, scroll filigree sudut, & taburan bintang emas
   */
  function addLatticeWall(pb, origin, uAxis, vAxis, nAxis, width, height, cols, rows, birthStart, birthEnd, isFront) {
    const hw = width * 0.5;
    const hh = height * 0.5;

    function worldPt(u, v, n = 0) {
      return [
        origin[0] + uAxis[0] * u + vAxis[0] * v + nAxis[0] * n,
        origin[1] + uAxis[1] * u + vAxis[1] * v + nAxis[1] * n,
        origin[2] + uAxis[2] * u + vAxis[2] * v + nAxis[2] * n
      ];
    }

    const innerW = width - 0.56;
    const innerH = height - 0.44;
    const ihw = innerW * 0.5;
    const ihh = innerH * 0.5;

    // 1. Border frame luar & dalam berlapis tebal
    const borderPairs = [
      [[-hw, -hh], [hw, -hh]], [[hw, -hh], [hw, hh]], [[hw, hh], [-hw, hh]], [[-hw, hh], [-hw, -hh]],
      [[-ihw, -ihh], [ihw, -ihh]], [[ihw, -ihh], [ihw, ihh]], [[ihw, ihh], [-ihw, ihh]], [[-ihw, ihh], [-ihw, -ihh]]
    ];
    borderPairs.forEach((pair, idx) => {
      const a = worldPt(pair[0][0], pair[0][1], 0.02);
      const b = worldPt(pair[1][0], pair[1][1], 0.02);
      const isOuter = idx < 4;
      pb.addLine(
        a[0], a[1], a[2], b[0], b[1], b[2],
        isOuter ? 68 : 54,
        isOuter ? COL.gold : COL.champagne,
        isOuter ? COL.champagne : COL.ivory,
        isOuter ? 0.095 : 0.075,
        isOuter ? 0.62 : 0.54,
        lerp(birthStart, birthEnd, idx * 0.06),
        lerp(birthStart, birthEnd, idx * 0.06 + 0.14),
        0.015
      );
    });

    // 2. Kisi diamond lattice ganda (ketebalan mewah)
    const cellW = innerW / cols;
    const cellH = innerH / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = -ihw + (c + 0.5) * cellW;
        const cy = -ihh + (r + 0.5) * cellH;
        const dx = cellW * 0.5;
        const dy = cellH * 0.5;

        // Kosongkan sedikit ruang tengah di dinding depan untuk pengait (clasp)
        if (isFront && Math.abs(cx) < 0.62 && cy > -0.25 && cy < 0.85) continue;

        const b0 = lerp(birthStart + 0.08, birthEnd - 0.06, (c + r * 0.65) / (cols + rows * 0.65));
        const pts = [
          worldPt(cx, cy + dy, 0.01),
          worldPt(cx + dx, cy, 0.02),
          worldPt(cx, cy - dy, 0.01),
          worldPt(cx - dx, cy, 0.02)
        ];
        for (let k = 0; k < 4; k++) {
          const pA = pts[k];
          const pB = pts[(k + 1) % 4];
          pb.addLine(
            pA[0], pA[1], pA[2], pB[0], pB[1], pB[2],
            18,
            COL.gold,
            COL.champagne,
            0.074,
            0.50,
            b0,
            b0 + 0.06,
            0.014,
            1.1
          );
        }

        // Permata kecil di titik tengah diamond selang-seling
        if ((r + c) % 2 === 0) {
          const mid = worldPt(cx, cy, 0.045);
          const isRuby = (r + c) % 4 === 0 && Math.abs(cx) > 0.7;
          const cnt = pb.count(isRuby ? 9 : 7);
          for (let q = 0; q < cnt; q++) {
            pb.add(
              mid[0] + jitter(0.032),
              mid[1] + jitter(0.032),
              mid[2] + jitter(0.032),
              isRuby ? mixColor(COL.rubyDeep, COL.rubyCore, Math.random()) : COL.ivory,
              isRuby ? 0.095 : 0.072,
              isRuby ? 0.72 : 0.56,
              b0 + 0.04
            );
          }
        }
      }
    }

    // 3. Filigree scroll di 4 sudut panel
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    corners.forEach(([sx, sy]) => {
      const steps = pb.count(24);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const ang = t * Math.PI * 1.9;
        const rad = 0.08 + 0.21 * (1 - t * 0.72);
        const u = sx * (ihw - 0.14 - Math.cos(ang) * rad * 0.9);
        const v = sy * (ihh - 0.12 - Math.sin(ang) * rad * 0.85);
        const p = worldPt(u, v, 0.045);
        pb.add(p[0] + jitter(0.01), p[1] + jitter(0.01), p[2] + jitter(0.01), mixColor(COL.champagne, COL.ivory, t), 0.074, 0.55, birthEnd - 0.08 + t * 0.06);
      }
    });

    // 4. Lapisan latar partikel tipis di dinding supaya siluet kotak terasa berisi (bukan transparan bolong)
    const fillCount = pb.count(Math.round(width * height * 50));
    for (let i = 0; i < fillCount; i++) {
      const u = (Math.random() - 0.5) * innerW;
      const v = (Math.random() - 0.5) * innerH;
      const p = worldPt(u, v, -0.02 + jitter(0.015));
      pb.add(p[0], p[1], p[2], mixColor(COL.bronze, COL.gold, Math.random() * 0.65), 0.056, 0.19, lerp(birthStart, birthEnd, Math.random()));
    }
  }

  /**
   * Membangun permata ruby berkilau berbentuk cabochon / belah ketupat
   */
  function addRubyCabochon(pb, cx, cy, cz, rx, ry, rz, nPts, birth) {
    const cnt = pb.count(nPts);
    for (let i = 0; i < cnt; i++) {
      const u = Math.random();
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = Math.pow(u, 0.45);
      const px = cx + Math.sin(phi) * Math.cos(theta) * rx * r;
      const py = cy + Math.cos(phi) * ry * r;
      const pz = cz + Math.sin(phi) * Math.sin(theta) * rz * r;
      const col = r < 0.42 ? mixColor(COL.rubyCore, [1.0, 0.58, 0.62], 0.45) : mixColor(COL.rubyDeep, COL.rubyCore, Math.random());
      pb.add(px, py, pz, col, 0.088 + (1 - r) * 0.045, 0.72, birth + Math.random() * 0.04, 0.9);
    }
  }

  /**
   * 1. Geometri Kotak Utama (Alas, Dinding Lattice, Kaki, Filigree, Ruby, Clasp, Engsel)
   */
  function createBoxGeometry(density) {
    const pb = new ParticleBuilder(density);
    const hw = BOX_W * 0.5;
    const hh = BOX_H * 0.5;
    const hd = BOX_D * 0.5;

    // Bingkai dasar & atas berlapis-lapis tebal
    pb.addRectFrame(0, -hh, 0, BOX_W + 0.16, BOX_D + 0.16, 36, 0.045, COL.gold, 0.095, 0.62, 0.00, 0.22, 0.016);
    pb.addRectFrame(0, -hh + 0.13, 0, BOX_W + 0.08, BOX_D + 0.08, 34, 0.03, COL.champagne, 0.085, 0.58, 0.04, 0.24, 0.014);
    pb.addRectFrame(0, hh - 0.12, 0, BOX_W + 0.08, BOX_D + 0.08, 34, 0.03, COL.champagne, 0.088, 0.58, 0.16, 0.36, 0.014);
    pb.addRectFrame(0, hh, 0, BOX_W + 0.18, BOX_D + 0.18, 38, 0.04, COL.ivory, 0.098, 0.66, 0.20, 0.42, 0.015);

    // Alas dasar penuh (bawah & lantai dalam hangat)
    const baseFill = pb.count(680);
    for (let i = 0; i < baseFill; i++) {
      const px = (Math.random() - 0.5) * BOX_W;
      const pz = (Math.random() - 0.5) * BOX_D;
      const distC = Math.hypot(px / hw, pz / hd);
      pb.add(px, -hh + 0.04 + jitter(0.025), pz, mixColor(COL.bronze, COL.gold, 1 - distC * 0.6), 0.068, 0.28, Math.random() * 0.22);
    }

    // Dinding dalam velvet emas hangat di bawah roda gigi
    const innerFloorY = hh - 0.56;
    const velvetFill = pb.count(950);
    for (let i = 0; i < velvetFill; i++) {
      const px = (Math.random() - 0.5) * (BOX_W - 0.35);
      const pz = (Math.random() - 0.5) * (BOX_D - 0.35);
      const distC = Math.hypot(px / (hw * 0.9), pz / (hd * 0.9));
      const c = mixColor(COL.ivory, COL.amber, Math.min(1, distC * 1.15));
      pb.add(px, innerFloorY + jitter(0.02), pz, c, 0.072, distC < 0.45 ? 0.52 : 0.25, 0.18 + Math.random() * 0.26);
    }

    // 4 Dinding Lattice
    addLatticeWall(pb, [0, 0, hd], [1, 0, 0], [0, 1, 0], [0, 0, 1], BOX_W, BOX_H, 8, 3, 0.18, 0.72, true);   // Depan
    addLatticeWall(pb, [0, 0, -hd], [-1, 0, 0], [0, 1, 0], [0, 0, -1], BOX_W, BOX_H, 8, 3, 0.24, 0.76, false); // Belakang
    addLatticeWall(pb, [hw, 0, 0], [0, 0, -1], [0, 1, 0], [1, 0, 0], BOX_D, BOX_H, 6, 3, 0.22, 0.74, false);  // Kanan
    addLatticeWall(pb, [-hw, 0, 0], [0, 0, 1], [0, 1, 0], [-1, 0, 0], BOX_D, BOX_H, 6, 3, 0.22, 0.74, false); // Kiri

    // 4 Pilaster Kolom Sudut + Cabochon Ruby Sudut
    const cornerSigns = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    cornerSigns.forEach(([sx, sz], idx) => {
      const cx = sx * (hw + 0.05);
      const cz = sz * (hd + 0.05);
      // 3 untaian vertikal berkilau agar sudut benar-benar kokoh
      for (let off = -1; off <= 1; off++) {
        pb.addLine(
          cx + off * 0.045, -hh - 0.04, cz,
          cx + off * 0.045, hh + 0.04, cz,
          44,
          COL.gold,
          COL.ivory,
          off === 0 ? 0.105 : 0.072,
          off === 0 ? 0.68 : 0.45,
          0.12 + idx * 0.06,
          0.48 + idx * 0.06,
          0.012
        );
      }
      // Kaki bundar/cabriole mewah di bawah tiap sudut
      const fx = sx * (hw - 0.24);
      const fz = sz * (hd - 0.22);
      const footPts = pb.count(135);
      for (let i = 0; i < footPts; i++) {
        const t = i / footPts;
        const ang = Math.random() * Math.PI * 2;
        const r = (0.14 + 0.11 * Math.sin(t * Math.PI)) * (0.68 + Math.random() * 0.36);
        const fy = -hh - t * FOOT_H;
        pb.add(fx + Math.cos(ang) * r, fy, fz + Math.sin(ang) * r, mixColor(COL.amber, COL.champagne, 1 - t * 0.4), 0.078, 0.52, 0.05 + t * 0.1);
      }
      // Ruby cabochon besar di setiap sudut bawah & atas
      addRubyCabochon(pb, cx + sx * 0.04, -hh + 0.16, cz + sz * 0.04, 0.13, 0.13, 0.13, 62, 0.55);
      addRubyCabochon(pb, cx + sx * 0.04, hh - 0.16, cz + sz * 0.04, 0.12, 0.12, 0.12, 54, 0.60);
    });

    // Rangkaian permata ruby halus di sepanjang apron bawah depan/samping
    for (let x = -hw + 0.65; x <= hw - 0.65; x += 0.68) {
      addRubyCabochon(pb, x, -hh + 0.065, hd + 0.11, 0.085, 0.065, 0.065, 26, 0.58 + Math.abs(x) * 0.04);
      addRubyCabochon(pb, x, -hh + 0.065, -hd - 0.11, 0.075, 0.055, 0.055, 18, 0.62);
    }
    for (let z = -hd + 0.62; z <= hd - 0.62; z += 0.65) {
      addRubyCabochon(pb, hw + 0.11, -hh + 0.065, z, 0.065, 0.065, 0.085, 22, 0.60);
      addRubyCabochon(pb, -hw - 0.11, -hh + 0.065, z, 0.065, 0.065, 0.085, 22, 0.60);
    }

    // Pengait depan (Ornate Shield Clasp + Ruby + Keyhole bercahaya)
    const claspY = 0.28;
    const claspZ = hd + 0.14;
    const claspSteps = pb.count(130);
    for (let i = 0; i < claspSteps; i++) {
      const t = (i / claspSteps) * Math.PI * 2;
      const sx = Math.sin(t) * 0.44 * (0.85 + 0.15 * Math.cos(t * 2));
      const sy = Math.cos(t) * 0.52 - 0.06 * Math.abs(Math.sin(t));
      pb.add(sx + jitter(0.014), claspY + sy + jitter(0.014), claspZ + jitter(0.015), mixColor(COL.champagne, COL.ivory, 0.55), 0.092, 0.72, 0.68 + (i / claspSteps) * 0.15);
    }
    // Isi emas halus & bingkai kedua clasp
    const claspInner = pb.count(90);
    for (let i = 0; i < claspInner; i++) {
      const t = (i / claspInner) * Math.PI * 2;
      pb.add(Math.sin(t) * 0.29, claspY + Math.cos(t) * 0.35, claspZ + 0.03, COL.gold, 0.08, 0.58, 0.74);
    }
    // Permata Ruby besar di tengah pengait
    addRubyCabochon(pb, 0, claspY + 0.13, claspZ + 0.07, 0.15, 0.16, 0.09, 105, 0.78);
    // Lubang kunci putih-emas menyala tepat di bawah permata
    for (let i = 0; i < pb.count(36); i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.random() * 0.065;
      pb.add(Math.cos(a) * rr, claspY - 0.11 + Math.sin(a) * rr, claspZ + 0.08, COL.ivory, 0.082, 0.85, 0.84);
    }
    pb.addLine(0, claspY - 0.13, claspZ + 0.08, 0, claspY - 0.33, claspZ + 0.08, 22, COL.ivory, COL.champagne, 0.075, 0.78, 0.84, 0.90, 0.01);

    // 2 Engsel kuningan belakang (sejajar sumbu putar tutup)
    [-1.45, 1.45].forEach((hx) => {
      const hingePts = pb.count(95);
      for (let i = 0; i < hingePts; i++) {
        const u = (Math.random() - 0.5) * 0.68;
        const a = Math.random() * Math.PI * 2;
        pb.add(hx + u, hh + Math.sin(a) * 0.09, -hd + Math.cos(a) * 0.09, mixColor(COL.gold, COL.ivory, 0.4), 0.078, 0.64, 0.52);
      }
    });

    return pb.buildGeometry();
  }

  /**
   * 2. Geometri Tutup Kotak (Asal koordinat lokal tepat di garis engsel belakang (0, 0, 0))
   *    Saat `rotation.x = 0`, tutup menutup dari `z = 0` ke `z = +BOX_D`.
   *    Saat `rotation.x < 0` (~ -104°), tutup membuka ke atas & menghadap kamera!
   */
  function createLidGeometry(density) {
    const pb = new ParticleBuilder(density);
    const hw = BOX_W * 0.5 + 0.09;
    const centerZ = BOX_D * 0.5;
    const hd = BOX_D * 0.5 + 0.09;

    // Frame bawah tutup (menempel bibir kotak) & bingkai atas agak meruncing (beveled dome)
    pb.addRectFrame(0, 0.02, centerZ, hw * 2, hd * 2, 36, 0.025, COL.champagne, 0.094, 0.64, 0.34, 0.58, 0.014);
    pb.addRectFrame(0, LID_H * 0.55, centerZ, hw * 1.94, hd * 1.94, 34, 0.02, COL.gold, 0.088, 0.56, 0.38, 0.62, 0.014);
    pb.addRectFrame(0, LID_H, centerZ, hw * 1.72, hd * 1.70, 32, 0.025, COL.ivory, 0.092, 0.62, 0.42, 0.68, 0.015);

    // Garis bevel sudut diagonal menghubungkan bibir bawah ke puncak tutup
    const cB = [[-hw, centerZ - hd], [hw, centerZ - hd], [hw, centerZ + hd], [-hw, centerZ + hd]];
    const cT = [[-hw * 0.86, centerZ - hd * 0.85], [hw * 0.86, centerZ - hd * 0.85], [hw * 0.86, centerZ + hd * 0.85], [-hw * 0.86, centerZ + hd * 0.85]];
    for (let i = 0; i < 4; i++) {
      pb.addLine(cB[i][0], 0.02, cB[i][1], cT[i][0], LID_H, cT[i][1], 24, COL.gold, COL.ivory, 0.084, 0.58, 0.44, 0.62, 0.012);
    }

    // Panel luar atas (inlay bintang & kisi halus emas + permata tengah ruby)
    const outerGrid = pb.count(650);
    for (let i = 0; i < outerGrid; i++) {
      const u = (Math.random() - 0.5) * hw * 1.65;
      const v = (Math.random() - 0.5) * hd * 1.62;
      const domeY = LID_H + 0.04 * (1 - Math.min(1, (u * u) / (hw * hw) + (v * v) / (hd * hd)));
      pb.add(u, domeY + jitter(0.015), centerZ + v, mixColor(COL.amber, COL.champagne, Math.random()), 0.068, 0.34, 0.42 + Math.random() * 0.35);
    }
    addRubyCabochon(pb, 0, LID_H + 0.07, centerZ, 0.16, 0.08, 0.16, 75, 0.68);

    // ── MANDALA / SUNBURST EMAS DI BAGIAN DALAM TUTUP (y ≈ 0.03) ──────
    // Bagian inilah yang terpampang megah ketika tutup terbuka!
    const mandalaY = 0.035;
    const maxR = Math.min(hw, hd) * 0.84;

    // Bingkai dalam persegi panjang berukir
    pb.addRectFrame(0, mandalaY, centerZ, hw * 1.66, hd * 1.62, 32, 0.01, COL.champagne, 0.082, 0.58, 0.45, 0.68, 0.01);

    // 3 Cincin konsentris halus
    [0.24, 0.56, 0.90, 1.0].forEach((rf, idx) => {
      const r = maxR * rf;
      const segs = pb.count(idx === 3 ? 210 : 160);
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        const wobble = idx === 2 ? Math.sin(a * 16) * 0.04 : 0;
        const rr = r + wobble;
        pb.add(
          Math.cos(a) * rr,
          mandalaY + jitter(0.01),
          centerZ + Math.sin(a) * rr,
          idx === 0 || idx === 3 ? COL.ivory : COL.champagne,
          idx === 3 ? 0.095 : 0.078,
          idx === 0 ? 0.78 : 0.58,
          0.48 + rf * 0.25,
          0.9
        );
      }
    });

    // 24 Sinar Sunburst meruncing dari inti mandala
    for (let rIdx = 0; rIdx < 24; rIdx++) {
      const ang = (rIdx / 24) * Math.PI * 2;
      const isMajor = rIdx % 2 === 0;
      const rIn = maxR * 0.14;
      const rOut = maxR * (isMajor ? 0.98 : 0.74);
      pb.addLine(
        Math.cos(ang) * rIn, mandalaY, centerZ + Math.sin(ang) * rIn,
        Math.cos(ang) * rOut, mandalaY, centerZ + Math.sin(ang) * rOut,
        isMajor ? 28 : 18,
        COL.ivory,
        COL.gold,
        isMajor ? 0.088 : 0.068,
        isMajor ? 0.66 : 0.45,
        0.48,
        0.78,
        0.01
      );
    }

    // 12 Kelopak lotus melengkung lembut di cincin tengah
    for (let p = 0; p < 12; p++) {
      const baseA = (p / 12) * Math.PI * 2;
      const steps = pb.count(36);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const span = Math.sin(t * Math.PI) * 0.22;
        const rad = maxR * (0.28 + t * 0.60);
        [-1, 1].forEach((side) => {
          const a = baseA + side * span;
          pb.add(
            Math.cos(a) * rad,
            mandalaY - 0.01,
            centerZ + Math.sin(a) * rad,
            mixColor(COL.champagne, COL.ivory, t * 0.7),
            0.072,
            0.54,
            0.52 + t * 0.24
          );
        });
      }
    }

    // Inti cahaya lembut di pusat mandala + taburan bintang sudut tutup
    const corePts = pb.count(220);
    for (let i = 0; i < corePts; i++) {
      const rr = Math.pow(Math.random(), 0.7) * maxR * 0.22;
      const a = Math.random() * Math.PI * 2;
      pb.add(Math.cos(a) * rr, mandalaY - 0.012, centerZ + Math.sin(a) * rr, mixColor(COL.ivory, COL.champagne, rr / (maxR * 0.24)), 0.092, 0.72, 0.45);
    }
    const cornerDots = pb.count(360);
    for (let i = 0; i < cornerDots; i++) {
      const px = (Math.random() - 0.5) * hw * 1.56;
      const pz = (Math.random() - 0.5) * hd * 1.52;
      if (Math.hypot(px, pz) > maxR * 0.94) {
        pb.add(px, mandalaY, centerZ + pz, mixColor(COL.gold, COL.champagne, Math.random()), 0.068, 0.46, 0.58 + Math.random() * 0.25);
      }
    }

    return pb.buildGeometry();
  }

  /**
   * 3. Geometri Satu Roda Gigi Clockwork (dengan gigi realistis, jari-jari, rim, & hub)
   */
  function createGearGeometry(radius, teeth, density, tint) {
    const pb = new ParticleBuilder(density);
    const toothDepth = Math.min(0.11, radius * 0.16);
    const innerR = radius - toothDepth;

    // Profil luar bergigi
    const edgeSteps = pb.count(Math.round(teeth * 14));
    for (let i = 0; i < edgeSteps; i++) {
      const t = i / edgeSteps;
      const ang = t * Math.PI * 2;
      const toothPhase = (t * teeth) % 1;
      const r = toothPhase < 0.48 ? radius : innerR;
      const nextEdge = (toothPhase < 0.04 || Math.abs(toothPhase - 0.48) < 0.04);
      const col = mixColor(tint, COL.ivory, nextEdge ? 0.65 : 0.25);
      pb.add(Math.cos(ang) * r, jitter(0.014), Math.sin(ang) * r, col, 0.082, 0.68, t * 0.6, 0.7);
      // Ketebalan 3D sedikit di bawah rim
      if (i % 2 === 0) {
        pb.add(Math.cos(ang) * r, -0.055, Math.sin(ang) * r, mixColor(COL.bronze, tint, 0.5), 0.072, 0.42, t * 0.6, 0.7);
      }
    }

    // Ring dalam & ring hub pusat
    [innerR * 0.78, innerR * 0.26].forEach((rr, idx) => {
      const n = pb.count(Math.round(rr * 95));
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        pb.add(Math.cos(a) * rr, jitter(0.01), Math.sin(a) * rr, idx === 1 ? COL.ivory : COL.champagne, 0.078, idx === 1 ? 0.78 : 0.56, 0.35 + (i / n) * 0.4, 0.6);
      }
    });

    // Jari-jari roda gigi (spokes)
    const spokes = radius > 0.72 ? 6 : 5;
    for (let s = 0; s < spokes; s++) {
      const a = (s / spokes) * Math.PI * 2;
      pb.addLine(
        Math.cos(a) * (innerR * 0.26), 0, Math.sin(a) * (innerR * 0.26),
        Math.cos(a) * (innerR * 0.78), 0, Math.sin(a) * (innerR * 0.78),
        Math.max(10, Math.round(innerR * 28)),
        COL.champagne,
        tint,
        0.076,
        0.58,
        0.3,
        0.75,
        0.01,
        0.5
      );
    }

    // Poros permata kecil tengah
    addRubyCabochon(pb, 0, 0.02, 0, innerR * 0.14, 0.06, innerR * 0.14, 34, 0.7);

    return pb.buildGeometry();
  }

  /**
   * 4. Geometri 7 Roda Gigi Saling Mengait di Dasar Dalam Kotak
   */
  function createClockworkSpecs() {
    const baseY = BOX_H * 0.5 - 0.36;
    const specs = [
      // Roda utama besar di pusat tepat di bawah penari
      { x: 0.0,   y: baseY,        z: 0.0,   r: 0.92, teeth: 20, speed:  0.42, tint: COL.champagne },
      // Roda kiri & kanan mengait presisi pada roda utama (jarak ≈ r1 + r2)
      { x: -1.58, y: baseY + 0.03, z: 0.16,  r: 0.68, teeth: 15, speed: -0.56, tint: COL.gold },
      { x:  1.58, y: baseY + 0.03, z: -0.16, r: 0.68, teeth: 15, speed: -0.56, tint: COL.gold },
      // Roda sudut depan/belakang (jarak ≈ 1.40 ke pusat)
      { x: -0.91, y: baseY - 0.04, z: -1.06, r: 0.52, teeth: 12, speed:  0.70, tint: COL.amber },
      { x:  0.91, y: baseY - 0.04, z:  1.06, r: 0.50, teeth: 11, speed:  0.76, tint: COL.roseGold },
      // Roda mini aksen mengait ke roda samping
      { x: -1.86, y: baseY - 0.06, z: -0.84, r: 0.36, teeth: 9,  speed: -0.92, tint: COL.champagne },
      { x:  1.86, y: baseY - 0.06, z:  0.84, r: 0.38, teeth: 9,  speed: -0.88, tint: COL.amber }
    ];
    return specs;
  }

  /**
   * 5. Figur Tengah Romantis: "couple" | "ballerina" | "monogram"
   */
  function createCoupleGeometry(density) {
    const pb = new ParticleBuilder(density);

    // Panggung cakram cahaya tipis di kaki mereka
    const basePts = pb.count(300);
    for (let i = 0; i < basePts; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.pow(Math.random(), 0.55) * 0.78;
      pb.add(Math.cos(a) * r, jitter(0.025), Math.sin(a) * r, mixColor(COL.ivory, COL.champagne, r / 0.78), 0.078, 0.56, Math.random() * 0.25, 0.8);
    }

    // ── Figur 1: Perempuan dengan gaun waltz mengembang berlipit (kiri sedikit miring) ──
    const fx = -0.26;
    // Rok gaun berlapis 18 lipatan spiral
    const skirtH = 1.18;
    const ribs = 18;
    for (let k = 0; k < ribs; k++) {
      const baseA = (k / ribs) * Math.PI * 2;
      const steps = pb.count(28);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps; // 0 = hem bawah, 1 = pinggang
        const y = 0.06 + t * skirtH;
        const radius = (0.72 * Math.pow(1 - t, 0.78) + 0.14) * (1 + 0.12 * Math.sin(t * 7 + k));
        const swirl = baseA + (1 - t) * 0.65;
        const px = fx + Math.cos(swirl) * radius + (1 - t) * 0.05;
        const pz = Math.sin(swirl) * radius * 0.92;
        const c = mixColor(COL.ivory, k % 3 === 0 ? COL.roseGold : COL.champagne, 1 - t * 0.65);
        pb.add(px + jitter(0.015), y, pz + jitter(0.015), c, 0.088, 0.58 + (1 - t) * 0.22, t * 0.55, 1.0);
      }
    }
    // Keliman bawah gaun ekstra berkilau
    const hemPts = pb.count(280);
    for (let i = 0; i < hemPts; i++) {
      const a = (i / hemPts) * Math.PI * 2;
      const r = 0.74 + Math.sin(a * 9) * 0.06;
      pb.add(fx + Math.cos(a) * r, 0.08 + Math.sin(a * 9) * 0.04, Math.sin(a) * r * 0.92, COL.ivory, 0.095, 0.72, 0.08 + Math.random() * 0.18, 0.9);
    }

    // Pinggang & bodice ramping + bahu + kepala & sanggul
    const torsoPts = pb.count(340);
    for (let i = 0; i < torsoPts; i++) {
      const t = Math.random();
      const y = 1.24 + t * 0.58;
      const r = 0.11 + Math.abs(t - 0.35) * 0.12;
      const a = Math.random() * Math.PI * 2;
      pb.add(fx + Math.cos(a) * r - t * 0.06, y, Math.sin(a) * r * 0.78, mixColor(COL.champagne, COL.ivory, 0.6), 0.082, 0.66, 0.45 + t * 0.2);
    }
    // Kepala perempuan + rambut sanggul
    const fHead = [fx - 0.12, 2.02, 0.02];
    const hPts = pb.count(170);
    for (let i = 0; i < hPts; i++) {
      const a = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      const r = 0.135;
      pb.add(fHead[0] + Math.sin(p) * Math.cos(a) * r, fHead[1] + Math.cos(p) * r * 1.12, fHead[2] + Math.sin(p) * Math.sin(a) * r, COL.ivory, 0.086, 0.76, 0.66);
    }
    for (let i = 0; i < pb.count(45); i++) {
      const a = Math.random() * Math.PI * 2;
      pb.add(fHead[0] - 0.13 + Math.cos(a) * 0.06, fHead[1] + 0.04 + Math.sin(a) * 0.06, fHead[2] + jitter(0.05), COL.champagne, 0.08, 0.68, 0.7);
    }

    // ── Figur 2: Pasangan (kanan, sedikit lebih tinggi, condong memeluk) ──
    const mx = 0.31;
    // Kaki & jas panjang bagian bawah
    pb.addLine(mx - 0.07, 0.04, 0.05, mx - 0.02, 0.96, 0.02, 42, COL.gold, COL.champagne, 0.088, 0.64, 0.12, 0.42, 0.028);
    pb.addLine(mx + 0.14, 0.04, -0.08, mx + 0.06, 0.96, 0.0, 42, COL.gold, COL.champagne, 0.088, 0.64, 0.14, 0.44, 0.028);
    // Bahu & dada jas
    const suitPts = pb.count(420);
    for (let i = 0; i < suitPts; i++) {
      const t = Math.random();
      const y = 0.96 + t * 0.96;
      const w = 0.14 + Math.pow(t, 0.8) * 0.16;
      const a = Math.random() * Math.PI * 2;
      pb.add(mx + Math.cos(a) * w - t * 0.08, y, Math.sin(a) * w * 0.65, mixColor(COL.amber, COL.ivory, 0.48 + t * 0.3), 0.085, 0.66, 0.35 + t * 0.32);
    }
    // Kepala pasangan
    const mHead = [mx - 0.09, 2.15, -0.02];
    for (let i = 0; i < hPts; i++) {
      const a = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      const r = 0.145;
      pb.add(mHead[0] + Math.sin(p) * Math.cos(a) * r, mHead[1] + Math.cos(p) * r * 1.15, mHead[2] + Math.sin(p) * Math.sin(a) * r, COL.ivory, 0.088, 0.78, 0.7);
    }

    // Lengan waltz yang saling terhubung manis
    pb.addLine(fx + 0.06, 1.66, 0.04, mx - 0.14, 1.62, 0.05, 28, COL.ivory, COL.champagne, 0.078, 0.72, 0.68, 0.80, 0.015);
    // Tangan terangkat bersama di sisi luar
    pb.addLine(fx - 0.14, 1.66, 0.04, -0.58, 1.88, 0.14, 24, COL.champagne, COL.ivory, 0.078, 0.72, 0.72, 0.85, 0.015);
    pb.addLine(mx + 0.15, 1.76, -0.02, -0.58, 1.88, 0.14, 34, COL.champagne, COL.ivory, 0.072, 0.65, 0.72, 0.88, 0.016);
    // Inti kilau kecil di tangan yang bertautan
    addRubyCabochon(pb, -0.58, 1.88, 0.14, 0.06, 0.06, 0.06, 20, 0.86);

    // Pita spiral cahaya emas ganda melingkari pasangan ke atas
    const spiralPts = pb.count(680);
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < spiralPts * 0.5; i++) {
        const t = i / (spiralPts * 0.5);
        const ang = t * Math.PI * 5.2 + s * Math.PI;
        const rad = 0.88 + Math.sin(t * Math.PI) * 0.34 - t * 0.28;
        const y = 0.08 + t * 2.58;
        const c = s === 0 ? mixColor(COL.champagne, COL.ivory, t) : mixColor(COL.roseGold, COL.champagne, t);
        pb.add(Math.cos(ang) * rad + jitter(0.03), y + jitter(0.03), Math.sin(ang) * rad + jitter(0.03), c, 0.076 + Math.random() * 0.035, (1 - Math.abs(t - 0.5) * 1.4) * 0.58, t * 0.9, 1.4);
      }
    }

    return pb.buildGeometry();
  }

  function createBallerinaGeometry(density) {
    const pb = new ParticleBuilder(density);

    // Tutu bertumpuk berkilau
    const tutuPts = pb.count(1300);
    for (let i = 0; i < tutuPts; i++) {
      const a = Math.random() * Math.PI * 2;
      const rr = Math.pow(Math.random(), 0.5) * 0.95;
      const wave = Math.sin(a * 12) * 0.07 * (rr / 0.95);
      const y = 1.02 + wave + (1 - rr / 0.95) * 0.14 + jitter(0.02);
      pb.add(Math.cos(a) * rr, y, Math.sin(a) * rr, mixColor(COL.ivory, COL.roseGold, rr * 0.72), 0.086, 0.62, 0.2 + rr * 0.35);
    }

    // Kaki en pointe
    pb.addLine(0, 0.02, 0, 0, 1.05, 0, 56, COL.champagne, COL.ivory, 0.086, 0.72, 0.05, 0.3, 0.022);
    // Kaki arabesque terangkat lembut
    pb.addLine(0, 1.0, 0, 0.62, 0.72, -0.35, 38, COL.ivory, COL.champagne, 0.078, 0.64, 0.25, 0.48, 0.02);

    // Bodice ramping
    for (let i = 0; i < pb.count(300); i++) {
      const t = Math.random();
      const y = 1.12 + t * 0.58;
      const r = 0.095 + Math.abs(t - 0.3) * 0.09;
      const a = Math.random() * Math.PI * 2;
      pb.add(Math.cos(a) * r, y, Math.sin(a) * r * 0.85, COL.ivory, 0.082, 0.68, 0.42 + t * 0.2);
    }

    // Kepala & tiara ruby kecil
    for (let i = 0; i < pb.count(180); i++) {
      const a = Math.random() * Math.PI * 2;
      const p = Math.acos(2 * Math.random() - 1);
      pb.add(Math.sin(p) * Math.cos(a) * 0.13, 1.9 + Math.cos(p) * 0.15, Math.sin(p) * Math.sin(a) * 0.13, COL.ivory, 0.088, 0.76, 0.65);
    }
    addRubyCabochon(pb, 0, 2.08, 0.06, 0.055, 0.06, 0.055, 24, 0.78);

    // Lengan en couronne membentuk oval anggun di atas kepala
    for (let side of [-1, 1]) {
      const steps = pb.count(44);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = side * Math.sin(t * Math.PI) * 0.42;
        const y = 1.62 + t * 0.74;
        const z = Math.sin(t * Math.PI) * 0.08;
        pb.add(x, y, z, mixColor(COL.champagne, COL.ivory, t), 0.078, 0.7, 0.58 + t * 0.22);
      }
    }

    // Pita stardust spiral
    const sp = pb.count(460);
    for (let i = 0; i < sp; i++) {
      const t = i / sp;
      const ang = t * Math.PI * 4.5;
      const rad = 0.72 + Math.sin(t * Math.PI) * 0.35;
      pb.add(Math.cos(ang) * rad, 0.1 + t * 2.4, Math.sin(ang) * rad, mixColor(COL.champagne, COL.ivory, t), 0.075, 0.52, t * 0.88);
    }

    return pb.buildGeometry();
  }

  function createMonogramGeometry(density, initials, age) {
    const pb = new ParticleBuilder(density);

    // Render teks ke canvas offscreen lalu sample koordinat pikselnya
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#fff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = '600 108px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(String(initials || "M & A"), 256, age ? 106 : 128);

    if (age) {
      ctx.font = 'italic 48px "Cormorant Garamond", Georgia, serif';
      ctx.fillText(String(age), 256, 188);
    }

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const step = density > 1.0 ? 2 : 3;
    for (let y = 0; y < canvas.height; y += step) {
      for (let x = 0; x < canvas.width; x += step) {
        const idx = (y * canvas.width + x) * 4;
        if (img[idx] > 110) {
          const px = ((x / canvas.width) - 0.5) * 3.1;
          const py = 1.25 - ((y / canvas.height) - 0.5) * 1.55;
          const pz = jitter(0.055);
          pb.add(px, py, pz, mixColor(COL.champagne, COL.ivory, 0.65), 0.088, 0.72, 0.25 + (x / canvas.width) * 0.55, 1.0);
        }
      }
    }

    // Karangan bunga / cincin daun emas mengelilingi monogram
    for (let i = 0; i < pb.count(260); i++) {
      const a = (i / pb.count(260)) * Math.PI * 2;
      if (Math.abs(Math.sin(a)) > 0.94 && a > Math.PI * 0.2 && a < Math.PI * 0.8) continue;
      const rx = 1.48;
      const ry = 0.96;
      pb.add(Math.cos(a) * rx, 1.22 + Math.sin(a) * ry, jitter(0.03), mixColor(COL.gold, COL.champagne, Math.random()), 0.082, 0.56, Math.random() * 0.6);
    }

    return pb.buildGeometry();
  }

  /**
   * 6. Partikel Ambient Stardust / Embers yang melayang lembut ke atas
   */
  function createEmbersGeometry(density) {
    const count = Math.round(1450 * density);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const alpha = new Float32Array(count);
    const phase = new Float32Array(count);
    const speed = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const rad = 0.4 + Math.pow(Math.random(), 0.7) * 8.6;
      const ang = Math.random() * Math.PI * 2;
      pos[i * 3]     = Math.cos(ang) * rad;
      pos[i * 3 + 1] = -2.2 + Math.random() * 9.8;
      pos[i * 3 + 2] = Math.sin(ang) * rad;

      const isRuby = Math.random() < 0.09;
      const c = isRuby
        ? mixColor(COL.rubyDeep, COL.rubyCore, Math.random())
        : mixColor(COL.gold, COL.ivory, Math.random() * 0.85);
      col[i * 3]     = c[0];
      col[i * 3 + 1] = c[1];
      col[i * 3 + 2] = c[2];

      size[i] = 0.045 + Math.pow(Math.random(), 2.2) * 0.16;
      alpha[i] = 0.24 + Math.random() * 0.56;
      phase[i] = Math.random() * Math.PI * 2;
      speed[i] = 0.12 + Math.random() * 0.32;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aAlpha", new THREE.BufferAttribute(alpha, 1));
    geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
    geo.setAttribute("aSpeed", new THREE.BufferAttribute(speed, 1));
    return geo;
  }

  /**
   * 7. Pantulan Ghost Partikel Halus di Bawah Lantai Obsidian
   */
  function createFloorReflectionGeometry(density) {
    const pb = new ParticleBuilder(density * 0.52);
    const floorY = -BOX_H * 0.5 - FOOT_H;
    const hw = BOX_W * 0.5;
    const hd = BOX_D * 0.5;

    pb.addRectFrame(0, floorY - 0.12, 0, BOX_W + 0.12, BOX_D + 0.12, 24, 0.02, COL.amber, 0.09, 0.22, 0.08, 0.36, 0.03);
    pb.addRectFrame(0, floorY - 0.55, 0, BOX_W + 0.08, BOX_D + 0.08, 18, 0.04, COL.gold, 0.08, 0.13, 0.16, 0.5, 0.04);

    // Beberapa pantulan permata ruby samar
    for (let x = -hw + 0.7; x <= hw - 0.7; x += 0.85) {
      pb.add(x, floorY - 0.18, hd + 0.1, COL.rubyDeep, 0.11, 0.20, 0.55);
    }

    const dots = pb.count(280);
    for (let i = 0; i < dots; i++) {
      const side = Math.floor(Math.random() * 4);
      const u = Math.random() - 0.5;
      const drop = Math.random() * 1.15;
      let px = 0, pz = 0;
      if (side === 0) { px = u * BOX_W; pz = hd; }
      else if (side === 1) { px = u * BOX_W; pz = -hd; }
      else if (side === 2) { px = hw; pz = u * BOX_D; }
      else { px = -hw; pz = u * BOX_D; }
      const fade = 1 - drop / 1.15;
      pb.add(px + jitter(0.06), floorY - 0.12 - drop, pz + jitter(0.06), mixColor(COL.bronze, COL.champagne, fade), 0.075, 0.16 * fade, 0.25 + Math.random() * 0.45);
    }

    return pb.buildGeometry();
  }

  /**
   * 8. Fallback Tekstur Polaroid Artistik (Jika file `assets/photos/XX.jpg` belum dimasukkan)
   */
  function generateFallbackPhotoDataURL(photo, index) {
    const w = 640;
    const h = 800;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");

    // Latar malam obsidian hangat
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.5, h * 0.72);
    if (index % 2 === 0) {
      grad.addColorStop(0, "#3a2716");
      grad.addColorStop(0.55, "#191114");
      grad.addColorStop(1, "#090709");
    } else {
      grad.addColorStop(0, "#34151c");
      grad.addColorStop(0.55, "#160e14");
      grad.addColorStop(1, "#080608");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Taburan bintang emas
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 97 + index * 53) % 580) + 30;
      const sy = ((i * 131 + index * 89) % 560) + 40;
      const sr = (i % 5 === 0) ? 2.6 : 1.3;
      ctx.fillStyle = `rgba(245, 215, 142, ${0.22 + (i % 7) * 0.08})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ilustrasi minimalis garis emas sesuai motif
    ctx.strokeStyle = "rgba(245, 215, 142, 0.85)";
    ctx.fillStyle = "rgba(245, 215, 142, 0.16)";
    ctx.lineWidth = 2.6;
    const cx = w * 0.5;
    const cy = h * 0.42;

    ctx.save();
    const motif = photo.motif || ["moon", "star", "constellation", "spark", "lantern", "heart"][index % 6];
    if (motif === "moon") {
      ctx.beginPath();
      ctx.arc(cx, cy, 88, 0.4, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 28, cy - 16, 72, 0.65, Math.PI * 1.72);
      ctx.stroke();
    } else if (motif === "heart") {
      ctx.beginPath();
      ctx.moveTo(cx, cy + 78);
      ctx.bezierCurveTo(cx - 120, cy + 8, cx - 108, cy - 92, cx, cy - 34);
      ctx.bezierCurveTo(cx + 108, cy - 92, cx + 120, cy + 8, cx, cy + 78);
      ctx.fill();
      ctx.stroke();
    } else if (motif === "constellation") {
      const pts = [[cx - 95, cy + 28], [cx - 34, cy - 42], [cx + 26, cy - 10], [cx + 88, cy - 62], [cx + 62, cy + 44]];
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
      ctx.stroke();
      pts.forEach((p) => {
        ctx.fillStyle = "#FFF6E0";
        ctx.beginPath();
        ctx.arc(p[0], p[1], 6, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (motif === "lantern") {
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(cx - 46, cy - 66, 92, 118, 22) : ctx.rect(cx - 46, cy - 66, 92, 118);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 22, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 246, 224, 0.55)";
      ctx.fill();
      ctx.strokeStyle = "rgba(245, 215, 142, 0.4)";
      ctx.beginPath();
      ctx.moveTo(cx, cy - 66);
      ctx.lineTo(cx, cy - 140);
      ctx.stroke();
    } else if (motif === "star") {
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? (i % 4 === 0 ? 105 : 64) : 22;
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // spark
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const rOut = i % 2 === 0 ? 96 : 52;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Bingkai halus dalam foto
    ctx.strokeStyle = "rgba(245, 215, 142, 0.34)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(32, 32, w - 64, h - 64);

    // Teks penanda slot foto
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(245, 215, 142, 0.68)";
    ctx.font = '400 18px "Inter", sans-serif';
    ctx.fillText((photo.date || `MOMEN 0${index + 1}`).toUpperCase(), cx, h - 134);

    ctx.fillStyle = "#FFF6E0";
    ctx.font = '500 38px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(photo.title || `Kenangan ${index + 1}`, cx, h - 88);

    ctx.fillStyle = "rgba(245, 215, 142, 0.42)";
    ctx.font = 'italic 19px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(`Simpan foto asli di assets/photos/0${index + 1}.jpg`, cx, h - 52);

    return canvas.toDataURL("image/jpeg", 0.88);
  }

  window.MusicBoxGeometry = {
    dims: { BOX_W, BOX_H, BOX_D, LID_H, FOOT_H },
    createBoxGeometry,
    createLidGeometry,
    createGearGeometry,
    createClockworkSpecs,
    createCoupleGeometry,
    createBallerinaGeometry,
    createMonogramGeometry,
    createEmbersGeometry,
    createFloorReflectionGeometry,
    generateFallbackPhotoDataURL
  };
})();
