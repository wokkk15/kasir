// Cart Management
let cart = [];

// ======================================================
// KONFIGURASI GOOGLE SHEETS
// Ganti URL ini dengan URL Deploy Google Apps Script Anda
// ======================================================
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwsy9VW8XwTTFVTBoC4KAEqTfCIQ5apScF2CQ9-TinNqZ9S9nmPekLTEHjgkfOUf5g1ew/exec';

// DOM Elements
const cartItems = document.getElementById('cart-items');
const subtotalElement = document.getElementById('subtotal');
const totalElement = document.getElementById('total');
const cashInput = document.getElementById('cash-input');
const changeElement = document.getElementById('change');
const checkoutBtn = document.getElementById('checkout-btn');
const clearBtn = document.getElementById('clear-btn');
const receiptModal = document.getElementById('receipt-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const printBtn = document.getElementById('print-btn');
const receiptBody = document.getElementById('receipt-body');
const receiptTotal = document.getElementById('receipt-total');
const receiptCash = document.getElementById('receipt-cash');
const receiptChange = document.getElementById('receipt-change');
const receiptDate = document.getElementById('receipt-date');
const buyerNameInput = document.getElementById('buyer-name');
const receiptBuyerName = document.getElementById('receipt-buyer-name');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadCartFromStorage();
    renderCart();

    // Event Listeners for Menu Items
    document.querySelectorAll('.menu-item').forEach(item => {
        item.addEventListener('click', () => {
            const name = item.dataset.name;
            const price = parseInt(item.dataset.price);
            addToCart(name, price);
        });
    });

    // Event Listeners for Buttons
    checkoutBtn.addEventListener('click', showReceipt);
    clearBtn.addEventListener('click', clearCart);
    closeModalBtn.addEventListener('click', closeModal);
    printBtn.addEventListener('click', printReceipt);

    // Event Listeners for Cash Input
    cashInput.addEventListener('input', calculateChange);

    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        if (e.target === receiptModal) {
            closeModal();
        }
    });
});

// Cart Functions
function addToCart(name, price) {
    const existingItem = cart.find(item => item.name === name);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ name, price, quantity: 1 });
    }

    saveCartToStorage();
    renderCart();
}

function removeFromCart(index) {
    cart.splice(index, 1);
    saveCartToStorage();
    renderCart();
}

function updateQuantity(index, change) {
    cart[index].quantity += change;

    if (cart[index].quantity <= 0) {
        removeFromCart(index);
    } else {
        saveCartToStorage();
        renderCart();
    }
}

function clearCart() {
    if (confirm('Apakah Anda yakin ingin menghapus semua item dari keranjang?')) {
        cart = [];
        cashInput.value = '';
        buyerNameInput.value = '';
        saveCartToStorage();
        renderCart();
    }
}

function calculateSubtotal() {
    return cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

function calculateTotal() {
    return calculateSubtotal();
}

function renderCart() {
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Keranjang kosong</p>';
        checkoutBtn.disabled = true;
        clearBtn.disabled = true;
    } else {
        cartItems.innerHTML = cart.map((item, index) => `
            <div class="cart-item">
                <div class="item-info">
                    <div class="item-name">${item.name}</div>
                    <div class="item-price">Rp ${item.price.toLocaleString('id-ID')}</div>
                    <div class="item-controls">
                        <button class="quantity-btn" onclick="updateQuantity(${index}, -1)">-</button>
                        <span class="item-quantity">${item.quantity}</span>
                        <button class="quantity-btn" onclick="updateQuantity(${index}, 1)">+</button>
                        <button class="delete-btn" onclick="removeFromCart(${index})">Hapus</button>
                    </div>
                </div>
                <div class="item-total">Rp ${(item.price * item.quantity).toLocaleString('id-ID')}</div>
            </div>
        `).join('');

        checkoutBtn.disabled = false;
        clearBtn.disabled = false;
    }

    const subtotal = calculateSubtotal();
    const total = calculateTotal();

    subtotalElement.textContent = `Rp ${subtotal.toLocaleString('id-ID')}`;
    totalElement.textContent = `Rp ${total.toLocaleString('id-ID')}`;

    // Recalculate change after cart update
    calculateChange();
}

// Payment Functions
function calculateChange() {
    const total = calculateTotal();
    const cash = parseFloat(cashInput.value) || 0;
    const change = cash - total;

    if (cash > 0) {
        if (change >= 0) {
            changeElement.textContent = `Rp ${change.toLocaleString('id-ID')}`;
            changeElement.style.color = '#4CAF50';
        } else {
            changeElement.textContent = `Kurang: Rp ${Math.abs(change).toLocaleString('id-ID')}`;
            changeElement.style.color = '#F44336';
        }
    } else {
        changeElement.textContent = `Rp 0`;
        changeElement.style.color = '';
    }
}

// Receipt Functions
function showReceipt() {
    const cash = parseFloat(cashInput.value) || 0;
    const total = calculateTotal();
    const buyerName = buyerNameInput.value.trim();

    // Validasi nama pembeli
    if (!buyerName) {
        alert('Masukkan nama pembeli terlebih dahulu!');
        buyerNameInput.focus();
        return;
    }

    // Validasi keranjang tidak kosong
    if (cart.length === 0) {
        alert('Keranjang masih kosong!');
        return;
    }

    // Check if payment is sufficient
    if (cash === 0) {
        alert('Masukkan nominal pembayaran terlebih dahulu!');
        cashInput.focus();
        return;
    }

    if (cash < total) {
        alert(`Uang pembayaran kurang! Total: Rp ${total.toLocaleString('id-ID')}, Bayar: Rp ${cash.toLocaleString('id-ID')}`);
        return;
    }

    // Set receipt date
    const now = new Date();
    receiptDate.textContent = now.toLocaleString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    // Tampilkan nama pembeli di struk
    receiptBuyerName.textContent = buyerName;

    // Build receipt body
    receiptBody.innerHTML = cart.map(item => `
        <div class="receipt-item">
            <div>
                <div style="font-weight: bold;">${item.name}</div>
                <div style="font-size: 0.9rem; color: #666;">
                    ${item.quantity}x Rp ${item.price.toLocaleString('id-ID')}
                </div>
            </div>
            <div style="font-weight: bold;">
                Rp ${(item.price * item.quantity).toLocaleString('id-ID')}
            </div>
        </div>
    `).join('');

    const change = cash - total;
    receiptCash.textContent = `Rp ${cash.toLocaleString('id-ID')}`;
    receiptTotal.textContent = `Rp ${total.toLocaleString('id-ID')}`;
    receiptChange.textContent = `Rp ${change.toLocaleString('id-ID')}`;

    // Kirim data ke Google Sheets
    sendToGoogleSheets({
        buyerName,
        items: cart,
        total,
        cash,
        change,
        date: now.toLocaleString('id-ID')
    });

    // Show modal
    receiptModal.classList.add('active');
}

function closeModal() {
    receiptModal.classList.remove('active');
    // Clear cart and reset after closing
    cart = [];
    cashInput.value = '';
    buyerNameInput.value = '';
    saveCartToStorage();
    renderCart();
}

function printReceipt() {
    const cash = parseFloat(cashInput.value) || 0;
    const total = calculateTotal();
    const change = cash - total;
    const buyerName = buyerNameInput.value.trim() || receiptBuyerName.textContent || '-';

    const printContent = `
        <html>
            <head>
                <title>Struk Kasir Kopi</title>
                <style>
                    body { font-family: 'Courier New', monospace; font-size: 14px; padding: 20px; }
                    .header { text-align: center; margin-bottom: 20px; border-bottom: 2px dashed #000; padding-bottom: 15px; }
                    .header h1 { margin: 0 0 10px 0; font-size: 18px; }
                    .header p { margin: 3px 0; font-size: 12px; }
                    .buyer { text-align: left; margin: 10px 0; font-size: 13px; }
                    .item { display: flex; justify-content: space-between; margin: 10px 0; padding-bottom: 5px; border-bottom: 1px dashed #ccc; }
                    .payment-info { margin-top: 15px; padding-top: 15px; border-top: 2px dashed #000; }
                    .payment-row { display: flex; justify-content: space-between; margin: 8px 0; }
                    .total { margin-top: 10px; padding-top: 10px; border-top: 2px solid #000; text-align: center; font-weight: bold; font-size: 16px; }
                    .thanks { margin-top: 15px; text-align: center; font-style: italic; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>☕ FuelUp Coffee</h1>
                    <p>EST. 2025 | #FuelUpYourDay</p>
                    <hr>
                    <p><strong>${new Date().toLocaleString('id-ID', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    })}</strong></p>
                </div>
                <div class="buyer">Pelanggan: <strong>${buyerName}</strong></div>
                ${cart.map(item => `
                    <div class="item">
                        <div>
                            <div><strong>${item.name}</strong></div>
                            <div style="font-size: 12px;">${item.quantity}x Rp ${item.price.toLocaleString('id-ID')}</div>
                        </div>
                        <div>Rp ${(item.price * item.quantity).toLocaleString('id-ID')}</div>
                    </div>
                `).join('')}
                <div class="payment-info">
                    <div class="payment-row">
                        <span>Bayar:</span>
                        <span>Rp ${cash.toLocaleString('id-ID')}</span>
                    </div>
                    <div class="payment-row">
                        <span>Total:</span>
                        <span>Rp ${total.toLocaleString('id-ID')}</span>
                    </div>
                </div>
                <div class="total">
                    KEMBALIAN: Rp ${change.toLocaleString('id-ID')}
                </div>
                <div class="thanks">Terima kasih atas kunjungan Anda!</div>
            </body>
        </html>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
}

// ======================================================
// GOOGLE SHEETS INTEGRATION
// Menggunakan GET request + query params (paling andal dengan no-cors)
// ======================================================
function sendToGoogleSheets(data) {
    // Format item pesanan menjadi string
    const itemsString = data.items
        .map(item => `${item.name} ${item.quantity}x`)
        .join('; ');

    // Kirim sebagai query string lewat GET request
    // (fetch no-cors hanya mengizinkan "simple request" tanpa custom headers)
    const params = new URLSearchParams({
        tanggal: data.date,
        nama_pembeli: data.buyerName,
        items: itemsString,
        total: data.total,
        bayar: data.cash,
        kembalian: data.change
    });

    const url = GOOGLE_SCRIPT_URL + '?' + params.toString();

    fetch(url, {
        method: 'GET',
        mode: 'no-cors'
    })
        .then(() => {
            console.log('[Google Sheets] ✅ Data transaksi berhasil dikirim.');
        })
        .catch(err => {
            console.error('[Google Sheets] ❌ Gagal mengirim data:', err);
        });
}

// Local Storage Functions
function saveCartToStorage() {
    localStorage.setItem('coffeeCart', JSON.stringify(cart));
}

function loadCartFromStorage() {
    const savedCart = localStorage.getItem('coffeeCart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
    }
}

// Expose functions to global scope for onclick handlers
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateQuantity = updateQuantity;

