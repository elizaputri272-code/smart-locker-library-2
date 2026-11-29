// ===== Smart Locker Library =====
// Konsep: tabel hash. Kunci = NIM, slot = loker.
// Setiap lantai punya satu tabel berisi 40 slot (Loker A = slot 0-19, Loker B = slot 20-39).

var JUMLAH_SLOT = 40;     // jumlah loker per lantai
var lantai = [];          // lantai[0] = Lantai 1, lantai[1] = Lantai 2
var lokerSaya = null;     // loker yang baru dipilih, isinya {lantai: ..., posisi: ...}


// ===== Menyimpan dan mengambil data =====
function buatTabelKosong() {
  var tabel = [];
  for (var i = 0; i < JUMLAH_SLOT; i++) {
    tabel.push(null);       // null artinya loker kosong
  }
  return tabel;
}

function muatData() {
  var simpanan = localStorage.getItem("dataLoker");
  if (simpanan) {
    lantai = JSON.parse(simpanan);
  }
  if (lantai.length !== 2) {
    lantai = [buatTabelKosong(), buatTabelKosong()];
  }
}

function simpanData() {
  localStorage.setItem("dataLoker", JSON.stringify(lantai));
}


// ===== Fungsi hash =====
// Mengubah NIM menjadi nomor slot antara 0 sampai 39
function hitungHash(nim) {
  var hasil = 0;
  for (var i = 0; i < nim.length; i++) {
    hasil = (hasil * 31 + nim.charCodeAt(i)) % JUMLAH_SLOT;
  }
  return hasil;
}

// Menempatkan data ke tabel. Kalau slot hasil hash sudah terisi (collision),
// coba slot berikutnya sampai ketemu yang kosong (linear probing).
function tempatkanLoker(nomorLantai, data) {
  var tabel = lantai[nomorLantai];
  var posisi = hitungHash(data.nim);

  while (tabel[posisi] !== null) {
    posisi = (posisi + 1) % JUMLAH_SLOT;
  }

  tabel[posisi] = data;
  return posisi;
}


// ===== Fungsi bantu =====
function hitungKosong(tabel) {
  var jumlah = 0;
  for (var i = 0; i < tabel.length; i++) {
    if (tabel[i] === null) {
      jumlah++;
    }
  }
  return jumlah;
}

// Mencari NIM di kedua lantai. Kalau ketemu, hasilnya {lantai, posisi}. Kalau tidak, null.
function cariNim(nim) {
  for (var f = 0; f < 2; f++) {
    for (var i = 0; i < JUMLAH_SLOT; i++) {
      if (lantai[f][i] !== null && lantai[f][i].nim === nim) {
        return { lantai: f, posisi: i };
      }
    }
  }
  return null;
}

// Contoh hasil: "2B-07" artinya Lantai 2, Loker B, nomor 07
function buatKode(nomorLantai, posisi) {
  var blok = "A";
  if (posisi >= 20) {
    blok = "B";
  }
  var nomor = (posisi % 20) + 1;
  if (nomor < 10) {
    nomor = "0" + nomor;
  }
  return (nomorLantai + 1) + blok + "-" + nomor;
}

function buatPetunjuk(nomorLantai, posisi) {
  var teks = "<div class='kodeLoker'>" + buatKode(nomorLantai, posisi) + "</div>";

  if (nomorLantai === 0) {
    teks += "Masuk lewat pintu utama. ";
  } else {
    teks += "Naik ke Lantai 2 lewat tangga atau lift. ";
  }

  if (posisi < 20) {
    teks += "Menuju Loker A, di sisi kiri, ";
  } else {
    teks += "Menuju Loker B, di sisi kanan, ";
  }

  teks += "nomor " + ((posisi % 20) + 1) + ". Loker kamu ditandai biru di denah.";
  return teks;
}

// Menghapus tanda yang bisa merusak tampilan halaman
function bersihkan(teks) {
  return teks.replace(/[<>&"']/g, "");
}


// ===== Menampilkan ke layar =====
function tampilkanHasil(isi, penuh) {
  var kotak = document.getElementById("hasil");
  kotak.style.display = "block";
  kotak.className = penuh ? "penuh" : "";
  kotak.innerHTML = isi;
}

function gambarDenah() {
  var html = "";

  for (var f = 0; f < 2; f++) {
    for (var blok = 0; blok < 2; blok++) {
      var namaBlok = blok === 0 ? "A" : "B";
      html += "<div class='blok'><b>Lantai " + (f + 1) + ", Loker " + namaBlok + "</b>";
      html += "<div class='grid'>";

      for (var j = 0; j < 20; j++) {
        var posisi = blok * 20 + j;
        var kelas = "kotak";

        if (lokerSaya !== null && lokerSaya.lantai === f && lokerSaya.posisi === posisi) {
          kelas += " pilihan";
        } else if (lantai[f][posisi] !== null) {
          kelas += " terisi";
        }

        html += "<div class='" + kelas + "'>" + (j + 1) + "</div>";
      }

      html += "</div></div>";
    }
  }

  document.getElementById("denah").innerHTML = html;
}

function perbarui() {
  simpanData();

  var kosong = hitungKosong(lantai[0]) + hitungKosong(lantai[1]);
  document.getElementById("jumlahKosong").textContent = kosong;
  document.getElementById("jumlahTerisi").textContent = 80 - kosong;

  gambarDenah();
}


// ===== Aksi pengguna =====
function ambilLoker(event) {
  event.preventDefault();   // supaya halaman tidak dimuat ulang

  var data = {
    nama: bersihkan(document.getElementById("nama").value),
    nim: document.getElementById("nim").value.toUpperCase(),
    institusi: bersihkan(document.getElementById("institusi").value)
  };
  var nomorLantai = Number(document.getElementById("pilihLantai").value);
  var sudahPunya = cariNim(data.nim);

  // Kasus 1: NIM ini sudah punya loker
  if (sudahPunya !== null) {
    lokerSaya = sudahPunya;
    perbarui();
    tampilkanHasil("<h3>Kamu sudah punya loker</h3>Satu NIM hanya boleh satu loker.<br>" +
      buatPetunjuk(sudahPunya.lantai, sudahPunya.posisi), false);
    return;
  }

  // Kasus 2: lantai yang dipilih penuh
  if (hitungKosong(lantai[nomorLantai]) === 0) {
    var lantaiLain = 1 - nomorLantai;
    var saran = "";

    if (hitungKosong(lantai[lantaiLain]) === 0) {
      saran = "Semua loker di kedua lantai sedang penuh. Coba lagi nanti.";
    } else {
      saran = "Lantai " + (lantaiLain + 1) + " masih punya loker kosong, silakan pilih lantai itu.";
    }

    lokerSaya = null;
    perbarui();
    tampilkanHasil("<h3>Lantai " + (nomorLantai + 1) + " sedang penuh</h3>" + saran, true);
    return;
  }

  // Kasus 3: masih ada loker kosong, tempatkan lewat tabel hash
  var posisi = tempatkanLoker(nomorLantai, data);
  lokerSaya = { lantai: nomorLantai, posisi: posisi };
  perbarui();
  tampilkanHasil("<h3>Loker kamu sudah siap</h3><b>" + data.nama + "</b>, " + data.nim + ", " +
    data.institusi + "<br>" + buatPetunjuk(nomorLantai, posisi), false);
}

function kembalikanLoker(event) {
  event.preventDefault();

  var nim = document.getElementById("nimKembali").value.toUpperCase();
  var ketemu = cariNim(nim);

  if (ketemu === null) {
    tampilkanHasil("<h3>NIM tidak ditemukan</h3>NIM ini sedang tidak memakai loker.", true);
    return;
  }

  lantai[ketemu.lantai][ketemu.posisi] = null;   // kosongkan lokernya
  lokerSaya = null;
  perbarui();
  tampilkanHasil("<h3>Loker sudah dikosongkan</h3>Terima kasih, sampai jumpa lagi!", false);
  document.getElementById("nimKembali").value = "";
}


// ===== Menjalankan aplikasi =====
document.getElementById("formAmbil").addEventListener("submit", ambilLoker);
document.getElementById("formKembali").addEventListener("submit", kembalikanLoker);

muatData();
perbarui();
