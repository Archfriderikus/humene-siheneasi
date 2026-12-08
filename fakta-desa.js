// Profil desa dan chat menggunakan data yang sama.
(() => {
  const duk =
    "https://dukcapil.niasutarakab.go.id/wp-content/" +
    "uploads/2024/08/DATA-AGREGAT-KEPENDUDUKAN-20241-KAB.-NIAS-UTARA.pdf";
  const dik =
    "https://referensi.data.kemendikdasmen.go.id/pendidikan/";
  const facts = [
    {
      title: "Penduduk",
      match:
        /penduduk|populasi|jiwa|laki.laki|perempuan|berapa orang|(?:berapa|brapa|jumlah|banyak).*warga|warga.*(?:brapa|berapa|banyak)/i,
      text: "Pada semester I 2024, Dukcapil mencatat 1.036 penduduk di Humene Siheneasi. Sebanyak 524 orang laki-laki dan 512 orang perempuan.",
      sources: [
        [
          "Dukcapil · Jumlah penduduk, semester I 2024",
          duk + "#page=7",
        ],
      ],
    },
    {
      title: "Kepala keluarga",
      match:
        /\bkk\b|kepala keluarga|kartu keluarga|jumlah keluarga|berapa keluarga/i,
      text: "Ada 241 kepala keluarga pada semester I 2024, terdiri dari 187 laki-laki dan 54 perempuan. Angka ini menghitung kepala keluarga yang tercatat oleh Dukcapil.",
      sources: [
        [
          "Dukcapil · Kepala keluarga, semester I 2024",
          duk + "#page=10",
        ],
      ],
    },
    {
      title: "Luas wilayah",
      match: /luas|hektar|kilometer persegi/i,
      text: "Luas wilayah desa tercatat 15,82 km² pada 2022, setara dengan 1.582 hektare.",
      sources: [
        [
          "BPS · Tugala Oyo Dalam Angka 2023, tabel 1.1.1",
          window.bps2023 + "#page=32",
        ],
      ],
    },
    {
      title: "Dusun",
      match: /dusun/i,
      text: "Pada 2022, Desa Humene Siheneasi terdiri dari empat dusun.",
      sources: [
        [
          "BPS · Tugala Oyo Dalam Angka 2023, wilayah administratif",
          window.bps2023 + "#page=44",
        ],
      ],
    },
    {
      title: "Pekerjaan dan pertanian",
      match:
        /pekerjaan|bekerja|profesi|kerja|penghasilan|pencaharian|pertanian|petani|sawah|padi|nelayan|berkebun/i,
      text: "Pertanian padi merupakan salah satu kegiatan ekonomi yang tercatat di desa. Pada 2020, Humene Siheneasi memiliki 12 hektare lahan sawah. Jumlah warga menurut jenis pekerjaan masih perlu dikonfirmasi di tingkat desa.",
      sources: [
        [
          "BPS · Tugala Oyo Dalam Angka 2021, tabel 5.1.1",
          window.bps2021 + "#page=76",
        ],
      ],
    },
    {
      title: "Sekolah",
      match: /sekolah|pendidikan|\b(sd|smp|smk|sma|paud|tk)\b/i,
      text: "Di Arolawolo, direktori Kemendikdasmen mencantumkan SD Negeri 076692 Arolawolo (NPSN 10258983), SMP Negeri 2 Tugala Oyo (10262165), dan SMKN 2 Tugala Oyo (69727795). Ketiganya merupakan contoh sekolah dengan alamat yang dapat ditelusuri di desa ini.",
      sources: [
        ["Kemendikdasmen · SD dan SMP", dik + "dikdas/072808/3"],
        [
          "Kemendikdasmen · sekolah menengah",
          dik + "dikmen/072808/3",
        ],
      ],
    },
    {
      title: "Destinasi wisata",
      match: /wisata|liburan|rekreasi|pantai|destinasi|tamasya/i,
      text: "Pada 2020, Kantor Kecamatan Tugala Oyo mencatat satu objek wisata alam di desa ini. Nama, titik masuk, dan kondisi aksesnya belum terverifikasi. Sebelum berkunjung, tanyakan lokasi tujuan kepada perangkat desa. Peta portal menunjukkan titik rujukan desa.",
      sources: [
        [
          "BPS · Tugala Oyo Dalam Angka 2021, tabel 7.1.2",
          window.bps2021 + "#page=99",
        ],
      ],
    },
    {
      title: "Rumah tinggal",
      match: /\brumah\b|hunian|bangunan/i,
      text: "Jumlah rumah tinggal belum dapat dipastikan dari data yang tersedia. Untuk memperoleh angkanya, diperlukan rekap bangunan per dusun. Satu rumah dapat ditempati lebih dari satu keluarga.",
      sources: [],
    },
  ];
  window.FAKTA_DESA = facts;
  const box = document.getElementById("fakta-desa");
  for (const fact of facts) {
    const item = document.createElement("details");
    const title = document.createElement("summary");
    title.textContent = fact.title;
    const body = document.createElement("p");
    body.textContent = fact.text;
    item.append(title, body);
    for (const [label, url] of fact.sources) {
      const a = document.createElement("a");
      a.href = url;
      a.textContent = label;
      a.target = "_blank";
      a.rel = "noopener";
      item.append(a);
    }
    box.append(item);
  }
})();
