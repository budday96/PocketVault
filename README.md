# 🔐 Pocket Vault

**Pocket Vault** adalah aplikasi mobile berbasis **React Native (Expo)** yang berfungsi sebagai **brankas digital pribadi** untuk menyimpan data sensitif seperti password, catatan rahasia, gambar, dan file penting secara **aman, terenkripsi, dan offline-first**.

Aplikasi ini dirancang untuk merepresentasikan konsep **“brankas di dalam saku”** — aman, praktis, dan selalu tersedia di smartphone.

---

## Fitur Utama

### Keamanan
- PIN Lock **6 digit**
- Auto-lock saat aplikasi di-background / idle
- Master Key terenkripsi
- Enkripsi **AES (CryptoJS)**
- Secure Storage (`expo-secure-store`)

### Manajemen Data
- Simpan akun & password
- Simpan catatan rahasia
- Simpan gambar & file
- Database lokal menggunakan **SQLite**

### 📤 Share Aman
- Share file/gambar **tanpa menyimpan permanen**
- Auto-delete file sementara setelah share
- Share otomatis **dinonaktifkan saat vault terkunci**

---

## Teknologi
- Expo SDK 54
- React Native 0.81
- React 19
- expo-sqlite
- expo-secure-store
- crypto-js & expo-crypto

---

## Instalasi

### Prasyarat
- Node.js ≥ 18
- Git
- Expo CLI

### Install Expo CLI
```bash
npm install -g expo-cli
```
### Clone
```bash
git clone https://github.com/yogasaputra2896/PocketVault.git
cd PocketVault
```

### Install Dependency npm Dan Expo
```bash
npm install
npx expo install
```

### Jalankan Expo
```bash
npx expo start
```

### Build Dev Client Dahulu (Lumayan Lama)
```bash
npx expo run:android
```
### Lanjut Pilih
```bash
Press s │ switch to development build
Press a │ open Android
```

---

## 👨‍💻 Developer
Yoga Saputra  
https://github.com/yogasaputra2896

---

**Pocket Vault — Your Digital Safe in Your Pocket**
