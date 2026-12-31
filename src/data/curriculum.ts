import { createSeededRng, pickFrom, randomStep, round2 } from '../engine/seededRandom';
import { solveVectors2D } from '../engine/vectors';
import { solveBeam } from '../engine/beamSolver';
import { buildTrussPreset, solveTruss } from '../engine/trussSolver';
import { solvePortalFrame, solveThreeHingedArch } from '../engine/frameArchSolver';
import { computeBeamInfluenceLine, computeTrussInfluenceLine } from '../engine/influenceLineSolver';
import { buildSectionPreset, solveCompositeSection } from '../engine/sectionSolver';

export interface PretestQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface VerificationField {
  id: string;
  label: string;
  unit: string;
  expected: number;
  hint: string;
}

export interface ModuleChallenge {
  prompt: string;
  parametersSummary: string[];
  fields: VerificationField[];
}

export interface MeetingMetadata {
  meetingNumber: number;
  type: 'lab' | 'uts' | 'uas';
  phase: 'Fase 1: Dasar Gaya & Balok' | 'Evaluasi 1 (UTS)' | 'Fase 2: Rangka, Portal & Garis Pengaruh' | 'Evaluasi 2 (UAS)';
  title: string;
  shortTitle: string;
  cpmk: string;
  durationMinutes: number;
  summary: string;
  keyFormulas: string[];
  guidedMissions: string[];
  whatIfPrompt: string;
  pretest: PretestQuestion[];
}

export const CURRICULUM: MeetingMetadata[] = [
  {
    meetingNumber: 1,
    type: 'lab',
    phase: 'Fase 1: Dasar Gaya & Balok',
    title: 'Pengenalan Lab, Sistem Satuan, & Vektor Gaya 2D',
    shortTitle: 'Vektor Gaya 2D',
    cpmk: 'CPMK-1: Mampu menguraikan dan menyusun resultan gaya 2D secara grafis (poligon) dan analitis.',
    durationMinutes: 120,
    summary:
      'Mempelajari penguraian vektor gaya ke sumbu ortogonal (Fx, Fy), penyusunan poligon gaya secara grafis, dan penentuan magnitudo serta arah resultan gaya koplanar konkuren.',
    keyFormulas: [
      'Fx = F · cos(θ),  Fy = F · sin(θ)',
      'Rx = ΣFx,  Ry = ΣFy',
      'R = √(Rx² + Ry²),  θR = atan2(Ry, Rx)',
    ],
    guidedMissions: [
      'Atur minimal 3 vektor gaya dengan sudut berbeda di kuadran I, II, dan IV pada papan gaya virtual.',
      'Bandingkan vektor penutup pada Poligon Gaya (grafis) terhadap hasil penjumlahan komponen Rx dan Ry (analitis).',
      'Cari gaya penyeimbang (equilibrant) dengan besar sama namun berlawanan arah 180° dari resultan R.',
    ],
    whatIfPrompt:
      'Mengapa pada praktikum manual metode poligon gaya sering menghasilkan selisih (galat) dibanding metode analitis, dan bagaimana sudut antar vektor memengaruhi ketelitiannya?',
    pretest: [
      {
        id: 'p1-q1',
        question: 'Sebuah gaya F = 50 kN membentuk sudut 37° terhadap sumbu +X (cos 37° ≈ 0,8; sin 37° ≈ 0,6). Berapa komponen Fx dan Fy?',
        options: ['Fx = 40 kN, Fy = 30 kN', 'Fx = 30 kN, Fy = 40 kN', 'Fx = 50 kN, Fy = 0 kN', 'Fx = 25 kN, Fy = 25 kN'],
        correctIndex: 0,
        explanation: 'Fx = 50 × 0,8 = 40 kN dan Fy = 50 × 0,6 = 30 kN.',
      },
      {
        id: 'p1-q2',
        question: 'Syarat agar sebuah partikel berada dalam keseimbangan statis pada bidang 2D adalah...',
        options: ['ΣFx = 0 saja', 'ΣFx = 0 dan ΣFy = 0', 'R = maks', 'θR = 90°'],
        correctIndex: 1,
        explanation: 'Keseimbangan partikel 2D menuntut resultan komponen horizontal dan vertikal masing-masing bernilai nol.',
      },
      {
        id: 'p1-q3',
        question: 'Jika poligon gaya tertutup sempurna (ujung vektor terakhir kembali ke titik pangkal), maka resultan R bernilai...',
        options: ['Tak hingga', 'Sama dengan gaya terbesar', '0 kN (seimbang)', 'Negatif'],
        correctIndex: 2,
        explanation: 'Poligon gaya tertutup menandakan penjumlahan vektor nol sehingga partikel seimbang.',
      },
    ],
  },
  {
    meetingNumber: 2,
    type: 'lab',
    phase: 'Fase 1: Dasar Gaya & Balok',
    title: 'Momen Gaya, Kopel, & Titik Tangkap Resultan (Teorema Varignon)',
    shortTitle: 'Momen & Varignon',
    cpmk: 'CPMK-1: Mampu menghitung momen gaya, momen kopel, dan membuktikan Teorema Varignon untuk garis kerja resultan.',
    durationMinutes: 120,
    summary:
      'Menganalisis efek rotasi gaya terhadap titik pusat momen, sifat bebas lokasi dari momen kopel, dan penggunaan Teorema Varignon untuk menentukan letak garis kerja resultan.',
    keyFormulas: [
      'MO = F · d⊥  (searah jarum jam +)',
      'ΣMO = Σ(yi·Fxi − xi·Fyi) + ΣMkopel',
      'Teorema Varignon: MO(R) = ΣMO(Fi)  ⇒  x_potong = −MO / Ry',
    ],
    guidedMissions: [
      'Geser titik pusat momen O(x0, y0) dan amati bahwa besar momen kopel murni tidak berubah meski pusat momen digeser.',
      'Tambahkan dua gaya sejajar dan temukan titik potong garis kerja resultan dengan sumbu X.',
      'Verifikasi bahwa momen resultan R × d⊥ identik dengan jumlah aljabar momen masing-masing gaya (Teorema Varignon).',
    ],
    whatIfPrompt:
      'Apa yang terjadi pada nilai momen total jika pusat momen O digeser tepat ke atas garis kerja vektor resultan R? Jelaskan makna fisiknya!',
    pretest: [
      {
        id: 'p2-q1',
        question: 'Menurut Teorema Varignon, momen dari gaya resultan terhadap suatu titik O sama dengan...',
        options: [
          'Selisih gaya terbesar dan terkecil',
          'Jumlah aljabar momen masing-masing gaya komponennya terhadap titik O yang sama',
          'Perkalian massa dan percepatan sudut',
          'Nol jika terdapat kopel',
        ],
        correctIndex: 1,
        explanation: 'Teorema Varignon menyatakan bahwa momen resultan terhadap titik sembarang sama dengan jumlah momen komponennya terhadap titik tersebut.',
      },
      {
        id: 'p2-q2',
        question: 'Momen kopel dibentuk oleh dua gaya sejajar yang besarnya sama, berlawanan arah, dan terpisah jarak d. Kopel bersifat...',
        options: ['Vektor terikat di titik asal', 'Vektor bebas (momennya sama terhadap titik mana pun)', 'Selalu menghasilkan gaya geser', 'Tergantung jenis tumpuan'],
        correctIndex: 1,
        explanation: 'Momen kopel M = F × d tidak bergantung pada lokasi titik tinjau (free vector).',
      },
      {
        id: 'p2-q3',
        question: 'Gaya vertikal ke bawah F = 25 kN bekerja di x = 4 m. Berapa momennya terhadap titik O(0,0) dengan konvensi searah jarum jam positif?',
        options: ['+100 kNm', '−100 kNm', '+6,25 kNm', '0 kNm'],
        correctIndex: 0,
        explanation: 'Gaya ke bawah di sebelah kanan titik O memutar searah jarum jam sebesar 25 × 4 = +100 kNm.',
      },
    ],
  },
  {
    meetingNumber: 3,
    type: 'lab',
    phase: 'Fase 1: Dasar Gaya & Balok',
    title: 'Pemodelan Struktur, Jenis Tumpuan, & Diagram Benda Bebas (DBB)',
    shortTitle: 'Tumpuan & DBB',
    cpmk: 'CPMK-2: Mampu mengidealisasi struktur sipil, mengidentifikasi reaksi tumpuan, menyusun DBB, dan mengevaluasi kestabilan statis.',
    durationMinutes: 120,
    summary:
      'Mempelajari pemodelan tumpuan Sendi (2 reaksi), Rol (1 reaksi), Jepit (3 reaksi), serta uji derajat ketidaktentuan statis (r vs 3) dan instabilitas geometris (labil).',
    keyFormulas: [
      'Sendi (Pin): RAv, RAh (2 reaksi)',
      'Rol (Roller): RBv (1 reaksi tegak lurus bidang gelincir)',
      'Jepit (Fixed): RAv, RAh, MA (3 reaksi)',
      'Statis Tertentu: r = 3 + s  (s = jumlah sendi dalam)',
    ],
    guidedMissions: [
      'Uji konfigurasi tumpuan Rol–Rol pada balok lalu aktifkan beban miring untuk mengamati instabilitas (struktur bergeser/labil).',
      'Bandingkan derajat ketidaktentuan pada Sendi–Rol (statis tertentu) vs Jepit–Jepit (statis tak tentu derajat 3).',
      'Lengkapi identifikasi DBB untuk 5 studi kasus struktur nyata (jembatan sederhana, kanopi kantilever, papan reklame, balok Gerber).',
    ],
    whatIfPrompt:
      'Mengapa jembatan balok sederhana di lapangan umumnya menggunakan tumpuan Sendi di satu ujung dan Rol (elastomer/bearing) di ujung lainnya, bukan Sendi–Sendi?',
    pretest: [
      {
        id: 'p3-q1',
        question: 'Berapa jumlah komponen reaksi tumpuan pada tumpuan Jepit (Fixed Support) untuk struktur 2D?',
        options: ['1 reaksi vertikal', '2 reaksi (vertikal & horizontal)', '3 reaksi (vertikal, horizontal, & momen)', '4 reaksi'],
        correctIndex: 2,
        explanation: 'Tumpuan jepit menahan translasi arah X, translasi arah Y, dan rotasi (momen), sehingga memiliki 3 komponen reaksi.',
      },
      {
        id: 'p3-q2',
        question: 'Sebuah balok tunggal ditumpu oleh dua tumpuan Rol horizontal di kedua ujungnya. Struktur ini tergolong...',
        options: ['Statis tertentu stabil', 'Statis tak tentu derajat 1', 'Labil (tidak stabil secara horizontal)', 'Balok Gerber'],
        correctIndex: 2,
        explanation: 'Dua tumpuan rol hanya memberikan 2 reaksi vertikal (r = 2 < 3) sehingga tidak ada penahan gaya horizontal (labil).',
      },
      {
        id: 'p3-q3',
        question: 'Fungsi utama Diagram Benda Bebas (DBB / FBD) dalam analisis statika adalah...',
        options: [
          'Menggambarkan tulangan baja beton',
          'Mengisolasi struktur dan mengganti seluruh tumpuan dengan vektor gaya reaksinya',
          'Menghitung biaya material jembatan',
          'Menentukan kadar air tanah',
        ],
        correctIndex: 1,
        explanation: 'DBB memisahkan struktur dari lingkungannya dan menampakkan semua gaya luar serta reaksi tumpuan agar persamaan kesetimbangan dapat disusun.',
      },
    ],
  },
  {
    meetingNumber: 4,
    type: 'lab',
    phase: 'Fase 1: Dasar Gaya & Balok',
    title: 'Reaksi Tumpuan Balok Sederhana (Beban Terpusat, Miring, & Momen Luar)',
    shortTitle: 'Reaksi Balok Sederhana',
    cpmk: 'CPMK-2: Mampu menghitung reaksi tumpuan balok sederhana akibat beban titik vertikal, beban miring, dan momen luar.',
    durationMinutes: 120,
    summary:
      'Eksperimen menggunakan Virtual Load Cell pada balok Sendi–Rol untuk menguji pengaruh posisi beban titik, sudut kemiringan beban (menimbulkan gaya horizontal RAH), dan kopel luar.',
    keyFormulas: [
      'ΣFx = 0  ⇒  RAh + Σ(Pi · cos αi) = 0',
      'ΣMA = 0  ⇒  RBv = [Σ(Pv · xi) + ΣMluar] / L',
      'ΣFy = 0  ⇒  RAv = ΣPv − RBv',
    ],
    guidedMissions: [
      'Geser beban terpusat P dari tumpuan A menuju tumpuan B dan amati perubahan linier pembacaan sensor RAv dan RBv.',
      'Ubah sudut beban P menjadi 60° (miring) dan amati munculnya reaksi horizontal RAh pada tumpuan Sendi A.',
      'Tambahkan momen luar M0 searah jarum jam dan perhatikan bagaimana kopel luar menimbulkan pasangan reaksi berlawanan tanda (±M0/L).',
    ],
    whatIfPrompt:
      'Jika sebuah momen luar murni M0 searah jarum jam digeser dari x = 2 m ke x = 6 m pada balok sederhana bentang 8 m, apakah besar reaksi tumpuan RAv dan RBv berubah? Jelaskan!',
    pretest: [
      {
        id: 'p4-q1',
        question: 'Balok sederhana bentang L = 6 m memikul beban titik P = 30 kN tepat di x = 2 m dari tumpuan A. Berapa reaksi RBv?',
        options: ['10 kN', '15 kN', '20 kN', '30 kN'],
        correctIndex: 0,
        explanation: 'ΣMA = 0 ⇒ 30 × 2 − RBv × 6 = 0 ⇒ RBv = 60 / 6 = 10 kN.',
      },
      {
        id: 'p4-q2',
        question: 'Pada balok dengan Sendi di A dan Rol di B, jika bekerja beban miring ke kanan bawah, tumpuan mana yang menahan komponen horizontal?',
        options: ['Tumpuan Rol B', 'Tumpuan Sendi A', 'Terbagi rata di A dan B', 'Tidak ada yang menahan'],
        correctIndex: 1,
        explanation: 'Hanya tumpuan Sendi A yang mampu memberikan reaksi horizontal RAh.',
      },
      {
        id: 'p4-q3',
        question: 'Beban momen luar M0 = 24 kNm searah jarum jam bekerja pada balok sederhana bentang L = 6 m. Besar reaksi vertikal di B adalah...',
        options: ['+4 kN (ke atas)', '−4 kN (ke bawah)', '0 kN', '+24 kN'],
        correctIndex: 0,
        explanation: 'ΣMA = 0 ⇒ +24 − RBv × 6 = 0 ⇒ RBv = +4 kN ke atas (dan RAv = −4 kN ke bawah).',
      },
    ],
  },
  {
    meetingNumber: 5,
    type: 'lab',
    phase: 'Fase 1: Dasar Gaya & Balok',
    title: 'Reaksi Tumpuan Beban Terdistribusi (Merata, Segitiga, & Trapesium)',
    shortTitle: 'Beban Terdistribusi',
    cpmk: 'CPMK-2: Mampu mereduksi beban merata, segitiga, dan trapesium menjadi resultan ekuivalen untuk menghitung reaksi balok sederhana dan overstek.',
    durationMinutes: 120,
    summary:
      'Memvisualisasikan pemodelan beban pelat lantai (merata), tekanan hidrostatis/tanah (segitiga), dan kombinasi trapesium pada balok sederhana maupun balok berujung kantilever (overstek).',
    keyFormulas: [
      'Beban Merata: Q = q · b,  titik berat di b/2',
      'Beban Segitiga: Q = ½ · qmax · b,  titik berat di ⅓ b dari sisi tinggi',
      'Beban Trapesium: Q = ½(q1 + q2) · b,  x̄ = (b/3)·(q1 + 2q2)/(q1 + q2)',
    ],
    guidedMissions: [
      'Atur beban segitiga (q1 = 0, q2 = 24 kN/m) dan amati letak vektor resultan ekuivalen Q pada posisi 2/3 bentang.',
      'Aktifkan mode Balok Overstek (tumpuan B digeser ke dalam bentang) dan amati kapan reaksi RAv berbalik arah menjadi negatif (tarik ke bawah).',
      'Bandingkan reaksi akibat beban trapesium sebagai penjumlahan beban persegi + segitiga.',
    ],
    whatIfPrompt:
      'Pada balok overstek dengan beban merata penuh, mengapa menggeser tumpuan B terlalu jauh ke kiri dapat menyebabkan ujung tumpuan A terangkat (reaksi RAv negatif)?',
    pretest: [
      {
        id: 'p5-q1',
        question: 'Sebuah beban segitiga meningkat linier dari 0 di x = 0 hingga q = 18 kN/m di x = 6 m. Besar resultan Q dan posisinya dari x = 0 adalah...',
        options: ['Q = 54 kN di x = 4 m', 'Q = 54 kN di x = 2 m', 'Q = 108 kN di x = 3 m', 'Q = 36 kN di x = 4 m'],
        correctIndex: 0,
        explanation: 'Q = ½ × 18 × 6 = 54 kN, bekerja pada jarak (2/3) × 6 = 4 m dari ujung nol.',
      },
      {
        id: 'p5-q2',
        question: 'Resultan beban terdistribusi Q hanya sah menggantikan beban asli untuk menghitung...',
        options: ['Reaksi tumpuan luar', 'Gaya dalam di tengah daerah beban terdistribusi', 'Lendutan maksimum', 'Tegangan geser lokal'],
        correctIndex: 0,
        explanation: 'Penggantian dengan beban titik ekuivalen Q sah untuk kesetimbangan eksternal (reaksi tumpuan), tetapi gaya dalam (SFD/BMD) di dalam rentang beban harus diintegralkan secara kontinu.',
      },
      {
        id: 'p5-q3',
        question: 'Beban merata q = 10 kN/m sepanjang 8 m penuh pada balok sederhana menghasilkan RAv dan RBv sebesar...',
        options: ['RAv = 40 kN, RBv = 40 kN', 'RAv = 80 kN, RBv = 80 kN', 'RAv = 20 kN, RBv = 60 kN', 'RAv = 10 kN, RBv = 10 kN'],
        correctIndex: 0,
        explanation: 'Total beban Q = 10 × 8 = 80 kN simetris, sehingga RAv = RBv = 40 kN.',
      },
    ],
  },
  {
    meetingNumber: 6,
    type: 'lab',
    phase: 'Fase 1: Dasar Gaya & Balok',
    title: 'Gaya Dalam Balok Sederhana: NFD, SFD, & BMD (Live Section Slicer)',
    shortTitle: 'NFD, SFD & BMD Balok',
    cpmk: 'CPMK-3: Mampu menyusun persamaan dan menggambar diagram Gaya Normal (NFD), Lintang (SFD), dan Momen Lentur (BMD) beserta titik kritisnya.',
    durationMinutes: 150,
    summary:
      'Memotong balok secara virtual di sembarang x untuk mengamati keseimbangan potongan kiri/kanan, hubungan diferensial dD/dx = −q dan dM/dx = D, serta penggambaran BMD sesuai konvensi serat tarik Indonesia.',
    keyFormulas: [
      'dD/dx = −q(x),   dM/dx = D(x)',
      'Momen ekstrem lokal terjadi saat D(x) = 0',
      'Konvensi Indonesia: M(+) serat bawah tertarik digambar ke BAWAH',
    ],
    guidedMissions: [
      'Geser pengiris potongan (Section Slicer) dari x = 0 ke x = L sambil mengamati DBB potongan kiri dan perubahan nilai N(x), D(x), M(x).',
      'Temukan koordinat x tempat kurva gaya lintang memotong sumbu nol (D = 0) dan verifikasi bahwa titik tersebut tepat merupakan puncak momen maksimum.',
      'Coba tombol ubah konvensi diagram (Standar Indonesia vs Standar AS) untuk memahami perbedaan orientasi visual BMD.',
    ],
    whatIfPrompt:
      'Bagaimana bentuk kurva SFD dan BMD pada segmen balok yang memikul beban merata konstan q dibanding segmen tanpa beban? Hubungkan dengan persamaan dD/dx = −q dan dM/dx = D!',
    pretest: [
      {
        id: 'p6-q1',
        question: 'Pada balok sederhana bentang L dengan beban merata penuh q, momen lentur maksimum di tengah bentang bernilai...',
        options: ['qL² / 8', 'qL² / 2', 'qL / 4', 'qL² / 12'],
        correctIndex: 0,
        explanation: 'Di x = L/2, M = (qL/2)(L/2) − q(L/2)(L/4) = qL²/8.',
      },
      {
        id: 'p6-q2',
        question: 'Menurut konvensi penggambaran Teknik Sipil Indonesia (sisi serat tertarik), momen lentur positif (+ / sagging) digambarkan di...',
        options: ['Atas sumbu balok', 'Bawah sumbu balok', 'Sebelah kanan tumpuan', 'Tidak memiliki tanda'],
        correctIndex: 1,
        explanation: 'Momen positif menyebabkan serat bawah tertarik (melendut ke bawah), sehingga di Indonesia BMD(+) digambar di sisi bawah sumbu balok.',
      },
      {
        id: 'p6-q3',
        question: 'Loncatan vertikal tiba-tiba pada diagram Gaya Lintang (SFD) selalu disebabkan oleh adanya...',
        options: ['Beban merata konstan', 'Beban terpusat atau reaksi tumpuan vertikal', 'Gaya aksial horizontal', 'Perubahan suhu'],
        correctIndex: 1,
        explanation: 'Beban titik vertikal dan reaksi vertikal menimbulkan diskontinuitas (loncatan) sebesar gaya tersebut pada SFD.',
      },
    ],
  },
  {
    meetingNumber: 7,
    type: 'lab',
    phase: 'Fase 1: Dasar Gaya & Balok',
    title: 'Analisis Balok Kantilever & Balok Gerber (Sendi Dalam / Internal Hinge)',
    shortTitle: 'Kantilever & Gerber',
    cpmk: 'CPMK-3: Mampu menganalisis balok kantilever dan balok majemuk Gerber dengan pemisahan struktur anak–induk pada sendi dalam.',
    durationMinutes: 150,
    summary:
      'Mempelajari distribusi momen negatif pada kantilever serta teknik pemisahan balok Gerber pada sendi dalam (MS = 0) untuk mereduksi momen lentur jembatan bentang panjang.',
    keyFormulas: [
      'Syarat Sendi Dalam (Gerber): M(xS) = 0',
      'Urutan Hitung: Selesaikan Balok Anak (menumpang) dulu → transfer reaksi RS ke Balok Induk',
      'Kantilever (ujung bebas): Mjepit = −(P·L + ½ q·L²)',
    ],
    guidedMissions: [
      'Bandingkan diagram BMD Balok Kantilever (seluruhnya momen negatif/hogging) dengan Balok Gerber.',
      'Pada mode Balok Gerber, geser posisi Sendi Dalam (S) sepanjang bentang B–C dan amati perubahan momen negatif di atas tumpuan B serta momen positif di tengah bentang.',
      'Cari posisi sendi Gerber optimal yang menyamakan nilai mutlak momen maksimum positif dan negatif.',
    ],
    whatIfPrompt:
      'Mengapa pada jembatan bentang panjang penempatan sendi Gerber pada jarak sekitar 0,15L–0,25L dari tumpuan tengah jauh lebih efisien dibanding memisahkannya menjadi dua balok sederhana?',
    pretest: [
      {
        id: 'p7-q1',
        question: 'Nilai momen lentur tepat pada titik Sendi Dalam (Internal Hinge) sebuah Balok Gerber selalu bernilai...',
        options: ['Maksimum', 'Minimum', '0 kNm', 'Sama dengan reaksi tumpuan'],
        correctIndex: 2,
        explanation: 'Sendi dalam bebas berotasi sehingga tidak dapat meneruskan momen lentur (MS = 0).',
      },
      {
        id: 'p7-q2',
        question: 'Dalam analisis Balok Gerber, bagian struktur mana yang harus diselesaikan terlebih dahulu?',
        options: ['Balok induk (yang ditumpangi)', 'Balok anak (yang menumpang pada sendi)', 'Tumpuan paling kiri', 'Boleh acak tanpa pemisahan'],
        correctIndex: 1,
        explanation: 'Balok anak diselesaikan lebih dulu untuk mendapatkan gaya transfer pada sendi (RS), lalu gaya tersebut dibebankan berlawanan arah ke balok induk.',
      },
      {
        id: 'p7-q3',
        question: 'Balok kantilever sepanjang 4 m dijepit di kiri memikul beban titik P = 15 kN di ujung bebas. Momen pada tumpuan jepit adalah...',
        options: ['−60 kNm (serat atas tertarik)', '+60 kNm (serat bawah tertarik)', '−15 kNm', '0 kNm'],
        correctIndex: 0,
        explanation: 'M = −15 × 4 = −60 kNm (hogging, menyebabkan serat atas mengalami tarik).',
      },
    ],
  },
  {
    meetingNumber: 8,
    type: 'uts',
    phase: 'Evaluasi 1 (UTS)',
    title: 'Evaluasi 1 — Ujian Tengah Semester (UTS) Praktikum',
    shortTitle: 'Evaluasi 1 (UTS)',
    cpmk: 'Evaluasi capaian CPMK-1 s.d. CPMK-3: Vektor, Momen, DBB, Reaksi Tumpuan, NFD/SFD/BMD Balok & Balok Gerber.',
    durationMinutes: 90,
    summary:
      'Ujian praktikum berbasis simulasi dengan parameter soal unik berbasis NIM (anti-plagiarisme), timer terintegrasi, dan koreksi otomatis untuk reaksi tumpuan, gaya lintang ekstrem, serta momen maksimum.',
    keyFormulas: ['ΣFx = 0, ΣFy = 0, ΣM = 0', 'M_maks terjadi pada D(x) = 0', 'Sendi Gerber: M(xS) = 0'],
    guidedMissions: ['Kerjakan 3 paket soal NIM-seeded dalam batas waktu 90 menit dan kirim hasil evaluasi ke sistem.'],
    whatIfPrompt: 'Refleksi hasil evaluasi UTS Praktikum.',
    pretest: [],
  },
  {
    meetingNumber: 9,
    type: 'lab',
    phase: 'Fase 2: Rangka, Portal & Garis Pengaruh',
    title: 'Rangka Batang (Truss): Metode Keseimbangan Titik Buhul (Method of Joints)',
    shortTitle: 'Truss: Titik Buhul',
    cpmk: 'CPMK-4: Mampu menghitung gaya aksial tarik/tekan seluruh batang rangka dengan Metode Titik Buhul dan mengenali batang nol.',
    durationMinutes: 150,
    summary:
      'Menganalisis jembatan rangka batang tipe Pratt, Howe, dan Warren melalui urutan penyelesaian titik buhul (maksimal 2 batang tak diketahui per buhul), membedakan batang Tarik (Biru) dan Tekan (Merah), serta mengidentifikasi batang nol (Zero-Force Members).',
    keyFormulas: [
      'Syarat Statis Tertentu Truss: m + r = 2j',
      'Tiap Titik Buhul: ΣFx = 0 dan ΣFy = 0',
      'Tanda Gaya: (+) Tarik (Tension / Biru), (−) Tekan (Compression / Merah)',
    ],
    guidedMissions: [
      'Bandingkan tipe rangka Pratt, Howe, dan Warren dengan beban identik, lalu amati perbedaan perilaku batang diagonal (tarik vs tekan).',
      'Jalankan mode Langkah-per-Langkah (Step-by-Step Joint Solver) dari tumpuan A hingga seluruh batang terpecahkan.',
      'Identifikasi batang nol (Zero-Force Member) yang muncul pada jembatan Pratt saat beban hanya bekerja di tepi bawah.',
    ],
    whatIfPrompt:
      'Pada jembatan rangka Pratt dengan beban gravitasi di bawah, batang diagonalnya dominan mengalami TARIK sedangkan pada rangka Howe mengalami TEKAN. Mengapa hal ini penting bagi desain profil baja yang rawan tekuk (buckling)?',
    pretest: [
      {
        id: 'p9-q1',
        question: 'Syarat determinasi statis untuk rangka batang bidang 2D dengan m batang, r reaksi tumpuan, dan j titik buhul adalah...',
        options: ['m + r = 2j', 'm + j = 2r', 'm = 3j − r', 'm + r = 3j'],
        correctIndex: 0,
        explanation: 'Setiap titik buhul menyediakan 2 persamaan kesetimbangan (ΣFx = 0, ΣFy = 0), sehingga jumlah anu m + r harus sama dengan 2j.',
      },
      {
        id: 'p9-q2',
        question: 'Jika pada sebuah titik buhul tanpa beban luar bertemu tepat 3 batang dan dua di antaranya segaris lurus (kolinear), maka gaya pada batang ketiga adalah...',
        options: ['Sama dengan reaksi tumpuan', '0 kN (Batang Nol)', 'Tarik maksimum', 'Tekan maksimum'],
        correctIndex: 1,
        explanation: 'Kesetimbangan tegak lurus terhadap dua batang kolinear memaksa komponen gaya batang ketiga bernilai nol.',
      },
      {
        id: 'p9-q3',
        question: 'Dalam Metode Titik Buhul, kita hanya dapat langsung menyelesaikan sebuah titik buhul jika jumlah batang yang belum diketahui di titik tersebut paling banyak...',
        options: ['1 batang', '2 batang', '3 batang', '4 batang'],
        correctIndex: 1,
        explanation: 'Hanya tersedia 2 persamaan independen (ΣFx = 0 dan ΣFy = 0) pada satu titik buhul.',
      },
    ],
  },
  {
    meetingNumber: 10,
    type: 'lab',
    phase: 'Fase 2: Rangka, Portal & Garis Pengaruh',
    title: 'Rangka Batang: Metode Potongan (Ritter) & Grafis (Cremona)',
    shortTitle: 'Truss: Ritter & Cremona',
    cpmk: 'CPMK-4: Mampu menghitung gaya batang target secara langsung dengan Metode Potongan Ritter serta memverifikasinya dengan poligon gaya Cremona.',
    durationMinutes: 150,
    summary:
      'Memotong struktur rangka melalui maksimal 3 batang tidak konkuren untuk mencari gaya batang langsung menggunakan satu persamaan momen (ΣM_Ritter = 0), lalu membandingkannya dengan diagram poligon Cremona.',
    keyFormulas: [
      'Potongan Ritter: potong maks. 3 batang tidak konkuren',
      'Pilih titik potong 2 batang lain sebagai pusat momen: ΣM_Ritter = 0',
      'Cremona: poligon gaya tertutup untuk setiap buhul disusun bersambung',
    ],
    guidedMissions: [
      'Pilih Panel Potongan Ritter (Panel 1, Panel 2, atau Panel 3) dan amati 3 batang yang terpotong beserta titik pusat momen Ritter-nya.',
      'Bandingkan persamaan momen Ritter untuk batang tepi atas (A1), tepi bawah (B2), dan diagonal (D2).',
      'Amati Diagram Cremona interaktif dan cocokkan panjang segmen garis poligon gaya terhadap nilai gaya batang analitis.',
    ],
    whatIfPrompt:
      'Kapan Metode Potongan Ritter jauh lebih unggul dibandingkan Metode Titik Buhul, dan apa batasan utamanya jika suatu potongan memotong 4 batang sekaligus?',
    pretest: [
      {
        id: 'p10-q1',
        question: 'Berapa jumlah maksimum batang tak diketahui yang umumnya boleh dipotong dalam satu potongan Metode Ritter agar langsung terselesaikan?',
        options: ['1 batang', '2 batang', '3 batang (tidak konkuren & tidak seluruhnya sejajar)', '5 batang'],
        correctIndex: 2,
        explanation: 'Satu bagian potongan benda kaku memiliki 3 persamaan kesetimbangan (ΣFx = 0, ΣFy = 0, ΣM = 0), sehingga maks. 3 batang dapat dicari langsung.',
      },
      {
        id: 'p10-q2',
        question: 'Untuk mencari gaya batang tepi atas pada jembatan rangka menggunakan Ritter, pusat momen sebaiknya dipilih pada...',
        options: [
          'Titik perpotongan garis kerja batang tepi bawah dan batang diagonal yang ikut terpotong',
          'Tumpuan terjauh',
          'Tengah-tengah batang tepi atas',
          'Sembarang titik di luar struktur',
        ],
        correctIndex: 0,
        explanation: 'Memilih perpotongan 2 batang lainnya mengeliminasi kedua gaya tersebut dari persamaan momen sehingga tersisa 1 variabel.',
      },
      {
        id: 'p10-q3',
        question: 'Metode Cremona adalah metode analisis rangka batang secara...',
        options: ['Elemen hingga numerik', 'Grafis menggunakan poligon gaya tiap buhul', 'Eksperimen timbangan', 'Matriks kekakuan'],
        correctIndex: 1,
        explanation: 'Diagram Cremona menggabungkan poligon gaya tertutup setiap titik buhul dalam satu gambar berskala.',
      },
    ],
  },
  {
    meetingNumber: 11,
    type: 'lab',
    phase: 'Fase 2: Rangka, Portal & Garis Pengaruh',
    title: 'Struktur Portal Statis Tertentu (Portal Sederhana & Portal Tiga Sendi)',
    shortTitle: 'Portal & 3 Sendi',
    cpmk: 'CPMK-5: Mampu menganalisis reaksi dan diagram gaya dalam (NFD, SFD, BMD) pada portal statis tertentu akibat beban gravitasi dan lateral.',
    durationMinutes: 150,
    summary:
      'Mempelajari perilaku portal 2D (kolom–balok menyatu kaku di sudut B & C) terhadap kombinasi beban gravitasi dan angin lateral, serta reduksi momen lapangan pada Portal Tiga Sendi.',
    keyFormulas: [
      'Keseimbangan Sudut Kaku: M_kolom(B) = M_balok(B)',
      'Portal Tiga Sendi: MS = 0 (menghasilkan gaya dorong horizontal RAh & RDh)',
      'Gaya Normal Kolom: N_AB = −RAv,  N_CD = −RDv',
    ],
    guidedMissions: [
      'Uji Portal Biasa (Sendi–Rol) dengan beban angin horizontal Hw pada kolom kiri dan amati timbulnya momen lentur besar pada sudut B.',
      'Ganti ke mode Portal Tiga Sendi dan perhatikan munculnya gaya dorong horizontal ke dalam (thrust) yang mengurangi momen positif di tengah balok.',
      'Ubah tinggi kolom kanan (Portal Tak Simetris) dan verifikasi kesetimbangan momen di sudut B dan C.',
    ],
    whatIfPrompt:
      'Mengapa pada Portal Tiga Sendi beban vertikal murni pada balok tetap menghasilkan reaksi horizontal RAh dan RDh pada kedua kaki kolom, padahal tidak ada beban angin horizontal?',
    pretest: [
      {
        id: 'p11-q1',
        question: 'Pada titik sudut kaku (rigid joint) pertemuan kolom dan balok tanpa momen luar, hubungan momen ujung kolom dan ujung balok adalah...',
        options: ['Berbeda tanda dan nilainya dua kali lipat', 'Sama besar untuk memenuhi keseimbangan rotasi sudut (ΣM_joint = 0)', 'Selalu bernilai nol', 'Tergantung luas penampang'],
        correctIndex: 1,
        explanation: 'Sambungan kaku mentransfer momen penuh antara kolom dan balok sehingga nilai momen di ujung pertemuan harus seimbang.',
      },
      {
        id: 'p11-q2',
        question: 'Sebuah Portal Tiga Sendi memiliki 2 tumpuan Sendi (total 4 reaksi). Persamaan tambahan keempat diperoleh dari...',
        options: ['ΣFy = 0 pada kolom kanan', 'ΣM = 0 pada Sendi Dalam (S) untuk satu sisi struktur', 'Hukum Hooke', 'Persamaan energi regangan'],
        correctIndex: 1,
        explanation: 'Sendi dalam ketiga memaksa momen lentur di titik tersebut nol (MS = 0), menyediakan persamaan keempat.',
      },
      {
        id: 'p11-q3',
        question: 'Beban gravitasi merata ke bawah pada balok portal menyebabkan gaya aksial pada kedua kolom berupa...',
        options: ['Gaya Tarik (+)', 'Gaya Tekan (−)', 'Nol', 'Momen torsi'],
        correctIndex: 1,
        explanation: 'Kolom menyalurkan beban gravitasi ke pondasi sehingga mengalami gaya aksial tekan (negatif).',
      },
    ],
  },
  {
    meetingNumber: 12,
    type: 'lab',
    phase: 'Fase 2: Rangka, Portal & Garis Pengaruh',
    title: 'Struktur Pelengkung Tiga Sendi (Three-Hinged Arch) & Garis Tekan',
    shortTitle: 'Pelengkung 3 Sendi',
    cpmk: 'CPMK-5: Mampu menghitung gaya dorong horizontal (H) dan gaya dalam pelengkung tiga sendi parabola/lingkaran serta membuktikan reduksi momen lentur.',
    durationMinutes: 120,
    summary:
      'Menjelajahi keunggulan struktur pelengkung (arch) dalam mengubah momen lentur balok menjadi gaya aksial tekan melalui gaya dorong horizontal H = M0(L/2) / f.',
    keyFormulas: [
      'Gaya Dorong Horizontal: H = M0(L/2) / f',
      'Momen Pelengkung: M_arch(x) = M0(x) − H · y(x)',
      'Gaya Lokal: D = V0 cos θ − H sin θ,   N = −(V0 sin θ + H cos θ)',
    ],
    guidedMissions: [
      'Atur Pelengkung Parabola dengan beban merata penuh (P = 0) dan buktikan bahwa M_arch(x) = 0 di seluruh bentang (garis tekan sempurna / funicular)!',
      'Turunkan tinggi puncak f (pelengkung makin landai) dan amati lonjakan drastis gaya dorong horizontal H.',
      'Bandingkan kurva momen Pelengkung Parabola vs Pelengkung Lingkaran saat beban terpusat tak simetris bekerja di x = L/4.',
    ],
    whatIfPrompt:
      'Jika tinggi puncak pelengkung f diperkecil menjadi setengahnya (pelengkung lebih datar), bagaimana pengaruhnya terhadap gaya dorong horizontal H pada pondasi/abutment jembatan?',
    pretest: [
      {
        id: 'p12-q1',
        question: 'Untuk pelengkung tiga sendi berbentuk parabola yang memikul beban merata penuh q sepanjang bentang L, besar momen lentur di seluruh penampang pelengkung adalah...',
        options: ['qL² / 8', 'qL² / 16', '0 kNm (murni gaya tekan aksial)', 'Tak hingga'],
        correctIndex: 2,
        explanation: 'Profil parabola y(x) = (4f/L²)x(L−x) sebangun persis dengan diagram momen balok M0(x) = (q/2)x(L−x), sehingga M_arch(x) = M0 − H·y = 0.',
      },
      {
        id: 'p12-q2',
        question: 'Rumus gaya dorong horizontal H pada pelengkung tiga sendi simetris dengan puncak di tengah bentang (tinggi f) adalah...',
        options: ['H = M0(L/2) / f', 'H = M0(L/2) × f', 'H = VA + VB', 'H = q · f'],
        correctIndex: 0,
        explanation: 'Dari ΣMC = 0 diperoleh M0(L/2) − H·f = 0 ⇒ H = M0(L/2) / f.',
      },
      {
        id: 'p12-q3',
        question: 'Apa konsekuensi utama pada pondasi (abutment) jembatan pelengkung dibandingkan jembatan balok sederhana?',
        options: [
          'Abutment harus mampu menahan gaya dorong horizontal H yang besar',
          'Abutment tidak perlu menahan beban vertikal',
          'Jembatan pelengkung tidak membutuhkan pondasi',
          'Gaya aksial selalu tarik',
        ],
        correctIndex: 0,
        explanation: 'Reduksi momen pada pelengkung dicapai dengan mentransfer gaya dorong horizontal H ke abutment (atau diikat oleh batang tarik/tie rod).',
      },
    ],
  },
  {
    meetingNumber: 13,
    type: 'lab',
    phase: 'Fase 2: Rangka, Portal & Garis Pengaruh',
    title: 'Garis Pengaruh (Influence Lines) pada Balok Sederhana & Balok Gerber',
    shortTitle: 'Garis Pengaruh Balok',
    cpmk: 'CPMK-6: Mampu membentuk Garis Pengaruh (GP) reaksi, lintang, dan momen dengan prinsip Müller-Breslau serta menentukan posisi kritis beban bergerak.',
    durationMinutes: 150,
    summary:
      'Mensimulasikan beban satuan P = 1 dan rangkaian roda kendaraan (truk/kereta) yang bergerak melintasi jembatan untuk memplot GP RA, GP RB, GP DC, GP MC dan menemukan respons ekstrem.',
    keyFormulas: [
      'Nilai Respons Beban Titik: F = Σ(Pi · yi)',
      'Nilai Respons Beban Merata: F = q · (Luas area GP di bawah beban)',
      'Puncak GP MC pada balok sederhana: y_maks = (a · b) / L',
    ],
    guidedMissions: [
      'Jalankan animasi beban satuan P = 1 melintasi balok sederhana dan amati loncatan 1,0 pada GP Gaya Lintang tepat di potongan C.',
      'Aktifkan mode Konvoi Truk 3-Gandar dan cari posisi kritis kendaraan yang memaksimalkan Momen di potongan C (MC).',
      'Beralih ke mode Balok Gerber dan amati segmen bentang mana yang memberikan pengaruh negatif terhadap reaksi dan momen.',
    ],
    whatIfPrompt:
      'Apa perbedaan mendasar antara Diagram Momen (BMD) dan Garis Pengaruh Momen (GP MC)? Mengapa insinyur jembatan wajib menggunakan Garis Pengaruh untuk beban lalu lintas?',
    pretest: [
      {
        id: 'p13-q1',
        question: 'Sumbu horizontal (x) pada grafik Garis Pengaruh Momen di titik C (GP MC) menyatakan...',
        options: [
          'Lokasi potongan yang sedang ditinjau',
          'Posisi beban satuan P = 1 yang bergerak sepanjang jembatan',
          'Besar lendutan balok',
          'Waktu tempuh kendaraan',
        ],
        correctIndex: 1,
        explanation: 'Garis pengaruh memplot variasi suatu fungsi gaya di satu titik tetap (C) sebagai fungsi dari posisi x beban satuan yang bergerak.',
      },
      {
        id: 'p13-q2',
        question: 'Pada balok sederhana bentang L = 10 m, berapa ordinat puncak Garis Pengaruh Momen di titik C yang berjarak a = 4 m dari A (b = 6 m)?',
        options: ['2,4 m', '4,0 m', '6,0 m', '2,5 m'],
        correctIndex: 0,
        explanation: 'Ordinat puncak GP MC adalah a·b / L = (4 × 6) / 10 = 2,4 m.',
      },
      {
        id: 'p13-q3',
        question: 'Untuk memaksimalkan momen positif di titik C akibat beban merata lalu lintas q yang panjangnya bebas, beban q harus ditempatkan pada...',
        options: ['Seluruh bentang tanpa kecuali', 'Hanya pada daerah ordinat GP MC yang bertanda positif (+)', 'Tepat di atas tumpuan', 'Hanya pada daerah ordinat negatif'],
        correctIndex: 1,
        explanation: 'Efek beban merata adalah q × Luas GP, sehingga untuk maksimum positif beban diletakkan menutupi seluruh area positif GP.',
      },
    ],
  },
  {
    meetingNumber: 14,
    type: 'lab',
    phase: 'Fase 2: Rangka, Portal & Garis Pengaruh',
    title: 'Garis Pengaruh pada Jembatan Rangka Batang (Truss) & Pembalikan Gaya',
    shortTitle: 'Garis Pengaruh Truss',
    cpmk: 'CPMK-6: Mampu menyusun Garis Pengaruh gaya batang jembatan rangka (panel-point transfer) dan menganalisis pembalikan gaya (stress reversal) batang diagonal.',
    durationMinutes: 150,
    summary:
      'Mempelajari mekanisme transfer beban kendaraan melalui gelagar memanjang (stringer) dan melintang (floor beam) ke titik buhul bawah jembatan truss, serta fenomena perubahan tanda tarik–tekan pada batang diagonal.',
    keyFormulas: [
      'Transfer Panel: ordinat GP berubah linier di antara dua titik buhul lantai jembatan',
      'Stress Reversal: batang mengalami Tarik (+) untuk posisi beban tertentu dan Tekan (−) untuk posisi lain',
      'Gaya Batang Maksimum: S_maks = Σ(Pi · y_panel)',
    ],
    guidedMissions: [
      'Pilih batang tepi atas (A1) dan tepi bawah (B2) pada jembatan Pratt, lalu amati bahwa seluruh ordinat GP-nya bertanda sama (tidak mengalami pembalikan gaya).',
      'Pilih batang diagonal tengah (D2) dan jalankan beban berjalan untuk mengamati perubahan gaya dari TEKAN menjadi TARIK saat kendaraan melintasi panel tengah!',
      'Bandingkan perilaku GP diagonal jembatan Pratt vs Warren.',
    ],
    whatIfPrompt:
      'Mengapa batang diagonal di dekat tengah bentang jembatan rangka mengalami pembalikan gaya (stress reversal: kadang tarik, kadang tekan) saat truk melintas, dan apa dampaknya terhadap pemilihan dimensi batang baja?',
    pretest: [
      {
        id: 'p14-q1',
        question: 'Mengapa kurva Garis Pengaruh gaya batang jembatan rangka berbentuk garis lurus di antara dua titik buhul berdekatan?',
        options: [
          'Karena beban kendaraan disalurkan melalui gelagar lantai (stringer) ke titik-titik buhul secara proporsional linier',
          'Karena semua batang melengkung',
          'Karena tidak ada tumpuan rol',
          'Karena berat sendiri diabaikan',
        ],
        correctIndex: 0,
        explanation: 'Gelagar memanjang (stringer) bertumpu sederhana pada gelagar melintang di titik buhul, mendistribusikan beban secara linier ke dua buhul pengapit.',
      },
      {
        id: 'p14-q2',
        question: 'Fenomena suatu batang diagonal mengalami gaya tekan ketika truk di sisi kiri dan berubah menjadi gaya tarik ketika truk di sisi kanan disebut...',
        options: ['Keseimbangan netral', 'Pembalikan gaya (Stress Reversal)', 'Teorema Varignon', 'Momen kopel'],
        correctIndex: 1,
        explanation: 'Stress reversal menuntut batang dirancang tahan terhadap gaya tarik sekaligus gaya tekan (tekuk/buckling).',
      },
      {
        id: 'p14-q3',
        question: 'Batang tepi atas pada jembatan rangka sederhana bertumpuan di bawah umumnya memiliki Garis Pengaruh bertanda...',
        options: ['Seluruhnya negatif (selalu tekan)', 'Seluruhnya positif (selalu tarik)', 'Selalu nol', 'Berganti tanda tiap panel'],
        correctIndex: 0,
        explanation: 'Momen lentur global jembatan sederhana selalu positif (sagging), sehingga tepi atas selalu tertekan (negatif).',
      },
    ],
  },
  {
    meetingNumber: 15,
    type: 'lab',
    phase: 'Fase 2: Rangka, Portal & Garis Pengaruh',
    title: 'Properti Penampang (Titik Berat & Momen Inersia) + Proyek Mini Desain',
    shortTitle: 'Inersia & Proyek Mini',
    cpmk: 'CPMK-7: Mampu menghitung titik berat & momen inersia penampang komposit serta menerapkannya dalam proyek mini verifikasi keamanan balok/jembatan.',
    durationMinutes: 150,
    summary:
      'Menghitung titik berat (x̄, ȳ), momen inersia sumbu sejajar (Ix, Iy), modulus penampang (Wx), dan memadukannya dalam tantangan proyek mini desain gelagar untuk memastikan faktor keamanan (Safety Factor ≥ 1,5).',
    keyFormulas: [
      'x̄ = Σ(Ai·xi) / ΣAi,   ȳ = Σ(Ai·yi) / ΣAi',
      'Teorema Sumbu Sejajar: Ix = Σ(bi·hi³/12 + Ai·dyi²)',
      'Tegangan Lentur: σ_maks = M_maks · y_maks / Ix  ≤  σ_izin',
    ],
    guidedMissions: [
      'Bandingkan Momen Inersia Ix antara penampang Persegi, Balok-T, Profil I/WF, dan Box Girder dengan luas penampang setara.',
      'Amati seberapa besar kontribusi suku sumbu sejajar (A · dy²) saat jarak sayap (flange) dijauhkan dari garis netral.',
      'Selesaikan Proyek Mini Desain: pilih dimensi profil gelagar untuk jembatan bentang L dan beban q agar Safety Factor (SF) ≥ 1,50 dengan luas penampang seefisien mungkin!',
    ],
    whatIfPrompt:
      'Mengapa profil baja berbentuk huruf I (WF) jauh lebih efisien menahan lentur dibanding profil persegi pejal dengan berat (luas penampang A) yang sama? Jelaskan menggunakan Teorema Sumbu Sejajar!',
    pretest: [
      {
        id: 'p15-q1',
        question: 'Rumus momen inersia terhadap sumbu sentroidal horizontal (Ix0) untuk penampang persegi lebar b dan tinggi h adalah...',
        options: ['b · h³ / 12', 'b³ · h / 12', 'b · h² / 6', 'b · h / 2'],
        correctIndex: 0,
        explanation: 'Untuk sumbu mendatar melalui titik berat persegi, Ix0 = (1/12) b h³.',
      },
      {
        id: 'p15-q2',
        question: 'Dalam Teorema Sumbu Sejajar Ix = Σ(Ix0 + A·dy²), variabel dy menyatakan...',
        options: [
          'Tinggi total penampang',
          'Jarak vertikal antara titik berat sub-elemen terhadap titik berat gabungan (ȳ)',
          'Lebar sayap atas',
          'Panjang bentang balok',
        ],
        correctIndex: 1,
        explanation: 'dy = yi − ȳ adalah pergeseran sumbu sentroidal elemen terhadap garis netral gabungan.',
      },
      {
        id: 'p15-q3',
        question: 'Jika tegangan lentur maksimum aktual σ_maks = 120 MPa dan tegangan izin material σ_izin = 240 MPa, maka Faktor Keamanan (SF) adalah...',
        options: ['0,50 (Tidak Aman)', '1,20', '2,00 (Aman)', '120'],
        correctIndex: 2,
        explanation: 'SF = σ_izin / σ_maks = 240 / 120 = 2,00 (memenuhi syarat aman SF ≥ 1,5).',
      },
    ],
  },
  {
    meetingNumber: 16,
    type: 'uas',
    phase: 'Evaluasi 2 (UAS)',
    title: 'Evaluasi 2 — Ujian Akhir Semester (UAS) Praktikum',
    shortTitle: 'Evaluasi 2 (UAS)',
    cpmk: 'Evaluasi komprehensif CPMK-4 s.d. CPMK-7: Rangka Batang, Portal, Pelengkung Tiga Sendi, Garis Pengaruh, dan Properti Penampang.',
    durationMinutes: 100,
    summary:
      'Ujian akhir praktikum komprehensif berbasis simulasi (NIM-seeded) menguji analisis jembatan rangka batang, portal/pelengkung tiga sendi, garis pengaruh beban bergerak, serta verifikasi penampang.',
    keyFormulas: ['m + r = 2j', 'H = M0(L/2) / f', 'Ix = Σ(Ix0 + A·dy²)'],
    guidedMissions: ['Kerjakan 4 paket soal komprehensif NIM-seeded dalam batas waktu 100 menit dan kirim ke sistem penilaian.'],
    whatIfPrompt: 'Refleksi hasil evaluasi UAS Praktikum.',
    pretest: [],
  },
];

/**
 * Generates deterministic NIM-seeded analytical verification challenges for each of the 14 lab modules
 * using the pure Statics Solver Engine so answers are 100% exact and unique per student!
 */
export function generateModuleChallenge(meetingNumber: number, nim: string): ModuleChallenge {
  const cleanNim = (nim || '230101001').trim();
  const rng = createSeededRng(`MOD-${meetingNumber}-${cleanNim}`);

  switch (meetingNumber) {
    case 1: {
      const f1 = randomStep(rng, 20, 60, 5);
      const a1 = pickFrom(rng, [0, 30, 45, 60]);
      const f2 = randomStep(rng, 25, 65, 5);
      const a2 = pickFrom(rng, [90, 120, 135, 150]);
      const res = solveVectors2D([
        { id: '1', label: 'F1', magnitude: f1, angleDeg: a1, x: 0, y: 0 },
        { id: '2', label: 'F2', magnitude: f2, angleDeg: a2, x: 0, y: 0 },
      ]);
      return {
        prompt: 'Hitung komponen dan resultan dua vektor gaya koplanar berdasarkan parameter unik NIM Anda:',
        parametersSummary: [`F1 = ${f1} kN pada sudut θ1 = ${a1}°`, `F2 = ${f2} kN pada sudut θ2 = ${a2}°`],
        fields: [
          { id: 'rx', label: 'Komponen Resultan Rx (ΣFx)', unit: 'kN', expected: round2(res.sumFx), hint: 'Gunakan Rx = F1·cos(θ1) + F2·cos(θ2). Perhatikan tanda cos untuk sudut > 90°!' },
          { id: 'ry', label: 'Komponen Resultan Ry (ΣFy)', unit: 'kN', expected: round2(res.sumFy), hint: 'Gunakan Ry = F1·sin(θ1) + F2·sin(θ2).' },
          { id: 'r', label: 'Besar Resultan R', unit: 'kN', expected: round2(res.resultant), hint: 'Gunakan rumus Pythagoras R = √(Rx² + Ry²).' },
        ],
      };
    }

    case 2: {
      const f1 = randomStep(rng, 15, 45, 5);
      const x1 = randomStep(rng, 2, 5, 1);
      const f2 = randomStep(rng, 20, 50, 5);
      const x2 = x1 + randomStep(rng, 2, 4, 1);
      const mC = randomStep(rng, 10, 40, 5);
      const res = solveVectors2D(
        [
          { id: '1', label: 'F1', magnitude: f1, angleDeg: 270, x: x1, y: 0 },
          { id: '2', label: 'F2', magnitude: f2, angleDeg: 270, x: x2, y: 0 },
        ],
        [{ id: 'c1', label: 'Mkopel', momentCW: mC, x: 0, y: 0 }],
        { x: 0, y: 0 }
      );
      return {
        prompt: 'Dua gaya vertikal ke bawah dan satu kopel searah jarum jam bekerja pada balok kaku. Hitung momen total terhadap O(0,0) dan posisi resultan (Varignon):',
        parametersSummary: [
          `F1 = ${f1} kN (ke bawah) di x1 = ${x1} m`,
          `F2 = ${f2} kN (ke bawah) di x2 = ${x2} m`,
          `Momen Kopel M = +${mC} kNm (searah jarum jam)`,
        ],
        fields: [
          { id: 'r', label: 'Resultan Gaya Vertikal R (ke bawah)', unit: 'kN', expected: round2(f1 + f2), hint: 'R = F1 + F2 karena kedua gaya sejajar ke bawah.' },
          { id: 'mo', label: 'Momen Total terhadap O (CW +)', unit: 'kNm', expected: round2(res.totalMomentOriginCW), hint: 'MO = F1·x1 + F2·x2 + Mkopel.' },
          { id: 'xbar', label: 'Titik Tangkap Resultan x̄ dari O', unit: 'm', expected: round2(res.xIntercept ?? 0), hint: 'Gunakan Teorema Varignon: x̄ = MO / R.' },
        ],
      };
    }

    case 3: {
      const s = pickFrom(rng, [0, 1, 2]);
      const rNeed = 3 + s;
      const mTruss = pickFrom(rng, [7, 11, 13]);
      const jTruss = (mTruss + 3) / 2;
      return {
        prompt: 'Evaluasi derajat statis dan jumlah reaksi minimum untuk pemodelan struktur berikut:',
        parametersSummary: [
          `Balok majemuk memiliki s = ${s} sendi dalam (internal hinge)`,
          `Rangka batang 2D memiliki j = ${jTruss} titik buhul dan r = 3 reaksi tumpuan`,
        ],
        fields: [
          { id: 'rneed', label: 'Jumlah reaksi luar agar balok statis tertentu (r = 3 + s)', unit: 'reaksi', expected: rNeed, hint: 'Persamaan kesetimbangan global 3 ditambah s persamaan sendi dalam.' },
          { id: 'mneed', label: 'Jumlah batang m agar truss statis tertentu (m = 2j − r)', unit: 'batang', expected: mTruss, hint: 'Gunakan syarat determinasi rangka batang m + r = 2j.' },
        ],
      };
    }

    case 4: {
      const L = pickFrom(rng, [6, 8, 10]);
      const P = randomStep(rng, 20, 60, 5);
      const xP = randomStep(rng, 2, L - 2, 1);
      const angle = pickFrom(rng, [60, 90]);
      const M0 = randomStep(rng, 10, 30, 5);
      const res = solveBeam({
        type: 'simple',
        length: L,
        supportA: 0,
        supportB: L,
        pointLoads: [{ id: 'p1', x: xP, magnitude: P, angleDeg: angle }],
        moments: [{ id: 'm1', x: L / 2, magnitudeCW: M0 }],
        distributedLoads: [],
      });
      return {
        prompt: 'Hitung reaksi tumpuan Sendi A dan Rol B pada balok sederhana berikut:',
        parametersSummary: [
          `Bentang L = ${L} m (Sendi di A = 0 m, Rol di B = ${L} m)`,
          `Beban P = ${P} kN pada x = ${xP} m dengan sudut α = ${angle}° dari horizontal (ke kanan bawah)`,
          `Momen luar M0 = +${M0} kNm (searah jarum jam) di x = ${L / 2} m`,
        ],
        fields: [
          { id: 'rah', label: 'Reaksi Horizontal RAh (kanan + / kiri −)', unit: 'kN', expected: round2(res.reactions.RAh), hint: 'ΣFx = 0 ⇒ RAh = −P · cos(α).' },
          { id: 'rbv', label: 'Reaksi Vertikal RBv (ke atas +)', unit: 'kN', expected: round2(res.reactions.RBv), hint: 'ΣMA = 0 ⇒ RBv = (P·sin(α)·xP + M0) / L.' },
          { id: 'rav', label: 'Reaksi Vertikal RAv (ke atas +)', unit: 'kN', expected: round2(res.reactions.RAv), hint: 'ΣFy = 0 ⇒ RAv = P·sin(α) − RBv.' },
        ],
      };
    }

    case 5: {
      const L = pickFrom(rng, [6, 8, 9]);
      const q1 = randomStep(rng, 6, 14, 2);
      const q2 = q1 + randomStep(rng, 6, 18, 3);
      const res = solveBeam({
        type: 'simple',
        length: L,
        supportA: 0,
        supportB: L,
        pointLoads: [],
        moments: [],
        distributedLoads: [{ id: 'd1', x1: 0, x2: L, q1, q2 }],
      });
      const Q = 0.5 * (q1 + q2) * L;
      return {
        prompt: 'Balok sederhana memikul beban trapesium sepanjang bentang penuh. Hitung total beban Q serta reaksi RAv dan RBv:',
        parametersSummary: [
          `Bentang L = ${L} m`,
          `Intensitas beban di A: q1 = ${q1} kN/m`,
          `Intensitas beban di B: q2 = ${q2} kN/m (meningkat linier)`,
        ],
        fields: [
          { id: 'qtot', label: 'Resultan Total Beban Q', unit: 'kN', expected: round2(Q), hint: 'Luas trapesium Q = ½ (q1 + q2) · L.' },
          { id: 'rav', label: 'Reaksi Vertikal RAv', unit: 'kN', expected: round2(res.reactions.RAv), hint: 'Pecah menjadi beban merata q1 (titik berat L/2) + segitiga (q2 − q1) (titik berat 2L/3).' },
          { id: 'rbv', label: 'Reaksi Vertikal RBv', unit: 'kN', expected: round2(res.reactions.RBv), hint: 'RBv = Q − RAv atau ΣMA = 0.' },
        ],
      };
    }

    case 6: {
      const L = pickFrom(rng, [6, 8, 10]);
      const q = randomStep(rng, 8, 20, 2);
      const P = randomStep(rng, 10, 40, 5);
      const xP = L / 2;
      const res = solveBeam({
        type: 'simple',
        length: L,
        supportA: 0,
        supportB: L,
        pointLoads: [{ id: 'p1', x: xP, magnitude: P, angleDeg: 90 }],
        moments: [],
        distributedLoads: [{ id: 'd1', x1: 0, x2: L, q1: q, q2: q }],
      });
      return {
        prompt: 'Hitung gaya lintang maksimum dan momen lentur maksimum pada balok sederhana simetris berikut:',
        parametersSummary: [
          `Bentang L = ${L} m`,
          `Beban merata penuh q = ${q} kN/m`,
          `Beban titik terpusat P = ${P} kN tepat di tengah bentang (x = ${xP} m)`,
        ],
        fields: [
          { id: 'dmax', label: 'Gaya Lintang Maksimum D_maks (di x = 0⁺)', unit: 'kN', expected: round2(res.extrema.maxD.value), hint: 'Pada balok sederhana simetris, D_maks = RAv = (qL + P) / 2.' },
          { id: 'mmax', label: 'Momen Lentur Maksimum M_maks (di tengah bentang)', unit: 'kNm', expected: round2(res.extrema.maxM.value), hint: 'Superposisi: M_maks = qL²/8 + P·L/4.' },
        ],
      };
    }

    case 7: {
      const q = randomStep(rng, 8, 16, 2);
      const xB = 6;
      const xS = 8;
      const L = 14;
      const res = solveBeam({
        type: 'gerber',
        length: L,
        supportA: 0,
        supportB: xB,
        supportC: L,
        hingeX: xS,
        pointLoads: [],
        moments: [],
        distributedLoads: [{ id: 'd1', x1: 0, x2: L, q1: q, q2: q }],
      });
      return {
        prompt: 'Balok Gerber bentang total 14 m memikul beban merata penuh. Selesaikan balok anak S–C terlebih dahulu lalu balok induk A–B–S:',
        parametersSummary: [
          `Tumpuan: A = 0 m, B = ${xB} m, Sendi Dalam S = ${xS} m, C = ${L} m`,
          `Beban merata penuh q = ${q} kN/m sepanjang 0 s.d. ${L} m`,
        ],
        fields: [
          { id: 'rcv', label: 'Reaksi Tumpuan C (RCv)', unit: 'kN', expected: round2(res.reactions.RCv ?? 0), hint: 'Balok anak S–C sepanjang 6 m simetris ⇒ RCv = q × 6 / 2.' },
          { id: 'rbv', label: 'Reaksi Tumpuan Tengah B (RBv)', unit: 'kN', expected: round2(res.reactions.RBv), hint: 'Transfer RS = RCv ke bawah di x = 8 m pada balok induk, lalu ΣMA = 0.' },
          { id: 'mb', label: 'Momen Negatif di atas Tumpuan B (MB)', unit: 'kNm', expected: round2(res.extrema.minM.value), hint: 'Tinjau kantilever B–S dari kanan: MB = −(RS × 2 + ½ q × 2²).' },
        ],
      };
    }

    case 9: {
      const Pmid = randomStep(rng, 20, 60, 10);
      const Pside = randomStep(rng, 10, 30, 5);
      const cfg = buildTrussPreset('pratt-4', 4, 3, Pmid, Pside);
      const res = solveTruss(cfg);
      const d1 = res.members.find((m) => m.label === 'D1')!;
      const b1 = res.members.find((m) => m.label === 'B1')!;
      const v2 = res.members.find((m) => m.label === 'V2')!;
      return {
        prompt: 'Jembatan Rangka Pratt 4 Panel (lebar panel a = 4 m, tinggi h = 3 m) memikul beban simetris di titik buhul bawah. Gunakan Metode Titik Buhul (Tarik +, Tekan −):',
        parametersSummary: [
          `Panjang panel a = 4 m (bentang total 16 m), tinggi h = 3 m (diagonal = 5 m, sin θ = 0,6, cos θ = 0,8)`,
          `Beban di buhul B dan D masing-masing = ${Pside} kN ke bawah; di buhul tengah C = ${Pmid} kN ke bawah`,
        ],
        fields: [
          { id: 'ray', label: 'Reaksi Vertikal Tumpuan A (RAv)', unit: 'kN', expected: round2(res.reactions.B0.ry), hint: 'Struktur simetris ⇒ RAv = (2·Pside + Pmid) / 2.' },
          { id: 'd1', label: 'Gaya Batang Diagonal Ujung D1 (Tarik +, Tekan −)', unit: 'kN', expected: round2(d1.force), hint: 'Pada buhul A: ΣFy = 0 ⇒ RAv + D1·sin(θ) = 0 ⇒ D1 = −RAv / 0,6.' },
          { id: 'b1', label: 'Gaya Batang Tepi Bawah B1 (Tarik +, Tekan −)', unit: 'kN', expected: round2(b1.force), hint: 'Pada buhul A: ΣFx = 0 ⇒ B1 + D1·cos(θ) = 0.' },
          { id: 'v2', label: 'Gaya Batang Vertikal Tengah V2', unit: 'kN', expected: round2(v2.force), hint: 'Perhatikan buhul atas tengah G (tanpa beban luar): batang A1 dan A2 kolinear!' },
        ],
      };
    }

    case 10: {
      const Pmid = randomStep(rng, 30, 70, 10);
      const Pside = randomStep(rng, 10, 30, 10);
      const cfg = buildTrussPreset('pratt-4', 4, 3, Pmid, Pside);
      const res = solveTruss(cfg);
      const a1 = res.members.find((m) => m.label === 'A1')!;
      const b2 = res.members.find((m) => m.label === 'B2')!;
      const d2 = res.members.find((m) => m.label === 'D2')!;
      return {
        prompt: 'Gunakan Metode Potongan Ritter pada Panel ke-2 jembatan Pratt (memotong batang A1, D2, B2; a = 4 m, h = 3 m):',
        parametersSummary: [
          `Beban buhul B & D = ${Pside} kN, beban buhul tengah C = ${Pmid} kN`,
          `Potongan Ritter memotong batang tepi atas A1, diagonal D2 (turun dari F ke C), dan tepi bawah B2`,
        ],
        fields: [
          { id: 'a1', label: 'Gaya Batang Tepi Atas A1 (Tarik +, Tekan −)', unit: 'kN', expected: round2(a1.force), hint: 'Ambil ΣM terhadap buhul C (x = 8 m, y = 0): RAv·8 − Pside·4 + A1·3 = 0.' },
          { id: 'b2', label: 'Gaya Batang Tepi Bawah B2 (Tarik +, Tekan −)', unit: 'kN', expected: round2(b2.force), hint: 'Ambil ΣM terhadap buhul F (x = 4 m, y = 3 m): RAv·4 − B2·3 = 0.' },
          { id: 'd2', label: 'Gaya Batang Diagonal D2 (Tarik +, Tekan −)', unit: 'kN', expected: round2(d2.force), hint: 'Gunakan ΣFy potongan kiri = 0 ⇒ RAv − Pside − D2·sin(θ) = 0.' },
        ],
      };
    }

    case 11: {
      const L = pickFrom(rng, [6, 8, 10]);
      const h = pickFrom(rng, [4, 5]);
      const q = randomStep(rng, 8, 18, 2);
      const res = solvePortalFrame({
        type: 'portal-tiga-sendi',
        span: L,
        heightLeft: h,
        heightRight: h,
        hingeX: L / 2,
        udlBeam: q,
        pointLoadBeam: { P: 0, x: L / 2 },
        windLoadLeftCol: { H: 0, y: h / 2 },
      });
      return {
        prompt: 'Portal Tiga Sendi simetris memikul beban merata penuh pada balok BC. Hitung reaksi vertikal, gaya dorong horizontal RAh, dan momen di sudut B:',
        parametersSummary: [
          `Bentang L = ${L} m, tinggi kedua kolom h = ${h} m, Sendi Dalam S tepat di tengah balok (x = ${L / 2} m)`,
          `Beban merata balok BC: q = ${q} kN/m ke bawah`,
        ],
        fields: [
          { id: 'rav', label: 'Reaksi Vertikal RAv', unit: 'kN', expected: round2(res.reactions.RAv), hint: 'Simetris ⇒ RAv = q·L / 2.' },
          { id: 'rah', label: 'Gaya Dorong Horizontal RAh (ke kanan +)', unit: 'kN', expected: round2(res.reactions.RAh), hint: 'Dari ΣMS (kiri) = 0 ⇒ RAv·(L/2) − RAh·h − ½q(L/2)² = 0 ⇒ RAh = qL² / (8h).' },
          { id: 'mb', label: 'Momen Lentur di Sudut B (MB)', unit: 'kNm', expected: round2(res.beam[0].M), hint: 'MB = −RAh · h (momen negatif / serat luar tertarik).' },
        ],
      };
    }

    case 12: {
      const L = pickFrom(rng, [16, 20, 24]);
      const f = pickFrom(rng, [4, 5, 6]);
      const q = randomStep(rng, 10, 20, 2);
      const P = randomStep(rng, 20, 60, 10);
      const xP = L / 4;
      const res = solveThreeHingedArch({
        shape: 'parabolic',
        span: L,
        rise: f,
        pointLoad: { P, x: xP },
        udl: { q, x1: 0, x2: L },
      });
      const ptQuarter = res.points.find((p) => Math.abs(p.x - xP) < 0.25) ?? res.points[25];
      return {
        prompt: 'Pelengkung Tiga Sendi Parabola memikul beban merata penuh dan satu beban terpusat di seperempat bentang. Hitung VA, gaya dorong horizontal H, dan momen pelengkung di x = L/4:',
        parametersSummary: [
          `Bentang L = ${L} m, tinggi puncak f = ${f} m (parabola: y(L/4) = 0,75·f = ${round2(0.75 * f)} m)`,
          `Beban merata penuh q = ${q} kN/m + Beban titik P = ${P} kN di x = ${xP} m`,
        ],
        fields: [
          { id: 'va', label: 'Reaksi Vertikal VA', unit: 'kN', expected: round2(res.VA), hint: 'VA = qL/2 + P·(3/4).' },
          { id: 'h', label: 'Gaya Dorong Horizontal H', unit: 'kN', expected: round2(res.H), hint: 'H = M0(L/2) / f, di mana M0(L/2) = qL²/8 + P·L/8.' },
          { id: 'mq', label: 'Momen Pelengkung di x = L/4', unit: 'kNm', expected: round2(ptQuarter.M_arch), hint: 'M_arch(L/4) = M0(L/4) − H · y(L/4). Perhatikan reduksi drastisnya!' },
        ],
      };
    }

    case 13: {
      const L = pickFrom(rng, [10, 12]);
      const a = pickFrom(rng, [3, 4]);
      const b = L - a;
      const P1 = randomStep(rng, 40, 80, 10);
      const q = randomStep(rng, 10, 20, 2);
      const ilM = computeBeamInfluenceLine({ type: 'simple', length: L, supportA: 0, supportB: L }, 'MC', a);
      const yPeak = ilM.maxPos.value;
      const mFromP = P1 * yPeak;
      const mFromQ = q * (0.5 * L * yPeak);
      return {
        prompt: 'Gunakan Garis Pengaruh Momen di potongan C (GP MC) pada balok sederhana untuk menghitung momen maksimum akibat beban berjalan:',
        parametersSummary: [
          `Bentang L = ${L} m, potongan tinjau C berjarak a = ${a} m dari A (b = ${b} m)`,
          `Beban terpusat berjalan P = ${P1} kN, beban merata lalu lintas penuh q = ${q} kN/m`,
        ],
        fields: [
          { id: 'ypeak', label: 'Ordinat Puncak GP MC di x = a', unit: 'm', expected: round2(yPeak), hint: 'y_maks = (a · b) / L.' },
          { id: 'mp', label: 'Momen Maksimum akibat P berjalan', unit: 'kNm', expected: round2(mFromP), hint: 'Tempatkan P tepat di ordinat puncak: M = P · y_maks.' },
          { id: 'mq', label: 'Momen Maksimum akibat beban merata q penuh', unit: 'kNm', expected: round2(mFromQ), hint: 'M = q × Luas Segitiga GP MC = q × ½ · L · y_maks.' },
        ],
      };
    }

    case 14: {
      const P = randomStep(rng, 40, 100, 10);
      const ilDiag = computeTrussInfluenceLine('pratt-4', 4, 3, 'M11'); // D2 (T1-B2)
      const maxT = ilDiag.maxTension.value * P;
      const maxC = ilDiag.maxCompression.value * P;
      return {
        prompt: 'Pada jembatan rangka Pratt 4 panel (a = 4 m, h = 3 m), tentukan gaya TARIK maksimum dan gaya TEKAN maksimum pada batang diagonal D2 akibat beban tunggal berjalan P:',
        parametersSummary: [
          `Jembatan Pratt 4 panel: a = 4 m (bentang 16 m), h = 3 m`,
          `Beban kendaraan tunggal berjalan P = ${P} kN melintasi lantai jembatan (buhul B0..B4)`,
        ],
        fields: [
          { id: 'ordT', label: 'Ordinat GP Tarik Maksimum D2 (di buhul C / x = 8 m)', unit: 'kN/kN', expected: round2(ilDiag.maxTension.value), hint: 'Saat P = 1 di buhul C (x = 8 m), RA = 0,5 ⇒ Ritter potongan panel 2: D2 = +0,5 / sin(θ).' },
          { id: 'sT', label: 'Gaya Tarik Maksimum D2 akibat P', unit: 'kN', expected: round2(maxT), hint: 'Kalikan beban P dengan ordinat GP positif maksimum.' },
          { id: 'sC', label: 'Gaya Tekan Maksimum D2 akibat P (bertanda −)', unit: 'kN', expected: round2(maxC), hint: 'Saat P di buhul B (x = 4 m), D2 mengalami tekan (ordinat negatif).' },
        ],
      };
    }

    default: {
      // Pertemuan 15: Composite T-beam section
      const scale = pickFrom(rng, [1, 1.2]);
      const rects = buildSectionPreset('t-beam', scale);
      const res = solveCompositeSection(rects);
      const web = rects[0];
      const flange = rects[1];
      return {
        prompt: 'Hitung luas total, jarak titik berat ȳ dari alas bawah, dan momen inersia Ix (dalam 10⁶ mm⁴) untuk penampang Balok-T berikut:',
        parametersSummary: [
          `Badan (Web): lebar = ${web.width} mm, tinggi = ${web.height} mm (alas di y = 0)`,
          `Sayap Atas (Flange): lebar = ${flange.width} mm, tebal = ${flange.height} mm (di atas badan)`,
        ],
        fields: [
          { id: 'area', label: 'Luas Penampang Total A', unit: 'mm²', expected: round2(res.totalArea), hint: 'A = A_web + A_flange.' },
          { id: 'ybar', label: 'Tinggi Titik Berat ȳ dari Alas Bawah', unit: 'mm', expected: round2(res.yBar), hint: 'ȳ = (A1·y1 + A2·y2) / (A1 + A2).' },
          { id: 'ix', label: 'Momen Inersia Ix (dibagi 10⁶)', unit: '×10⁶ mm⁴', expected: round2(res.Ix / 1e6), hint: 'Gunakan Teorema Sumbu Sejajar: Ix = Σ(bh³/12 + A·dy²), lalu bagi 1.000.000.' },
        ],
      };
    }
  }
}

export interface ExamProblem {
  id: string;
  title: string;
  topicTag: string;
  description: string;
  parameters: string[];
  fields: VerificationField[];
}

/**
 * Generates deterministic NIM-seeded Exam Packs for Pertemuan 8 (UTS) & Pertemuan 16 (UAS)
 */
export function generateExamProblems(examType: 'uts' | 'uas', nim: string): ExamProblem[] {
  const cleanNim = (nim || '230101001').trim();
  if (examType === 'uts') {
    const c1 = generateModuleChallenge(2, `${cleanNim}-UTS`);
    const c2 = generateModuleChallenge(6, `${cleanNim}-UTS`);
    const c3 = generateModuleChallenge(7, `${cleanNim}-UTS`);
    return [
      {
        id: 'uts-1',
        title: 'Paket 1: Momen Gaya & Teorema Varignon',
        topicTag: 'Pertemuan 1–3',
        description: c1.prompt,
        parameters: c1.parametersSummary,
        fields: c1.fields,
      },
      {
        id: 'uts-2',
        title: 'Paket 2: Reaksi & Gaya Dalam Balok Sederhana (SFD/BMD)',
        topicTag: 'Pertemuan 4–6',
        description: c2.prompt,
        parameters: c2.parametersSummary,
        fields: c2.fields,
      },
      {
        id: 'uts-3',
        title: 'Paket 3: Analisis Balok Gerber (Sendi Dalam)',
        topicTag: 'Pertemuan 7',
        description: c3.prompt,
        parameters: c3.parametersSummary,
        fields: c3.fields,
      },
    ];
  }

  const u1 = generateModuleChallenge(10, `${cleanNim}-UAS`);
  const u2 = generateModuleChallenge(11, `${cleanNim}-UAS`);
  const u3 = generateModuleChallenge(12, `${cleanNim}-UAS`);
  const u4 = generateModuleChallenge(15, `${cleanNim}-UAS`);
  return [
    {
      id: 'uas-1',
      title: 'Paket 1: Jembatan Rangka Batang (Metode Ritter)',
      topicTag: 'Pertemuan 9–10',
      description: u1.prompt,
      parameters: u1.parametersSummary,
      fields: u1.fields,
    },
    {
      id: 'uas-2',
      title: 'Paket 2: Portal Tiga Sendi',
      topicTag: 'Pertemuan 11',
      description: u2.prompt,
      parameters: u2.parametersSummary,
      fields: u2.fields,
    },
    {
      id: 'uas-3',
      title: 'Paket 3: Pelengkung Tiga Sendi Parabola',
      topicTag: 'Pertemuan 12',
      description: u3.prompt,
      parameters: u3.parametersSummary,
      fields: u3.fields,
    },
    {
      id: 'uas-4',
      title: 'Paket 4: Properti Penampang Komposit (Titik Berat & Inersia)',
      topicTag: 'Pertemuan 13–15',
      description: u4.prompt,
      parameters: u4.parametersSummary,
      fields: u4.fields,
    },
  ];
}
