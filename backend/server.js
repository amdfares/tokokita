// 1. Impor library yang dibutuhkan
const express = require('express');
const cors = require('cors');
const fs = require('fs'); // fs = File System, untuk membaca file

// 2. Inisialisasi aplikasi Express
const app = express();
const port = 3000; // Server akan berjalan di port 3000

// 3. Gunakan middleware
app.use(cors()); // Mengizinkan permintaan dari domain lain (frontend kita)
app.use(express.json()); // Memungkinkan server membaca data JSON dari request

// 4. Buat API Endpoint untuk mendapatkan semua produk
app.get('/api/products', (req, res) => {
  // Baca file db.json secara sinkron
  fs.readFile('db.json', 'utf8', (err, data) => {
    if (err) {
      // Jika ada error saat membaca file, kirim pesan error
      return res.status(500).json({ message: "Gagal membaca data produk." });
    }
    // Jika berhasil, kirim data produk sebagai respons
    const jsonData = JSON.parse(data);
    res.json(jsonData.products);
  });
});

// 5. Jalankan server
app.listen(port, () => {
  console.log(`🚀 Server Kopi Kita berjalan di http://localhost:${port}`);
});