/**
 * Sudha Cafe - Core Navigation, Scroll Reveal & Live Featured Menu
 */

document.addEventListener('DOMContentLoaded', () => {
    initNavigation();
    initScrollHeader();
    initImageFallbacks();
    highlightActiveNav();
    initScrollReveal();
    loadLiveFeaturedMenu();
});

function initNavigation() {
    const hamburger = document.querySelector('.hamburger');
    const navLinks = document.querySelector('.nav-links');

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => {
            hamburger.classList.toggle('active');
            navLinks.classList.toggle('active');
            document.body.classList.toggle('no-scroll');
        });

        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navLinks.classList.remove('active');
                document.body.classList.remove('no-scroll');
            });
        });

        document.addEventListener('click', (e) => {
            if (!navLinks.contains(e.target) && !hamburger.contains(e.target) && navLinks.classList.contains('active')) {
                hamburger.classList.remove('active');
                navLinks.classList.remove('active');
                document.body.classList.remove('no-scroll');
            }
        });
    }
}

function initScrollHeader() {
    const header = document.querySelector('.site-header');
    if (!header) return;

    const onScroll = () => {
        header.classList.toggle('scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

function highlightActiveNav() {
    const currentPath = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-link').forEach(link => {
        const href = link.getAttribute('href');
        link.classList.toggle('active', href === currentPath || (currentPath === '' && href === 'index.html'));
    });
}

function initImageFallbacks() {
    const fallbackImage = 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80';
    document.querySelectorAll('img').forEach(img => {
        img.addEventListener('error', function () {
            if (this.src !== fallbackImage) {
                this.src = fallbackImage;
            }
        });
    });
}

function initScrollReveal() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length || !('IntersectionObserver' in window)) {
        items.forEach(el => el.classList.add('is-visible'));
        return;
    }

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12 });

    items.forEach(el => observer.observe(el));
}

/**
 * Sync Home page Featured Delights with live database prices & availability.
 */
async function loadLiveFeaturedMenu() {
    const featuredGrid = document.getElementById('featured-grid');
    if (!featuredGrid) return;

    const apiOrigin = window.location.protocol === 'file:' ? 'http://localhost:8080' : '';
    const fallbackImg = 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=600&q=80';

    try {
        const res = await fetch(`${apiOrigin}/api/menu`);
        if (!res.ok) return;
        const json = await res.json();
        const items = (json.data || []).filter(i => i.available !== false).slice(0, 6);
        if (!items.length) return;

        featuredGrid.innerHTML = items.map(item => `
            <article class="menu-card">
                <div class="menu-card-img-wrapper">
                    <img src="${escapeHtmlMain(item.imageUrl || fallbackImg)}" alt="${escapeHtmlMain(item.name)}" class="menu-card-img" loading="lazy" onerror="this.src='${fallbackImg}'">
                    <span class="menu-card-category">${escapeHtmlMain(item.category)}</span>
                    <span class="menu-card-price-badge">₹${Number(item.price).toFixed(2)}</span>
                </div>
                <div class="menu-card-body">
                    <h3 class="menu-card-title">${escapeHtmlMain(item.name)}</h3>
                    <p class="menu-card-desc">${escapeHtmlMain(item.description)}</p>
                    <div class="menu-card-footer">
                        <span class="badge-available">Available Today</span>
                        <a href="menu.html" class="btn btn-light" style="padding: 7px 16px; font-size: 0.84rem;">Order Now</a>
                    </div>
                </div>
            </article>
        `).join('');
    } catch {
        // Keep static cards as graceful fallback
    }
}

function escapeHtmlMain(text) {
    if (text === null || text === undefined) return '';
    return String(text).replace(/[&<>"']/g, m => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }[m]));
}
