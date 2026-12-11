/* Kopi Keseduh - navigasi, katalog, keranjang, ulasan, dan GA4 */
'use strict';

const WA_NUMBER = '6289669085603';
const REVIEW_KEY = 'keseduh-reviews';

const products = [
  {id:1,name:'Salut Ethiopia',kind:'beans',kindLabel:'BIJI KOPI UTUH',origin:'Ethiopia · Arabika',price:95000,tag:'SIGNATURE',desc:'Biji kopi pilihan dengan aroma floral dan karakter rasa cerah. Cocok untuk kamu yang suka mengeksplorasi seduhan.',weight:'200 gram',stock:12,image:'assets/salut-coffee.jpg'},
  {id:2,name:'Memorable Colombia',kind:'ground',kindLabel:'KOPI BUBUK',origin:'Colombia · Decaf',price:75000,tag:'DECAF',desc:'Kopi bubuk dengan karakter lembut dan seimbang. Pilihan praktis untuk dinikmati kapan saja.',weight:'200 gram',stock:8,image:'assets/memorable-coffee.jpg'},
  {id:3,name:'Gayo Wine Process',kind:'beans',kindLabel:'BIJI KOPI UTUH',origin:'Aceh · Arabika',price:90000,tag:'SINGLE ORIGIN',desc:'Biji arabika dari dataran tinggi Gayo dengan aroma khas dan lapisan rasa buah yang menarik.',weight:'200 gram',stock:10,image:'assets/gayo-wine.jpg'},
  {id:4,name:'Temanggung Robusta',kind:'ground',kindLabel:'KOPI BUBUK',origin:'Temanggung · Robusta',price:65000,tag:'BOLD & RICH',desc:'Kopi bubuk dengan body tebal dan rasa kuat. Pas untuk seduhan harian dan kopi susu.',weight:'200 gram',stock:15,image:'assets/temanggung-robusta.jpg'},
  {id:5,name:'Arabika Flores',kind:'beans',kindLabel:'BIJI KOPI UTUH',origin:'Flores · Arabika',price:85000,tag:'AROMATIC',desc:'Biji kopi pilihan dengan aroma manis dan karakter yang nyaman dinikmati sebagai kopi hitam.',weight:'200 gram',stock:7,image:'assets/arabika-flores.jpg'},
  {id:6,name:'House Blend Keseduh',kind:'ground',kindLabel:'KOPI BUBUK',origin:'Blend pilihan',price:80000,tag:'DAILY BREW',desc:'Racikan kopi dengan rasa seimbang, cocok untuk teman memulai hari. Sudah digiling agar praktis diseduh.',weight:'200 gram',stock:9,image:'assets/house-blend.jpg'}
];

const pageTitles = {
  home: 'Kopi Keseduh - Beranda',
  shop: 'Kopi Keseduh - Produk',
  about: 'Kopi Keseduh - Tentang Kami',
  contact: 'Kopi Keseduh - Kontak',
  'trust-info': 'Kopi Keseduh - Informasi Toko'
};

const rupiah = n => new Intl.NumberFormat('id-ID', {
  style: 'currency', currency: 'IDR', maximumFractionDigits: 0
}).format(n);

// GA4: kirim event melalui Google Tag Manager (dataLayer).
function pushGA4Event(eventName, parameters = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ ecommerce: null });
  const { currency, value, items, ...customParameters } = parameters;
  const eventData = { event: eventName, ...customParameters };
  if (currency || value !== undefined || items) {
    eventData.ecommerce = { currency, value, items };
  }
  window.dataLayer.push(eventData);
}

function ga4Items(items) {
  return items.map(item => {
    const p = products.find(product => product.id === Number(item.id));
    if (!p) return null;
    return {
      item_id: String(p.id),
      item_name: p.name,
      item_category: p.kindLabel,
      item_variant: p.weight,
      price: p.price,
      quantity: Number(item.qty) || 1
    };
  }).filter(Boolean);
}

function trackWhatsAppClick(source, url) {
  pushGA4Event('klik_whatsapp', {
    link_url: url || `https://wa.me/${WA_NUMBER}`,
    link_domain: 'wa.me',
    link_text: 'WhatsApp',
    whatsapp_source: source,
    page_title: document.title,
    page_location: window.location.href,
    page_path: window.location.pathname
  });
}

let cart = [];
try {
  const savedCart = JSON.parse(localStorage.getItem('keseduh-cart') || '[]');
  cart = Array.isArray(savedCart)
    ? savedCart.filter(item => products.some(p => p.id === Number(item.id)) && Number(item.qty) > 0)
        .map(item => ({id:Number(item.id), qty:Math.min(Number(item.qty), products.find(p => p.id === Number(item.id)).stock)}))
    : [];
} catch (error) {
  cart = [];
}
let activeFilter = 'all';

function byId(id) { return document.getElementById(id); }

function toast(message) {
  const el = byId('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function productCard(p) {
  return `<article class="product-card">
    <div class="product-photo">
      <img src="${p.image}" alt="Kemasan ${p.name}" loading="lazy" onerror="this.onerror=null;this.src='assets/salut-coffee.jpg'">
      <span class="tag">${p.tag}</span><span class="kind-pill">${p.kindLabel}</span>
    </div>
    <div class="product-info">
      <div class="product-meta"><span class="product-category">${p.origin}</span><span class="weight">${p.weight} · Stok: ${p.stock}</span></div>
      <h3>${p.name}</h3><p>${p.desc}</p>
      <div class="product-bottom"><span class="price">${rupiah(p.price)}</span>
        <div class="product-actions">
          <button class="small-btn" type="button" onclick="viewProduct(${p.id})" aria-label="Detail ${p.name}">Detail</button>
          <button class="small-btn primary" type="button" onclick="addToCart(${p.id})" aria-label="Tambah ${p.name} ke keranjang">+ Keranjang</button>
        </div>
      </div>
    </div>
  </article>`;
}

function filteredProducts() {
  let list = [...products];
  if (activeFilter !== 'all') list = list.filter(p => p.kind === activeFilter);
  const query = (byId('searchProducts')?.value || '').trim().toLowerCase();
  if (query) list = list.filter(p => `${p.name} ${p.kindLabel} ${p.origin} ${p.desc}`.toLowerCase().includes(query));
  const sort = byId('sortProducts')?.value;
  if (sort === 'low') list.sort((a,b) => a.price-b.price);
  if (sort === 'high') list.sort((a,b) => b.price-a.price);
  return list;
}

function renderShop() {
  const target = byId('allProducts');
  if (!target) return;
  const list = filteredProducts();
  target.innerHTML = list.length
    ? list.map(productCard).join('')
    : '<div class="no-results">Kopi yang kamu cari belum ditemukan. Coba kata kunci lain, ya.</div>';
  if (byId('resultCount')) byId('resultCount').textContent = `Menampilkan ${list.length} produk`;
}

function renderProducts() {
  if (byId('featuredProducts')) byId('featuredProducts').innerHTML = [products[0],products[1],products[2]].map(productCard).join('');
  renderShop();
}

function setFilter(filter) {
  activeFilter = filter;
  document.querySelectorAll('.filter-tab').forEach(button => button.classList.toggle('active', button.dataset.filter === filter));
  renderShop();
}

function saveCart() {
  localStorage.setItem('keseduh-cart', JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const count = cart.reduce((sum,item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum,item) => sum + item.qty * products.find(p => p.id === item.id).price, 0);
  if (byId('cartCount')) byId('cartCount').textContent = count;
  if (byId('cartSubtotal')) byId('cartSubtotal').textContent = rupiah(subtotal);
  const target = byId('cartItems');
  if (!target) return;
  if (!cart.length) {
    target.innerHTML = '<div class="empty-cart">Belum ada kopi di sini.<br><a href="produk.html" onclick="closeCart()">Yuk, pilih kopi favoritmu →</a></div>';
    return;
  }
  target.innerHTML = cart.map(item => {
    const p = products.find(product => product.id === item.id);
    return `<div class="cart-item">
      <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='assets/salut-coffee.jpg'">
      <div><h4>${p.name}</h4><small>${p.kindLabel} · ${p.weight}</small><b class="cart-price">${rupiah(p.price)}</b>
        <div class="qty-control"><button type="button" onclick="changeQty(${p.id},-1)" aria-label="Kurangi">−</button><span>${item.qty}</span><button type="button" onclick="changeQty(${p.id},1)" aria-label="Tambah">+</button></div>
      </div><button class="remove-item" type="button" onclick="removeItem(${p.id})">Hapus</button>
    </div>`;
  }).join('');
}

function addToCart(id) {
  const product = products.find(p => p.id === Number(id));
  if (!product) return;
  const item = cart.find(x => x.id === product.id);
  if (item && item.qty >= product.stock) return toast(`Stok ${product.name} tidak mencukupi.`);
  if (item) item.qty++;
  else cart.push({id:product.id,qty:1});
  saveCart();
  pushGA4Event('add_to_cart', {
    currency: 'IDR',
    value: product.price,
    items: [{
      item_id: String(product.id), item_name: product.name,
      item_category: product.kindLabel, item_variant: product.weight,
      price: product.price, quantity: 1
    }]
  });
  toast('Kopi berhasil ditambahkan ke keranjang.');
}

function changeQty(id, delta) {
  const item = cart.find(x => x.id === Number(id));
  if (!item) return;
  const product = products.find(p => p.id === item.id);
  if (delta > 0 && item.qty >= product.stock) return toast(`Stok maksimum ${product.stock} untuk produk ini.`);
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(x => x.id !== item.id);
  saveCart();
}

function removeItem(id) {
  cart = cart.filter(item => item.id !== Number(id));
  saveCart();
}

function viewProduct(id) {
  const p = products.find(product => product.id === Number(id));
  if (!p || !byId('modalContent')) return;
  const sampleReviews = [
    {name:'Rina',rating:5,text:'Aroma kopinya enak dan kemasannya rapi. Cocok untuk teman pagi.'},
    {name:'Dimas',rating:5,text:'Rasanya sesuai deskripsi, pengiriman juga mudah dikonfirmasi.'},
    {name:'Ayu',rating:4,text:'Kopi terasa nikmat dan praktis diseduh. Ingin coba varian lainnya.'}
  ];
  byId('modalContent').innerHTML = `<div class="modal-product">
    <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src='assets/salut-coffee.jpg'">
    <div class="modal-details"><span class="product-category">${p.kindLabel} · ${p.origin}</span><h2>${p.name}</h2><p>${p.desc}</p>
      <p class="detail-weight">Isi bersih: ${p.weight}</p><p><b>Bahan/jenis:</b> ${p.kindLabel} · ${p.origin}</p>
      <p><b>Isi paket:</b> 1 kemasan kopi ${p.weight}</p><p class="stock-count"><b>Stok tersedia:</b> ${p.stock} pcs</p>
      <div class="price">${rupiah(p.price)}</div><button class="btn btn-light" style="margin-top:24px" onclick="addToCart(${p.id})">Tambah ke keranjang ↗</button>
      <section class="modal-reviews"><h3>Ulasan pembeli</h3><p class="sample-review-note">3 ulasan contoh untuk tampilan — ganti dengan ulasan asli pelanggan sebelum dipublikasikan.</p>
      ${sampleReviews.map(r => `<article class="modal-review"><div><b>${r.name}</b><span>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</span></div><p>${r.text}</p></article>`).join('')}
      </section>
    </div></div>`;
  byId('productModal')?.classList.add('show');
  pushGA4Event('view_item', {
    currency: 'IDR', value: p.price,
    items: [{ item_id: String(p.id), item_name: p.name,
      item_category: p.kindLabel, item_variant: p.weight,
      price: p.price, quantity: 1 }]
  });
}

function closeModal() { byId('productModal')?.classList.remove('show'); }
function openCart() {
  byId('cartDrawer')?.classList.add('open');
  byId('overlay')?.classList.add('show');
  if (cart.length) {
    const total = cart.reduce((sum,item) => sum + item.qty * products.find(p => p.id === item.id).price, 0);
    pushGA4Event('view_cart', { currency: 'IDR', value: total, items: ga4Items(cart) });
  }
}
function closeCart() {
  byId('cartDrawer')?.classList.remove('open');
  byId('overlay')?.classList.remove('show');
}

/* Navigasi tetap memakai anchor/hash bawaan browser.
   Jangan memakai preventDefault pada tautan menu agar #shop, #about, dll tetap berubah. */
function navigate() {
  const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const pageMap = {
    'index.html': ['home', 'Kopi Keseduh - Beranda'],
    'produk.html': ['shop', 'Kopi Keseduh - Produk'],
    'tentang.html': ['about', 'Kopi Keseduh - Tentang Kami'],
    'kontak.html': ['contact', 'Kopi Keseduh - Kontak'],
    'info-toko.html': ['trust-info', 'Kopi Keseduh - Informasi Toko']
  };
  const [pageId, title] = pageMap[file] || pageMap['index.html'];
  document.title = title;
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.page === pageId);
  });
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: 'virtual_page_view',
    page_title: title,
    page_location: window.location.href,
    page_path: window.location.pathname + window.location.search
  });
}
function escapeReview(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}

function renderReviews() {
  const list = byId('reviewList');
  if (!list) return;
  let reviews = [];
  try {
    const stored = JSON.parse(localStorage.getItem(REVIEW_KEY) || '[]');
    if (Array.isArray(stored)) reviews = stored;
  } catch (error) { reviews = []; }

  if (!reviews.length) {
    list.innerHTML = '<p class="review-empty">Belum ada ulasan. Jadilah pembeli pertama yang berbagi pengalaman.</p>';
    return;
  }
  list.innerHTML = reviews.slice().reverse().map(review => `
    <article class="review-card">
      <div><b>${escapeReview(review.name)}</b><span>${'★'.repeat(Math.max(1,Math.min(5,Number(review.rating)||5)))}${'☆'.repeat(5-Math.max(1,Math.min(5,Number(review.rating)||5)))}</span></div>
      <small>${escapeReview(review.product || '')}</small><p>${escapeReview(review.text)}</p>
    </article>`).join('');
}

function initSite() {
  renderProducts();
  renderCart();
  renderReviews();

  // Catat klik tautan WhatsApp biasa (misalnya tautan di halaman Kontak).
  document.addEventListener('click', event => {
    const waLink = event.target.closest('a[href*="wa.me"], a[href*="api.whatsapp.com"]');
    if (waLink) trackWhatsAppClick(waLink.id || 'tautan_whatsapp', waLink.href);
  });

  document.addEventListener('click', event => {
    const filterLink = event.target.closest('[data-filter-link]');
    if (filterLink) {
      const filter = filterLink.getAttribute('data-filter-link');
      setFilter(filter);
    }
  });

  document.querySelectorAll('.filter-tab').forEach(button => {
    button.addEventListener('click', () => setFilter(button.dataset.filter));
  });
  byId('searchProducts')?.addEventListener('input', renderShop);
  byId('sortProducts')?.addEventListener('change', renderShop);
  byId('menuToggle')?.addEventListener('click', () => byId('mainNav')?.classList.toggle('open'));
  byId('openCart')?.addEventListener('click', openCart);
  byId('closeCart')?.addEventListener('click', closeCart);
  byId('overlay')?.addEventListener('click', closeCart);
  byId('closeModal')?.addEventListener('click', closeModal);
  byId('productModal')?.addEventListener('click', event => {
    if (event.target === byId('productModal')) closeModal();
  });

  byId('contactForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const message = `Halo Kopi Keseduh,%0A%0ANama: ${encodeURIComponent(data.get('name'))}%0AEmail: ${encodeURIComponent(data.get('email'))}%0APesan: ${encodeURIComponent(data.get('message'))}`;
    const waUrl = `https://wa.me/${WA_NUMBER}?text=${message}`;
    trackWhatsAppClick('formulir_kontak', waUrl);
    window.open(waUrl, '_blank', 'noopener');
    event.currentTarget.reset();
  });

  byId('reviewForm')?.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const review = {
      name: String(data.get('reviewName') || '').trim(),
      product: String(data.get('reviewProduct') || '').trim(),
      rating: Number(data.get('reviewRating')),
      text: String(data.get('reviewText') || '').trim(),
      date: new Date().toISOString()
    };
    let reviews = [];
    try {
      const stored = JSON.parse(localStorage.getItem(REVIEW_KEY) || '[]');
      if (Array.isArray(stored)) reviews = stored;
    } catch (error) { reviews = []; }
    reviews.push(review);
    localStorage.setItem(REVIEW_KEY, JSON.stringify(reviews));
    event.currentTarget.reset();
    renderReviews();
    toast('Terima kasih, ulasan tersimpan di perangkat ini.');
  });

  byId('checkoutBtn')?.addEventListener('click', () => {
    if (!cart.length) return toast('Keranjang masih kosong.');
    const lines = cart.map(item => {
      const p = products.find(product => product.id === item.id);
      return `- ${p.name} (${item.qty} x ${rupiah(p.price)})`;
    });
    const total = cart.reduce((sum,item) => sum + item.qty * products.find(p => p.id === item.id).price, 0);
    const text = `Halo Kopi Keseduh, saya ingin memesan:%0A${encodeURIComponent(lines.join('\n'))}%0A%0ATotal sementara: ${encodeURIComponent(rupiah(total))}%0AMohon konfirmasi stok dan ongkir.`;
    const waUrl = `https://wa.me/${WA_NUMBER}?text=${text}`;
    const items = ga4Items(cart);
    pushGA4Event('begin_checkout', { currency: 'IDR', value: total, items });
    trackWhatsAppClick('checkout_keranjang', waUrl);
    window.open(waUrl, '_blank', 'noopener');
  });

  // Jalankan tampilan awal tanpa menunggu pengguna mengklik menu.
  navigate();
  const requestedFilter = new URLSearchParams(window.location.search).get('filter');
  if (requestedFilter === 'beans' || requestedFilter === 'ground') setFilter(requestedFilter);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSite);
} else {
  initSite();
}

// Fungsi berikut dipakai oleh onclick pada kartu/keranjang yang dirender secara dinamis.
window.viewProduct = viewProduct;
window.addToCart = addToCart;
window.changeQty = changeQty;
window.removeItem = removeItem;
window.closeCart = closeCart;
