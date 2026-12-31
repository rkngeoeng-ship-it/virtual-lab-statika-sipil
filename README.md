# Virtual Lab — Praktikum Statika Teknik Sipil (16 Pertemuan)

Laboratorium virtual interaktif berbasis web untuk mata kuliah **Praktikum Statika Teknik Sipil**, mencakup **14 pertemuan praktikum** dan **2 pertemuan evaluasi (UTS & UAS)** dengan mesin *solver* mekanika deterministik 2D.

🌐 **Akses Langsung (GitHub Pages):** https://rkngeoeng-ship-it.github.io/virtual-lab-statika-sipil/

---

## Cakupan Kurikulum (16 Pertemuan)

### Fase 1: Dasar Gaya, Kesetimbangan, & Balok Statis Tertentu (Pertemuan 1–8)
1. **Pertemuan 1**: Pengenalan Lab, Sistem Satuan, & Vektor Gaya 2D (*Force Table* & Poligon Gaya)
2. **Pertemuan 2**: Momen Gaya, Kopel, & Titik Tangkap Resultan (Teorema Varignon)
3. **Pertemuan 3**: Pemodelan Struktur, Jenis Tumpuan, & Diagram Benda Bebas (DBB) + Uji Stabilitas
4. **Pertemuan 4**: Reaksi Tumpuan Balok Sederhana (Beban Terpusat, Miring, & Momen Luar)
5. **Pertemuan 5**: Reaksi Tumpuan Beban Terdistribusi (Merata, Segitiga, Trapesium, & Balok Overstek)
6. **Pertemuan 6**: Gaya Dalam Balok Sederhana — NFD, SFD, & BMD (*Live Section Slicer*)
7. **Pertemuan 7**: Analisis Balok Kantilever & Balok Gerber (*Internal Hinge Optimizer*)
8. **Pertemuan 8**: **Evaluasi 1 — UTS Praktikum** (Parameter unik berbasis NIM + timer + *auto-grading*)

### Fase 2: Rangka Batang, Portal, Pelengkung, Garis Pengaruh, & Integrasi (Pertemuan 9–16)
9. **Pertemuan 9**: Rangka Batang (*Truss* Pratt, Howe, Warren) — Metode Keseimbangan Titik Buhul & Batang Nol
10. **Pertemuan 10**: Rangka Batang — Metode Potongan (Ritter) & Poligon Gaya Grafis (Cremona)
11. **Pertemuan 11**: Struktur Portal Statis Tertentu (Portal Biasa & Portal Tiga Sendi)
12. **Pertemuan 12**: Struktur Pelengkung Tiga Sendi (*Three-Hinged Arch* Parabola & Lingkaran)
13. **Pertemuan 13**: Garis Pengaruh (*Influence Lines*) Balok Sederhana & Gerber + Konvoi Truk Bergerak
14. **Pertemuan 14**: Garis Pengaruh Jembatan Rangka Batang (*Panel-Point Transfer* & *Stress Reversal*)
15. **Pertemuan 15**: Properti Penampang Komposit (Titik Berat & Momen Inersia) + Proyek Mini Desain Gelagar
16. **Pertemuan 16**: **Evaluasi 2 — UAS Praktikum** (Komprehensif berbasis NIM + *auto-grading*)

---

## Fitur Utama
- **Konvensi Diagram Indonesia & AS**: Default menggunakan konvensi Teknik Sipil Indonesia (Momen positif `+` digambar di serat bawah / sisi tertarik, gaya lintang `D`) dengan tombol *switch* instan ke Standar AS/Hibbeler (`M+` ke atas, `V`).
- **Alur Baku 5 Tahap**: Pre-Lab & Pre-Test → Eksperimen Virtual Interaktif → Verifikasi Analitis Unik Berbasis NIM (±2% toleransi + *hint*) → Analisis Reflektif (*What-If*) → Cetak/Unduh Laporan Praktikum PDF/HTML.
- **Dashboard Dosen & Asprak**: Rekap nilai tertimbang, pemeriksaan jawaban reflektif, dan ekspor CSV siap SIAKAD.
- **Validasi Buku Teks**: Seluruh solver diverifikasi oleh unit test Vitest terhadap solusi analitis standar (*Hibbeler*, *Beer & Johnston*, *Ir. Soemono*).

---

## Menjalankan Secara Lokal

```bash
npm install
npm test        # Menjalankan 8 uji validasi solver mekanika
npm run dev     # Mode pengembangan Vite
npm run build   # Build produksi ke dist/
npm start       # Jalankan server Express lokal di http://localhost:8080
```
