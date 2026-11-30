import * as THREE from 'three';

export interface TextureBundle {
  groundGrid: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  skyGradient: THREE.CanvasTexture;
  conveyorBelt: THREE.CanvasTexture;
  signTextures: Record<string, THREE.CanvasTexture>;
  dispose: () => void;
}

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy: number,
  repeat?: [number, number],
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeSignTexture(
  title: string,
  subtitle: string,
  bgColor: string,
  textColor: string,
  accentColor: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = accentColor;
      ctx.fillRect(0, 0, w, 26);
      ctx.fillRect(0, h - 14, w, 14);

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 8;
      ctx.strokeRect(12, 12, w - 24, h - 24);

      ctx.fillStyle = textColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 46px Montserrat, Poppins, sans-serif';
      ctx.fillText(title, w / 2, subtitle ? h * 0.44 : h * 0.52, w - 56);

      if (subtitle) {
        ctx.font = '600 26px Poppins, sans-serif';
        ctx.globalAlpha = 0.88;
        ctx.fillText(subtitle, w / 2, h * 0.72, w - 56);
        ctx.globalAlpha = 1;
      }
    },
    maxAnisotropy,
  );
}

function makeDocumentTexture(
  header: string,
  refCode: string,
  accent: string,
  lines: string[],
  maxAnisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    320,
    (ctx, w, h) => {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, 64);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 24px Montserrat, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(header, w / 2, 40, w - 24);

      ctx.fillStyle = '#0F2942';
      ctx.font = 'bold 20px Poppins, sans-serif';
      ctx.fillText(refCode, w / 2, 102, w - 24);

      ctx.strokeStyle = '#D4C9A8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(24, 122);
      ctx.lineTo(w - 24, 122);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.font = '600 17px Poppins, sans-serif';
      lines.forEach((line, idx) => {
        ctx.fillStyle = idx === lines.length - 1 ? accent : '#334155';
        ctx.fillText(line, 26, 158 + idx * 36, w - 52);
      });

      ctx.strokeStyle = accent;
      ctx.lineWidth = 4;
      ctx.strokeRect(6, 6, w - 12, h - 12);
    },
    maxAnisotropy,
  );
}

export function createTextureBundle(maxAnisotropy: number): TextureBundle {
  const groundGrid = makeCanvasTexture(
    512,
    512,
    (ctx, w, h) => {
      ctx.fillStyle = '#F5F5DC';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#D4C9A8';
      ctx.lineWidth = 3;
      const step = 64;
      for (let i = 0; i <= w; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }

      // Subtle sub-grid
      ctx.strokeStyle = 'rgba(212, 201, 168, 0.35)';
      ctx.lineWidth = 1;
      for (let i = 32; i < w; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, h);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(w, i);
        ctx.stroke();
      }
    },
    maxAnisotropy,
    [22, 22],
  );

  const contactShadow = makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const grad = ctx.createRadialGradient(
        w / 2,
        h / 2,
        6,
        w / 2,
        h / 2,
        w / 2,
      );
      grad.addColorStop(0, 'rgba(15, 41, 66, 0.42)');
      grad.addColorStop(0.55, 'rgba(15, 41, 66, 0.16)');
      grad.addColorStop(1, 'rgba(15, 41, 66, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    1,
  );

  const skyGradient = makeCanvasTexture(
    64,
    512,
    (ctx, w, h) => {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#87CEEB');
      grad.addColorStop(0.65, '#BBE9F4');
      grad.addColorStop(1, '#E0F7FA');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
    1,
  );

  const conveyorBelt = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 10;
      for (let y = -64; y < h + 64; y += 64) {
        ctx.beginPath();
        ctx.moveTo(20, y + 32);
        ctx.lineTo(w / 2, y);
        ctx.lineTo(w - 20, y + 32);
        ctx.stroke();
      }
    },
    maxAnisotropy,
    [1, 3],
  );

  const signTextures: Record<string, THREE.CanvasTexture> = {
    officeMain: makeSignTexture(
      'PT NUSANTARA JAYA DISTRIBUSI',
      'KANTOR PUSAT & AKUNTANSI',
      '#FFFFFF',
      '#004E89',
      '#FF6B35',
      maxAnisotropy,
    ),
    creditLimit: makeSignTexture(
      'CREDIT LIMIT',
      'OTORISASI KREDIT',
      '#004E89',
      '#FFFFFF',
      '#FFD166',
      maxAnisotropy,
    ),
    priceList: makeDocumentTexture(
      'MASTER PRICE LIST',
      'RESMI 2023',
      '#004E89',
      ['Ventilator ICU: Rp300jt', 'Monitor Pasien: Rp85jt', 'Reagen Lab: Rp12jt', 'Status: TEROTORISASI'],
      maxAnisotropy,
    ),
    calendar: makeCanvasTexture(
      256,
      256,
      (ctx, w, h) => {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = '#EF476F';
        ctx.fillRect(0, 0, w, 72);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 28px Montserrat, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('DESEMBER 2023', w / 2, 46);
        ctx.fillStyle = '#0F2942';
        ctx.font = 'bold 96px Montserrat, sans-serif';
        ctx.fillText('31', w / 2, 166);
        ctx.fillStyle = '#FF6B35';
        ctx.font = 'bold 22px Poppins, sans-serif';
        ctx.fillText('CUTOFF NERACA', w / 2, 224);
        ctx.strokeStyle = '#004E89';
        ctx.lineWidth = 8;
        ctx.strokeRect(4, 4, w - 8, h - 8);
      },
      maxAnisotropy,
    ),
    invoice8890: makeDocumentTexture(
      'FAKTUR PENJUALAN',
      'INV-2023-8890',
      '#EF476F',
      ['Pelanggan: Medika Farma', 'Tgl: 29 Des 2023', 'Nilai: Rp1.200.000.000', 'BOL: TIDAK DITEMUKAN'],
      maxAnisotropy,
    ),
    bol0412: makeDocumentTexture(
      'SURAT JALAN (BOL)',
      'BOL-2023-0412',
      '#06D6A0',
      ['RS Citra Medika', '3x Ventilator ICU', 'Tgl: 24 Des 2023', 'Status: UNBILLED'],
      maxAnisotropy,
    ),
    subledger: makeDocumentTexture(
      'AR SUBLEDGER',
      'BUKU PEMBANTU',
      '#004E89',
      ['Saldo Piutang Bruto:', 'Rp42.350.000.000', 'Posting: Otomatis ERP', 'Cocok dgn Buku Besar'],
      maxAnisotropy,
    ),
    coa: makeDocumentTexture(
      'CHART OF ACCOUNTS',
      'STANDAR COA NJD',
      '#457B9D',
      ['1120: Piutang Usaha', '4100: Penjualan Alkes', '4110: Penjualan Reagen', 'Klasifikasi: SESUAI'],
      maxAnisotropy,
    ),
    calk: makeDocumentTexture(
      'LAPORAN & CALK',
      'PSAK / SAK 2023',
      '#004E89',
      ['Pengungkapan Piutang', 'Konsentrasi Kredit', 'Segmen Alat Medis', 'Reviu: Dir. Keuangan'],
      maxAnisotropy,
    ),
    creditOverride: makeDocumentTexture(
      'CREDIT OVERRIDE',
      'CR-2023-12-09',
      '#EF476F',
      ['Klinik Utama Sehat', 'Limit: Rp300jt -> 1.1M', 'Diskon 15%: Rp150jt', 'TANPA PARAF MANAJER'],
      maxAnisotropy,
    ),
    rackVentilator: makeSignTexture(
      'VENTILATOR ICU',
      'RAK A-01 · HIGH VALUE',
      '#FFFFFF',
      '#004E89',
      '#06D6A0',
      maxAnisotropy,
    ),
    rackAlkes: makeSignTexture(
      'ALAT MEDIS',
      'RAK B-02 · DIAGNOSTIK',
      '#FFFFFF',
      '#004E89',
      '#457B9D',
      maxAnisotropy,
    ),
    rackReagen: makeSignTexture(
      'REAGEN LAB',
      'RAK C-03 · COLD CHAIN',
      '#FFFFFF',
      '#004E89',
      '#FF6B35',
      maxAnisotropy,
    ),
    truckLogo: makeSignTexture(
      'NJD LOGISTIK',
      'INV-2023-8890 · FIKTIF?',
      '#FFFFFF',
      '#E63946',
      '#004E89',
      maxAnisotropy,
    ),
    rsCitra: makeSignTexture(
      'RS CITRA MEDIKA',
      'PELANGGAN A · RS',
      '#FFFFFF',
      '#457B9D',
      '#457B9D',
      maxAnisotropy,
    ),
    ptMedika: makeSignTexture(
      'PT MEDIKA FARMA',
      'PELANGGAN B · PHARMA',
      '#FFFFFF',
      '#6A4C93',
      '#6A4C93',
      maxAnisotropy,
    ),
    klinikSehat: makeSignTexture(
      'KLINIK UTAMA SEHAT',
      'PELANGGAN C · KLINIK',
      '#FFFFFF',
      '#047857',
      '#06D6A0',
      maxAnisotropy,
    ),
  };

  return {
    groundGrid,
    contactShadow,
    skyGradient,
    conveyorBelt,
    signTextures,
    dispose: () => {
      groundGrid.dispose();
      contactShadow.dispose();
      skyGradient.dispose();
      conveyorBelt.dispose();
      Object.values(signTextures).forEach((t) => t.dispose());
    },
  };
}
