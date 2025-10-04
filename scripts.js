document.addEventListener('DOMContentLoaded', function() {

    // ==========================================================
    // 1. KONFIGURASI & FUNGSI BANTUAN
    // ==========================================================

    const API_BASE_URL = 'http://localhost:3000'; // Alamat server backend Anda
    const WHATSAPP_NUMBER = '6281234567890'; // Ganti dengan nomor WhatsApp Anda

    // --- Fungsi Bantuan ---
    const formatCurrency = (amount) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
    const getFromStorage = (key) => JSON.parse(localStorage.getItem(key)) || [];
    const saveToStorage = (key, data) => localStorage.setItem(key, JSON.stringify(data));
    const getCart = () => getFromStorage('cart');
    const saveCart = (cart) => saveToStorage('cart', cart);
    const getWishlist = () => getFromStorage('wishlist');
    const saveWishlist = (wishlist) => saveToStorage('wishlist', wishlist);

    const showToast = (message) => {
        const toastContainer = document.getElementById('toast-container');
        if (!toastContainer) return;
        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;
        toastContainer.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            toast.addEventListener('transitionend', () => toast.remove());
        }, 3000);
    };

    // ==========================================================
    // 2. LOGIKA GLOBAL (BERJALAN DI SEMUA HALAMAN)
    // ==========================================================

    const initGlobalLogic = () => {
        // --- Navigasi Aktif ---
        const currentPage = window.location.pathname.split("/").pop() || "index.html";
        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.toggle('active', item.getAttribute("href") === currentPage);
        });

        // --- Update Badge Keranjang di Header ---
        updateHeaderCartBadge();
    };
    
    const updateHeaderCartBadge = () => {
        const headerCartBadge = document.getElementById('header-cart-badge');
        if (!headerCartBadge) return;

        const cart = getCart();
        const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);

        if (totalQuantity > 0) {
            headerCartBadge.textContent = totalQuantity;
            headerCartBadge.style.display = 'flex';
        } else {
            headerCartBadge.style.display = 'none';
        }
    };

    // ==========================================================
    // 3. LOGIKA SPESIFIK PER HALAMAN
    // ==========================================================

    const createProductCard = (product) => {
        const card = document.createElement('a');
        card.href = `produk-detail.html?id=${product.id}`;
        card.className = 'product-card';
        card.setAttribute('aria-label', `Lihat detail ${product.name}`);
        card.innerHTML = `
            <img src="${product.image}" alt="${product.alt}" class="product-card-image">
            <div class="product-card-body">
                <h3 class="product-card-title">${product.name}</h3>
                <p class="product-card-price">${formatCurrency(product.price)}</p>
            </div>
        `;
        return card;
    };

    // --- Inisialisasi Halaman Utama ---
    const initHomePage = () => {
        const container = document.getElementById('product-grid-container');
        if (!container) return;

        fetch(`${API_BASE_URL}/api/products`)
            .then(response => {
                if (!response.ok) throw new Error('Network response was not ok');
                return response.json();
            })
            .then(products => {
                container.innerHTML = '';
                products.forEach(product => {
                    container.appendChild(createProductCard(product));
                });
            })
            .catch(error => {
                console.error('Gagal mengambil data produk:', error);
                container.innerHTML = '<p style="text-align: center; color: red;">Gagal memuat produk. Pastikan server backend Anda sedang berjalan.</p>';
            });
    };

    // --- Inisialisasi Halaman Detail Produk ---
    const initDetailPage = () => {
        const container = document.querySelector('.product-detail-layout');
        if (!container) return;

        const params = new URLSearchParams(window.location.search);
        const productId = parseInt(params.get('id'));

        if (isNaN(productId)) {
            container.innerHTML = '<h2>ID Produk tidak valid.</h2>';
            return;
        }

        fetch(`${API_BASE_URL}/api/products`)
            .then(response => response.json())
            .then(products => {
                const product = products.find(p => p.id === productId);

                if (!product) {
                    container.innerHTML = '<h2>Produk tidak ditemukan.</h2>';
                    return;
                }

                document.title = `${product.name} - Kopi Kita`;
                document.getElementById('product-image').src = product.image;
                document.getElementById('product-image').alt = product.alt;
                document.getElementById('product-title').textContent = product.name;
                document.getElementById('product-price').textContent = formatCurrency(product.price);
                
                const wishlistBtn = document.getElementById('wishlist-btn');
                let wishlist = getWishlist();
                const updateWishlistStatus = () => {
                    const isWishlisted = wishlist.some(item => item.id === product.id);
                    wishlistBtn.classList.toggle('active', isWishlisted);
                };
                updateWishlistStatus();
                wishlistBtn.addEventListener('click', () => {
                    const itemIndex = wishlist.findIndex(item => item.id === product.id);
                    if (itemIndex > -1) {
                        wishlist.splice(itemIndex, 1);
                        showToast(`${product.name} dihapus dari wishlist`);
                    } else {
                        wishlist.push(product);
                        showToast(`${product.name} ditambahkan ke wishlist`);
                    }
                    saveWishlist(wishlist);
                    updateWishlistStatus();
                });

                document.querySelectorAll('#weight-options .option-item').forEach(option => {
                    option.addEventListener('click', function() {
                        document.querySelectorAll('#weight-options .option-item').forEach(opt => opt.classList.remove('active'));
                        this.classList.add('active');
                    });
                });

                const quantityInput = document.getElementById('quantity-input');
                document.getElementById('btn-minus').addEventListener('click', () => {
                    let val = parseInt(quantityInput.value);
                    if (val > 1) quantityInput.value = val - 1;
                });
                document.getElementById('btn-plus').addEventListener('click', () => {
                    quantityInput.value = parseInt(quantityInput.value) + 1;
                });

                document.querySelector('.btn-add-to-cart').addEventListener('click', () => {
                    const activeWeightOption = document.querySelector('#weight-options .option-item.active');
                    if (!activeWeightOption) {
                        alert('Silakan pilih berat produk terlebih dahulu.');
                        return;
                    }
                    
                    const selectedGrind = document.getElementById('grind-size').value;
                    const selectedWeight = activeWeightOption.dataset.value;
                    const quantity = parseInt(quantityInput.value);
                    const itemId = `${product.id}-${selectedGrind.replace(/\s+/g, '-')}-${selectedWeight}`;

                    const cartItem = {
                        id: itemId, productId: product.id, name: product.name,
                        price: product.price, image: product.image, quantity: quantity,
                        options: { grind: selectedGrind, weight: selectedWeight }
                    };

                    let cart = getCart();
                    const existingItemIndex = cart.findIndex(item => item.id === itemId);

                    if (existingItemIndex > -1) {
                        cart[existingItemIndex].quantity += quantity;
                    } else {
                        cart.push(cartItem);
                    }

                    saveCart(cart);
                    showToast(`${product.name} berhasil ditambahkan ke keranjang!`);
                    updateHeaderCartBadge();
                });
            })
            .catch(error => {
                console.error('Gagal mengambil detail produk:', error);
                container.innerHTML = '<p style="text-align: center; color: red;">Gagal memuat detail produk.</p>';
            });
    };

    // --- Inisialisasi Halaman Wishlist ---
    const initWishlistPage = () => {
        const container = document.getElementById('wishlist-grid-container');
        if (!container) return;

        const wishlist = getWishlist();
        const emptyMessage = document.getElementById('empty-wishlist');
        if (wishlist.length === 0) {
            emptyMessage.style.display = 'block';
        } else {
            emptyMessage.style.display = 'none';
            wishlist.forEach(product => {
                container.appendChild(createProductCard(product));
            });
        }
    };

    // --- Inisialisasi Halaman Keranjang ---
    const initCartPage = () => {
        const container = document.getElementById('cart-items-container');
        if (!container) return;

        window.removeItem = (itemId) => {
            let cart = getCart();
            cart = cart.filter(item => item.id !== itemId);
            saveCart(cart);
            renderCart();
        };

        window.updateQuantity = (itemId, change) => {
            let cart = getCart();
            const itemIndex = cart.findIndex(item => item.id === itemId);
            if (itemIndex > -1) {
                cart[itemIndex].quantity += change;
                if (cart[itemIndex].quantity <= 0) {
                    cart.splice(itemIndex, 1);
                }
                saveCart(cart);
                renderCart();
            }
        };

        const renderCart = () => {
            const cart = getCart();
            const emptyMessage = document.getElementById('empty-cart');
            const summaryContainer = document.getElementById('cart-summary-container');
            
            if (cart.length === 0) {
                emptyMessage.style.display = 'block';
                summaryContainer.style.display = 'none';
                container.innerHTML = '';
            } else {
                emptyMessage.style.display = 'none';
                summaryContainer.style.display = 'block';
                container.innerHTML = cart.map(item => `
                    <div class="cart-item" data-id="${item.id}">
                        <div class="cart-item-image"><img src="${item.image}" alt="${item.name}"></div>
                        <div class="cart-item-info">
                            <div class="cart-item-title">${item.name}</div>
                            <div class="cart-item-options">Giling: ${item.options.grind}, Berat: ${item.options.weight}</div>
                            <div class="cart-item-price">${formatCurrency(item.price)}</div>
                        </div>
                        <div class="cart-item-actions">
                            <button class="remove-item-btn" onclick="removeItem('${item.id}')" aria-label="Hapus item"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="currentColor" d="M6 19c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z"></path></svg></button>
                            <div class="quantity-selector">
                                <button class="quantity-change" onclick="updateQuantity('${item.id}', -1)">-</button>
                                <input type="number" value="${item.quantity}" readonly>
                                <button class="quantity-change" onclick="updateQuantity('${item.id}', 1)">+</button>
                            </div>
                        </div>
                    </div>
                `).join('');
            }
            updateSummary();
            updateHeaderCartBadge();
        };

        const updateSummary = () => {
            const cart = getCart();
            const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
            document.getElementById('subtotal-price').textContent = formatCurrency(subtotal);
            document.getElementById('total-price').textContent = formatCurrency(subtotal);
        };

        renderCart();
    };

    // --- Inisialisasi Halaman Checkout ---
    const initCheckoutPage = () => {
        const form = document.getElementById('checkout-form');
        if (!form) return;

        const cart = getCart();
        if (cart.length === 0) {
            alert("Keranjang Anda kosong.");
            window.location.href = 'index.html';
            return;
        }

        const itemsContainer = document.getElementById('summary-items-container');
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        itemsContainer.innerHTML = cart.map(item => {
            const itemTotal = item.price * item.quantity;
            const name = `${item.quantity}x ${item.name} (${item.options.grind}, ${item.options.weight})`;
            return `<div class="item"><span class="name">${name}</span><span class="price">${formatCurrency(itemTotal)}</span></div>`;
        }).join('');

        const calculateTotal = () => {
            const selectedShipping = document.querySelector('input[name="shipping"]:checked');
            if (!selectedShipping) return;
            const shippingPrice = parseInt(selectedShipping.dataset.price);
            document.getElementById('summary-subtotal').textContent = formatCurrency(subtotal);
            document.getElementById('summary-shipping').textContent = formatCurrency(shippingPrice);
            document.getElementById('summary-total').textContent = formatCurrency(subtotal + shippingPrice);
            document.querySelectorAll('.option-box').forEach(box => box.classList.remove('selected'));
            selectedShipping.closest('.option-box').classList.add('selected');
        };

        document.querySelectorAll('input[name="shipping"]').forEach(opt => opt.addEventListener('change', calculateTotal));
        calculateTotal();

        document.getElementById('whatsapp-button').addEventListener('click', () => {
            if (!form.checkValidity()) {
                alert('Harap isi semua informasi alamat pengiriman.');
                form.reportValidity();
                return;
            }
            const name = document.getElementById('name').value;
            const phone = document.getElementById('phone').value;
            const address = document.getElementById('address').value;
            const shippingMethod = document.querySelector('input[name="shipping"]:checked').value;
            const paymentMethod = document.querySelector('input[name="payment"]:checked').value;
            const totalText = document.getElementById('summary-total').textContent;

            let message = `Halo Kopi Kita, saya ingin memesan:\n\n*DETAIL PESANAN:*\n`;
            cart.forEach(item => {
                message += `- ${item.quantity}x *${item.name}*\n  (Giling: ${item.options.grind}, Berat: ${item.options.weight})\n`;
            });
            message += `\n-----------------------------------\n\n*DATA PEMESAN:*\nNama: *${name}*\nNo. HP: *${phone}*\nAlamat: *${address}*\n`;
            message += `\n-----------------------------------\n\n*PENGIRIMAN & PEMBAYARAN:*\nMetode Pengiriman: *${shippingMethod}*\nMetode Pembayaran: *${paymentMethod}*\n\n*TOTAL: ${totalText}*\n\nMohon konfirmasi. Terima kasih!`;
            
            const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
            
            alert("Anda akan diarahkan ke WhatsApp untuk menyelesaikan pesanan.");
            window.open(whatsappUrl, '_blank');
            saveCart([]);
            window.location.href = 'sukses.html';
        });
    };

    // --- Inisialisasi Halaman Kontak ---
    const initContactPage = () => {
        const form = document.getElementById('contact-form');
        if (!form) return;
        
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            const name = document.getElementById('contact-name').value;
            const email = document.getElementById('contact-email').value;
            const messageText = document.getElementById('contact-message').value;

            let message = `Halo Kopi Kita, saya ada pertanyaan:\n\n*Dari:* ${name}\n*Email:* ${email}\n\n*Pesan:*\n${messageText}`;
            const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

            alert("Anda akan diarahkan ke WhatsApp untuk mengirim pesan.");
            window.open(whatsappUrl, '_blank');
            form.reset();
        });
    };

    // ==========================================================
    // 4. ROUTER & EKSEKUSI
    // ==========================================================

    const initPage = () => {
        const path = window.location.pathname.split('/').pop();
        if (path === 'index.html' || path === '') {
            initHomePage();
        } else if (path === 'produk-detail.html') {
            initDetailPage();
        } else if (path === 'keranjang.html') {
            initCartPage();
        } else if (path === 'wishlist.html') {
            initWishlistPage();
        } else if (path === 'checkout.html') {
            initCheckoutPage();
        } else if (path === 'kontak.html') {
            initContactPage();
        }
    };

    // Jalankan logika global dan logika spesifik halaman
    initGlobalLogic();
    initPage();
});