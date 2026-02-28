/**
 * ============================================================
 * GOOGLE APPS SCRIPT - FuelUp Coffee Kasir
 * ============================================================
 * Cara Penggunaan:
 * 1. Buka Google Sheets Anda
 * 2. Klik menu: Extensions > Apps Script
 * 3. Hapus kode yang ada, paste seluruh kode ini
 * 4. Klik Deploy > New Deployment (atau Manage Deployments jika sudah ada)
 * 5. Pilih Type: Web App
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Klik Deploy, salin URL yang muncul
 * 7. Paste URL tersebut ke GOOGLE_SCRIPT_URL di script.js
 *
 * PENTING: Setiap kali mengubah kode ini, klik
 * "Deploy > Manage Deployments > Edit > New Version > Deploy"
 * agar perubahan berlaku!
 * ============================================================
 */

// ID Google Spreadsheet Anda
const SPREADSHEET_ID = '1sapTKAtBU9UuGjFjrJSePupZ9gNH9T0z0YmKk52WnH0';

const SHEET_NAME = 'Transaksi'; // Nama tab/sheet di Google Sheets

/**
 * Handle HTTP GET request dari aplikasi kasir
 * Data dikirim lewat query params (?tanggal=...&nama_pembeli=...dst)
 */
function doGet(e) {
    try {
        // Ambil parameter dari query string
        const params = e.parameter;

        // Pastikan ada data yang masuk (bukan sekadar ping)
        if (params && params.nama_pembeli) {
            saveTransaction(params);
            return ContentService
                .createTextOutput(JSON.stringify({ status: 'success', message: 'Data berhasil disimpan' }))
                .setMimeType(ContentService.MimeType.JSON);
        } else {
            // Ping test tanpa data
            return ContentService
                .createTextOutput(JSON.stringify({ status: 'ok', message: 'FuelUp Coffee Kasir API aktif!' }))
                .setMimeType(ContentService.MimeType.JSON);
        }

    } catch (error) {
        return ContentService
            .createTextOutput(JSON.stringify({ status: 'error', message: error.toString() }))
            .setMimeType(ContentService.MimeType.JSON);
    }
}

/**
 * Handle HTTP POST (fallback, tidak digunakan saat ini)
 */
function doPost(e) {
    return doGet(e);
}

/**
 * Simpan data transaksi ke Google Sheets
 */
function saveTransaction(params) {
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);

    // Buat sheet baru jika belum ada
    if (!sheet) {
        sheet = ss.insertSheet(SHEET_NAME);

        // Tambah header kolom
        sheet.appendRow([
            'No',
            'Tanggal & Waktu',
            'Nama Pembeli',
            'Item Pesanan',
            'Total (Rp)',
            'Bayar (Rp)',
            'Kembalian (Rp)'
        ]);

        // Format header: bold, background oranye, teks putih
        const headerRange = sheet.getRange(1, 1, 1, 7);
        headerRange.setBackground('#FF6B35');
        headerRange.setFontColor('#FFFFFF');
        headerRange.setFontWeight('bold');
        headerRange.setHorizontalAlignment('center');

        // Freeze baris header
        sheet.setFrozenRows(1);
    }

    // Nomor urut transaksi
    const noUrut = sheet.getLastRow(); // baris 1 = header, baris 2 = transaksi #1

    // Tambahkan baris data
    sheet.appendRow([
        noUrut,
        params.tanggal || new Date().toLocaleString('id-ID'),
        params.nama_pembeli || '-',
        params.items || '-',
        Number(params.total) || 0,
        Number(params.bayar) || 0,
        Number(params.kembalian) || 0
    ]);

    // Format kolom angka (Total, Bayar, Kembalian) sebagai Rupiah
    const lastRow = sheet.getLastRow();
    sheet.getRange(lastRow, 5, 1, 3).setNumberFormat('"Rp "#,##0');

    // Auto-resize semua kolom agar rapi
    sheet.autoResizeColumns(1, 7);
}
