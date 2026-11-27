/**
 * Sudha Cafe - Admin Panel Controller Script
 * Handles Auth, Dashboard Stats, Order Management, Menu & Rate Editing, and Contact Messages.
 */

const API_ORIGIN = window.location.protocol === 'file:' ? 'http://localhost:8080' : '';
const TOKEN_KEY = 'sudha_cafe_admin_token';
const FALLBACK_IMG = 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80';

let adminToken = localStorage.getItem(TOKEN_KEY) || '';
let allOrders = [];
let allMenuItems = [];
let allMessages = [];
let activeOrderFilter = 'ALL';
let activeTab = 'overview';

document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    checkSession();
});

function bindEvents() {
    // Login form
    const loginForm = document.getElementById('admin-login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Logout
    const logoutBtn = document.getElementById('admin-logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }

    // Sidebar navigation
    document.querySelectorAll('.sidebar-link').forEach(btn => {
        btn.addEventListener('click', () => {
            switchTab(btn.dataset.tab);
            closeSidebar();
        });
    });

    // Mobile sidebar open/close
    document.getElementById('open-sidebar-btn')?.addEventListener('click', openSidebar);
    document.getElementById('close-sidebar-btn')?.addEventListener('click', closeSidebar);
    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeSidebar);

    // Refresh all
    document.getElementById('refresh-all-btn')?.addEventListener('click', async () => {
        await loadAllData();
        showToast('Dashboard refreshed', 'success');
    });

    // Order status filters
    document.querySelectorAll('#order-status-filters .filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('#order-status-filters .filter-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            activeOrderFilter = pill.dataset.status;
            renderOrders();
        });
    });

    // Menu search & category filter
    document.getElementById('admin-menu-search')?.addEventListener('input', renderMenuTable);
    document.getElementById('admin-category-filter')?.addEventListener('change', renderMenuTable);

    // Add menu item button & modal form
    document.getElementById('open-add-menu-btn')?.addEventListener('click', () => openMenuModal());
    document.getElementById('menu-item-form')?.addEventListener('submit', handleSaveMenuItem);
}

// ==================== AUTH ====================

async function checkSession() {
    if (!adminToken) {
        showLoginScreen();
        return;
    }
    try {
        const res = await apiFetch('/api/admin/me');
        document.getElementById('admin-user-name').textContent = res.data?.username || 'admin';
        showAdminApp();
        await loadAllData();
    } catch {
        localStorage.removeItem(TOKEN_KEY);
        adminToken = '';
        showLoginScreen();
    }
}

async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('admin-username').value.trim();
    const password = document.getElementById('admin-password').value;
    const errorBox = document.getElementById('login-error');
    const submitBtn = document.getElementById('login-submit-btn');

    errorBox.style.display = 'none';
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Signing in...';

    try {
        const response = await fetch(`${API_ORIGIN}/api/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const json = await response.json().catch(() => null);
        if (!response.ok || !json?.success) {
            throw new Error(json?.message || 'Login failed. Check your username and password.');
        }

        adminToken = json.data.token;
        localStorage.setItem(TOKEN_KEY, adminToken);
        document.getElementById('admin-user-name').textContent = json.data.username || 'admin';
        showAdminApp();
        await loadAllData();
        showToast('Welcome back to Sudha Cafe Admin!', 'success');
    } catch (err) {
        errorBox.textContent = err.message || 'Cannot connect to server. Make sure the server is running.';
        errorBox.style.display = 'block';
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fa-solid fa-lock-open"></i> Sign In to Dashboard';
    }
}

async function handleLogout() {
    try {
        await apiFetch('/api/admin/logout', { method: 'POST' });
    } catch {
        // ignore
    }
    localStorage.removeItem(TOKEN_KEY);
    adminToken = '';
    showLoginScreen();
    showToast('Signed out');
}

function showLoginScreen() {
    document.getElementById('login-screen').style.display = 'flex';
    document.getElementById('admin-app').style.display = 'none';
}

function showAdminApp() {
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('admin-app').style.display = 'flex';
}

// ==================== API HELPER ====================

async function apiFetch(path, options = {}) {
    const headers = {
        'Accept': 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(adminToken ? { 'X-Admin-Token': adminToken } : {}),
        ...(options.headers || {})
    };

    const response = await fetch(`${API_ORIGIN}${path}`, {
        ...options,
        headers
    });

    const json = await response.json().catch(() => null);

    if (response.status === 401) {
        localStorage.removeItem(TOKEN_KEY);
        adminToken = '';
        showLoginScreen();
        throw new Error('Session expired. Please sign in again.');
    }

    if (!response.ok || (json && json.success === false)) {
        throw new Error(json?.message || `Request failed (${response.status})`);
    }
    return json;
}

// ==================== DATA LOADING ====================

async function loadAllData() {
    try {
        const [statsRes, ordersRes, menuRes, msgRes] = await Promise.all([
            apiFetch('/api/admin/stats'),
            apiFetch('/api/admin/orders'),
            apiFetch('/api/admin/menu'),
            apiFetch('/api/admin/messages')
        ]);

        renderStats(statsRes.data);
        allOrders = ordersRes.data || [];
        allMenuItems = menuRes.data || [];
        allMessages = msgRes.data || [];

        renderOverviewRecentOrders();
        renderOrders();
        renderMenuTable();
        renderMessages();
    } catch (err) {
        showToast(err.message || 'Failed to load dashboard data', 'error');
    }
}

function renderStats(stats) {
    if (!stats) return;
    document.getElementById('kpi-revenue').textContent = `₹${Number(stats.totalRevenue || 0).toFixed(2)}`;
    const activeCount = Number(stats.pendingOrders || 0) + Number(stats.preparingOrders || 0) + Number(stats.readyOrders || 0);
    document.getElementById('kpi-active-orders').textContent = activeCount;
    document.getElementById('kpi-total-orders').textContent = `${stats.totalOrders || 0} total orders`;
    document.getElementById('kpi-menu-count').textContent = stats.totalMenuItems || 0;
    document.getElementById('kpi-available-count').textContent = `${stats.availableMenuItems || 0} available`;
    document.getElementById('kpi-messages-count').textContent = stats.totalMessages || 0;

    const pendingBadge = document.getElementById('nav-pending-badge');
    if (activeCount > 0) {
        pendingBadge.textContent = activeCount;
        pendingBadge.style.display = 'inline-block';
    } else {
        pendingBadge.style.display = 'none';
    }

    const msgBadge = document.getElementById('nav-messages-badge');
    if ((stats.totalMessages || 0) > 0) {
        msgBadge.textContent = stats.totalMessages;
        msgBadge.style.display = 'inline-block';
    } else {
        msgBadge.style.display = 'none';
    }
}

// ==================== ORDERS ====================

function renderOverviewRecentOrders() {
    const container = document.getElementById('overview-recent-orders');
    const recent = allOrders.slice(0, 4);
    if (!recent.length) {
        container.innerHTML = `<div class="admin-empty"><i class="fa-solid fa-receipt"></i><p>No orders placed yet. Orders from the Menu page will appear here.</p></div>`;
        return;
    }
    container.innerHTML = recent.map(renderOrderCardHtml).join('');
}

function renderOrders() {
    const container = document.getElementById('orders-container');
    const filtered = activeOrderFilter === 'ALL'
        ? allOrders
        : allOrders.filter(o => (o.status || '').toUpperCase() === activeOrderFilter);

    if (!filtered.length) {
        container.innerHTML = `<div class="admin-empty"><i class="fa-solid fa-mug-hot"></i><p>No ${activeOrderFilter === 'ALL' ? '' : activeOrderFilter.toLowerCase() + ' '}orders found.</p></div>`;
        return;
    }
    container.innerHTML = filtered.map(renderOrderCardHtml).join('');
}

function renderOrderCardHtml(order) {
    const status = (order.status || 'PENDING').toUpperCase();
    const orderTypeLabel = order.orderType === 'TAKEAWAY' ? 'Takeaway' : `Dine-in${order.tableNumber ? ' • Table ' + escapeHtml(order.tableNumber) : ''}`;
    const timeStr = formatDateTime(order.createdAt);

    const itemsHtml = (order.items || []).map(item => `
        <div class="order-item-row">
            <span><strong>${item.quantity}x</strong> ${escapeHtml(item.itemName)}</span>
            <span>₹${Number(item.subtotal).toFixed(2)}</span>
        </div>
    `).join('');

    const actions = [];
    if (status === 'PENDING') {
        actions.push(`<button class="action-chip info" onclick="updateOrderStatus(${order.id}, 'PREPARING')"><i class="fa-solid fa-fire-burner"></i> Start Preparing</button>`);
    }
    if (status === 'PENDING' || status === 'PREPARING') {
        actions.push(`<button class="action-chip primary" onclick="updateOrderStatus(${order.id}, 'READY')"><i class="fa-solid fa-bell-concierge"></i> Mark Ready</button>`);
    }
    if (status !== 'COMPLETED' && status !== 'CANCELLED') {
        actions.push(`<button class="action-chip success" onclick="updateOrderStatus(${order.id}, 'COMPLETED')"><i class="fa-solid fa-check"></i> Complete</button>`);
        actions.push(`<button class="action-chip danger" onclick="updateOrderStatus(${order.id}, 'CANCELLED')"><i class="fa-solid fa-ban"></i> Cancel</button>`);
    }
    actions.push(`<button class="action-chip danger" onclick="deleteOrder(${order.id}, '${escapeHtml(order.orderNumber)}')" title="Delete order"><i class="fa-solid fa-trash"></i></button>`);

    return `
        <div class="order-card">
            <div class="order-card-top">
                <div>
                    <div class="order-id-line">
                        <span class="order-number-tag">${escapeHtml(order.orderNumber)}</span>
                        <span class="order-type-tag">${orderTypeLabel}</span>
                    </div>
                    <div class="order-meta">
                        <i class="fa-solid fa-user"></i> ${escapeHtml(order.customerName)} &nbsp;•&nbsp;
                        <i class="fa-solid fa-phone"></i> ${escapeHtml(order.customerPhone)} &nbsp;•&nbsp;
                        <i class="fa-regular fa-clock"></i> ${timeStr}
                    </div>
                </div>
                <span class="status-badge status-${status}">${status}</span>
            </div>

            <div class="order-items-box">
                ${itemsHtml}
            </div>

            ${order.notes ? `<div class="order-notes"><i class="fa-regular fa-note-sticky"></i> Note: ${escapeHtml(order.notes)}</div>` : ''}

            <div class="order-card-bottom">
                <div class="order-total-amount">Total: ₹${Number(order.totalAmount || 0).toFixed(2)}</div>
                <div class="order-actions">${actions.join('')}</div>
            </div>
        </div>
    `;
}

async function updateOrderStatus(orderId, newStatus) {
    try {
        await apiFetch(`/api/admin/orders/${orderId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: newStatus })
        });
        showToast(`Order marked as ${newStatus}`, 'success');
        await loadAllData();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function deleteOrder(orderId, orderNumber) {
    if (!confirm(`Delete order ${orderNumber} permanently?`)) return;
    try {
        await apiFetch(`/api/admin/orders/${orderId}`, { method: 'DELETE' });
        showToast(`Order ${orderNumber} deleted`, 'success');
        await loadAllData();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==================== MENU & RATES ====================

function renderMenuTable() {
    const tbody = document.getElementById('admin-menu-tbody');
    const query = (document.getElementById('admin-menu-search')?.value || '').trim().toLowerCase();
    const catFilter = document.getElementById('admin-category-filter')?.value || 'ALL';

    const filtered = allMenuItems.filter(item => {
        const matchCat = catFilter === 'ALL' || (item.category || '').toLowerCase() === catFilter.toLowerCase();
        const matchQuery = !query
            || (item.name || '').toLowerCase().includes(query)
            || (item.description || '').toLowerCase().includes(query)
            || (item.category || '').toLowerCase().includes(query);
        return matchCat && matchQuery;
    });

    if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="5" style="text-align:center; padding: 36px; color: var(--color-text-muted);">No matching menu items found.</td></tr>`;
        return;
    }

    tbody.innerHTML = filtered.map(item => `
        <tr>
            <td>
                <div class="menu-item-cell">
                    <img src="${escapeHtml(item.imageUrl || FALLBACK_IMG)}" alt="${escapeHtml(item.name)}" class="menu-thumb" onerror="this.src='${FALLBACK_IMG}'">
                    <div>
                        <div class="menu-cell-name">${escapeHtml(item.name)}</div>
                        <div class="menu-cell-desc">${escapeHtml(item.description)}</div>
                    </div>
                </div>
            </td>
            <td><span class="order-type-tag">${escapeHtml(item.category)}</span></td>
            <td>
                <div class="inline-price-editor">
                    <input type="number" min="1" step="0.5" class="inline-price-input" id="price-input-${item.id}" value="${Number(item.price).toFixed(2)}" aria-label="Price for ${escapeHtml(item.name)}">
                    <button class="action-chip primary" onclick="quickSavePrice(${item.id})" title="Save new rate">
                        <i class="fa-solid fa-check"></i> Save
                    </button>
                </div>
            </td>
            <td>
                <button class="availability-toggle ${item.available ? 'is-available' : 'is-soldout'}" onclick="toggleItemAvailability(${item.id}, ${!item.available})">
                    ${item.available ? '● Available' : '○ Sold Out'}
                </button>
            </td>
            <td style="text-align: right;">
                <div class="row-actions">
                    <button class="action-chip" onclick="openMenuModal(${item.id})">
                        <i class="fa-solid fa-pen"></i> Edit
                    </button>
                    <button class="action-chip danger" onclick="deleteMenuItem(${item.id}, '${escapeHtml(item.name)}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

async function quickSavePrice(itemId) {
    const input = document.getElementById(`price-input-${itemId}`);
    const newPrice = parseFloat(input?.value);
    if (isNaN(newPrice) || newPrice < 1) {
        showToast('Please enter a valid price (at least ₹1)', 'error');
        return;
    }
    try {
        await apiFetch(`/api/admin/menu/${itemId}/price`, {
            method: 'PATCH',
            body: JSON.stringify({ price: newPrice })
        });
        showToast(`Rate updated to ₹${newPrice.toFixed(2)}`, 'success');
        await loadAllData();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

async function toggleItemAvailability(itemId, newAvailable) {
    try {
        await apiFetch(`/api/admin/menu/${itemId}/availability`, {
            method: 'PATCH',
            body: JSON.stringify({ available: newAvailable })
        });
        showToast(newAvailable ? 'Marked as Available' : 'Marked as Sold Out', 'success');
        await loadAllData();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

function openMenuModal(itemId = null) {
    const modal = document.getElementById('menu-modal');
    const titleEl = document.getElementById('menu-modal-title');
    const form = document.getElementById('menu-item-form');
    form.reset();

    if (itemId) {
        const item = allMenuItems.find(i => i.id === itemId);
        if (!item) return;
        titleEl.textContent = 'Edit Menu Item';
        document.getElementById('item-id').value = item.id;
        document.getElementById('item-name').value = item.name || '';
        document.getElementById('item-category').value = item.category || 'Coffee';
        document.getElementById('item-price').value = Number(item.price).toFixed(2);
        document.getElementById('item-available').value = String(Boolean(item.available));
        document.getElementById('item-image').value = item.imageUrl || '';
        document.getElementById('item-description').value = item.description || '';
    } else {
        titleEl.textContent = 'Add New Menu Item';
        document.getElementById('item-id').value = '';
        document.getElementById('item-available').value = 'true';
    }

    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
}

function closeMenuModal() {
    const modal = document.getElementById('menu-modal');
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
}

async function handleSaveMenuItem(e) {
    e.preventDefault();
    const id = document.getElementById('item-id').value;
    const payload = {
        name: document.getElementById('item-name').value.trim(),
        category: document.getElementById('item-category').value,
        price: parseFloat(document.getElementById('item-price').value),
        available: document.getElementById('item-available').value === 'true',
        imageUrl: document.getElementById('item-image').value.trim(),
        description: document.getElementById('item-description').value.trim()
    };

    const btn = document.getElementById('save-menu-btn');
    btn.disabled = true;

    try {
        if (id) {
            await apiFetch(`/api/admin/menu/${id}`, {
                method: 'PUT',
                body: JSON.stringify(payload)
            });
            showToast('Menu item updated!', 'success');
        } else {
            await apiFetch('/api/admin/menu', {
                method: 'POST',
                body: JSON.stringify(payload)
            });
            showToast('New menu item added!', 'success');
        }
        closeMenuModal();
        await loadAllData();
    } catch (err) {
        showToast(err.message, 'error');
    } finally {
        btn.disabled = false;
    }
}

async function deleteMenuItem(itemId, itemName) {
    if (!confirm(`Delete "${itemName}" from the menu?`)) return;
    try {
        await apiFetch(`/api/admin/menu/${itemId}`, { method: 'DELETE' });
        showToast(`Deleted "${itemName}"`, 'success');
        await loadAllData();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==================== MESSAGES ====================

function renderMessages() {
    const container = document.getElementById('messages-container');
    if (!allMessages.length) {
        container.innerHTML = `<div class="admin-empty" style="grid-column: 1 / -1;"><i class="fa-regular fa-envelope-open"></i><p>No customer contact messages yet.</p></div>`;
        return;
    }

    container.innerHTML = allMessages.map(msg => `
        <div class="message-card">
            <div class="message-card-header">
                <div>
                    <div class="message-subject">${escapeHtml(msg.subject)}</div>
                    <div class="message-sender">
                        <strong>${escapeHtml(msg.customerName)}</strong> (${escapeHtml(msg.email)}) • ${formatDateTime(msg.createdAt)}
                    </div>
                </div>
                <button class="action-chip danger" onclick="deleteMessage(${msg.id})" title="Delete message">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </div>
            <div class="message-body">${escapeHtml(msg.message)}</div>
        </div>
    `).join('');
}

async function deleteMessage(id) {
    if (!confirm('Delete this contact message?')) return;
    try {
        await apiFetch(`/api/admin/messages/${id}`, { method: 'DELETE' });
        showToast('Message deleted', 'success');
        await loadAllData();
    } catch (err) {
        showToast(err.message, 'error');
    }
}

// ==================== UI HELPERS ====================

function switchTab(tabName) {
    activeTab = tabName;
    document.querySelectorAll('.sidebar-link').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.admin-tab').forEach(section => {
        section.classList.toggle('active', section.id === `tab-${tabName}`);
    });

    const titles = {
        overview: ['Dashboard Overview', 'Live cafe performance & quick actions'],
        orders: ['Manage Orders', 'Accept, prepare, complete or cancel customer orders'],
        menu: ['Menu & Rates', 'Add items, update prices (₹) inline, or toggle availability'],
        messages: ['Contact Messages', 'Customer enquiries submitted from the website']
    };
    const [title, subtitle] = titles[tabName] || titles.overview;
    document.getElementById('page-title').textContent = title;
    document.getElementById('page-subtitle').textContent = subtitle;
}

function openSidebar() {
    document.getElementById('admin-sidebar')?.classList.add('open');
    document.getElementById('sidebar-backdrop')?.classList.add('show');
}

function closeSidebar() {
    document.getElementById('admin-sidebar')?.classList.remove('open');
    document.getElementById('sidebar-backdrop')?.classList.remove('show');
}

let toastTimer;
function showToast(message, type = '') {
    const toast = document.getElementById('admin-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.className = `admin-toast show ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('show');
    }, 3200);
}

function formatDateTime(isoString) {
    if (!isoString) return '';
    try {
        const d = new Date(isoString);
        return d.toLocaleString('en-IN', {
            day: '2-digit',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch {
        return isoString;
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
