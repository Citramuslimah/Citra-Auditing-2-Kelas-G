import { AuditCase, FlowStage, ZoneInfo } from '../types/factory';

export const COMPANY_PROFILE = {
  name: 'PT. ABC',
  sector: 'Manufaktur Mebel & Furnitur Sofa',
  rawMaterials: ['Kayu Jati', 'Kayu Mahoni', 'Kayu Pinus'],
  auxiliaryMaterials: ['Kain Pelapis (Fabrics)', 'Busa (Foam)', 'Pegas (Springs)', 'Pernis (Varnish)'],
};

export const ZONES: ZoneInfo[] = [
  {
    id: 'raw_warehouse',
    code: 'ZONA 01',
    title: 'Gudang Bahan Baku',
    subtitle: 'Raw Material Warehouse',
    functionDesc:
      'Tempat penerimaan dari supplier, pemeriksaan kualitas awal (Initial QC), serta penyimpanan persediaan kayu dan bahan penolong sebelum masuk lini produksi.',
    visualFeatures: [
      'Rak penyimpanan kayu jati, mahoni, & pinus dengan kontrol kelembapan (dehumidifier)',
      'Rak tertutup khusus gulungan fabrics, blok busa, kotak pegas, dan drum pernis anti-debu',
      'Pintu dok penerimaan khusus yang terpisah secara fisik dari dok pengiriman barang jadi',
    ],
    materialsHandled: ['Kayu Jati', 'Kayu Mahoni', 'Kayu Pinus', 'Kain Pelapis', 'Busa', 'Pegas', 'Pernis'],
    auditControls: [
      'Pencatatan mutasi real-time pada Kartu Gudang (Bin Card)',
      'Verifikasi kesesuaian fisik vs Purchase Order pada Laporan Penerimaan Barang (LPB)',
      'Otorisasi tertulis melalui Bukti Permintaan dan Pengeluaran Barang Gudang (BPPBG)',
    ],
    keyDocuments: ['Purchase Order (PO)', 'Laporan Penerimaan Barang (LPB)', 'Kartu Gudang (Bin Card)', 'BPPBG'],
    accentHex: '#C86D3B',
    cameraPos: [-16, 22, 16],
    cameraTarget: [-14, 1.2, -7],
    zoom: 1.55,
  },
  {
    id: 'dept_1',
    code: 'ZONA 02A',
    title: 'Departemen I: Pemotongan & Kayu',
    subtitle: 'Cutting & Woodworking',
    functionDesc:
      'Mengolah papan kayu dari Gudang Bahan Baku menjadi komponen rangka sofa sesuai spesifikasi teknis desain melalui pemotongan, penyerutan, dan pembuatan sambungan.',
    visualFeatures: [
      'Meja gergaji industri (table saw) dengan pelindung bilah dan saluran penghisap serbuk',
      'Stasiun penyerutan (planer) dan meja pembuatan sambungan rangka (joinery)',
      'Palet komponen kayu terpotong siap transfer ke Departemen II',
    ],
    materialsHandled: ['Papan Jati', 'Papan Mahoni', 'Papan Pinus', 'Komponen Kaki & Balok Rangka'],
    auditControls: [
      'Pemakaian kayu wajib didasarkan pada BPPBG yang telah diotorisasi kepala produksi',
      'Pencatatan hasil potongan dan sisa bahan (scrap) dalam Laporan Produksi Harian',
    ],
    keyDocuments: ['BPPBG', 'Laporan Produksi Harian', 'Kartu Harga Pokok Pesanan'],
    accentHex: '#D97706',
    cameraPos: [-4, 21, 14],
    cameraTarget: [-1.5, 1.2, -9],
    zoom: 1.7,
  },
  {
    id: 'dept_2',
    code: 'ZONA 02B',
    title: 'Departemen II: Perakitan & Penghalusan',
    subtitle: 'Assembly & Finishing',
    functionDesc:
      'Merakit komponen kayu hasil Departemen I menjadi struktur rangka sofa yang utuh, dilanjutkan pengamplasan halus dan pelapisan pelindung kayu (varnishing).',
    visualFeatures: [
      'Meja jig perakitan rangka kayu sofa 3-dudukan',
      'Area pengamplasan (sanding bench) dan bilik penyemprotan pernis berventilasi',
      'Jalur transfer langsung menuju Gudang WIP di tengah lantai pabrik',
    ],
    materialsHandled: ['Komponen Kayu Rangka', 'Pernis Pelindung', 'Rangka Sofa Utuh (Belum Berjok)'],
    auditControls: [
      'Pengujian pengendalian atas pemakaian bahan penolong pernis sesuai standar pesanan',
      'Serah terima unit rangka utuh ke Gudang WIP dicatat pada Kartu Harga Pokok Pesanan',
    ],
    keyDocuments: ['Laporan Produksi Harian', 'Kartu Harga Pokok Pesanan', 'BPPBG Bahan Penolong'],
    accentHex: '#B45309',
    cameraPos: [9, 21, 14],
    cameraTarget: [11, 1.2, -9],
    zoom: 1.7,
  },
  {
    id: 'wip_warehouse',
    code: 'ZONA 03',
    title: 'Gudang Barang Dalam Proses',
    subtitle: 'Work-in-Process (WIP) Warehouse',
    functionDesc:
      'Zona penyangga (buffer zone) dan penyimpanan sementara komponen setengah jadi (rangka sofa selesai perakitan/pernis) sebelum ditarik Departemen III atau saat pergantian shift.',
    visualFeatures: [
      'Berlokasi strategis tepat di tengah lantai produksi menghubungkan Dept I/II ke Dept III',
      'Troli rak beroda dengan label nomor batch pesanan dan penanda persentase penyelesaian',
      'Papan monitoring tingkat penyelesaian (Percentage of Completion)',
    ],
    materialsHandled: ['Rangka Sofa Setengah Jadi (50%–75% Selesai)'],
    auditControls: [
      'Pemantauan tingkat penyelesaian (percentage of completion) untuk akurasi HPP',
      'Pencegahan kehilangan atau selisih komponen setengah jadi antar shift di lantai pabrik',
    ],
    keyDocuments: ['Laporan Produksi Harian', 'Kartu Harga Pokok Pesanan', 'Kartu Kontrol WIP'],
    accentHex: '#0284C7',
    cameraPos: [2, 21, 20],
    cameraTarget: [2, 1.0, 0],
    zoom: 1.75,
  },
  {
    id: 'dept_3',
    code: 'ZONA 02C',
    title: 'Departemen III: Pelapisan & Jok',
    subtitle: 'Upholstery & Final Assembly',
    functionDesc:
      'Memasang pegas dan busa pada rangka dari Gudang WIP, memotong pola kain pelapis (fabrics), menjahit, dan membungkus sofa hingga menjadi produk jadi.',
    visualFeatures: [
      'Meja pemotongan pola kain pelapis (fabrics) dengan rak gulungan berlabel',
      'Stasiun mesin jahit industri dan meja pemasangan pegas serta blok busa',
      'Unit sofa jadi yang siap diserahkan bersama Laporan Produk Selesai',
    ],
    materialsHandled: ['Rangka Sofa WIP', 'Kain Pelapis (Fabrics)', 'Busa', 'Pegas'],
    auditControls: [
      'Rekonsiliasi BPPBG kain/busa/pegas dengan jumlah unit sofa yang masuk dari Gudang WIP',
      'Penerbitan Laporan Produk Selesai yang ditandatangani pengawas sebelum masuk Gudang Jadi',
    ],
    keyDocuments: ['BPPBG', 'Kartu Harga Pokok Pesanan', 'Laporan Produk Selesai'],
    accentHex: '#0F766E',
    cameraPos: [-3, 21, 24],
    cameraTarget: [-2.5, 1.2, 8],
    zoom: 1.68,
  },
  {
    id: 'finished_warehouse',
    code: 'ZONA 04',
    title: 'Gudang Barang Jadi',
    subtitle: 'Finished Goods Warehouse',
    functionDesc:
      'Penyimpanan sofa yang telah lolos Final QC, dikemas dengan pelindung debu, dan disiapkan di area staging menuju pintu dok pengiriman terpisah untuk pelanggan.',
    visualFeatures: [
      'Rak penyimpanan bertingkat berisi sofa siap kirim berpelindung rapi',
      'Pos Final QC, area staging persiapan muat, dan dok pengiriman (loading dock) terpisah',
      'Truk ekspedisi pengiriman pelanggan yang terpisah dari area penerimaan bahan baku',
    ],
    materialsHandled: ['Sofa 3-Dudukan Jadi (Lolos Final QC)', 'Unit Terkemas Siap Kirim'],
    auditControls: [
      'Pemisahan tugas (segregation of duties) yang ketat antara penyimpan gudang dan pengirim',
      'Pemeriksaan Surat Order Pengiriman & Surat Jalan sebelum barang keluar pabrik',
      'Pencocokan fisik persediaan akhir secara berkala (Stock Opname)',
    ],
    keyDocuments: ['Laporan Produk Selesai', 'Surat Order Pengiriman', 'Surat Jalan', 'Berita Acara Stock Opname'],
    accentHex: '#15803D',
    cameraPos: [12, 22, 24],
    cameraTarget: [13, 1.2, 8],
    zoom: 1.55,
  },
];

export const FLOW_STAGES: FlowStage[] = [
  {
    id: 'flow_receiving',
    stepNumber: 1,
    title: 'Penerimaan Bahan',
    routeLabel: 'Supplier → Gudang Bahan Baku',
    sourceZone: 'Supplier Eksternal',
    targetZone: 'Gudang Bahan Baku',
    documents: ['Purchase Order (PO)', 'Laporan Penerimaan Barang (LPB)'],
    auditFocus:
      'Memastikan kuantitas dan kualitas kayu serta bahan penolong yang diterima sesuai dengan PO resmi sebelum dicatat di Kartu Gudang.',
    testType: 'Test of Controls',
    accentHex: '#C86D3B',
  },
  {
    id: 'flow_issuance',
    stepNumber: 2,
    title: 'Pemakaian Bahan',
    routeLabel: 'Gudang Bahan Baku → Dept I & III',
    sourceZone: 'Gudang Bahan Baku',
    targetZone: 'Departemen I & Departemen III',
    documents: ['Bukti Permintaan dan Pengeluaran Barang Gudang (BPPBG)'],
    auditFocus:
      'Memastikan pengeluaran kayu (ke Dept I) dan kain/busa/pegas (ke Dept III) hanya terjadi atas permintaan produksi yang sah dan terotorisasi.',
    testType: 'Test of Controls',
    accentHex: '#D97706',
  },
  {
    id: 'flow_transfer',
    stepNumber: 3,
    title: 'Transfer Antar-Departemen',
    routeLabel: 'Dept I → Dept II → Gudang WIP → Dept III',
    sourceZone: 'Departemen I & II',
    targetZone: 'Gudang WIP → Departemen III',
    documents: ['Laporan Produksi Harian', 'Kartu Harga Pokok Pesanan'],
    auditFocus:
      'Menelusuri kelengkapan arus fisik rangka kayu melalui zona penyangga WIP dan memverifikasi tingkat penyelesaian untuk akurasi Harga Pokok Produksi.',
    testType: 'Dual-Purpose Test',
    accentHex: '#0284C7',
  },
  {
    id: 'flow_completion',
    stepNumber: 4,
    title: 'Penyelesaian Produk',
    routeLabel: 'Departemen III → Gudang Barang Jadi',
    sourceZone: 'Departemen III (Upholstery)',
    targetZone: 'Gudang Barang Jadi',
    documents: ['Laporan Produk Selesai'],
    auditFocus:
      'Memverifikasi bahwa setiap unit sofa yang selesai dijok dan lolos Final QC langsung dicatat dan dipindahkan dari lantai produksi ke Gudang Barang Jadi.',
    testType: 'Substantive Test',
    accentHex: '#0F766E',
  },
  {
    id: 'flow_shipping',
    stepNumber: 5,
    title: 'Penjualan & Pengiriman',
    routeLabel: 'Gudang Barang Jadi → Pelanggan',
    sourceZone: 'Gudang Barang Jadi (Loading Dock)',
    targetZone: 'Pelanggan / Distributor',
    documents: ['Surat Order Pengiriman (SOP)', 'Surat Jalan'],
    auditFocus:
      'Menguji pemisahan tugas antara fungsi gudang dan pengiriman, serta memastikan tidak ada sofa keluar tanpa Surat Jalan resmi (cutoff test penjualan).',
    testType: 'Substantive Test',
    accentHex: '#15803D',
  },
];

export const AUDIT_CASES: AuditCase[] = [
  {
    id: 'case_1',
    caseNumber: 1,
    zoneId: 'raw_warehouse',
    flowId: 'flow_receiving',
    title: 'Verifikasi Penerimaan Bahan Baku (PO vs LPB)',
    auditType: 'Test of Controls',
    scenario:
      'Truk supplier baru saja menurunkan pengiriman papan Kayu Jati Grade A di Pintu Penerimaan Gudang Bahan Baku. Petugas gudang telah menerbitkan Laporan Penerimaan Barang (LPB-2026-041).',
    visualClue3D:
      'Perhatikan palet kayu di area dok penerimaan Gudang Bahan Baku dan bandingkan catatan kuantitas LPB dengan PO resmi.',
    documentTitle: 'Rekonsiliasi PO-2026-108 & LPB-2026-041',
    documentCode: 'KKP-AUD-01 · Gudang Bahan Baku',
    rows: [
      { label: 'Jenis Bahan', docValue: 'Papan Kayu Jati (Grade A)', physicalOrRefValue: 'Papan Kayu Jati (Grade A)' },
      { label: 'Kuantitas Order (PO)', docValue: '120 Batang', physicalOrRefValue: '120 Batang' },
      { label: 'Kuantitas Diterima (LPB)', docValue: '120 Batang', physicalOrRefValue: '108 Batang (Fisik Terhitung)', highlightMismatch: true },
      { label: 'Tanda Tangan Initial QC', docValue: 'Kosong (Belum Diperiksa)', physicalOrRefValue: 'Wajib Ada Stempel QC', highlightMismatch: true },
    ],
    question: 'Apa kesimpulan audit yang paling tepat atas transaksi penerimaan di Gudang Bahan Baku ini?',
    choices: [
      {
        id: 'c1_a',
        label: 'Pengendalian efektif karena angka pada LPB sudah sama dengan angka PO.',
        isCorrect: false,
        explanation:
          'Keliru. Menyamakan angka LPB dengan PO tanpa menghitung fisik dan tanpa tanda tangan QC justru merupakan kegagalan pengendalian penerimaan.',
      },
      {
        id: 'c1_b',
        label: 'Temuan Pengendalian: LPB dicatat 120 batang meski fisik 108 batang dan tanpa inspeksi QC.',
        isCorrect: true,
        explanation:
          'Tepat! Petugas melakukan blind-copying dari PO ke LPB tanpa penghitungan fisik independen & Initial QC, berisiko menyebabkan selisih persediaan dan pembayaran lebih.',
      },
      {
        id: 'c1_c',
        label: 'Langsung keluarkan BPPBG agar kayu segera dipotong di Departemen I.',
        isCorrect: false,
        explanation:
          'Keliru. Barang yang belum lolos QC dan memiliki selisih kuantitas tidak boleh langsung dimasukkan ke lini produksi sebelum dibuatkan berita acara selisih.',
      },
    ],
    points: 100,
  },
  {
    id: 'case_2',
    caseNumber: 2,
    zoneId: 'raw_warehouse',
    flowId: 'flow_issuance',
    title: 'Otorisasi Pengeluaran Bahan Penolong (BPPBG)',
    auditType: 'Test of Controls',
    scenario:
      'Departemen III membutuhkan tambahan 15 gulungan kain pelapis (fabrics) dan 20 blok busa untuk mengejar target shift sore. Petugas rak tertutup menyiapkan troli pengeluaran.',
    visualClue3D:
      'Amati jalur pemakaian bahan dari rak tertutup Gudang Bahan Baku menuju Departemen III pada model Isometric 3D.',
    documentTitle: 'Bukti Permintaan & Pengeluaran Barang (BPPBG-089)',
    documentCode: 'KKP-AUD-02 · Pemakaian Bahan',
    rows: [
      { label: 'Permintaan Departemen', docValue: 'Departemen III (Upholstery)', physicalOrRefValue: 'Departemen III' },
      { label: 'Item Diminta', docValue: '15 Roll Fabrics · 20 Busa', physicalOrRefValue: '15 Roll Fabrics · 20 Busa' },
      { label: 'Otorisasi Kepala Produksi', docValue: 'Tertandatangani (Bpk. Hendra)', physicalOrRefValue: 'Valid & Terverifikasi' },
      { label: 'Pembaruan Bin Card', docValue: 'Saldo Diperbarui (-15 Roll, -20 Busa)', physicalOrRefValue: 'Sesuai Mutasi Fisik' },
    ],
    question: 'Bagaimana hasil pengujian pengendalian (Test of Controls) atas pengeluaran BPPBG-089 ini?',
    choices: [
      {
        id: 'c2_a',
        label: 'Pengendalian Efektif: BPPBG terotorisasi resmi dan Kartu Gudang langsung diperbarui.',
        isCorrect: true,
        explanation:
          'Benar! Pemakaian bahan dari Gudang Bahan Baku ke Departemen III dilengkapi BPPBG yang sah, terotorisasi Kepala Produksi, dan tercatat mutasinya pada Bin Card.',
      },
      {
        id: 'c2_b',
        label: 'Temuan Audit: Pengeluaran kain seharusnya memakai Surat Jalan bukan BPPBG.',
        isCorrect: false,
        explanation:
          'Keliru. Surat Jalan hanya digunakan untuk pengiriman barang jadi ke pelanggan, sedangkan pengeluaran bahan ke produksi menggunakan BPPBG.',
      },
      {
        id: 'c2_c',
        label: 'Temuan Audit: Departemen III tidak boleh meminta bahan langsung ke Gudang Bahan Baku.',
        isCorrect: false,
        explanation:
          'Keliru. Dalam alur PT. ABC, bahan baku kayu ke Dept I dan bahan penolong (fabrics, busa, pegas) memang langsung dikeluarkan ke Dept III via BPPBG.',
      },
    ],
    points: 100,
  },
  {
    id: 'case_3',
    caseNumber: 3,
    zoneId: 'dept_1',
    flowId: 'flow_transfer',
    title: 'Penelusuran Transfer Komponen Dept I ke Dept II',
    auditType: 'Test of Controls',
    scenario:
      'Operator gergaji di Departemen I telah menyelesaikan pemotongan dan pembuatan sambungan (joinery) untuk 25 set komponen rangka sofa Jati pesanan Batch #B-14.',
    visualClue3D:
      'Inspeksi stasiun meja gergaji & palet keluar di Departemen I menuju meja perakitan di Departemen II.',
    documentTitle: 'Laporan Produksi Harian Dept I & Kartu HPP #B-14',
    documentCode: 'KKP-AUD-03 · Dept I ke Dept II',
    rows: [
      { label: 'Batch Pesanan', docValue: 'Batch #B-14 (Sofa Jati 3-Seater)', physicalOrRefValue: 'Batch #B-14' },
      { label: 'Unit Ditransfer ke Dept II', docValue: '25 Set Komponen Rangka', physicalOrRefValue: '25 Set di Troli Transfer' },
      { label: 'Sisa Potongan Kayu (Scrap)', docValue: 'Tercatat 18 kg (Masuk Gudang Sisa)', physicalOrRefValue: 'Tertampung Rapi di Bin Scrap' },
      { label: 'Paraf Serah Terima Dept II', docValue: 'Tercantum & Terverifikasi', physicalOrRefValue: 'Sesuai Prosedur' },
    ],
    question: 'Apa penilaian auditor terhadap jejak audit transfer Departemen I ke Departemen II tersebut?',
    choices: [
      {
        id: 'c3_a',
        label: 'Temuan Audit: Sisa potongan kayu (scrap) seharusnya dibuang tanpa dicatat.',
        isCorrect: false,
        explanation:
          'Keliru. Pencatatan scrap penting untuk mengendalikan rendemen bahan baku kayu dan mencegah penyalahgunaan sisa material bernilai tinggi seperti kayu jati.',
      },
      {
        id: 'c3_b',
        label: 'Sesuai Prosedur: Transfer tercatat di Laporan Produksi Harian & paraf antar-departemen lengkap.',
        isCorrect: true,
        explanation:
          'Tepat! Jejak audit (audit trail) transfer fisik dan pembebanan biaya pada Kartu Harga Pokok Pesanan #B-14 lengkap dan akurat.',
      },
      {
        id: 'c3_c',
        label: 'Temuan Audit: Komponen harus masuk Gudang Barang Jadi sebelum ke Departemen II.',
        isCorrect: false,
        explanation:
          'Keliru. Komponen kayu dari Departemen I langsung diproses ke Departemen II (Perakitan & Penghalusan), bukan ke Gudang Barang Jadi.',
      },
    ],
    points: 100,
  },
  {
    id: 'case_4',
    caseNumber: 4,
    zoneId: 'wip_warehouse',
    flowId: 'flow_transfer',
    title: 'Penilaian Tingkat Penyelesaian di Gudang WIP',
    auditType: 'Substantive Test',
    scenario:
      'Menjelang tutup buku akhir bulan, auditor menginspeksi Zona Penyangga Gudang WIP di tengah lantai produksi untuk menguji kewajaran saldo persediaan Barang Dalam Proses (HPP).',
    visualClue3D:
      'Lihat troli rangka sofa di tengah Gudang WIP. Rangka kayu sudah dirakit utuh dan dipernis mengkilap, namun belum dipasangi pegas, busa, maupun kain.',
    documentTitle: 'Kartu Harga Pokok Pesanan & Ikhtisar WIP Akhir Bulan',
    documentCode: 'KKP-AUD-04 · Gudang WIP',
    rows: [
      { label: 'Lokasi Fisik Barang', docValue: 'Gudang WIP (Buffer Tengah)', physicalOrRefValue: '16 Unit Rangka Tervernis' },
      { label: 'Status Pekerjaan Fisik', docValue: 'Selesai Dept I & II (Belum Dept III)', physicalOrRefValue: 'Rangka Utuh Tanpa Busa/Kain' },
      { label: 'Klaim % Penyelesaian Akuntansi', docValue: '95% Selesai (Hampir Jadi)', physicalOrRefValue: 'Estimasi Teknis Wajar: 60%', highlightMismatch: true },
      { label: 'Dampak Nilai HPP WIP', docValue: 'Rp 68.400.000 (Overstated)', physicalOrRefValue: 'Seharusnya Rp 43.200.000', highlightMismatch: true },
    ],
    question: 'Apa temuan substantif utama yang ditemukan auditor di Gudang WIP ini?',
    choices: [
      {
        id: 'c4_a',
        label: 'Tidak ada selisih karena seluruh rangka yang dipernis memang bernilai 95% biaya sofa.',
        isCorrect: false,
        explanation:
          'Keliru. Tahap Upholstery (Dept III: pegas, busa, dan kain pelapis) menyerap porsi biaya bahan penolong dan tenaga kerja yang sangat signifikan (~40%).',
      },
      {
        id: 'c4_b',
        label: 'Temuan Substantif: Persentase penyelesaian diklaim terlalu tinggi (95% vs 60%), menyebabkan WIP overstated.',
        isCorrect: true,
        explanation:
          'Tepat sekali! Mengakui 95% penyelesaian sebelum proses Dept III menyebabkan nilai persediaan WIP disajikan terlalu tinggi (overstated) dan HPP produk jadi menjadi terdistorsi.',
      },
      {
        id: 'c4_c',
        label: 'Gudang WIP tidak perlu diaudit karena hanya zona penyimpanan sementara antar shift.',
        isCorrect: false,
        explanation:
          'Keliru. Justru di zona buffer WIP ini risiko kehilangan komponen dan salah saji tingkat penyelesaian HPP paling sering terjadi.',
      },
    ],
    points: 120,
  },
  {
    id: 'case_5',
    caseNumber: 5,
    zoneId: 'dept_3',
    flowId: 'flow_completion',
    title: 'Uji Pisah Batas (Cutoff) Laporan Produk Selesai',
    auditType: 'Substantive Test',
    scenario:
      'Auditor memeriksa area akhir Departemen III (Pelapisan & Jok) untuk memastikan sofa yang selesai diproduksi ditransfer tepat waktu ke Gudang Barang Jadi dengan Laporan Produk Selesai.',
    visualClue3D:
      'Perhatikan unit sofa selesai di ujung jalur Departemen III yang sudah dibungkus dan siap dipindahkan ke Gudang Barang Jadi.',
    documentTitle: 'Laporan Produk Selesai (LPS-2026-312)',
    documentCode: 'KKP-AUD-05 · Penyelesaian Produk',
    rows: [
      { label: 'Nomor Seri Batch', docValue: 'LPS-2026-312 (Batch #B-12)', physicalOrRefValue: 'Batch #B-12' },
      { label: 'Jumlah Sofa Lolos Final QC', docValue: '12 Unit Sofa Velvet Teal', physicalOrRefValue: '12 Unit Terverifikasi' },
      { label: 'Tanggal Transfer ke Gudang Jadi', docValue: '29 Nov 2026 · Shift 2', physicalOrRefValue: 'Tercatat di Buku Gudang 29 Nov' },
      { label: 'Otorisasi Pengawas Dept III & QC', docValue: 'Lengkap (2 Tanda Tangan)', physicalOrRefValue: 'Valid & Sesuai Periode' },
    ],
    question: 'Bagaimana kesimpulan auditor terkait pengujian penyelesaian produk (LPS-2026-312)?',
    choices: [
      {
        id: 'c5_a',
        label: 'Wajar & Efektif: Transfer ke Gudang Barang Jadi didukung LPS resmi, Final QC, dan pisah batas akurat.',
        isCorrect: true,
        explanation:
          'Benar! Dokumen Laporan Produk Selesai lengkap dengan persetujuan Final QC dan dicatat pada periode akuntansi yang tepat.',
      },
      {
        id: 'c5_b',
        label: 'Temuan Audit: Sofa selesai tidak boleh memiliki tanda tangan Final QC dari Departemen III.',
        isCorrect: false,
        explanation:
          'Keliru. Justru inspeksi Final QC wajib dilakukan sebelum barang masuk ke Gudang Barang Jadi agar produk cacat tidak tercatat sebagai persediaan siap jual.',
      },
      {
        id: 'c5_c',
        label: 'Temuan Audit: Laporan Produk Selesai harus diganti dengan Purchase Order.',
        isCorrect: false,
        explanation:
          'Keliru. Purchase Order digunakan untuk pembelian bahan ke supplier, bukan penyerahan produk jadi internal.',
      },
    ],
    points: 100,
  },
  {
    id: 'case_6',
    caseNumber: 6,
    zoneId: 'finished_warehouse',
    flowId: 'flow_shipping',
    title: 'Stock Opname & Pemisahan Tugas di Dok Pengiriman',
    auditType: 'Substantive Test',
    scenario:
      'Auditor melakukan Stock Opname di Gudang Barang Jadi sekaligus mengamati pemuatan sofa ke truk pelanggan di Loading Dock pengiriman yang terpisah.',
    visualClue3D:
      'Cek area staging & dok pengiriman Gudang Barang Jadi: terdapat sofa yang sedang dimuat ke truk pengiriman, namun periksa kecocokan catatan stok & pemisahan tugas.',
    documentTitle: 'Berita Acara Stock Opname & Surat Jalan SJ-774',
    documentCode: 'KKP-AUD-06 · Gudang Barang Jadi',
    rows: [
      { label: 'Saldo Buku Gudang Barang Jadi', docValue: '18 Unit Sofa Siap Jual', physicalOrRefValue: '15 Unit Fisik di Rak + Staging', highlightMismatch: true },
      { label: 'Unit Dimuat ke Truk Pelanggan', docValue: '3 Unit di Loading Dock', physicalOrRefValue: 'Belum Ada Surat Jalan Resmi!', highlightMismatch: true },
      { label: 'Petugas Pengirim & Penjaga Gudang', docValue: 'Dirangkap 1 Orang (Sdr. Riko)', physicalOrRefValue: 'Seharusnya Dipisah (Segregation of Duties)', highlightMismatch: true },
    ],
    question: 'Apa temuan kritis pada pengujian substantif & pengendalian di Gudang Barang Jadi ini?',
    choices: [
      {
        id: 'c6_a',
        label: 'Tidak masalah karena 15 unit di rak + 3 unit di truk tetap berjumlah 18 unit.',
        isCorrect: false,
        explanation:
          'Keliru! Pengeluaran barang dari gudang ke truk tanpa Surat Jalan dan rangkap jabatan penjaga gudang-pengirim membuka celah besar pencurian atau fiktif penjualan.',
      },
      {
        id: 'c6_b',
        label: 'Temuan Kritis: Rangkap tugas penyimpanan-pengiriman & pemuatan 3 unit sofa tanpa Surat Jalan.',
        isCorrect: true,
        explanation:
          'Sangat tepat! Pemisahan tugas (segregation of duties) dilanggar dan pengiriman berjalan tanpa Surat Order Pengiriman & Surat Jalan yang sah, menyebabkan selisih fisik opname.',
      },
      {
        id: 'c6_c',
        label: 'Pintu dok pengiriman seharusnya digabung saja dengan pintu penerimaan bahan baku.',
        isCorrect: false,
        explanation:
          'Keliru. Pemisahan fisik pintu penerimaan bahan baku dan dok pengiriman barang jadi adalah prinsip dasar pengendalian fisik untuk mencegah salah arus dan kecurangan.',
      },
    ],
    points: 130,
  },
];
