export interface AssertionItem {
  id: string;
  order: number;
  code: string;
  name: string;
  englishName: string;
  objectLabel: string;
  locationZone: CameraZoneId;
  focusTarget: [number, number, number];
  keyControl: string;
  toc: string;
  stot: string;
  initialFinding: string;
}

export interface AnomalyItem {
  id: 'A' | 'B' | 'C';
  clientName: string;
  title: string;
  artifactRef: string;
  amount: number;
  amountLabel: string;
  locationZone: CameraZoneId;
  focusTarget: [number, number, number];
  evidence: string;
  violatedAssertions: string;
  misstatementImpact: string;
  ajeId: 'AJE-1' | 'AJE-2' | 'AJE-3';
  ajeDebitAccount: string;
  ajeCreditAccount: string;
  ajeDescription: string;
  salesDelta: number;
  arDelta: number;
  isPervasiveMaterial: boolean;
}

export interface AppliedAje {
  id: 'AJE-1' | 'AJE-2' | 'AJE-3';
  anomalyId: 'A' | 'B' | 'C';
  clientName: string;
  debitAccount: string;
  creditAccount: string;
  amount: number;
  salesDelta: number;
  arDelta: number;
  description: string;
}

export type CameraZoneId =
  | 'overview'
  | 'office'
  | 'warehouse'
  | 'dock'
  | 'production'
  | 'customers';

export interface CameraPreset {
  id: CameraZoneId;
  label: string;
  target: [number, number, number];
  zoom: number;
}

export type AuditOpinionType =
  | 'UNQUALIFIED_ADJ'
  | 'QUALIFIED'
  | 'ADVERSE';

export const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'overview', label: 'Semua Zona', target: [0, 0.5, 0], zoom: 0.92 },
  { id: 'office', label: 'Kantor Pusat', target: [-10.5, 1.0, -9.5], zoom: 1.55 },
  { id: 'warehouse', label: 'Gudang', target: [9.5, 1.2, -9.5], zoom: 1.55 },
  { id: 'dock', label: 'Loading Dock', target: [10.0, 1.0, 2.5], zoom: 1.6 },
  { id: 'production', label: 'Produksi', target: [-6.5, 0.8, 8.0], zoom: 1.65 },
  { id: 'customers', label: 'Pelanggan', target: [10.5, 1.0, 12.5], zoom: 1.55 },
];

export const ENTITY_PROFILE = {
  name: 'PT Nusantara Jaya Distribusi (NJD)',
  founded: 2012,
  industry: 'Distributor Nasional Alat Kesehatan, Perlengkapan Laboratorium & Bahan Habis Pakai Medis',
  erpSystem: 'NusantaraERP (Cloud-Based Integrated ERP)',
  period: 'Tahun Buku Berakhir 31 Desember 2023',
  framework: 'Standar Audit (SA) IAPI & Arens et al. Bab 14 (Siklus Penjualan & Penagihan)',
  businessFunctions: [
    '1. Pemrosesan Pesanan Pelanggan (Customer Order & Sales Order)',
    '2. Otorisasi Kredit Pelanggan (Credit Limit Approval Form)',
    '3. Pengiriman Fisik Barang (Surat Jalan / Bill of Lading)',
    '4. Penagihan & Pencatatan (Sales Invoice, Jurnal Penjualan, AR Subledger)',
    '5. Penerimaan Kas & Setoran (Remittance Advice & Slip Setoran)',
    '6. Pemrosesan Retur Penjualan (Credit Memo & Bukti Penerimaan)',
    '7. Penghapusan Piutang Macet (Formulir Otorisasi Penghapusan)',
    '8. Pembentukan Cadangan Kerugian Penurunan Nilai Piutang',
  ],
};

export const SPI_WEAKNESSES = [
  {
    code: 'SPI-01',
    title: 'Manual Credit Limit Override',
    severity: 'Tinggi',
    description:
      'NusantaraERP mengizinkan staf penjualan melewati batas kredit pelanggan secara manual tanpa persetujuan elektronik bertingkat dari Manajer Kredit.',
    impact: 'Meningkatkan eksposur piutang macet tanpa mitigasi.',
  },
  {
    code: 'SPI-02',
    title: 'Tidak Ada Automated 3-Way Matching',
    severity: 'Kritis',
    description:
      'Faktur penjualan dapat diterbitkan dan diposting ke jurnal tanpa verifikasi otomatis kecocokan Customer Order, Bill of Lading (BOL), dan Sales Order.',
    impact: 'Membuka celah pencatatan penjualan fiktif atau prematur sebelum barang dikirim.',
  },
  {
    code: 'SPI-03',
    title: 'Ketiadaan Exception Report Unbilled Shipment',
    severity: 'Tinggi',
    description:
      'Departemen Akuntansi tidak menghasilkan laporan mingguan untuk Surat Jalan (BOL) yang sudah keluar gudang namun belum dibuatkan faktur penjualan.',
    impact: 'Menyebabkan understatement pendapatan penjualan dan piutang usaha.',
  },
];

export const SPI_RECOMMENDATIONS = [
  {
    id: 'REC-1',
    title: 'Hard Control Credit Limit pada ERP',
    detail:
      'Kunci NusantaraERP agar memblokir manual override plafon kredit; setiap pelampauan pagu wajib dual-sign-off Manajer Kredit dan Direktur Keuangan.',
  },
  {
    id: 'REC-2',
    title: 'Implementasi Automated 3-Way Match',
    detail:
      'Validasi otomatis kesesuaian kuantitas dan item antara Customer Order, Bill of Lading, dan Sales Order sebelum tombol invoicing aktif.',
  },
  {
    id: 'REC-3',
    title: 'Otomatisasi Unbilled Shipment Exception Report',
    detail:
      'ERP menerbitkan laporan pengecualian mingguan untuk seluruh Surat Jalan berusia > 48 jam yang belum memiliki nomor faktur penjualan.',
  },
];

export const ASSERTIONS_DATA: AssertionItem[] = [
  {
    id: 'occurrence',
    order: 1,
    code: 'AS-01',
    name: 'OCCURRENCE',
    englishName: 'Keterjadian',
    objectLabel: 'Faktur INV-2023-8890 (Meja Accounting)',
    locationZone: 'office',
    focusTarget: [-12.5, 1.0, -7.2],
    keyControl:
      'Penjualan dicatat hanya jika didukung Surat Jalan (BOL) sah dan Pesanan Pelanggan terotorisasi.',
    toc: 'Periksa sampel faktur untuk memverifikasi kelengkapan lampiran BOL dan Customer Order.',
    stot: 'Vouching dari Jurnal Penjualan mundur ke Faktur Penjualan, Surat Jalan (BOL), dan Pesanan Pelanggan.',
    initialFinding:
      'Ditemukan indikasi Faktur INV-2023-8890 tanpa lampiran BOL di arsip akuntansi — ditandai untuk investigasi lanjutan!',
  },
  {
    id: 'completeness',
    order: 2,
    code: 'AS-02',
    name: 'COMPLETENESS',
    englishName: 'Kelengkapan',
    objectLabel: 'Surat Jalan BOL-2023-0412 (Gudang)',
    locationZone: 'warehouse',
    focusTarget: [6.8, 1.0, -7.5],
    keyControl:
      'Dokumen pengiriman (BOL) bernomor urut cetak (prenumbered) dan dipertanggungjawabkan periodik.',
    toc: 'Periksa urutan nomor BOL dan teliti berkas exception report unbilled goods.',
    stot: 'Tracing dari sampel dokumen Surat Jalan (BOL) di gudang maju ke Faktur Penjualan dan Jurnal Penjualan.',
    initialFinding:
      'Urutan nomor BOL di gudang lengkap, namun ada BOL tertanggal 24 Des 2023 yang belum muncul di register faktur.',
  },
  {
    id: 'accuracy',
    order: 3,
    code: 'AS-03',
    name: 'ACCURACY',
    englishName: 'Keakuratan',
    objectLabel: 'Papan Master Price List (Kantor)',
    locationZone: 'office',
    focusTarget: [-10.5, 2.2, -13.2],
    keyControl:
      'Harga jual diambil otomatis oleh ERP dari Master Price List resmi dengan kalkulasi matematis otomatis.',
    toc: 'Uji ITAC dengan mencoba menginput harga di luar daftar harga master resmi.',
    stot: 'Bandingkan harga faktur dengan Master Price List resmi dan hitung ulang perkalian serta total faktur.',
    initialFinding:
      'Kalkulasi matematis ERP akurat, namun kontrol otorisasi diskon manual perlu diuji pada transaksi kredit.',
  },
  {
    id: 'posting',
    order: 4,
    code: 'AS-04',
    name: 'POSTING & SUMMARIZATION',
    englishName: 'Posting & Pengikhtisaran',
    objectLabel: 'Buku Besar AR Subledger (Accounting)',
    locationZone: 'office',
    focusTarget: [-13.6, 1.0, -9.0],
    keyControl:
      'Posting otomatis dari Jurnal Penjualan ke Buku Pembantu Piutang (AR Subledger) dan Buku Besar (GL).',
    toc: 'Periksa bukti rekonsiliasi bulanan antara saldo AR Subledger dengan akun pengendali Buku Besar.',
    stot: 'Footing jurnal penjualan dan telusuri totalnya ke akun pengendali Piutang Usaha di Buku Besar.',
    initialFinding:
      'Total Buku Pembantu Piutang sebesar Rp42.350.000.000 cocok dengan saldo pengendali Buku Besar (sebelum AJE).',
  },
  {
    id: 'classification',
    order: 5,
    code: 'AS-05',
    name: 'CLASSIFICATION',
    englishName: 'Pengklasifikasian',
    objectLabel: 'Dokumen Chart of Accounts (Kantor)',
    locationZone: 'office',
    focusTarget: [-9.0, 1.0, -7.2],
    keyControl:
      'Bagan akun (COA) standar terintegrasi dalam ERP berdasarkan divisi alat medis dan reagen laboratorium.',
    toc: 'Periksa indikasi reviu internal atas pengkodean akun transaksi penjualan.',
    stot: 'Verifikasi ketepatan pembebanan akun 4100 (Pendapatan Penjualan) dan 1120 (Piutang Usaha) terhadap COA.',
    initialFinding:
      'Klasifikasi akun penjualan alat medis (4100) dan piutang usaha dagang (1120) telah sesuai standar COA.',
  },
  {
    id: 'cutoff',
    order: 6,
    code: 'AS-06',
    name: 'CUTOFF / TIMING',
    englishName: 'Pisah Batas Waktu',
    objectLabel: 'Kalender Dinding 31 Des 2023',
    locationZone: 'office',
    focusTarget: [-7.2, 2.2, -13.2],
    keyControl:
      'Prosedur mewajibkan tanggal faktur sama dengan tanggal fisik pengiriman barang pada Surat Jalan.',
    toc: 'Bandingkan tanggal Surat Jalan dengan tanggal pencatatan faktur pada NusantaraERP.',
    stot: 'Uji pisah batas (cutoff test) transaksi penjualan 5 hari sebelum dan 5 hari setelah 31 Desember 2023.',
    initialFinding:
      'Ditemukan selisih pisah batas pada transaksi akhir Desember yang memerlukan pemeriksaan fisik pengiriman.',
  },
  {
    id: 'presentation',
    order: 7,
    code: 'AS-07',
    name: 'PRESENTATION',
    englishName: 'Penyajian & Pengungkapan',
    objectLabel: 'Dokumen CALK (Meja Accounting)',
    locationZone: 'office',
    focusTarget: [-11.3, 1.0, -9.2],
    keyControl:
      'Direktur Keuangan mereviu laporan keuangan segmen dan pengungkapan konsentrasi kredit secara kuartalan.',
    toc: 'Periksa notulen rapat dan tanda tangan otorisasi laporan keuangan oleh Direksi.',
    stot: 'Periksa pengungkapan Catatan atas Laporan Keuangan (CALK) terkait penyisihan piutang dan kesesuaian SAK/PSAK.',
    initialFinding:
      'Format penyajian CALK memadai, namun angka penjualan dan piutang perlu diperbarui setelah AJE disepakati.',
  },
];

export const ANOMALIES_DATA: AnomalyItem[] = [
  {
    id: 'A',
    clientName: 'PT MEDIKA FARMA UTAMA',
    title: 'Penjualan Fiktif / Prematur',
    artifactRef: 'Faktur INV-2023-8890 (29 Des 2023)',
    amount: 1_200_000_000,
    amountLabel: 'Rp1.200.000.000',
    locationZone: 'dock',
    focusTarget: [10.0, 1.2, 3.0],
    evidence:
      'Surat Jalan (BOL) TIDAK DITEMUKAN di departemen logistik! Jawaban Konfirmasi Positif 10 Jan 2024 dari PT Medika Farma Utama menyatakan: "Kami tidak mencatat Invois INV-2023-8890 sebesar Rp1,2 Miliar karena barang pesanan belum pernah dikirimkan atau diterima hingga 31 Des 2023."',
    violatedAssertions: 'Keterjadian (Occurrence) & Pisah Batas (Cutoff)',
    misstatementImpact:
      'Pendapatan Penjualan dan Piutang Usaha OVERSTATED sebesar Rp1.200.000.000.',
    ajeId: 'AJE-1',
    ajeDebitAccount: '4100 - Pendapatan Penjualan',
    ajeCreditAccount: '1120 - Piutang Usaha (PT Medika Farma)',
    ajeDescription:
      'Pembatalan penjualan fiktif INV-2023-8890 tanpa bukti pengiriman barang yang sah.',
    salesDelta: -1_200_000_000,
    arDelta: -1_200_000_000,
    isPervasiveMaterial: true,
  },
  {
    id: 'B',
    clientName: 'RS CITRA MEDIKA',
    title: 'Pengiriman Belum Difakturkan (Unbilled)',
    artifactRef: 'Surat Jalan BOL-2023-0412 (24 Des 2023)',
    amount: 900_000_000,
    amountLabel: 'Rp900.000.000',
    locationZone: 'warehouse',
    focusTarget: [11.6, 1.1, -8.5],
    evidence:
      'Pengiriman 3 Unit Ventilator ICU Type V2 telah diterima lengkap dan ditandatangani bagian logistik RS Citra Medika pada 24 Desember 2023. Namun di NusantaraERP statusnya masih "Unbilled" dan belum dibuatkan faktur hingga 31 Desember 2023.',
    violatedAssertions: 'Kelengkapan (Completeness) & Pisah Batas (Cutoff)',
    misstatementImpact:
      'Pendapatan Penjualan dan Piutang Usaha UNDERSTATED sebesar Rp900.000.000.',
    ajeId: 'AJE-2',
    ajeDebitAccount: '1120 - Piutang Usaha (RS Citra Medika)',
    ajeCreditAccount: '4100 - Pendapatan Penjualan',
    ajeDescription:
      'Pencatatan pendapatan atas 3 unit Ventilator ICU yang telah dikirim & diterima pelanggan pada 24 Des 2023.',
    salesDelta: 900_000_000,
    arDelta: 900_000_000,
    isPervasiveMaterial: false,
  },
  {
    id: 'C',
    clientName: 'KLINIK UTAMA SEHAT',
    title: 'Credit Override & Diskon Tidak Sah',
    artifactRef: 'Form Otorisasi Kredit CR-2023-12-09 & INV-2023-8815',
    amount: 150_000_000,
    amountLabel: 'Rp150.000.000',
    locationZone: 'office',
    focusTarget: [-8.0, 1.0, -10.8],
    evidence:
      'Batas kredit master Rp300 juta (saldo berjalan Rp250 juta) dilampaui pesanan baru Rp850 juta menjadi eksposur Rp1,1 Miliar melalui Manual Override tanpa persetujuan Manajer Kredit. Selain itu diberikan diskon khusus 15% (Rp150 juta) di luar Master Price List resmi Rp1,0 Miliar.',
    violatedAssertions: 'Keakuratan (Accuracy) & Otorisasi (Authorization)',
    misstatementImpact:
      'Pendapatan Penjualan dan Piutang Usaha UNDERSTATED sebesar Rp150.000.000 akibat diskon tidak terotorisasi.',
    ajeId: 'AJE-3',
    ajeDebitAccount: '1120 - Piutang Usaha (Klinik Utama Sehat)',
    ajeCreditAccount: '4100 - Pendapatan Penjualan',
    ajeDescription:
      'Penyesuaian nilai transaksi INV-2023-8815 ke harga resmi terdaftar akibat diskon 15% tanpa otorisasi.',
    salesDelta: 150_000_000,
    arDelta: 150_000_000,
    isPervasiveMaterial: false,
  },
];

export const UNAUDITED_FINANCIALS = {
  grossSales: 245_800_000_000,
  salesReturns: -3_200_000_000,
  netSales: 242_600_000_000,
  cogs: -172_060_000_000,
  grossProfit: 70_540_000_000,
  operatingExpenses: -32_170_000_000, // Includes Rp1.270.000.000 bad debt expense
  otherNet: -1_850_000_000, // Reconciles EBIT 38.370.000.000 to EBT 36.520.000.000
  ebit: 38_370_000_000,
  ebt: 36_520_000_000,
  taxRate: 0.22,
  taxExpense: -8_034_400_000,
  netIncome: 28_485_600_000,
  cash: 15_420_000_000,
  grossAR: 42_350_000_000,
  allowanceRate: 0.05, // 2.117.500.000 / 42.350.000.000 = 5%
  allowance: -2_117_500_000,
  netAR: 40_232_500_000,
};

export interface ReconciliationRow {
  label: string;
  before: number;
  adjustment: number;
  after: number;
  isBold?: boolean;
  isSeparator?: boolean;
}

export function computeReconciliation(appliedAjes: AppliedAje[]) {
  const salesAdj = appliedAjes.reduce((sum, a) => sum + a.salesDelta, 0);
  const arAdj = appliedAjes.reduce((sum, a) => sum + a.arDelta, 0);

  const grossSalesAfter = UNAUDITED_FINANCIALS.grossSales + salesAdj;
  const netSalesAfter = UNAUDITED_FINANCIALS.netSales + salesAdj;
  const grossProfitAfter = UNAUDITED_FINANCIALS.grossProfit + salesAdj;
  const ebitAfter = UNAUDITED_FINANCIALS.ebit + salesAdj;
  const ebtAfter = UNAUDITED_FINANCIALS.ebt + salesAdj;

  const taxAdj = Math.round(-salesAdj * UNAUDITED_FINANCIALS.taxRate);
  const taxAfter = UNAUDITED_FINANCIALS.taxExpense + taxAdj;
  const netIncomeAdj = salesAdj + taxAdj;
  const netIncomeAfter = UNAUDITED_FINANCIALS.netIncome + netIncomeAdj;

  const grossARAfter = UNAUDITED_FINANCIALS.grossAR + arAdj;
  const allowanceAdj = Math.round(-arAdj * UNAUDITED_FINANCIALS.allowanceRate);
  const allowanceAfter = UNAUDITED_FINANCIALS.allowance + allowanceAdj;
  const netARAdj = arAdj + allowanceAdj;
  const netARAfter = UNAUDITED_FINANCIALS.netAR + netARAdj;

  const rows: ReconciliationRow[] = [
    {
      label: 'Pendapatan Penjualan Kotor',
      before: UNAUDITED_FINANCIALS.grossSales,
      adjustment: salesAdj,
      after: grossSalesAfter,
    },
    {
      label: 'Pendapatan Penjualan Bersih',
      before: UNAUDITED_FINANCIALS.netSales,
      adjustment: salesAdj,
      after: netSalesAfter,
      isBold: true,
    },
    {
      label: 'Beban Pokok Pendapatan (HPP)',
      before: UNAUDITED_FINANCIALS.cogs,
      adjustment: 0,
      after: UNAUDITED_FINANCIALS.cogs,
    },
    {
      label: 'Laba Kotor (Gross Profit)',
      before: UNAUDITED_FINANCIALS.grossProfit,
      adjustment: salesAdj,
      after: grossProfitAfter,
      isBold: true,
    },
    {
      label: 'Total Beban Operasional',
      before: UNAUDITED_FINANCIALS.operatingExpenses,
      adjustment: 0,
      after: UNAUDITED_FINANCIALS.operatingExpenses,
    },
    {
      label: 'Laba Operasional (EBIT)',
      before: UNAUDITED_FINANCIALS.ebit,
      adjustment: salesAdj,
      after: ebitAfter,
    },
    {
      label: 'Laba Sebelum Pajak (EBT)',
      before: UNAUDITED_FINANCIALS.ebt,
      adjustment: salesAdj,
      after: ebtAfter,
      isBold: true,
    },
    {
      label: 'Beban Pajak Penghasilan (22%)',
      before: UNAUDITED_FINANCIALS.taxExpense,
      adjustment: taxAdj,
      after: taxAfter,
    },
    {
      label: 'Laba Bersih Tahun Berjalan',
      before: UNAUDITED_FINANCIALS.netIncome,
      adjustment: netIncomeAdj,
      after: netIncomeAfter,
      isBold: true,
    },
    {
      label: 'Piutang Usaha Bruto',
      before: UNAUDITED_FINANCIALS.grossAR,
      adjustment: arAdj,
      after: grossARAfter,
      isSeparator: true,
    },
    {
      label: 'Penyisihan Piutang Ragu-Ragu (5%)',
      before: UNAUDITED_FINANCIALS.allowance,
      adjustment: allowanceAdj,
      after: allowanceAfter,
    },
    {
      label: 'Piutang Usaha Bersih',
      before: UNAUDITED_FINANCIALS.netAR,
      adjustment: netARAdj,
      after: netARAfter,
      isBold: true,
    },
  ];

  return {
    rows,
    salesAdj,
    arAdj,
    netIncomeAfter,
    netARAfter,
  };
}

export function formatIDR(value: number): string {
  if (value === 0) return 'Rp0';
  const abs = Math.abs(value);
  const formatted = abs.toLocaleString('id-ID');
  return value < 0 ? `(Rp${formatted})` : `Rp${formatted}`;
}

export function evaluateAuditOpinion(
  chosenOpinion: AuditOpinionType,
  appliedAjes: AppliedAje[],
): {
  isOpinionCorrect: boolean;
  expectedOpinion: AuditOpinionType;
  expectedLabel: string;
  explanation: string;
  opinionBonus: number;
} {
  const hasAje1 = appliedAjes.some((a) => a.id === 'AJE-1');
  const hasAje2 = appliedAjes.some((a) => a.id === 'AJE-2');
  const hasAje3 = appliedAjes.some((a) => a.id === 'AJE-3');

  let expectedOpinion: AuditOpinionType;
  let expectedLabel: string;
  let explanation: string;

  if (hasAje1 && hasAje2 && hasAje3) {
    expectedOpinion = 'UNQUALIFIED_ADJ';
    expectedLabel = 'WAJAR TANPA PENGECUALIAN DENGAN PENYESUAIAN';
    explanation =
      'Seluruh salah saji material (AJE-1 Rp1,2 M, AJE-2 Rp900 jt, dan AJE-3 Rp150 jt) telah dibukukan ke laporan keuangan, sehingga penyajian laporan keuangan PT NJD per 31 Desember 2023 telah wajar sesuai SAK/PSAK.';
  } else if (!hasAje1) {
    expectedOpinion = 'ADVERSE';
    expectedLabel = 'TIDAK WAJAR (Adverse Opinion)';
    explanation =
      'Penjualan fiktif PT Medika Farma Utama sebesar Rp1,2 Miliar (AJE-1) tidak disesuaikan! Sesuai SA 705, salah saji material yang bersifat pervasif terhadap pendapatan, piutang, dan laba mewajibkan opini TIDAK WAJAR.';
  } else {
    expectedOpinion = 'QUALIFIED';
    expectedLabel = 'WAJAR DENGAN PENGECUALIAN (Qualified Opinion)';
    explanation =
      'Penjualan fiktif Rp1,2 M sudah dikoreksi, namun masih terdapat penyimpangan material yang tidak disesuaikan (AJE-2 atau AJE-3) namun tidak pervasif, sehingga opini yang tepat adalah WAJAR DENGAN PENGECUALIAN.';
  }

  const isOpinionCorrect = chosenOpinion === expectedOpinion;
  return {
    isOpinionCorrect,
    expectedOpinion,
    expectedLabel,
    explanation,
    opinionBonus: isOpinionCorrect ? 25 : 0,
  };
}
