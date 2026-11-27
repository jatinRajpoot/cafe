/**
 * Sudha Cafe - Interactive Menu, Shopping Cart, Checkout & Order Tracking
 */

const API_ORIGIN = window.location.protocol === 'file:' ? 'http://localhost:8080' : '';
const MENU_API_URL = `${API_ORIGIN}/api/menu`;
const ORDERS_API_URL = `${API_ORIGIN}/api/orders`;
const CART_STORAGE_KEY = 'sudha_cafe_cart_v1';
const FALLBACK_IMG = 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80';

const SAMPLE_MENU_ITEMS = [
    { id: 1, name: "Signature Espresso", description: "Rich and intense double shot extracted from premium single-origin Arabica beans.", price: 149.00, category: "Coffee", imageUrl: "https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?auto=format&fit=crop&w=600&q=80", available: true },
    { id: 2, name: "Velvet Cappuccino", description: "Classic espresso topped with silky, velvety steamed milk and a dusting of Dutch cocoa.", price: 189.00, category: "Coffee", imageUrl: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=600&q=80", available: true },
    { id: 3, name: "Caramel Macchiato", description: "Freshly steamed milk with vanilla-flavored syrup marked with espresso and drizzled with caramel.", price: 219.00, category: "Coffee", imageUrl: "https://images.unsplash.com/photo-1485808191679-5f86510681a2?auto=format&fit=crop&w=600&q=80", available: true },
    { id: 4, name: "Artisan Cafe Latte", description: "Smooth and comforting balance of full-bodied espresso and gentle textured milk.", price: 199.00, category: "Coffee", imageUrl: "https://images.unsplash.com/photo-1570968915860-54d5c301fa9f?auto=format&fit=crop&w=600&q=80", available: true },
    { id: 5, name: "Masala Chai Royale", description: "Traditional slow-brewed Assam CTC black tea infused with cardamom, ginger, cinnamon, and whole milk.", price: 99.00, category: "Tea", imageUrl: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=600&q=80", available: true },
    { id: 6, name: "Himalayan Green Tea", description: "Handpicked organic green tea leaves scented with delicate jasmine and lemongrass.", price: 129.00, category: "Tea", imageUrl: "https://images.unsplash.com/photo-1627435601361-ec25f5b1d0e5?auto=format&fit=crop&w=600&q=80", available: true }
];

let allMenuItems = [];
let currentCategory = 'all';
let currentSearchTerm = '';
let cart = loadCart();
let lastConfirmedOrderNumber = '';

document.addEventListener('DOMContentLoaded', () => {
    initMenu();
    initCheckoutAndTracker();
    updateCartUI();
});

async function initMenu() {
    const gridContainer = document.getElementById('menu-grid');
    const searchInput = document.getElementById('menu-search');
    const filterButtons = document.querySelectorAll('.filter-btn');

    if (gridContainer) {
        gridContainer.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 60px 0;">
                <div class="spinner" style="width: 38px; height: 38px; border-width: 3px; border-color: var(--color-border); border-top-color: var(--color-caramel); margin-bottom: 16px;"></div>
                <p style="color: var(--color-text-muted); font-weight: 500;">Loading fresh cafe menu...</p>
            </div>
        `;
    }

    try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);
        const response = await fetch(MENU_API_URL, { signal: controller.signal });
        clearTimeout(timeoutId);

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const json = await response.json();
        if (json.data && Array.isArray(json.data)) {
            allMenuItems = json.data;
        } else {
            throw new Error('Invalid API payload');
        }
    } catch (error) {
        console.warn('Using fallback menu dataset:', error.message);
        allMenuItems = SAMPLE_MENU_ITEMS;
    }

    syncCartPricesWithMenu();
    renderMenu();
    updateCartUI();
    setupFilters(filterButtons);
    setupSearch(searchInput);
}

function setupFilters(buttons) {
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentCategory = btn.getAttribute('data-category').toLowerCase();
            renderMenu();
        });
    });
}

function setupSearch(input) {
    if (!input) return;
    let debounceTimer;
    input.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
            currentSearchTerm = e.target.value.trim().toLowerCase();
            renderMenu();
        }, 180);
    });
}

function renderMenu() {
    const gridContainer = document.getElementById('menu-grid');
    if (!gridContainer) return;

    const filtered = allMenuItems.filter(item => {
        const matchesCategory = (currentCategory === 'all') ||
            (item.category && item.category.toLowerCase() === currentCategory);
        const matchesSearch = !currentSearchTerm ||
            item.name.toLowerCase().includes(currentSearchTerm) ||
            item.description.toLowerCase().includes(currentSearchTerm) ||
            item.category.toLowerCase().includes(currentSearchTerm);
        return matchesCategory && matchesSearch;
    });

    if (filtered.length === 0) {
        gridContainer.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fa-solid fa-mug-hot"></i></div>
                <h3 class="empty-state-title">No Menu Items Found</h3>
                <p class="empty-state-desc">We couldn't find any items matching "<strong>${escapeHtml(currentSearchTerm)}</strong>" in this category.</p>
                <button class="btn btn-primary" onclick="resetMenuFilters()">Clear Search &amp; Filters</button>
            </div>
        `;
        return;
    }

    gridContainer.innerHTML = filtered.map(item => {
        const cartEntry = cart.find(c => c.id === item.id);
        const qty = cartEntry ? cartEntry.quantity : 0;

        let actionHtml;
        if (!item.available) {
            actionHtml = `<button class="btn btn-light btn-sold-out" disabled>Sold Out</button>`;
        } else if (qty > 0) {
            actionHtml = `
                <div class="qty-stepper">
                    <button type="button" onclick="changeCartQty(${item.id}, -1)" aria-label="Decrease quantity">−</button>
                    <span>${qty}</span>
                    <button type="button" onclick="changeCartQty(${item.id}, 1)" aria-label="Increase quantity">+</button>
                </div>
            `;
        } else {
            actionHtml = `
                <button type="button" class="btn btn-primary btn-add-cart" onclick="addToCart(${item.id})">
                    <i class="fa-solid fa-plus"></i> Add to Cart
                </button>
            `;
        }

        return `
            <article class="menu-card ${item.available ? '' : 'is-sold-out-card'}" data-category="${escapeHtml(item.category)}">
                <div class="menu-card-img-wrapper">
                    <img
                        src="${escapeHtml(item.imageUrl || FALLBACK_IMG)}"
                        alt="${escapeHtml(item.name)}"
                        class="menu-card-img"
                        loading="lazy"
                        onerror="this.src='${FALLBACK_IMG}'"
                    >
                    <span class="menu-card-category">${escapeHtml(item.category)}</span>
                    <span class="menu-card-price-badge">₹${Number(item.price).toFixed(2)}</span>
                </div>
                <div class="menu-card-body">
                    <h3 class="menu-card-title">${escapeHtml(item.name)}</h3>
                    <p class="menu-card-desc">${escapeHtml(item.description)}</p>
                    <div class="menu-card-footer">
                        <span class="${item.available ? 'badge-available' : 'badge-soldout'}">
                            ${item.available ? 'Available Today' : 'Sold Out'}
                        </span>
                        ${actionHtml}
                    </div>
                </div>
            </article>
        `;
    }).join('');
}

function resetMenuFilters() {
    const searchInput = document.getElementById('menu-search');
    if (searchInput) searchInput.value = '';
    currentSearchTerm = '';
    currentCategory = 'all';

    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-category').toLowerCase() === 'all');
    });

    renderMenu();
}

// ==================== CART LOGIC ====================

function loadCart() {
    try {
        return JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
    } catch {
        return [];
    }
}

function saveCart() {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function syncCartPricesWithMenu() {
    if (!allMenuItems.length) return;
    cart = cart.filter(entry => {
        const fresh = allMenuItems.find(m => m.id === entry.id);
        if (!fresh || !fresh.available) return false;
        entry.name = fresh.name;
        entry.price = Number(fresh.price);
        entry.imageUrl = fresh.imageUrl;
        return true;
    });
    saveCart();
}

function addToCart(itemId) {
    const item = allMenuItems.find(m => m.id === itemId);
    if (!item || !item.available) return;

    const existing = cart.find(c => c.id === itemId);
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({
            id: item.id,
            name: item.name,
            price: Number(item.price),
            imageUrl: item.imageUrl || FALLBACK_IMG,
            quantity: 1
        });
    }
    saveCart();
    renderMenu();
    updateCartUI();
    showSiteToast(`Added "${item.name}" to cart`);
}

let siteToastTimer;
function showSiteToast(message) {
    const toast = document.getElementById('site-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(siteToastTimer);
    siteToastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function changeCartQty(itemId, delta) {
    const index = cart.findIndex(c => c.id === itemId);
    if (index === -1) return;

    cart[index].quantity += delta;
    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }
    saveCart();
    renderMenu();
    updateCartUI();
}

function removeFromCart(itemId) {
    cart = cart.filter(c => c.id !== itemId);
    saveCart();
    renderMenu();
    updateCartUI();
}

function updateCartUI() {
    const totalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
    const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    document.querySelectorAll('.cart-count-text').forEach(el => {
        el.textContent = totalCount;
    });

    const floatTotal = document.getElementById('floating-cart-total');
    if (floatTotal) {
        floatTotal.textContent = `₹${totalAmount.toFixed(0)}`;
    }

    const listEl = document.getElementById('cart-items-list');
    const checkoutSec = document.getElementById('cart-checkout-section');
    if (!listEl || !checkoutSec) return;

    if (cart.length === 0) {
        listEl.innerHTML = `
            <div class="cart-empty">
                <i class="fa-solid fa-mug-hot"></i>
                <h4>Your cart is empty</h4>
                <p>Add some freshly brewed coffee or snacks from the menu to place an order.</p>
            </div>
        `;
        checkoutSec.style.display = 'none';
        return;
    }

    checkoutSec.style.display = 'block';
    document.getElementById('cart-subtotal').textContent = `₹${totalAmount.toFixed(2)}`;
    document.getElementById('cart-total').textContent = `₹${totalAmount.toFixed(2)}`;

    listEl.innerHTML = cart.map(item => `
        <div class="cart-item-row">
            <img src="${escapeHtml(item.imageUrl || FALLBACK_IMG)}" alt="${escapeHtml(item.name)}" class="cart-item-img" onerror="this.src='${FALLBACK_IMG}'">
            <div class="cart-item-info">
                <div class="cart-item-name">${escapeHtml(item.name)}</div>
                <div class="cart-item-price">₹${item.price.toFixed(2)} each</div>
            </div>
            <div class="cart-item-controls">
                <div class="qty-stepper compact">
                    <button type="button" onclick="changeCartQty(${item.id}, -1)">−</button>
                    <span>${item.quantity}</span>
                    <button type="button" onclick="changeCartQty(${item.id}, 1)">+</button>
                </div>
                <button type="button" class="cart-remove-btn" onclick="removeFromCart(${item.id})" title="Remove">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function openCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    drawer.classList.add('open');
    drawer.setAttribute('aria-hidden', 'false');
    document.body.classList.add('no-scroll');
}

function closeCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    if (!drawer) return;
    drawer.classList.remove('open');
    drawer.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('no-scroll');
}

function resetCartView() {
    document.getElementById('order-success-view').style.display = 'none';
    document.getElementById('cart-items-view').style.display = 'block';
    closeCartDrawer();
}

// ==================== CHECKOUT & ORDER TRACKING ====================

function initCheckoutAndTracker() {
    const orderTypeSelect = document.getElementById('order-type');
    const tableGroup = document.getElementById('table-number-group');
    if (orderTypeSelect && tableGroup) {
        orderTypeSelect.addEventListener('change', () => {
            tableGroup.style.display = orderTypeSelect.value === 'DINE_IN' ? 'flex' : 'none';
        });
    }

    const checkoutForm = document.getElementById('checkout-form');
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', handlePlaceOrder);
    }

    const trackForm = document.getElementById('track-order-form');
    if (trackForm) {
        trackForm.addEventListener('submit', handleTrackOrder);
    }
}

async function handlePlaceOrder(e) {
    e.preventDefault();
    const errorEl = document.getElementById('checkout-error');
    const submitBtn = document.getElementById('place-order-btn');
    errorEl.style.display = 'none';

    if (cart.length === 0) {
        errorEl.textContent = 'Your cart is empty.';
        errorEl.style.display = 'block';
        return;
    }

    const payload = {
        customerName: document.getElementById('order-customer-name').value.trim(),
        customerPhone: document.getElementById('order-customer-phone').value.trim(),
        orderType: document.getElementById('order-type').value,
        tableNumber: document.getElementById('order-table-number').value.trim(),
        notes: document.getElementById('order-notes').value.trim(),
        items: cart.map(item => ({
            menuItemId: item.id,
            quantity: item.quantity
        }))
    };

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner"></span> Placing Order...';

    try {
        const response = await fetch(ORDERS_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
            throw new Error(result?.message || 'Could not place order. Please check your details.');
        }

        const order = result.data;
        lastConfirmedOrderNumber = order.orderNumber;
        cart = [];
        saveCart();
        renderMenu();
        updateCartUI();

        document.getElementById('checkout-form').reset();
        document.getElementById('confirmed-order-number').textContent = order.orderNumber;
        document.getElementById('confirmed-order-summary').textContent =
            `Total: ₹${Number(order.totalAmount).toFixed(2)} • Status: ${order.status}`;

        document.getElementById('cart-items-view').style.display = 'none';
        document.getElementById('order-success-view').style.display = 'block';
    } catch (err) {
        errorEl.textContent = err.message || 'Unable to connect to Sudha Cafe server.';
        errorEl.style.display = 'block';
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-check-circle"></i> Place Order Now';
    }
}

function openTrackModal(prefillOrderNumber = '') {
    const modal = document.getElementById('track-modal');
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (prefillOrderNumber) {
        const input = document.getElementById('track-order-input');
        input.value = prefillOrderNumber;
        fetchTrackedOrder(prefillOrderNumber);
    }
}

function closeTrackModal() {
    const modal = document.getElementById('track-modal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
}

function trackConfirmedOrder() {
    closeCartDrawer();
    openTrackModal(lastConfirmedOrderNumber);
}

async function handleTrackOrder(e) {
    e.preventDefault();
    const code = document.getElementById('track-order-input').value.trim();
    if (code) {
        await fetchTrackedOrder(code);
    }
}

async function fetchTrackedOrder(orderNumber) {
    const resultEl = document.getElementById('track-order-result');
    resultEl.innerHTML = `<p style="text-align:center; color: var(--color-text-muted);">Checking order status...</p>`;

    try {
        const res = await fetch(`${ORDERS_API_URL}/track/${encodeURIComponent(orderNumber)}`);
        const json = await res.json().catch(() => null);
        if (!res.ok || !json?.success) {
            throw new Error(json?.message || 'Order not found.');
        }

        const o = json.data;
        const itemsHtml = (o.items || []).map(i => `
            <div style="display:flex; justify-content:space-between; font-size:0.9rem; padding:4px 0;">
                <span>${i.quantity}x ${escapeHtml(i.itemName)}</span>
                <span>₹${Number(i.subtotal).toFixed(2)}</span>
            </div>
        `).join('');

        resultEl.innerHTML = `
            <div class="tracked-order-box">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
                    <strong>${escapeHtml(o.orderNumber)}</strong>
                    <span class="track-status-pill status-${escapeHtml(o.status)}">${escapeHtml(o.status)}</span>
                </div>
                <p style="font-size:0.86rem; color: var(--color-text-muted); margin-bottom:10px;">
                    Customer: <strong>${escapeHtml(o.customerName)}</strong> (${o.orderType === 'TAKEAWAY' ? 'Takeaway' : 'Dine-in'}${o.tableNumber ? ' • Table ' + escapeHtml(o.tableNumber) : ''})
                </p>
                <div style="border-top:1px solid var(--color-border-light); border-bottom:1px solid var(--color-border-light); padding:8px 0; margin-bottom:10px;">
                    ${itemsHtml}
                </div>
                <div style="display:flex; justify-content:space-between; font-weight:700; color:var(--color-espresso);">
                    <span>Total</span>
                    <span>₹${Number(o.totalAmount).toFixed(2)}</span>
                </div>
            </div>
        `;
    } catch (err) {
        resultEl.innerHTML = `<div class="checkout-error">${escapeHtml(err.message)}</div>`;
    }
}

function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text).replace(/[&<>"']/g, m => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }[m]));
}
