(() => {
  'use strict';

  const key = 'boliviamar_demo_v2';
  const roleKey = 'boliviamar_role_v1';
  const cartKey = 'boliviamar_cart_v1';

  const seed = () => ({
    categorias: [
      { id: 1, nombre: 'Juguetes didácticos', descripcion: 'Aprendizaje y motricidad' },
      { id: 2, nombre: 'Rompecabezas', descripcion: 'Lógica y concentración' },
      { id: 3, nombre: 'Material sensorial', descripcion: 'Desarrollo sensorial' },
      { id: 4, nombre: 'Juegos de mesa', descripcion: 'Juego colaborativo' }
    ],
    almacenes: [
      { id: 1, nombre: 'Almacén Central', ubicacion: 'La Paz' },
      { id: 2, nombre: 'Almacén El Alto', ubicacion: 'El Alto' },
      { id: 3, nombre: 'Almacén Cochabamba', ubicacion: 'Cochabamba' }
    ],
    proveedores: [
      { id: 1, nombre: 'Distribuidora Educativa', telefono: '70000001', correo: 'demo1@example.com' },
      { id: 2, nombre: 'Juguetes Bolivia', telefono: '70000002', correo: 'demo2@example.com' }
    ],
    productos: [
      { id: 1, codigo: 'JUG-001', nombre: 'Ábaco de madera', categoriaId: 1, almacenId: 1, stock: 40, minimo: 10, precio: 65 },
      { id: 2, codigo: 'JUG-002', nombre: 'Rompecabezas de animales', categoriaId: 2, almacenId: 1, stock: 26, minimo: 8, precio: 48 },
      { id: 3, codigo: 'JUG-003', nombre: 'Bloques de construcción', categoriaId: 1, almacenId: 2, stock: 12, minimo: 15, precio: 92 },
      { id: 4, codigo: 'JUG-004', nombre: 'Pelotas sensoriales', categoriaId: 3, almacenId: 2, stock: 8, minimo: 10, precio: 35 },
      { id: 5, codigo: 'JUG-005', nombre: 'Memoria de colores', categoriaId: 4, almacenId: 3, stock: 33, minimo: 7, precio: 42 },
      { id: 6, codigo: 'JUG-006', nombre: 'Letras magnéticas', categoriaId: 1, almacenId: 3, stock: 18, minimo: 5, precio: 58 }
    ],
    movimientos: [
      { id: 1, tipo: 'Entrada', productoId: 1, cantidad: 40, almacen: 'Almacén Central', fecha: '2026-11-01', detalle: 'Inventario inicial' },
      { id: 2, tipo: 'Entrada', productoId: 2, cantidad: 26, almacen: 'Almacén Central', fecha: '2026-11-02', detalle: 'Inventario inicial' },
      { id: 3, tipo: 'Salida', productoId: 3, cantidad: 3, almacen: 'Almacén El Alto', fecha: '2026-11-03', detalle: 'Venta de demostración' }
    ]
  });

  let state;
  try {
    state = JSON.parse(localStorage.getItem(key)) || seed();
  } catch {
    state = seed();
  }

  let currentRole = 'clienta';
  try {
    const savedRole = localStorage.getItem(roleKey);
    if (savedRole === 'admin' || savedRole === 'clienta') currentRole = savedRole;
  } catch {}

  let cart = [];
  try {
    cart = JSON.parse(localStorage.getItem(cartKey)) || [];
  } catch {
    cart = [];
  }

  let storeState = { search: '', catId: 'all', sort: 'nombre' };

  const adminRoutes = new Set([
    'dashboard', 'productos', 'categorias', 'almacenes', 'proveedores',
    'entradas', 'salidas', 'transferencias', 'kardex', 'alertas', 'reportes'
  ]);

  const isAdmin = () => currentRole === 'admin';

  const save = () => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {
      toast('No se pudo guardar en este navegador');
    }
  };

  const saveCart = () => {
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {}
  };

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const fmt = n => Number(n || 0).toLocaleString('es-BO');
  const money = n => 'Bs ' + Number(n || 0).toFixed(2);
  const byId = (type, id) => state[type].find(x => x.id === Number(id));
  const productName = id => byId('productos', id)?.nombre || 'Producto eliminado';
  const catName = id => byId('categorias', id)?.nombre || 'Sin categoría';
  const almName = id => byId('almacenes', id)?.nombre || 'Sin almacén';
  const stockTotal = () => state.productos.reduce((a, p) => a + Number(p.stock), 0);
  const alerts = () => state.productos.filter(p => p.stock <= p.minimo);
  const icon = n => '<i class="bi bi-' + n + '"></i>';

  const app = document.querySelector('#app');

  function toast(txt) {
    const t = document.querySelector('#toast');
    t.textContent = txt;
    t.style.display = 'block';
    clearTimeout(window.toastTimer);
    window.toastTimer = setTimeout(() => { t.style.display = 'none'; }, 2900);
  }

  function applyRole(role, silent = false) {
    currentRole = role === 'admin' ? 'admin' : 'clienta';
    try {
      localStorage.setItem(roleKey, currentRole);
    } catch {}
    document.body.classList.toggle('role-admin', isAdmin());
    const authLabel = document.getElementById('auth-label');
    const authBtn = document.getElementById('auth-btn');
    if (authLabel) authLabel.textContent = isAdmin() ? 'Administrador' : 'Clienta';
    if (authBtn) {
      const ico = authBtn.querySelector('i');
      if (ico) ico.className = isAdmin() ? 'bi bi-shield-check' : 'bi bi-person-circle';
    }
    if (!silent) {
      toast(isAdmin() ? 'Sesión iniciada como Administrador' : 'Sesión cambiada a Clienta');
    }
    render();
  }

  function openLoginModal(presetRole = currentRole) {
    let selected = presetRole === 'admin' ? 'admin' : 'clienta';
    const modal = showModal(`
      <div class="modalhead">
        <h2>${icon('person-badge')} Acceso por rango</h2>
        <button class="xclose" data-close aria-label="Cerrar">×</button>
      </div>
      <p class="hint">Selecciona el rango o inicia sesión con tus credenciales de demostración.</p>
      <div class="role-switch-grid">
        <button type="button" class="role-option ${selected === 'clienta' ? 'selected' : ''}" data-pick-role="clienta">
          <strong>🛍️ Clienta</strong>
          <small>Acceso a Inicio, Tienda virtual y Documentación.</small>
        </button>
        <button type="button" class="role-option ${selected === 'admin' ? 'selected' : ''}" data-pick-role="admin">
          <strong>🛡️ Administrador</strong>
          <small>Panel administrativo, Inventario, Operaciones y edición completa.</small>
        </button>
      </div>
      <form id="login-form">
        <div class="form-grid">
          <div class="field">
            <label>Usuario o correo</label>
            <input name="user" id="login-user" required value="${selected === 'admin' ? 'admin' : 'clienta'}">
          </div>
          <div class="field">
            <label>Contraseña</label>
            <input name="pass" id="login-pass" type="password" required value="${selected === 'admin' ? 'admin123' : 'clienta123'}">
          </div>
        </div>
        <div class="auth-credentials-box">
          <strong>Credenciales demo:</strong><br>
          • <b>Clienta:</b> usuario <code>clienta</code> · clave <code>clienta123</code><br>
          • <b>Administrador:</b> usuario <code>admin</code> · clave <code>admin123</code>
        </div>
        <div class="hero-buttons">
          <button class="btn btn-purple" type="submit">${icon('box-arrow-in-right')} Ingresar</button>
          <button class="btn btn-light" type="button" data-close>Cancelar</button>
        </div>
      </form>
    `);

    modal.querySelectorAll('[data-pick-role]').forEach(btn => {
      btn.addEventListener('click', () => {
        selected = btn.dataset.pickRole;
        modal.querySelectorAll('[data-pick-role]').forEach(b => b.classList.toggle('selected', b === btn));
        modal.querySelector('#login-user').value = selected === 'admin' ? 'admin' : 'clienta';
        modal.querySelector('#login-pass').value = selected === 'admin' ? 'admin123' : 'clienta123';
      });
    });

    modal.querySelector('#login-form').addEventListener('submit', e => {
      e.preventDefault();
      const u = modal.querySelector('#login-user').value.trim().toLowerCase();
      const p = modal.querySelector('#login-pass').value;
      if ((u === 'admin' || u === 'admin@boliviamar.bo') && p === 'admin123') {
        modal.remove();
        applyRole('admin');
      } else if ((u === 'clienta' || u === 'cliente' || u === 'clienta@boliviamar.bo') && p === 'clienta123') {
        modal.remove();
        applyRole('clienta');
      } else {
        toast('Usuario o contraseña incorrectos');
      }
    });
  }

  function button(title, route) {
    return '<a class="btn btn-purple" href="#' + route + '">' + title + '</a>';
  }

  function layout(page, content) {
    const items = [
      ['dashboard', 'speedometer2', 'Resumen'],
      ['productos', 'box-seam', 'Productos'],
      ['categorias', 'tags', 'Categorías'],
      ['almacenes', 'houses', 'Almacenes'],
      ['proveedores', 'truck', 'Proveedores'],
      ['entradas', 'box-arrow-in-down', 'Entradas'],
      ['salidas', 'box-arrow-up-right', 'Salidas'],
      ['transferencias', 'arrow-left-right', 'Transferencias'],
      ['kardex', 'journal-text', 'Kardex'],
      ['alertas', 'bell', 'Alertas'],
      ['reportes', 'bar-chart', 'Reportes']
    ];
    return '<div class="wrap layout"><aside class="side">' +
      items.map(([id, ic, txt]) => '<a href="#' + id + '" class="' + (page === id ? 'active' : '') + '">' + icon(ic) + ' ' + txt + '</a>').join('') +
      '<a href="informe.html">' + icon('book') + ' Informe académico</a></aside><div>' + content + '</div></div>';
  }

  function title(t, sub, action = '') {
    return '<div class="page-heading"><div><h1>' + t + '</h1><p>' + sub + '</p></div>' + action + '</div>';
  }

  function card(t, c) {
    return '<div class="cardx"><h2 class="panel-title">' + t + '</h2>' + c + '</div>';
  }

  function table(headers, rows) {
    return '<div class="table-wrap"><table class="table table-hover"><thead><tr>' +
      headers.map(x => '<th>' + x + '</th>').join('') +
      '</tr></thead><tbody>' +
      (rows.length ? rows.join('') : '<tr><td colspan="' + headers.length + '"><div class="empty">No hay registros todavía.</div></td></tr>') +
      '</tbody></table></div>';
  }

  function row(arr) {
    return '<tr>' + arr.map(v => '<td>' + v + '</td>').join('') + '</tr>';
  }

  function productOptions() {
    return state.productos.map(p => '<option value="' + p.id + '">' + esc(p.codigo + ' · ' + p.nombre) + ' (stock ' + p.stock + ')</option>').join('');
  }

  function selectOptions(type, selected) {
    return state[type].map(x => '<option value="' + x.id + '" ' + (x.id == selected ? 'selected' : '') + '>' + esc(x.nombre) + '</option>').join('');
  }

  function actions(type, id) {
    if (!isAdmin()) return '<span class="hint">Solo lectura</span>';
    return '<span class="actions"><button class="btn-smx" data-edit="' + type + '" data-id="' + id + '">Editar</button><button class="btn-smx danger" data-remove="' + type + '" data-id="' + id + '">Eliminar</button></span>';
  }

  function productEmoji(p) {
    const txt = (p.nombre + ' ' + catName(p.categoriaId)).toLowerCase();
    if (txt.includes('ábaco') || txt.includes('abaco')) return '🧮';
    if (txt.includes('rompecabeza')) return '🧩';
    if (txt.includes('bloque')) return '🧱';
    if (txt.includes('pelota')) return '⚽';
    if (txt.includes('memoria') || txt.includes('color')) return '🎨';
    if (txt.includes('letra')) return '🔤';
    if (txt.includes('cuaderno') || txt.includes('libro')) return '📓';
    if (txt.includes('lápiz') || txt.includes('lapiz') || txt.includes('escolar')) return '✏️';
    return '🧸';
  }

  function cartCount() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function addToCart(productId) {
    const p = byId('productos', productId);
    if (!p || p.stock <= 0) {
      toast('Producto sin existencias disponibles');
      return;
    }
    const existing = cart.find(i => i.id === p.id);
    if (existing) {
      if (existing.qty >= p.stock) {
        toast('Alcanzaste el stock disponible de este producto');
        return;
      }
      existing.qty += 1;
    } else {
      cart.push({ id: p.id, qty: 1 });
    }
    saveCart();
    render();
    toast('Agregado al carrito: ' + p.nombre);
  }

  function openProductDetail(productId) {
    const p = byId('productos', productId);
    if (!p) return;
    const stockBadge = p.stock <= 0
      ? '<span class="pill bad">Agotado</span>'
      : p.stock <= p.minimo
        ? '<span class="pill warn">Últimas unidades (' + fmt(p.stock) + ')</span>'
        : '<span class="pill">Disponible (' + fmt(p.stock) + ' uds.)</span>';

    const modal = showModal(`
      <div class="modalhead">
        <h2>${productEmoji(p)} ${esc(p.nombre)}</h2>
        <button class="xclose" data-close aria-label="Cerrar">×</button>
      </div>
      <div class="product-detail-body">
        <p class="hint">Código SKU: <b>${esc(p.codigo)}</b> · Categoría: <b>${esc(catName(p.categoriaId))}</b></p>
        <p>Ubicación disponible: <b>${esc(almName(p.almacenId))}</b></p>
        <p>Estado de stock: ${stockBadge}</p>
        <p style="font-size:24px;font-weight:900;color:#c7abff;margin:14px 0">${money(p.precio)}</p>
      </div>
      <div class="hero-buttons">
        <button class="btn btn-purple" type="button" id="detail-add-cart" ${p.stock <= 0 ? 'disabled' : ''}>${icon('cart-plus')} Agregar al carrito</button>
        <button class="btn btn-light" type="button" data-close>Cerrar</button>
      </div>
    `);

    modal.querySelector('#detail-add-cart')?.addEventListener('click', () => {
      addToCart(p.id);
      modal.remove();
    });
  }

  function openCartModal() {
    const validItems = cart
      .map(item => ({ item, product: byId('productos', item.id) }))
      .filter(x => x.product && x.product.stock > 0);

    const total = validItems.reduce((sum, { item, product }) => sum + item.qty * product.precio, 0);

    const modal = showModal(`
      <div class="modalhead">
        <h2>${icon('cart3')} Carrito de compras</h2>
        <button class="xclose" data-close aria-label="Cerrar">×</button>
      </div>
      ${validItems.length ? `
        <div class="cart-list">
          ${validItems.map(({ item, product }) => `
            <div class="cart-item">
              <div>
                <strong>${productEmoji(product)} ${esc(product.nombre)}</strong>
                <div class="hint">${money(product.precio)} c/u · Stock: ${fmt(product.stock)}</div>
              </div>
              <div class="cart-qty">
                <button type="button" data-cart-dec="${product.id}">−</button>
                <span>${item.qty}</span>
                <button type="button" data-cart-inc="${product.id}">+</button>
                <button type="button" data-cart-del="${product.id}" title="Quitar">🗑</button>
              </div>
            </div>
          `).join('')}
        </div>
        <div class="cart-summary">
          <div>
            <span class="hint">Total estimado</span>
            <div style="font-size:22px;font-weight:900;color:#c7abff">${money(total)}</div>
          </div>
          <div class="hero-buttons" style="margin-top:0">
            <button class="btn btn-purple" type="button" id="checkout-btn">${icon('bag-check')} Confirmar pedido</button>
          </div>
        </div>
      ` : '<div class="empty">Tu carrito está vacío. Agrega productos desde la tienda virtual.</div>'}
    `);

    modal.querySelectorAll('[data-cart-inc]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.cartInc);
        const p = byId('productos', id);
        const entry = cart.find(i => i.id === id);
        if (entry && p && entry.qty < p.stock) {
          entry.qty += 1;
          saveCart();
          openCartModal();
          render();
        } else {
          toast('Stock máximo alcanzado');
        }
      });
    });

    modal.querySelectorAll('[data-cart-dec]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.cartDec);
        const entry = cart.find(i => i.id === id);
        if (entry) {
          entry.qty -= 1;
          if (entry.qty <= 0) cart = cart.filter(i => i.id !== id);
          saveCart();
          openCartModal();
          render();
        }
      });
    });

    modal.querySelectorAll('[data-cart-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.cartDel);
        cart = cart.filter(i => i.id !== id);
        saveCart();
        openCartModal();
        render();
      });
    });

    modal.querySelector('#checkout-btn')?.addEventListener('click', () => {
      const today = new Date().toISOString().slice(0, 10);
      validItems.forEach(({ item, product }) => {
        const qty = Math.min(item.qty, product.stock);
        if (qty > 0) {
          product.stock -= qty;
          state.movimientos.push({
            id: nextId('movimientos'),
            tipo: 'Salida',
            productoId: product.id,
            cantidad: qty,
            almacen: almName(product.almacenId),
            fecha: today,
            detalle: 'Compra en tienda virtual (Clienta)'
          });
        }
      });
      cart = [];
      save();
      saveCart();
      modal.remove();
      render();
      toast('¡Pedido confirmado! Gracias por tu compra en BOLIVIAMAR.');
    });
  }

  function store() {
    let list = state.productos.filter(p => {
      const matchesCat = storeState.catId === 'all' || String(p.categoriaId) === String(storeState.catId);
      const q = storeState.search.trim().toLowerCase();
      const matchesSearch = !q ||
        p.nombre.toLowerCase().includes(q) ||
        p.codigo.toLowerCase().includes(q) ||
        catName(p.categoriaId).toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    if (storeState.sort === 'precio-asc') list.sort((a, b) => a.precio - b.precio);
    else if (storeState.sort === 'precio-desc') list.sort((a, b) => b.precio - a.precio);
    else if (storeState.sort === 'stock') list.sort((a, b) => b.stock - a.stock);
    else list.sort((a, b) => a.nombre.localeCompare(b.nombre));

    const chips = [
      '<button type="button" class="store-chip ' + (storeState.catId === 'all' ? 'active' : '') + '" data-store-cat="all">Todos (' + state.productos.length + ')</button>',
      ...state.categorias.map(c => {
        const count = state.productos.filter(p => p.categoriaId === c.id).length;
        return '<button type="button" class="store-chip ' + (String(storeState.catId) === String(c.id) ? 'active' : '') + '" data-store-cat="' + c.id + '">' + esc(c.nombre) + ' (' + count + ')</button>';
      })
    ].join('');

    const cards = list.length ? list.map(p => {
      const badge = p.stock <= 0
        ? '<span class="pill bad product-stock-pill">Agotado</span>'
        : p.stock <= p.minimo
          ? '<span class="pill warn product-stock-pill">Últimas ' + fmt(p.stock) + '</span>'
          : '<span class="pill product-stock-pill">' + fmt(p.stock) + ' disp.</span>';

      return `
        <article class="product-card">
          <div class="product-visual">
            <span class="product-sku">${esc(p.codigo)}</span>
            ${badge}
            <span aria-hidden="true">${productEmoji(p)}</span>
          </div>
          <div class="product-body">
            <span class="product-cat">${esc(catName(p.categoriaId))}</span>
            <h3 class="product-title">${esc(p.nombre)}</h3>
            <p class="product-meta">${icon('geo-alt')} ${esc(almName(p.almacenId))}</p>
            <div class="product-footer">
              <span class="product-price">${money(p.precio)}</span>
              <div class="product-actions">
                <button type="button" class="btn-smx" data-detail="${p.id}">Detalle</button>
                <button type="button" class="btn btn-purple" style="padding:7px 12px;font-size:12px" data-add-cart="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>${icon('cart-plus')} Agregar</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('') : '<div class="cardx empty">No se encontraron productos con ese filtro.</div>';

    return `
      <div class="wrap">
        ${title(
          'Tienda Virtual BOLIVIAMAR',
          'Explora juguetes didácticos y artículos disponibles en línea',
          '<button type="button" class="btn btn-purple store-cart-btn" id="open-cart">' + icon('cart3') + ' Carrito <span class="cart-badge">' + cartCount() + '</span></button>'
        )}
        <div class="store-toolbar">
          <input id="store-search" type="search" placeholder="Buscar producto, código o categoría..." value="${esc(storeState.search)}">
          <select id="store-sort" aria-label="Ordenar productos">
            <option value="nombre" ${storeState.sort === 'nombre' ? 'selected' : ''}>Ordenar: Nombre (A-Z)</option>
            <option value="precio-asc" ${storeState.sort === 'precio-asc' ? 'selected' : ''}>Precio: Menor a mayor</option>
            <option value="precio-desc" ${storeState.sort === 'precio-desc' ? 'selected' : ''}>Precio: Mayor a menor</option>
            <option value="stock" ${storeState.sort === 'stock' ? 'selected' : ''}>Mayor disponibilidad</option>
          </select>
        </div>
        <div class="store-chips">${chips}</div>
        <div class="store-grid">${cards}</div>
      </div>
    `;
  }

  function accessDenied(page) {
    return `
      <div class="wrap">
        <div class="cardx" style="max-width:620px;margin:40px auto;text-align:center;padding:38px 28px">
          <div style="font-size:48px;margin-bottom:12px">🛡️</div>
          <h2 class="panel-title">Sección exclusiva de Administrador</h2>
          <p class="hint" style="margin-bottom:22px">
            Has ingresado con el rango de <b>Clienta</b>. Para acceder a <b>${esc(page)}</b> y modificar el inventario, inicia sesión como <b>Administrador</b>.
          </p>
          <div class="hero-buttons" style="justify-content:center">
            <button type="button" class="btn btn-purple" id="open-login-btn">${icon('shield-lock')} Iniciar sesión como Administrador</button>
            <a href="#tienda" class="outline-purple">${icon('shop')} Ir a la tienda virtual</a>
          </div>
        </div>
      </div>
    `;
  }

  function home() {
    const primaryCta = isAdmin()
      ? button(icon('speedometer2') + ' Explorar inventario', 'dashboard') + button(icon('shop') + ' Ver tienda virtual', 'tienda')
      : button(icon('shop') + ' Explorar tienda virtual', 'tienda');

    return `<div class="wrap bv-landing"><section class="hero bv-hero"><div class="bv-intro"><span class="eyebrow">✦ Proyecto universitario de Análisis y Diseño de Sistemas</span><h1>Un mundo de <span class="gradient-text">juguetes</span>, un inventario inteligente.</h1><div class="bv-line"></div><h2 class="bv-company">BOLIVIAMAR S.R.L.</h2><p>Descubre una nueva forma de gestionar juguetes didácticos: productos, categorías, almacenes, entradas, salidas, transferencias y reportes en un solo lugar.</p><div class="hero-buttons">${primaryCta}<a href="informe.html" class="outline-purple">${icon('journal-richtext')} Ver informe académico</a></div><div class="bv-micro">✦ Organización &nbsp; ✦ Creatividad &nbsp; ✦ Control</div></div><div class="bv-playground" aria-label="Escena animada de juguetes didácticos"><div class="bv-orbit bv-orbit-one"></div><div class="bv-orbit bv-orbit-two"></div><div class="bv-spark bv-spark-one">✦</div><div class="bv-spark bv-spark-two">✧</div><div class="bv-toy bv-toy-bear" aria-hidden="true">🧸</div><div class="bv-toy bv-toy-block" aria-hidden="true">🧩</div><div class="bv-toy bv-toy-rocket" aria-hidden="true">🚀</div><div class="bv-toy bv-toy-ball" aria-hidden="true">⚽</div><div class="bv-stage"><div class="bv-stage-glow"></div><div class="bv-stage-title">¡El inventario cobra vida!</div><div class="bv-stage-subtitle">Explora, organiza y descubre</div></div><div class="bv-stats"><div><strong>${state.productos.length}</strong><span>Productos</span></div><div><strong>${stockTotal()}</strong><span>Unidades</span></div><div><strong>${state.almacenes.length}</strong><span>Almacenes</span></div><div><strong>${state.movimientos.length}</strong><span>Movimientos</span></div></div></div></section><section class="bv-features"><div class="bv-section-head"><span>TODO EN UN SOLO SISTEMA</span><h2>Gestiona cada movimiento con facilidad</h2></div><div class="info-grid">${[['boxes', 'Productos', 'Consulta los juguetes y sus existencias.'], ['arrow-left-right', 'Movimientos', 'Registra entradas, salidas y transferencias.'], ['file-earmark-bar-graph', 'Reportes', 'Visualiza indicadores e historial del inventario.']].map(([ic, t, d]) => `<div class="cardx"><div class="bv-feature-icon">${icon(ic)}</div><h3>${t}</h3><p>${d}</p></div>`).join('')}</div></section></div>`;
  }

  function dashboard() {
    const k = [['boxes', 'Productos', state.productos.length], ['tags', 'Categorías', state.categorias.length], ['houses', 'Almacenes', state.almacenes.length], ['box-seam', 'Unidades disponibles', stockTotal()]];
    const kpis = '<div class="kpis">' + k.map(([i, n, v]) => '<div class="kpi">' + icon(i) + '<strong>' + fmt(v) + '</strong><small>' + n + '</small></div>').join('') + '</div>';
    const mx = Math.max(1, ...state.productos.map(p => p.stock));
    const chart = state.productos.map(p => '<div class="chartbar"><label title="' + esc(p.nombre) + '">' + esc(p.nombre) + '</label><div class="bar-bg"><div class="bar-fill" style="width:' + Math.round(p.stock / mx * 100) + '%"></div></div><span>' + p.stock + '</span></div>').join('');
    const movement = table(['Fecha', 'Tipo', 'Producto', 'Cantidad'], state.movimientos.slice(-5).reverse().map(m => row([esc(m.fecha), esc(m.tipo), esc(productName(m.productoId)), fmt(m.cantidad)])));
    const contact = '<div class="cardx contact"><h2 class="panel-title">' + icon('person-vcard') + ' Información de contacto</h2><h3 style="font-weight:800;font-size:18px">Juan Vargas</h3><p>' + icon('geo-alt') + ' <b>Dirección:</b> Calle Uyustus esq. Angelica Ascui Nro. 489, Zona Callampaya</p><p>' + icon('envelope') + ' <b>Correo:</b> juanvargas2@gmail.com</p><p>' + icon('telephone') + ' <b>Teléfono:</b> 67166201</p></div>';
    return layout('dashboard', title('Panel de Control Ejecutivo', 'Resumen actualizado de la demostración', '<span class="badge-demo">MODO DEMO</span>') + kpis + '<div class="hero-buttons" style="margin:0 0 20px">' + button('+ Nueva entrada', 'entradas') + ' ' + button('+ Nueva salida', 'salidas') + ' ' + button('Transferir', 'transferencias') + '</div><div class="split"><div>' + card('Existencias por producto', chart || '<p>Sin productos.</p>') + '<div style="height:19px"></div>' + card('Últimos movimientos', movement) + '</div><div>' + contact + '<div style="height:19px"></div>' + card('Alertas de stock', alerts().length ? alerts().map(p => '<p><span class="pill warn">Stock bajo</span> ' + esc(p.nombre) + ' · ' + p.stock + ' unidades</p>').join('') : '<p class="pill">Sin alertas</p>') + '</div></div>');
  }

  const types = {
    productos: {
      heading: 'Productos',
      desc: 'Catálogo de juguetes y existencias',
      headers: ['Código', 'Producto', 'Categoría', 'Almacén', 'Stock', 'Precio', 'Acciones'],
      fields: [['codigo', 'Código', 'text', true], ['nombre', 'Nombre', 'text', true], ['categoriaId', 'Categoría', 'categorias', true], ['almacenId', 'Almacén', 'almacenes', true], ['stock', 'Stock inicial', 'number', true], ['minimo', 'Stock mínimo', 'number', true], ['precio', 'Precio (Bs)', 'number', true]]
    },
    categorias: {
      heading: 'Categorías',
      desc: 'Organización del catálogo de juguetes',
      headers: ['Categoría', 'Descripción', 'Productos', 'Acciones'],
      fields: [['nombre', 'Nombre', 'text', true], ['descripcion', 'Descripción', 'text', false]]
    },
    almacenes: {
      heading: 'Almacenes',
      desc: 'Ubicaciones del inventario',
      headers: ['Almacén', 'Ubicación', 'Productos', 'Acciones'],
      fields: [['nombre', 'Nombre', 'text', true], ['ubicacion', 'Ubicación', 'text', true]]
    },
    proveedores: {
      heading: 'Proveedores',
      desc: 'Directorio de proveedores ficticios',
      headers: ['Proveedor', 'Teléfono', 'Correo', 'Acciones'],
      fields: [['nombre', 'Nombre', 'text', true], ['telefono', 'Teléfono', 'tel', false], ['correo', 'Correo', 'email', false]]
    }
  };

  function resource(t) {
    const cfg = types[t];
    let search = window.searchText || '';
    let arr = state[t].filter(o => JSON.stringify(o).toLowerCase().includes(search.toLowerCase()));
    let rows = arr.map(x => {
      if (t === 'productos') return row([esc(x.codigo), '<b>' + esc(x.nombre) + '</b>', esc(catName(x.categoriaId)), esc(almName(x.almacenId)), '<span class="pill ' + (x.stock <= x.minimo ? 'warn' : '') + '">' + fmt(x.stock) + '</span>', money(x.precio), actions(t, x.id)]);
      if (t === 'categorias') return row([esc(x.nombre), esc(x.descripcion), state.productos.filter(p => p.categoriaId === x.id).length, actions(t, x.id)]);
      if (t === 'almacenes') return row([esc(x.nombre), esc(x.ubicacion), state.productos.filter(p => p.almacenId === x.id).length, actions(t, x.id)]);
      return row([esc(x.nombre), esc(x.telefono), esc(x.correo), actions(t, x.id)]);
    });
    const newBtn = isAdmin() ? '<button class="btn btn-purple" data-new="' + t + '">' + icon('plus') + ' Nuevo registro</button>' : '';
    return layout(t, title(cfg.heading, cfg.desc, newBtn) + card('Listado de ' + cfg.heading.toLowerCase(), '<div class="tools"><input id="search" placeholder="Buscar por nombre u otros datos..." value="' + esc(search) + '"><span class="hint">' + arr.length + ' registros</span></div><div id="data-table">' + table(cfg.headers, rows) + '</div>'));
  }

  function formField([name, label, type, required], data) {
    let val = data?.[name] ?? '';
    let inp = (['categorias', 'almacenes'].includes(type))
      ? '<select name="' + name + '" required><option value="">Seleccionar...</option>' + selectOptions(type, val) + '</select>'
      : '<input name="' + name + '" type="' + type + '" value="' + esc(val) + '" ' + (required ? 'required' : '') + ' ' + (type === 'number' ? 'min="0" step="' + (name === 'precio' ? '0.01' : '1') + '"' : '') + '>';
    return '<div class="field"><label>' + label + '</label>' + inp + '</div>';
  }

  function showModal(html) {
    document.querySelectorAll('.modal-back').forEach(x => x.remove());
    let div = document.createElement('div');
    div.className = 'modal-back';
    div.innerHTML = '<div class="modalbox" role="dialog" aria-modal="true">' + html + '</div>';
    div.addEventListener('click', e => { if (e.target === div) div.remove(); });
    document.body.append(div);
    div.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => div.remove()));
    return div;
  }

  function resourceForm(t, id) {
    if (!isAdmin()) {
      toast('Solo el Administrador puede modificar registros');
      openLoginModal('admin');
      return;
    }
    const cfg = types[t];
    let obj = id ? byId(t, id) : null;
    const modal = showModal('<div class="modalhead"><h2>' + (obj ? 'Editar' : 'Nuevo') + ' · ' + cfg.heading + '</h2><button class="xclose" data-close aria-label="Cerrar">×</button></div><form id="edit-form"><div class="form-grid">' + cfg.fields.map(f => formField(f, obj)).join('') + '</div><div class="hero-buttons"><button class="btn btn-purple" type="submit">Guardar cambios</button><button class="btn btn-light" type="button" data-close>Cancelar</button></div></form>');
    modal.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      let form = new FormData(e.target), d = {};
      cfg.fields.forEach(([name, , type]) => {
        d[name] = type === 'number' || ['categorias', 'almacenes'].includes(type) ? Number(form.get(name)) : String(form.get(name)).trim();
      });
      if (t === 'productos' && state.productos.some(x => x.codigo.toLowerCase() === d.codigo.toLowerCase() && x.id !== id)) {
        toast('El código ya existe');
        return;
      }
      if (obj) Object.assign(obj, d);
      else state[t].push({ id: nextId(t), ...d });
      save();
      modal.remove();
      render();
      toast('Registro guardado correctamente');
    });
  }

  function nextId(t) {
    return Math.max(0, ...state[t].map(x => x.id)) + 1;
  }

  function remove(t, id) {
    if (!isAdmin()) {
      toast('Solo el Administrador puede eliminar registros');
      openLoginModal('admin');
      return;
    }
    if (t === 'categorias' && state.productos.some(p => p.categoriaId === id) || t === 'almacenes' && state.productos.some(p => p.almacenId === id)) {
      toast('No se puede eliminar: tiene productos asociados');
      return;
    }
    if (!confirm('¿Eliminar este registro de demostración?')) return;
    state[t] = state[t].filter(x => x.id !== id);
    save();
    render();
    toast('Registro eliminado');
  }

  function movements(type) {
    let isTrans = type === 'transferencias', isEnt = type === 'entradas', name = isTrans ? 'Transferencias' : isEnt ? 'Entradas' : 'Salidas';
    let rows = state.movimientos.filter(m => m.tipo === (isTrans ? 'Transferencia' : isEnt ? 'Entrada' : 'Salida')).slice().reverse().map(m => row([esc(m.fecha), esc(productName(m.productoId)), fmt(m.cantidad), esc(m.almacen), esc(m.detalle)]));
    const btn = isAdmin() ? '<button class="btn btn-purple" data-movement="' + type + '">' + icon('plus') + ' Registrar ' + (isTrans ? 'transferencia' : isEnt ? 'entrada' : 'salida') + '</button>' : '';
    return layout(type, title(name, 'Registro de movimientos del inventario', btn) + card('Historial de ' + name.toLowerCase(), table(['Fecha', 'Producto', 'Cantidad', 'Almacén', 'Observaciones'], rows)));
  }

  function movementForm(type) {
    if (!isAdmin()) {
      toast('Solo el Administrador puede registrar movimientos');
      openLoginModal('admin');
      return;
    }
    if (!state.productos.length) {
      toast('Primero agrega un producto');
      return;
    }
    let isTrans = type === 'transferencias', isEnt = type === 'entradas';
    let modal = showModal('<div class="modalhead"><h2>Registrar ' + (isTrans ? 'transferencia' : isEnt ? 'entrada' : 'salida') + '</h2><button class="xclose" data-close>×</button></div><p class="hint">Simulación académica, sin servidor.</p><form id="movement-form"><div class="form-grid"><div class="field full"><label>Producto</label><select name="productoId" required>' + productOptions() + '</select></div><div class="field"><label>Cantidad</label><input type="number" name="cantidad" min="1" step="1" required value="1"></div>' + (isTrans ? '<div class="field"><label>Almacén destino</label><select name="destino" required>' + selectOptions('almacenes') + '</select></div>' : '') + '<div class="field full"><label>Observaciones</label><input name="detalle" placeholder="Observación opcional" maxlength="250"></div></div><div class="hero-buttons"><button class="btn btn-purple">Registrar movimiento</button></div></form>');
    modal.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      let f = new FormData(e.target), p = byId('productos', Number(f.get('productoId'))), q = Number(f.get('cantidad')), dest = Number(f.get('destino'));
      if (!p || !Number.isSafeInteger(q) || q <= 0) { toast('Datos no válidos'); return; }
      if (!isEnt && q > p.stock) { toast('Stock insuficiente para registrar la operación'); return; }
      if (isTrans && dest === p.almacenId) { toast('Selecciona un almacén distinto al actual'); return; }
      let from = almName(p.almacenId);
      if (isTrans) p.almacenId = dest;
      else p.stock += isEnt ? q : -q;
      state.movimientos.push({
        id: nextId('movimientos'),
        tipo: isTrans ? 'Transferencia' : isEnt ? 'Entrada' : 'Salida',
        productoId: p.id,
        cantidad: q,
        almacen: isTrans ? from + ' → ' + almName(dest) : from,
        fecha: new Date().toISOString().slice(0, 10),
        detalle: String(f.get('detalle') || 'Movimiento de demostración')
      });
      save();
      modal.remove();
      render();
      toast('Movimiento registrado');
    });
  }

  function kardex() {
    let rows = state.movimientos.slice().reverse().map(m => row([esc(m.fecha), '<span class="pill ' + (m.tipo === 'Salida' ? 'warn' : '') + '">' + esc(m.tipo) + '</span>', esc(productName(m.productoId)), fmt(m.cantidad), esc(m.almacen), esc(m.detalle)]));
    return layout('kardex', title('Kardex de movimientos', 'Trazabilidad de las operaciones registradas') + card('Historial completo', table(['Fecha', 'Tipo', 'Producto', 'Cantidad', 'Ubicación', 'Observación'], rows)));
  }

  function alertPage() {
    return layout('alertas', title('Alertas de inventario', 'Productos con existencias iguales o inferiores al mínimo') + card('Control de stock', table(['Código', 'Producto', 'Stock actual', 'Mínimo', 'Estado'], alerts().map(p => row([esc(p.codigo), esc(p.nombre), fmt(p.stock), fmt(p.minimo), '<span class="pill warn">Reponer</span>'])))));
  }

  function reports() {
    let total = state.productos.reduce((a, p) => a + p.stock * p.precio, 0);
    let entradas = state.movimientos.filter(m => m.tipo === 'Entrada').reduce((a, m) => a + m.cantidad, 0);
    let salidas = state.movimientos.filter(m => m.tipo === 'Salida').reduce((a, m) => a + m.cantidad, 0);
    return layout('reportes', title('Reportes de inventario', 'Resumen calculado a partir de los datos locales', '<button class="btn btn-outline-primary" id="export-csv">' + icon('download') + ' Exportar productos CSV</button>') + '<div class="kpis">' + [['cash', 'Valor estimado', money(total)], ['box-arrow-in-down', 'Unidades ingresadas', fmt(entradas)], ['box-arrow-up-right', 'Unidades retiradas', fmt(salidas)], ['exclamation-circle', 'Alertas', fmt(alerts().length)]].map(([i, k, v]) => '<div class="kpi">' + icon(i) + '<strong style="font-size:21px">' + v + '</strong><small>' + k + '</small></div>').join('') + '</div>' + card('Resumen por almacén', table(['Almacén', 'Productos', 'Unidades', 'Valor aproximado'], state.almacenes.map(a => { const ps = state.productos.filter(p => p.almacenId === a.id); return row([esc(a.nombre), ps.length, fmt(ps.reduce((t, p) => t + p.stock, 0)), money(ps.reduce((t, p) => t + p.stock * p.precio, 0))]); }))) + '<p class="hint mt-3">Los precios y existencias son ficticios y no representan el inventario real de la empresa.</p>');
  }

  function exportCSV() {
    if (!isAdmin()) {
      toast('Solo el Administrador puede exportar reportes');
      return;
    }
    const header = ['Código', 'Producto', 'Categoría', 'Almacén', 'Stock', 'Mínimo', 'Precio'];
    const list = [header, ...state.productos.map(p => [p.codigo, p.nombre, catName(p.categoriaId), almName(p.almacenId), p.stock, p.minimo, p.precio])];
    const csv = '\ufeff' + list.map(r => r.map(x => '"' + String(x).replaceAll('"', '""') + '"').join(';')).join('\r\n');
    let a = document.createElement('a'), url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.href = url;
    a.download = 'boliviamar_productos_demo.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function bindStoreEvents() {
    const searchEl = document.querySelector('#store-search');
    if (searchEl) {
      searchEl.addEventListener('input', e => {
        storeState.search = e.target.value;
        const pos = e.target.selectionStart;
        render();
        const next = document.querySelector('#store-search');
        next?.focus();
        next?.setSelectionRange(pos, pos);
      });
    }
    document.querySelector('#store-sort')?.addEventListener('change', e => {
      storeState.sort = e.target.value;
      render();
    });
    document.querySelectorAll('[data-store-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        storeState.catId = btn.dataset.storeCat;
        render();
      });
    });
  }

  function render() {
    const page = (location.hash.slice(1) || 'inicio').split('?')[0];
    if (adminRoutes.has(page) && !isAdmin()) {
      app.innerHTML = accessDenied(page);
      document.querySelector('#open-login-btn')?.addEventListener('click', () => openLoginModal('admin'));
      document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
      return;
    }

    const routes = {
      inicio: home,
      tienda: store,
      dashboard,
      productos: () => resource('productos'),
      categorias: () => resource('categorias'),
      almacenes: () => resource('almacenes'),
      proveedores: () => resource('proveedores'),
      entradas: () => movements('entradas'),
      salidas: () => movements('salidas'),
      transferencias: () => movements('transferencias'),
      kardex,
      alertas: alertPage,
      reportes: reports
    };

    app.innerHTML = (routes[page] || home)();
    document.querySelectorAll('[data-nav]').forEach(a => a.classList.toggle('active', a.dataset.nav === page));
    document.querySelectorAll('.nav-dropdown').forEach(dd => {
      dd.classList.toggle('has-active', Boolean(dd.querySelector('a.active')));
    });

    if (page === 'tienda') bindStoreEvents();

    const search = document.querySelector('#search');
    if (search) {
      search.addEventListener('input', e => {
        window.searchText = e.target.value;
        const sel = e.target.selectionStart;
        app.innerHTML = resource(page).match(/<div class="wrap layout">[\s\S]*/)?.[0] || app.innerHTML;
        document.querySelector('#search')?.focus();
        document.querySelector('#search')?.setSelectionRange(sel, sel);
      });
    }
  }

  window.addEventListener('hashchange', () => {
    window.searchText = '';
    render();
    window.scrollTo(0, 0);
  });

  document.addEventListener('click', e => {
    let el = e.target.closest('[data-new],[data-edit],[data-remove],[data-movement],#export-csv,[data-detail],[data-add-cart],#open-cart,#auth-btn');
    if (!el) return;
    if (el.id === 'auth-btn') openLoginModal();
    else if (el.id === 'open-cart') openCartModal();
    else if (el.dataset.detail) openProductDetail(Number(el.dataset.detail));
    else if (el.dataset.addCart) addToCart(Number(el.dataset.addCart));
    else if (el.dataset.new) resourceForm(el.dataset.new);
    else if (el.dataset.edit) resourceForm(el.dataset.edit, Number(el.dataset.id));
    else if (el.dataset.remove) remove(el.dataset.remove, Number(el.dataset.id));
    else if (el.dataset.movement) movementForm(el.dataset.movement);
    else if (el.id === 'export-csv') exportCSV();
  });

  document.querySelector('#reset-demo').addEventListener('click', () => {
    if (!isAdmin()) {
      toast('Solo el Administrador puede restaurar la demostración');
      return;
    }
    if (confirm('¿Restaurar todos los datos ficticios? Se perderán los cambios guardados en este navegador.')) {
      state = seed();
      save();
      render();
      toast('Demostración restaurada');
    }
  });

  document.querySelector('#toggle-menu').addEventListener('click', () => document.querySelector('#nav').classList.toggle('visible'));
  document.querySelectorAll('#nav a').forEach(a => a.addEventListener('click', () => document.querySelector('#nav').classList.remove('visible')));

  applyRole(currentRole, true);
})();
