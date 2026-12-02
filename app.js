const groupsRoot = document.querySelector('#product-groups');
const categoriesRoot = document.querySelector('#categories');
const searchInput = document.querySelector('#search');
const count = document.querySelector('#item-count');
const focusBackBar = document.querySelector('#focus-back-bar');
const focusBackLink = document.querySelector('#focus-back-link');
const zoneCards = [...document.querySelectorAll('[data-zone-category]')];

const modal = document.querySelector('#product-modal');
const modalClose = document.querySelector('#modal-close');
const modalImage = document.querySelector('#modal-image');
const modalPrev = document.querySelector('#modal-prev');
const modalNext = document.querySelector('#modal-next');
const modalTag = document.querySelector('#modal-tag');
const modalThumbs = document.querySelector('#modal-thumbs');
const modalCategory = document.querySelector('#modal-category');
const modalTitle = document.querySelector('#modal-title');
const modalDescription = document.querySelector('#modal-description');
const modalLangToggle = document.querySelector('#modal-lang-toggle');
const modalWhatsapp = document.querySelector('#modal-whatsapp');
const modalGoogle = document.querySelector('#modal-google');
const modalCopyLink = document.querySelector('#modal-copy-link');

const WHATSAPP_NUMBER = '916238032750';
let products = [];
let activeCategory = 'All the good stuff';
let modalState = null;

const productLanguages = new Map();
try {
  const savedLanguages = JSON.parse(localStorage.getItem('pearl-product-search-languages') || '{}');
  Object.entries(savedLanguages).forEach(([id, language]) => {
    if (language === 'ml') productLanguages.set(id, 'ml');
  });
} catch {}

function saveLanguages() {
  try {
    localStorage.setItem('pearl-product-search-languages', JSON.stringify(Object.fromEntries(productLanguages)));
  } catch {}
}

function localizedGoogleHref(sourceUrl, product, language = 'en') {
  const petType = (product.category || '').replace(/^For\s+/i, '');
  const query = [product.title, petType].filter(Boolean).join(' ');
  const url = new URL(sourceUrl || 'https://www.google.com/search');
  if (!url.searchParams.has('q')) url.searchParams.set('q', query);
  url.searchParams.set('hl', language);
  if (language === 'ml') url.searchParams.set('lr', 'lang_ml');
  else url.searchParams.delete('lr');
  return url.href;
}

function whatsappHref(productTitle) {
  const text = `Hello Pearl Pets & Aquarium! I saw "${productTitle}" on your showroom website and would love to know more.`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

function displayProduct(product, language) {
  return language === 'ml' && product.ml ? { ...product, ...product.ml } : product;
}

function productImages(product) {
  const entries = [
    ...(Array.isArray(product.images) ? product.images : product.images ? [product.images] : []),
    ...(Array.isArray(product.image) ? product.image : product.image ? [product.image] : [])
  ];
  const seenUrls = new Set();
  return entries.reduce((images, entry, index) => {
    const url = typeof entry === 'string'
      ? entry.trim()
      : typeof entry?.link === 'string'
        ? entry.link.trim()
        : typeof entry?.url === 'string'
          ? entry.url.trim()
          : '';
    if (!url || seenUrls.has(url)) return images;
    seenUrls.add(url);
    const hasName = typeof entry === 'object' && typeof entry.name === 'string' && entry.name.trim();
    images.push({ name: hasName || `Photo ${index + 1}`, hasName: Boolean(hasName), url });
    return images;
  }, []);
}

async function copyDirectLink(sectionId, button, labelText) {
  const directUrl = new URL(location.href);
  directUrl.hash = sectionId;
  try {
    await navigator.clipboard.writeText(directUrl.href);
  } catch {
    const fallback = document.createElement('textarea');
    fallback.value = directUrl.href;
    fallback.setAttribute('readonly', '');
    fallback.style.position = 'fixed';
    fallback.style.opacity = '0';
    document.body.append(fallback);
    fallback.select();
    try { document.execCommand('copy'); } catch {}
    fallback.remove();
  }
  const previousText = button.textContent;
  button.classList.add('is-copied');
  if (labelText) button.textContent = 'Copied!';
  window.setTimeout(() => {
    button.classList.remove('is-copied');
    if (labelText) button.textContent = previousText;
  }, 1800);
}

function renderModal() {
  if (!modalState) return;
  const { product, images, activeIndex } = modalState;
  const language = productLanguages.get(product.id) || 'en';
  const localized = displayProduct(product, language);
  const current = images[activeIndex] || { name: localized.title, url: 'assets/hero-showroom.jpg' };

  modalImage.src = current.url;
  modalImage.alt = `${localized.title} — ${current.name}`;
  modalTag.textContent = current.hasName ? current.name : (localized.tag || localized.category);
  modalCategory.textContent = localized.category;
  modalTitle.textContent = localized.title;
  modalDescription.textContent = localized.description;
  modalLangToggle.textContent = language === 'ml' ? 'മല' : 'EN';
  modalLangToggle.setAttribute('aria-pressed', String(language === 'ml'));
  modalGoogle.href = localizedGoogleHref(product.googleSearchUrl, product, language);
  modalGoogle.textContent = language === 'ml' ? 'Google-ൽ തിരയുക ↗' : 'Search on Google ↗';
  modalWhatsapp.href = whatsappHref(product.title);

  const hasMultiple = images.length > 1;
  modalPrev.hidden = !hasMultiple;
  modalNext.hidden = !hasMultiple;
  modalThumbs.replaceChildren(...(hasMultiple ? images.map((img, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'modal-thumb-btn';
    btn.setAttribute('aria-label', `View ${img.name}`);
    btn.setAttribute('aria-current', String(index === activeIndex));
    const thumbImg = document.createElement('img');
    thumbImg.src = img.url;
    thumbImg.alt = img.name;
    btn.append(thumbImg);
    btn.addEventListener('click', () => {
      modalState.activeIndex = index;
      renderModal();
    });
    return btn;
  }) : []));
}

function openProductModal(product, startIndex = 0) {
  const images = productImages(product);
  modalState = {
    product,
    images: images.length ? images : [{ name: product.title, hasName: false, url: 'assets/hero-showroom.jpg' }],
    activeIndex: startIndex
  };
  renderModal();
  if (typeof modal.showModal === 'function' && !modal.open) modal.showModal();
}

function closeProductModal() {
  if (modal.open) modal.close();
  modalState = null;
}

if (modal) {
  modalClose?.addEventListener('click', closeProductModal);
  modal.addEventListener('click', event => {
    if (event.target === modal) closeProductModal();
  });
  modalPrev?.addEventListener('click', () => {
    if (!modalState || modalState.images.length < 2) return;
    modalState.activeIndex = (modalState.activeIndex - 1 + modalState.images.length) % modalState.images.length;
    renderModal();
  });
  modalNext?.addEventListener('click', () => {
    if (!modalState || modalState.images.length < 2) return;
    modalState.activeIndex = (modalState.activeIndex + 1) % modalState.images.length;
    renderModal();
  });
  modalLangToggle?.addEventListener('click', () => {
    if (!modalState) return;
    const id = modalState.product.id;
    const nextLanguage = (productLanguages.get(id) || 'en') === 'en' ? 'ml' : 'en';
    productLanguages.set(id, nextLanguage);
    saveLanguages();
    renderModal();
    renderProducts();
  });
  modalCopyLink?.addEventListener('click', () => {
    if (!modalState) return;
    copyDirectLink(modalState.product.sectionId, modalCopyLink, true);
  });
}

function updateZoneCounts() {
  document.querySelectorAll('[data-zone-count]').forEach(badge => {
    const targetCategory = badge.dataset.zoneCount;
    const total = products.filter(item => item.category.toLowerCase() === targetCategory.toLowerCase()).length;
    if (total > 0) badge.textContent = `${total} ${total === 1 ? 'highlight' : 'highlights'}`;
  });
}

function showProductFromHash() {
  const sectionId = decodeURIComponent(location.hash.slice(1));
  if (!sectionId || !products.some(product => product.sectionId === sectionId)) {
    document.body.classList.remove('product-focus');
    if (focusBackBar) focusBackBar.hidden = true;
    return;
  }
  activeCategory = 'All the good stuff';
  document.body.classList.add('product-focus');
  if (focusBackBar) focusBackBar.hidden = false;
  renderCategories();
  renderProducts();
  requestAnimationFrame(() => document.getElementById(sectionId)?.scrollIntoView({ block: 'start' }));
}

focusBackLink?.addEventListener('click', event => {
  event.preventDefault();
  history.pushState(null, '', '#products');
  document.body.classList.remove('product-focus');
  if (focusBackBar) focusBackBar.hidden = true;
  renderCategories();
  renderProducts();
  document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
});

zoneCards.forEach(card => {
  card.addEventListener('click', () => {
    const chosen = card.dataset.zoneCategory;
    const matched = products.find(p => p.category.toLowerCase() === chosen.toLowerCase())?.category || chosen;
    activeCategory = matched;
    document.body.classList.remove('product-focus');
    if (focusBackBar) focusBackBar.hidden = true;
    renderCategories();
    renderProducts();
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' });
  });
});

function renderCategories() {
  const categories = ['All the good stuff', ...new Set(products.map(item => item.category))];
  categoriesRoot.replaceChildren(...categories.map(category => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `category-chip${category === activeCategory ? ' is-active' : ''}`;
    button.textContent = category;
    button.setAttribute('aria-pressed', String(category === activeCategory));
    button.addEventListener('click', () => {
      activeCategory = category;
      renderCategories();
      renderProducts();
    });
    return button;
  }));
}

function makeProductCard(product) {
  const selectedLanguage = productLanguages.get(product.id) || 'en';
  const localizedProduct = displayProduct(product, selectedLanguage);
  const article = document.createElement('section');
  article.className = 'product-card';
  article.id = product.sectionId;
  article.dataset.category = product.category;

  const visual = document.createElement('div');
  visual.className = `product-visual ${product.color || 'mint'}`;

  const tag = document.createElement('span');
  tag.className = 'product-tag';
  tag.textContent = localizedProduct.tag || localizedProduct.category;

  const topActions = document.createElement('div');
  topActions.className = 'visual-top-actions';

  const inspectBtn = document.createElement('button');
  inspectBtn.type = 'button';
  inspectBtn.className = 'inspect-product-btn';
  inspectBtn.setAttribute('aria-label', `Inspect ${product.title} up close`);
  inspectBtn.title = 'Inspect larger view';
  inspectBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';

  const copyLink = document.createElement('button');
  copyLink.type = 'button';
  copyLink.className = 'copy-product-link';
  copyLink.setAttribute('aria-label', `Copy direct link to ${product.title}`);
  copyLink.title = 'Copy direct QR link';
  copyLink.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path></svg>';
  copyLink.addEventListener('click', event => {
    event.stopPropagation();
    copyDirectLink(product.sectionId, copyLink, false);
    copyLink.setAttribute('aria-label', `Product link copied for ${product.title}`);
    window.setTimeout(() => copyLink.setAttribute('aria-label', `Copy direct link to ${product.title}`), 1800);
  });

  topActions.append(inspectBtn, copyLink);

  const emoji = document.createElement('span');
  emoji.className = 'product-emoji';
  emoji.setAttribute('aria-hidden', 'true');
  emoji.textContent = product.emoji || '♡';

  const images = productImages(product);
  let activeImage = 0;

  inspectBtn.addEventListener('click', event => {
    event.stopPropagation();
    openProductModal(product, activeImage);
  });

  visual.addEventListener('click', event => {
    if (event.target.closest('button')) return;
    openProductModal(product, activeImage);
  });

  if (images.length) {
    const gallery = document.createElement('div');
    gallery.className = 'product-image-gallery';
    const imageElements = [];
    let controls;

    const setActiveImage = index => {
      if (!imageElements[index]?.isConnected) return;
      activeImage = index;
      imageElements.forEach((image, imageIndex) => { image.hidden = imageIndex !== activeImage; });
      if (controls) {
        [...controls.children].forEach((button, buttonIndex) => button.setAttribute('aria-current', String(buttonIndex === activeImage)));
      }
      if (images[activeImage].hasName) tag.textContent = images[activeImage].name;
    };

    images.forEach(({ name, url }, index) => {
      const image = document.createElement('img');
      image.className = 'product-image';
      image.src = url;
      image.alt = `${localizedProduct.title} — ${name}`;
      image.loading = index === 0 ? 'eager' : 'lazy';
      image.decoding = 'async';
      image.hidden = index !== 0;
      image.addEventListener('error', () => {
        image.remove();
        const nextImage = imageElements.find(candidate => candidate.isConnected);
        if (nextImage) setActiveImage(imageElements.indexOf(nextImage));
        else gallery.append(emoji);
      }, { once: true });
      gallery.append(image);
      imageElements.push(image);
    });

    if (images[0].hasName) tag.textContent = images[0].name;
    visual.append(tag, topActions, gallery);

    if (images.length > 1) {
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'gallery-arrow prev';
      prevBtn.setAttribute('aria-label', `Previous photo for ${localizedProduct.title}`);
      prevBtn.textContent = '‹';
      prevBtn.addEventListener('click', event => {
        event.stopPropagation();
        setActiveImage((activeImage - 1 + images.length) % images.length);
      });

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'gallery-arrow next';
      nextBtn.setAttribute('aria-label', `Next photo for ${localizedProduct.title}`);
      nextBtn.textContent = '›';
      nextBtn.addEventListener('click', event => {
        event.stopPropagation();
        setActiveImage((activeImage + 1) % images.length);
      });

      controls = document.createElement('div');
      controls.className = 'product-image-controls';
      controls.setAttribute('aria-label', `Images for ${localizedProduct.title}`);
      images.forEach(({ name }, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'product-image-dot';
        button.setAttribute('aria-label', `Show ${name}, image ${index + 1} of ${images.length}`);
        button.title = name;
        button.setAttribute('aria-current', String(index === 0));
        button.addEventListener('click', event => {
          event.stopPropagation();
          setActiveImage(index);
        });
        controls.append(button);
      });

      visual.append(prevBtn, nextBtn, controls);

      let swipeStart;
      gallery.addEventListener('pointerdown', event => {
        swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
        gallery.setPointerCapture?.(event.pointerId);
      });
      gallery.addEventListener('pointerup', event => {
        if (!swipeStart || event.pointerId !== swipeStart.id) return;
        const deltaX = event.clientX - swipeStart.x;
        const deltaY = event.clientY - swipeStart.y;
        swipeStart = undefined;
        if (Math.abs(deltaX) < 35 || Math.abs(deltaX) <= Math.abs(deltaY)) return;
        const direction = deltaX < 0 ? 1 : -1;
        setActiveImage((activeImage + direction + images.length) % images.length);
      });
      gallery.addEventListener('pointercancel', () => { swipeStart = undefined; });
    }
  } else {
    visual.append(tag, topActions, emoji);
  }

  const details = document.createElement('div');
  details.className = 'product-details';

  const category = document.createElement('p');
  category.className = 'product-category';
  category.textContent = localizedProduct.category;

  const titleRow = document.createElement('div');
  titleRow.className = 'product-title-row';
  const title = document.createElement('h3');
  title.textContent = localizedProduct.title;

  const languageToggle = document.createElement('button');
  languageToggle.className = 'product-language-toggle';
  languageToggle.type = 'button';
  languageToggle.setAttribute('aria-pressed', String(selectedLanguage === 'ml'));
  languageToggle.textContent = selectedLanguage === 'ml' ? 'മല' : 'EN';
  languageToggle.setAttribute('aria-label', `Language for ${product.title}: ${selectedLanguage === 'ml' ? 'Malayalam' : 'English'}. Activate to switch`);
  languageToggle.addEventListener('click', () => {
    const nextLanguage = (productLanguages.get(product.id) || 'en') === 'en' ? 'ml' : 'en';
    productLanguages.set(product.id, nextLanguage);
    saveLanguages();
    renderProducts();
  });
  titleRow.append(title, languageToggle);

  const description = document.createElement('p');
  description.className = 'product-description';
  description.textContent = localizedProduct.description;

  const descriptionToggle = document.createElement('button');
  descriptionToggle.type = 'button';
  descriptionToggle.className = 'product-description-toggle';
  descriptionToggle.textContent = 'Show more';
  descriptionToggle.setAttribute('aria-expanded', 'false');
  descriptionToggle.hidden = true;
  descriptionToggle.addEventListener('click', () => {
    const expanded = description.classList.toggle('is-expanded');
    descriptionToggle.textContent = expanded ? 'Show less' : 'Show more';
    descriptionToggle.setAttribute('aria-expanded', String(expanded));
  });
  requestAnimationFrame(() => {
    descriptionToggle.hidden = description.scrollHeight <= description.clientHeight + 1;
  });

  const actions = document.createElement('div');
  actions.className = 'product-actions';

  const link = document.createElement('a');
  link.className = 'product-link';
  link.href = localizedGoogleHref(product.googleSearchUrl, product, selectedLanguage);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = selectedLanguage === 'ml' ? 'Google-ൽ തിരയുക' : 'Search on Google';
  link.setAttribute('aria-label', `Search Google for ${localizedProduct.title} in ${selectedLanguage === 'ml' ? 'Malayalam' : 'English'} (opens in a new tab)`);
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '↗';
  link.append(arrow);

  const contactGroup = document.createElement('div');
  contactGroup.className = 'product-contact-group';

  const callBtn = document.createElement('a');
  callBtn.className = 'product-call-link';
  callBtn.href = `tel:+${WHATSAPP_NUMBER}`;
  callBtn.setAttribute('aria-label', `Call shop about ${product.title}`);
  callBtn.textContent = '📞 Call';

  const askBtn = document.createElement('a');
  askBtn.className = 'product-whatsapp-link';
  askBtn.href = whatsappHref(product.title);
  askBtn.target = '_blank';
  askBtn.rel = 'noopener noreferrer';
  askBtn.textContent = 'WhatsApp ↗';

  contactGroup.append(callBtn, askBtn);
  actions.append(link, contactGroup);
  details.append(category, titleRow, description, descriptionToggle, actions);
  article.append(visual, details);
  return article;
}

function renderProducts() {
  const query = searchInput.value.trim().toLocaleLowerCase();
  const focusedSectionId = document.body.classList.contains('product-focus') ? decodeURIComponent(location.hash.slice(1)) : '';
  const filtered = products.filter(item =>
    (!focusedSectionId || item.sectionId === focusedSectionId) &&
    (activeCategory === 'All the good stuff' || item.category === activeCategory) &&
    `${item.title} ${item.description} ${item.category} ${item.keywords || ''} ${item.ml?.title || ''} ${item.ml?.description || ''}`.toLocaleLowerCase().includes(query)
  );
  count.textContent = `${filtered.length} ${filtered.length === 1 ? 'showroom find' : 'showroom finds'}`;
  if (!filtered.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'No matches just yet. Try another search or showroom zone.';
    groupsRoot.replaceChildren(empty);
    return;
  }

  const categoryOrder = [...new Set(filtered.map(item => item.category))];
  const groups = categoryOrder.map((category, index) => {
    const section = document.createElement('section');
    section.className = 'product-group';
    const heading = document.createElement('div');
    heading.className = 'group-heading';
    const title = document.createElement('h3');
    title.textContent = category;
    const anchor = document.createElement('span');
    anchor.className = 'group-index';
    anchor.textContent = String(index + 1).padStart(2, '0');
    heading.append(title, anchor);
    const grid = document.createElement('div');
    grid.className = 'product-grid';
    filtered.filter(item => item.category === category).forEach(item => grid.append(makeProductCard(item)));
    section.append(heading, grid);
    return section;
  });
  groupsRoot.replaceChildren(...groups);
}

/* Ambient interactive aquarium background particles */
function initAquariumCanvas() {
  const canvas = document.getElementById('aquarium-canvas');
  if (!canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let pointerX = 0.5;
  let pointerY = 0.5;

  const bubbles = Array.from({ length: 28 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 1.5 + Math.random() * 4,
    speed: 0.00045 + Math.random() * 0.00075,
    wobble: Math.random() * Math.PI * 2,
    alpha: 0.16 + Math.random() * 0.35
  }));

  const fish = Array.from({ length: 5 }, (_, idx) => ({
    x: Math.random(),
    y: 0.18 + Math.random() * 0.65,
    size: 11 + idx * 3,
    dir: idx % 2 === 0 ? 1 : -1,
    speed: (0.00028 + Math.random() * 0.00022) * (idx % 2 === 0 ? 1 : -1),
    phase: Math.random() * Math.PI * 2,
    tint: idx % 2 === 0 ? 'rgba(130, 232, 245, 0.16)' : 'rgba(255, 224, 106, 0.14)'
  }));

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  canvas.parentElement?.addEventListener('pointermove', event => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointerX = (event.clientX - rect.left) / rect.width;
    pointerY = (event.clientY - rect.top) / rect.height;
  });

  function drawFish(item, t) {
    const px = item.x * width + (pointerX - 0.5) * 18;
    const py = item.y * height + Math.sin(t * 1.4 + item.phase) * 9 + (pointerY - 0.5) * 10;
    const s = item.size;
    ctx.save();
    ctx.translate(px, py);
    ctx.scale(item.dir, 1);
    ctx.fillStyle = item.tint;
    ctx.beginPath();
    ctx.ellipse(0, 0, s, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-s * 0.85, 0);
    ctx.lineTo(-s * 1.45, -s * 0.42);
    ctx.lineTo(-s * 1.45, s * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  let rafId = 0;
  function frame(now) {
    const t = now * 0.001;
    ctx.clearRect(0, 0, width, height);

    fish.forEach(item => {
      item.x += item.speed;
      if (item.x > 1.12) item.x = -0.12;
      if (item.x < -0.12) item.x = 1.12;
      drawFish(item, t);
    });

    bubbles.forEach(b => {
      b.y -= b.speed;
      if (b.y < -0.05) {
        b.y = 1.05;
        b.x = Math.random();
      }
      const bx = b.x * width + Math.sin(t * 1.6 + b.wobble) * 10;
      const by = b.y * height;
      ctx.strokeStyle = `rgba(195, 246, 255, ${b.alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, b.r, 0, Math.PI * 2);
      ctx.stroke();
    });

    rafId = requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  rafId = requestAnimationFrame(frame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(rafId);
    else rafId = requestAnimationFrame(frame);
  });
}

function initEmblems() {
  const template = document.getElementById('pearl-emblem-template');
  if (!template) return;
  document.querySelectorAll('.brand-emblem-host').forEach(host => {
    const svg = template.content.firstElementChild?.cloneNode(true);
    if (!svg) return;
    host.replaceChildren(svg);
    if (host.matches('button')) {
      host.addEventListener('click', () => {
        host.classList.remove('is-flourishing');
        void host.offsetWidth;
        host.classList.add('is-flourishing');
      });
    }
  });
}

function initInstallApp() {
  const installBtn = document.getElementById('install-app-btn');
  const installTip = document.getElementById('install-app-tip');
  if (!installBtn) return;

  const INSTALLED_KEY = 'pearl-app-installed';
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.navigator.standalone === true ||
    document.referrer.startsWith('android-app://');

  const hideInstallUI = () => {
    installBtn.hidden = true;
    if (installTip) installTip.hidden = true;
  };

  const markInstalled = () => {
    try { localStorage.setItem(INSTALLED_KEY, '1'); } catch {}
    hideInstallUI();
  };

  if (isStandalone) {
    markInstalled();
    return;
  }

  let wasInstalled = false;
  try { wasInstalled = localStorage.getItem(INSTALLED_KEY) === '1'; } catch {}
  if (wasInstalled) hideInstallUI();

  if (typeof navigator.getInstalledRelatedApps === 'function') {
    navigator.getInstalledRelatedApps()
      .then(apps => {
        if (Array.isArray(apps) && apps.length > 0) markInstalled();
      })
      .catch(() => {});
  }

  let deferredPrompt = null;
  const supportsInstallPrompt = 'onbeforeinstallprompt' in window;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (!supportsInstallPrompt && isIOS && !wasInstalled) {
    installBtn.hidden = false;
  }

  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    deferredPrompt = event;
    try { localStorage.removeItem(INSTALLED_KEY); } catch {}
    installBtn.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    markInstalled();
  });

  installBtn.addEventListener('click', async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      try {
        const choice = await deferredPrompt.userChoice;
        if (choice?.outcome === 'accepted') markInstalled();
      } catch {}
      deferredPrompt = null;
      return;
    }
    if (installTip) {
      installTip.textContent = 'To install Pearl Pets App: tap Share (↑) or browser menu (⋮) and choose "Add to Home screen".';
      installTip.hidden = false;
    }
  });
}

initEmblems();
initInstallApp();
initAquariumCanvas();
searchInput.addEventListener('input', renderProducts);

fetch('products.json?v=21')
  .then(response => {
    if (!response.ok) throw new Error('Could not load product list');
    return response.json();
  })
  .then(data => {
    products = (data.products || []).filter(item => item && item.title && item.description && item.category && item.sectionId);
    updateZoneCounts();
    renderCategories();
    renderProducts();
    showProductFromHash();
  })
  .catch(() => {
    groupsRoot.innerHTML = '<p class="empty-state">Our showroom catalog could not load right now. Please refresh in a moment.</p>';
    count.textContent = '';
  });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.register('service-worker.js?v=37', { updateViaCache: 'none' })
      .then(registration => registration.update().catch(() => {}))
      .catch(() => {});

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController) return;
      try {
        if (sessionStorage.getItem('pearl-sw-reloaded') === '37') return;
        sessionStorage.setItem('pearl-sw-reloaded', '37');
      } catch {}
      location.reload();
    });
  });
}

window.addEventListener('hashchange', showProductFromHash);
