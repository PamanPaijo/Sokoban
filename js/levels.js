// 15 level Sokoban, semua sudah diverifikasi dapat diselesaikan (BFS solver).
// Legenda peta:
//   #  tembok
//   (spasi) lantai kosong
//   .  titik tujuan (goal)
//   $  peti (box)
//   *  peti yang sudah di atas tujuan
//   @  pemain
//   +  pemain di atas tujuan
export const LEVELS = [
  {
    name: "Langkah Pertama",
    hint: "Dorong peti ke titik bercahaya.",
    map: [
      "#######",
      "#     #",
      "# @$. #",
      "#     #",
      "#######",
    ],
  },
  {
    name: "Belok Dulu",
    hint: "Kadang kamu harus memutar untuk mendorong dari sisi yang benar.",
    map: [
      "#######",
      "#  .  #",
      "# $   #",
      "# @   #",
      "#######",
    ],
  },
  {
    name: "Sepasang",
    hint: "Dua peti, dua tujuan.",
    map: [
      "######",
      "#  . #",
      "# $$ #",
      "# @ .#",
      "######",
    ],
  },
  {
    name: "Sejajar",
    hint: "Dorong lurus ke kanan.",
    map: [
      "########",
      "#@ $ . #",
      "#  $ . #",
      "########",
    ],
  },
  {
    name: "Sudut Sempit",
    hint: "Hati-hati, peti di sudut bisa terjebak.",
    map: [
      "#######",
      "#. #  #",
      "#  $  #",
      "#  $ .#",
      "# @   #",
      "#######",
    ],
  },
  {
    name: "Tiga Berbaris",
    hint: "Atur urutan dorongan.",
    map: [
      "########",
      "#  ... #",
      "# $$$  #",
      "#  @   #",
      "########",
    ],
  },
  {
    name: "Tiang Penghalang",
    hint: "Putari penghalang di tengah.",
    map: [
      "#######",
      "#.  . #",
      "# $$  #",
      "# @#  #",
      "#     #",
      "#######",
    ],
  },
  {
    name: "Cermin",
    hint: "Kiri dan kanan saling memantulkan.",
    map: [
      "#######",
      "#.   .#",
      "# $@$ #",
      "#     #",
      "# $   #",
      "# .   #",
      "#######",
    ],
  },
  {
    name: "Beruntun",
    hint: "Tiga peti rapat, jangan saling mengunci.",
    map: [
      "########",
      "#.   . #",
      "# $$$  #",
      "#  @  .#",
      "########",
    ],
  },
  {
    name: "Salib",
    hint: "Bekerja dari tengah ke segala arah.",
    map: [
      "#######",
      "#. .  #",
      "# $$  #",
      "# @   #",
      "#  $  #",
      "#  .  #",
      "#######",
    ],
  },
  {
    name: "Empat Penjuru",
    hint: "Empat peti menuju empat penjuru.",
    map: [
      "########",
      "# .  . #",
      "# $$$$ #",
      "# .  . #",
      "#  @   #",
      "########",
    ],
  },
  {
    name: "Lorong",
    hint: "Ruang terbagi, pilih jalanmu.",
    map: [
      "########",
      "#@ #   #",
      "# $$  .#",
      "## ## ##",
      "#.  $ .#",
      "#  $   #",
      "##  . ##",
      "########",
    ],
  },
  {
    name: "Antrian",
    hint: "Susun peti satu per satu.",
    map: [
      "#########",
      "#  ...   #",
      "# $$$$   #",
      "#    .   #",
      "#   @    #",
      "#########",
    ],
  },
  {
    name: "Lima Tujuan",
    hint: "Mulai dari peti tengah.",
    map: [
      "#########",
      "#. . . .#",
      "# $ $ $ #",
      "#   $   #",
      "#   @   #",
      "#########",
    ],
  },
  {
    name: "Gudang Akhir",
    hint: "Setiap peti punya jalurnya sendiri ke sudut.",
    map: [
      "#########",
      "#.     .#",
      "# $###$ #",
      "#  # #  #",
      "#  #@#  #",
      "#  $ $  #",
      "#.# # .#",
      "#       #",
      "#########",
    ],
  },
];
