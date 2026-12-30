(function () {
  "use strict";

  const CONFIG = window.STORE_CONFIG;
  const CATEGORIES = window.CATEGORIES;
  const PRODUCTS = window.PRODUCTS;
  const CART_STORAGE_KEY = "sarim_store_cart_v1";

  const state = {
    activeCategory: "all",
    searchQuery: "",
    sortBy: "featured",
    cart: loadCart(),
    modalProductId: null,
    modalQty: 1,
    selectedCardVariants: {},
  };

  // DOM References
  const searchInput = document.getElementById("searchInput");
  const clearSearchBtn = document.getElementById("clearSearchBtn");
  const sortSelect = document.getElementById("sortSelect");
  const categoryPillsEl = document.getElementById("categoryPills");
  const catalogContainer = document.getElementById("catalogContainer");
  const activeSummaryEl = document.getElementById("activeSummary");
  const heroMiniGrid = document.getElementById("heroMiniGrid");
  const footerCatLinks = document.getElementById("footerCatLinks");
  const footerYear = document.getElementById("footerYear");

  const headerCartCount = document.getElementById("headerCartCount");
  const mobileCartBar = document.getElementById("mobileCartBar");
  const mobileCartItems = document.getElementById("mobileCartItems");
  const mobileCartTotal = document.getElementById("mobileCartTotal");

  // Modal Refs
  const productModalBackdrop = document.getElementById("productModalBackdrop");
  const closeModalBtn = document.getElementById("closeModalBtn");
  const modalRs10Ribbon = document.getElementById("modalRs10Ribbon");
  const modalImage = document.getElementById("modalImage");
  const modalCategory = document.getElementById("modalCategory");
  const modalTitle = document.getElementById("modalTitle");
  const modalPrice = document.getElementById("modalPrice");
  const modalDesc = document.getElementById("modalDesc");
  const modalVariantGroup = document.getElementById("modalVariantGroup");
  const modalVariantSelect = document.getElementById("modalVariantSelect");
  const modalQtyMinus = document.getElementById("modalQtyMinus");
  const modalQtyVal = document.getElementById("modalQtyVal");
  const modalQtyPlus = document.getElementById("modalQtyPlus");
  const modalAddBtn = document.getElementById("modalAddBtn");

  // Cart Drawer Refs
  const cartBackdrop = document.getElementById("cartBackdrop");
  const cartDrawer = document.getElementById("cartDrawer");
  const openCartBtn = document.getElementById("openCartBtn");
  const mobileOpenCartBtn = document.getElementById("mobileOpenCartBtn");
  const closeCartBtn = document.getElementById("closeCartBtn");
  const cartItemsList = document.getElementById("cartItemsList");
  const cartHeaderSubtitle = document.getElementById("cartHeaderSubtitle");
  const cartGrandTotal = document.getElementById("cartGrandTotal");
  const cartFooter = document.getElementById("cartFooter");
  const customerNameInput = document.getElementById("customerNameInput");
  const orderNoteInput = document.getElementById("orderNoteInput");
  const sendWhatsAppBtn = document.getElementById("sendWhatsAppBtn");
  const copyOrderBtn = document.getElementById("copyOrderBtn");
  const clearCartBtn = document.getElementById("clearCartBtn");

  const jumpRs10Btn = document.getElementById("jumpRs10Btn");
  const heroRs10Btn = document.getElementById("heroRs10Btn");
  const brandHomeBtn = document.getElementById("brandHomeBtn");
  const toastEl = document.getElementById("toast");

  let toastTimer = null;

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.cart));
    } catch {
      // Ignore storage quota errors
    }
  }

  function formatPrice(amount) {
    return `${CONFIG.currency} ${Number(amount).toLocaleString("en-PK")}`;
  }

  function getCategoryObj(catId) {
    return CATEGORIES.find((c) => c.id === catId) || { id: catId, label: catId, subtitle: "" };
  }

  function getVariantDisplay(product, idx) {
    const price = product.prices[idx];
    if (product.variantLabels && product.variantLabels[idx]) {
      return product.variantLabels[idx];
    }
    return formatPrice(price);
  }

  function getSelectedVariantIdx(product) {
    const saved = state.selectedCardVariants[product.id];
    if (typeof saved === "number" && saved >= 0 && saved < product.prices.length) {
      return saved;
    }
    return 0;
  }

  function getCartKey(productId, variantIdx) {
    return `${productId}::${variantIdx}`;
  }

  function getItemQtyInCart(productId, variantIdx) {
    const key = getCartKey(productId, variantIdx);
    const found = state.cart.find((item) => item.key === key);
    return found ? found.qty : 0;
  }

  function addToCart(product, variantIdx, qty) {
    const price = product.prices[variantIdx];
    const variantLabel = product.prices.length > 1 ? getVariantDisplay(product, variantIdx) : "";
    const key = getCartKey(product.id, variantIdx);
    const existing = state.cart.find((item) => item.key === key);

    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key,
        productId: product.id,
        name: product.name,
        price,
        variantLabel,
        image: product.image,
        qty,
      });
    }

    saveCart();
    renderCart();
    refreshCardAddButtons();
    showToast(`Added ${qty} × ${product.name} to cart`);
  }

  function updateCartQty(key, delta) {
    const idx = state.cart.findIndex((item) => item.key === key);
    if (idx === -1) return;
    state.cart[idx].qty += delta;
    if (state.cart[idx].qty <= 0) {
      state.cart.splice(idx, 1);
    }
    saveCart();
    renderCart();
    refreshCardAddButtons();
  }

  function removeCartItem(key) {
    state.cart = state.cart.filter((item) => item.key !== key);
    saveCart();
    renderCart();
    refreshCardAddButtons();
  }

  function clearCart() {
    state.cart = [];
    saveCart();
    renderCart();
    refreshCardAddButtons();
    showToast("Cart cleared");
  }

  function getCartTotals() {
    let totalItems = 0;
    let totalAmount = 0;
    for (const item of state.cart) {
      totalItems += item.qty;
      totalAmount += item.price * item.qty;
    }
    return { totalItems, totalAmount };
  }

  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2200);
  }

  function renderHeroMiniGrid() {
    const rs10Products = PRODUCTS.filter((p) => p.category === "rs10").slice(0, 6);
    heroMiniGrid.replaceChildren();
    rs10Products.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mini-item";
      btn.addEventListener("click", () => openProductModal(p.id));

      const imgWrap = document.createElement("div");
      imgWrap.className = "mini-item-img";
      const img = document.createElement("img");
      img.src = p.image;
      img.alt = p.name;
      img.loading = "lazy";
      const tag = document.createElement("span");
      tag.className = "mini-price-tag";
      tag.textContent = "Rs. 10";
      imgWrap.append(img, tag);

      const name = document.createElement("div");
      name.className = "mini-item-name";
      name.textContent = p.name;

      btn.append(imgWrap, name);
      heroMiniGrid.appendChild(btn);
    });
  }

  function renderCategoryPills() {
    categoryPillsEl.replaceChildren();
    footerCatLinks.replaceChildren();

    CATEGORIES.forEach((cat) => {
      const count = cat.id === "all"
        ? PRODUCTS.length
        : PRODUCTS.filter((p) => p.category === cat.id).length;

      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "cat-pill";
      if (cat.id === "rs10") pill.classList.add("rs10-pill");
      if (state.activeCategory === cat.id) pill.classList.add("active");
      pill.setAttribute("role", "tab");
      pill.setAttribute("aria-selected", String(state.activeCategory === cat.id));

      const labelSpan = document.createElement("span");
      labelSpan.textContent = cat.label;
      const countSpan = document.createElement("span");
      countSpan.className = "pill-count";
      countSpan.textContent = `(${count})`;
      pill.append(labelSpan, countSpan);

      pill.addEventListener("click", () => selectCategory(cat.id, false));
      categoryPillsEl.appendChild(pill);

      if (cat.id !== "all") {
        const fBtn = document.createElement("button");
        fBtn.type = "button";
        fBtn.textContent = cat.label;
        fBtn.addEventListener("click", () => selectCategory(cat.id, true));
        footerCatLinks.appendChild(fBtn);
      }
    });
  }

  function selectCategory(catId, scrollToCatalog) {
    state.activeCategory = catId;
    renderCategoryPills();
    renderCatalog();
    if (scrollToCatalog) {
      document.getElementById("catalogSection").scrollIntoView({ behavior: "smooth" });
    }
  }

  function matchesSearch(product, query) {
    if (!query) return true;
    const q = query.toLowerCase();
    const catLabel = getCategoryObj(product.category).label.toLowerCase();
    const priceMatch = product.prices.some((pr) => String(pr).includes(q));
    return (
      product.name.toLowerCase().includes(q) ||
      product.description.toLowerCase().includes(q) ||
      catLabel.includes(q) ||
      priceMatch
    );
  }

  function sortProducts(list) {
    const arr = [...list];
    if (state.sortBy === "price-asc") {
      arr.sort((a, b) => a.prices[0] - b.prices[0]);
    } else if (state.sortBy === "price-desc") {
      arr.sort((a, b) => b.prices[0] - a.prices[0]);
    } else if (state.sortBy === "name-asc") {
      arr.sort((a, b) => a.name.localeCompare(b.name));
    }
    return arr;
  }

  function buildProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";
    if (product.isRs10) card.classList.add("is-rs10");
    card.dataset.productId = product.id;

    // Image Button (Opens Enlarged Modal)
    const imgBtn = document.createElement("button");
    imgBtn.type = "button";
    imgBtn.className = "card-image-btn";
    imgBtn.setAttribute("aria-label", `Enlarge ${product.name} and view description`);
    imgBtn.addEventListener("click", () => openProductModal(product.id));

    if (product.isRs10) {
      const ribbon = document.createElement("span");
      ribbon.className = "rs10-ribbon";
      ribbon.textContent = "Rs. 10";
      imgBtn.appendChild(ribbon);
    }

    const img = document.createElement("img");
    img.src = product.image;
    img.alt = product.name;
    img.loading = "lazy";
    img.width = 400;
    img.height = 400;

    const zoomHint = document.createElement("span");
    zoomHint.className = "zoom-hint";
    zoomHint.textContent = "Click for details";

    imgBtn.append(img, zoomHint);

    // Body
    const body = document.createElement("div");
    body.className = "card-body";

    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "card-title-btn";
    titleBtn.textContent = product.name;
    titleBtn.addEventListener("click", () => openProductModal(product.id));

    const selectedIdx = getSelectedVariantIdx(product);

    const priceRow = document.createElement("div");
    priceRow.className = "card-price-row";
    const priceSpan = document.createElement("span");
    priceSpan.className = "card-price";
    priceSpan.textContent = formatPrice(product.prices[selectedIdx]);
    priceRow.appendChild(priceSpan);

    if (product.prices.length > 1) {
      const varBadge = document.createElement("span");
      varBadge.className = "variant-badge";
      varBadge.textContent = `${product.prices.length} sizes`;
      priceRow.appendChild(varBadge);
    }

    body.append(titleBtn, priceRow);

    if (product.prices.length > 1) {
      const select = document.createElement("select");
      select.className = "variant-select";
      select.setAttribute("aria-label", `Select pack size for ${product.name}`);
      product.prices.forEach((_, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = getVariantDisplay(product, idx);
        if (idx === selectedIdx) opt.selected = true;
        select.appendChild(opt);
      });
      select.addEventListener("change", (e) => {
        const newIdx = Number(e.target.value);
        state.selectedCardVariants[product.id] = newIdx;
        priceSpan.textContent = formatPrice(product.prices[newIdx]);
        updateSingleCardAddBtn(addBtn, product, newIdx);
      });
      body.appendChild(select);
    }

    const addBtn = document.createElement("button");
    addBtn.type = "button";
    addBtn.className = "card-add-btn";
    updateSingleCardAddBtn(addBtn, product, selectedIdx);
    addBtn.addEventListener("click", () => {
      const currentIdx = getSelectedVariantIdx(product);
      addToCart(product, currentIdx, 1);
    });

    body.appendChild(addBtn);
    card.append(imgBtn, body);
    return card;
  }

  function updateSingleCardAddBtn(btn, product, variantIdx) {
    const qty = getItemQtyInCart(product.id, variantIdx);
    if (qty > 0) {
      btn.textContent = `Added (${qty}) — Add More`;
      btn.classList.add("in-cart");
    } else {
      btn.textContent = "Add to Cart";
      btn.classList.remove("in-cart");
    }
  }

  function refreshCardAddButtons() {
    document.querySelectorAll(".product-card").forEach((card) => {
      const id = card.dataset.productId;
      const product = PRODUCTS.find((p) => p.id === id);
      const btn = card.querySelector(".card-add-btn");
      if (product && btn) {
        updateSingleCardAddBtn(btn, product, getSelectedVariantIdx(product));
      }
    });
  }

  function renderCatalog() {
    catalogContainer.replaceChildren();
    const q = state.searchQuery.trim();
    const categoryList = state.activeCategory === "all"
      ? CATEGORIES.filter((c) => c.id !== "all")
      : CATEGORIES.filter((c) => c.id === state.activeCategory);

    let totalShown = 0;
    let sectionsRendered = 0;

    categoryList.forEach((cat) => {
      const items = sortProducts(
        PRODUCTS.filter((p) => p.category === cat.id && matchesSearch(p, q))
      );

      if (items.length === 0) return;

      totalShown += items.length;
      sectionsRendered++;

      const section = document.createElement("section");
      section.className = "category-section";
      if (cat.id === "rs10") section.classList.add("rs10-highlight");
      section.id = `cat-${cat.id}`;

      const header = document.createElement("div");
      header.className = "section-header";

      const titleWrap = document.createElement("div");
      titleWrap.className = "section-title-wrap";
      if (cat.id === "rs10") {
        const kicker = document.createElement("span");
        kicker.className = "section-kicker";
        kicker.textContent = "Fixed Price Zone";
        titleWrap.appendChild(kicker);
      }
      const h2 = document.createElement("h2");
      h2.className = "section-title";
      h2.textContent = cat.label;
      const sub = document.createElement("p");
      sub.className = "section-subtitle";
      sub.textContent = cat.subtitle;
      titleWrap.append(h2, sub);

      const countBadge = document.createElement("span");
      countBadge.className = "section-count";
      countBadge.textContent = `${items.length} ${items.length === 1 ? "item" : "items"}`;

      header.append(titleWrap, countBadge);

      const grid = document.createElement("div");
      grid.className = "product-grid";
      items.forEach((product) => {
        grid.appendChild(buildProductCard(product));
      });

      section.append(header, grid);
      catalogContainer.appendChild(section);
    });

    if (totalShown === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      const h3 = document.createElement("h3");
      h3.textContent = "No matching products found";
      const p = document.createElement("p");
      p.textContent = "Try clearing your search or switching back to All Products.";
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "btn btn-primary";
      resetBtn.textContent = "Show All Products";
      resetBtn.addEventListener("click", () => {
        state.searchQuery = "";
        searchInput.value = "";
        clearSearchBtn.hidden = true;
        selectCategory("all", false);
      });
      empty.append(h3, p, resetBtn);
      catalogContainer.appendChild(empty);
    }

    if (q) {
      activeSummaryEl.textContent = `Found ${totalShown} product${totalShown === 1 ? "" : "s"} for "${q}"`;
    } else if (state.activeCategory === "all") {
      activeSummaryEl.textContent = `Showing all ${totalShown} products across ${sectionsRendered} categories`;
    } else {
      const activeCat = getCategoryObj(state.activeCategory);
      activeSummaryEl.textContent = `Showing ${totalShown} item${totalShown === 1 ? "" : "s"} in ${activeCat.label}`;
    }
  }

  // Enlarged Product Modal
  function openProductModal(productId) {
    const product = PRODUCTS.find((p) => p.id === productId);
    if (!product) return;

    state.modalProductId = productId;
    state.modalQty = 1;
    modalQtyVal.textContent = "1";

    modalImage.src = product.image;
    modalImage.alt = product.name;
    modalRs10Ribbon.hidden = !product.isRs10;
    modalCategory.textContent = getCategoryObj(product.category).label;
    modalTitle.textContent = product.name;
    modalDesc.textContent = product.description;

    const currentVariant = getSelectedVariantIdx(product);
    modalPrice.textContent = formatPrice(product.prices[currentVariant]);

    modalVariantSelect.replaceChildren();
    if (product.prices.length > 1) {
      modalVariantGroup.hidden = false;
      product.prices.forEach((_, idx) => {
        const opt = document.createElement("option");
        opt.value = String(idx);
        opt.textContent = getVariantDisplay(product, idx);
        if (idx === currentVariant) opt.selected = true;
        modalVariantSelect.appendChild(opt);
      });
    } else {
      modalVariantGroup.hidden = true;
    }

    productModalBackdrop.hidden = false;
    productModalBackdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    closeModalBtn.focus();
  }

  function closeProductModal() {
    productModalBackdrop.hidden = true;
    productModalBackdrop.setAttribute("aria-hidden", "true");
    state.modalProductId = null;
    if (!cartDrawer.classList.contains("open")) {
      document.body.style.overflow = "";
    }
  }

  // Cart Drawer
  function openCart() {
    cartBackdrop.hidden = false;
    cartDrawer.classList.add("open");
    cartDrawer.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    closeCartBtn.focus();
  }

  function closeCart() {
    cartBackdrop.hidden = true;
    cartDrawer.classList.remove("open");
    cartDrawer.setAttribute("aria-hidden", "true");
    if (productModalBackdrop.hidden) {
      document.body.style.overflow = "";
    }
  }

  function renderCart() {
    const { totalItems, totalAmount } = getCartTotals();

    headerCartCount.textContent = String(totalItems);
    cartHeaderSubtitle.textContent = `${totalItems} ${totalItems === 1 ? "item" : "items"} selected`;
    cartGrandTotal.textContent = formatPrice(totalAmount);

    if (totalItems > 0) {
      mobileCartBar.hidden = false;
      mobileCartItems.textContent = `${totalItems} ${totalItems === 1 ? "item" : "items"} in cart`;
      mobileCartTotal.textContent = formatPrice(totalAmount);
    } else {
      mobileCartBar.hidden = true;
    }

    cartItemsList.replaceChildren();
    if (state.cart.length === 0) {
      cartFooter.hidden = true;
      const empty = document.createElement("div");
      empty.className = "cart-empty";
      const strong = document.createElement("strong");
      strong.textContent = "Your cart is empty";
      const p = document.createElement("p");
      p.textContent = "Add products from the Rs. 10 Shop or any category, then send your order on WhatsApp.";
      empty.append(strong, p);
      cartItemsList.appendChild(empty);
      return;
    }

    cartFooter.hidden = false;
    state.cart.forEach((item) => {
      const row = document.createElement("div");
      row.className = "cart-item";

      const img = document.createElement("img");
      img.className = "cart-item-img";
      img.src = item.image;
      img.alt = item.name;

      const info = document.createElement("div");
      info.className = "cart-item-info";
      const nameDiv = document.createElement("div");
      nameDiv.className = "cart-item-name";
      nameDiv.textContent = item.name;
      const metaDiv = document.createElement("div");
      metaDiv.className = "cart-item-meta";
      metaDiv.textContent = item.variantLabel
        ? `${item.variantLabel} • ${formatPrice(item.price)} each`
        : `${formatPrice(item.price)} each`;
      info.append(nameDiv, metaDiv);

      const controls = document.createElement("div");
      controls.className = "cart-item-controls";

      const qtyBox = document.createElement("div");
      qtyBox.className = "cart-qty-box";
      const minusBtn = document.createElement("button");
      minusBtn.type = "button";
      minusBtn.textContent = "−";
      minusBtn.setAttribute("aria-label", `Decrease ${item.name} quantity`);
      minusBtn.addEventListener("click", () => updateCartQty(item.key, -1));

      const qtyText = document.createElement("span");
      qtyText.textContent = String(item.qty);

      const plusBtn = document.createElement("button");
      plusBtn.type = "button";
      plusBtn.textContent = "+";
      plusBtn.setAttribute("aria-label", `Increase ${item.name} quantity`);
      plusBtn.addEventListener("click", () => updateCartQty(item.key, 1));
      qtyBox.append(minusBtn, qtyText, plusBtn);

      const lineTotal = document.createElement("div");
      lineTotal.className = "cart-line-total";
      lineTotal.textContent = formatPrice(item.price * item.qty);

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cart-remove-link";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", () => removeCartItem(item.key));

      controls.append(qtyBox, lineTotal, removeBtn);
      row.append(img, info, controls);
      cartItemsList.appendChild(row);
    });
  }

  function buildWhatsAppOrderText() {
    const { totalItems, totalAmount } = getCartTotals();
    const lines = [
      `Assalam-o-Alaikum! New order for ${CONFIG.name} (${CONFIG.address}):`,
      "",
    ];

    state.cart.forEach((item, index) => {
      const sizeText = item.variantLabel ? ` [${item.variantLabel}]` : "";
      lines.push(
        `${index + 1}. ${item.name}${sizeText} — ${formatPrice(item.price)} x ${item.qty} = ${formatPrice(item.price * item.qty)}`
      );
    });

    lines.push("");
    lines.push(`Total Items: ${totalItems}`);
    lines.push(`Total Amount: ${formatPrice(totalAmount)}`);

    const customerName = customerNameInput.value.trim();
    const note = orderNoteInput.value.trim();
    if (customerName) lines.push(`Name: ${customerName}`);
    if (note) lines.push(`Note: ${note}`);

    return lines.join("\n");
  }

  function sendWhatsAppOrder() {
    if (state.cart.length === 0) {
      showToast("Your cart is empty");
      return;
    }
    const text = buildWhatsAppOrderText();
    const url = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  async function copyOrderText() {
    if (state.cart.length === 0) {
      showToast("Your cart is empty");
      return;
    }
    const text = buildWhatsAppOrderText();
    try {
      await navigator.clipboard.writeText(text);
      showToast("Order text copied!");
    } catch {
      showToast("Copy unavailable — please use Send Order on WhatsApp");
    }
  }

  // Event Listeners
  searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    clearSearchBtn.hidden = state.searchQuery.length === 0;
    renderCatalog();
  });

  clearSearchBtn.addEventListener("click", () => {
    state.searchQuery = "";
    searchInput.value = "";
    clearSearchBtn.hidden = true;
    renderCatalog();
    searchInput.focus();
  });

  sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderCatalog();
  });

  jumpRs10Btn.addEventListener("click", () => selectCategory("rs10", true));
  heroRs10Btn.addEventListener("click", () => selectCategory("rs10", true));
  brandHomeBtn.addEventListener("click", () => {
    state.searchQuery = "";
    searchInput.value = "";
    clearSearchBtn.hidden = true;
    selectCategory("all", false);
  });

  modalVariantSelect.addEventListener("change", (e) => {
    const product = PRODUCTS.find((p) => p.id === state.modalProductId);
    if (!product) return;
    const idx = Number(e.target.value);
    state.selectedCardVariants[product.id] = idx;
    modalPrice.textContent = formatPrice(product.prices[idx]);
    // Sync card dropdown if rendered
    const card = document.querySelector(`.product-card[data-product-id="${product.id}"]`);
    if (card) {
      const sel = card.querySelector(".variant-select");
      const priceEl = card.querySelector(".card-price");
      if (sel) sel.value = String(idx);
      if (priceEl) priceEl.textContent = formatPrice(product.prices[idx]);
      refreshCardAddButtons();
    }
  });

  modalQtyMinus.addEventListener("click", () => {
    if (state.modalQty > 1) {
      state.modalQty--;
      modalQtyVal.textContent = String(state.modalQty);
    }
  });

  modalQtyPlus.addEventListener("click", () => {
    state.modalQty++;
    modalQtyVal.textContent = String(state.modalQty);
  });

  modalAddBtn.addEventListener("click", () => {
    const product = PRODUCTS.find((p) => p.id === state.modalProductId);
    if (!product) return;
    const idx = product.prices.length > 1 ? Number(modalVariantSelect.value) : 0;
    addToCart(product, idx, state.modalQty);
    closeProductModal();
  });

  closeModalBtn.addEventListener("click", closeProductModal);
  productModalBackdrop.addEventListener("click", (e) => {
    if (e.target === productModalBackdrop) closeProductModal();
  });

  openCartBtn.addEventListener("click", openCart);
  mobileOpenCartBtn.addEventListener("click", openCart);
  closeCartBtn.addEventListener("click", closeCart);
  cartBackdrop.addEventListener("click", closeCart);

  sendWhatsAppBtn.addEventListener("click", sendWhatsAppOrder);
  copyOrderBtn.addEventListener("click", copyOrderText);
  clearCartBtn.addEventListener("click", clearCart);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!productModalBackdrop.hidden) closeProductModal();
      else if (cartDrawer.classList.contains("open")) closeCart();
    }
  });

  // Init
  footerYear.textContent = String(new Date().getFullYear());
  renderHeroMiniGrid();
  renderCategoryPills();
  renderCatalog();
  renderCart();
})();
