/* Mis apps: accesos a las aplicaciones y plataformas instaladas en el TV o el celular (Netflix, Disney+, Prime Video…).
   Se eligen de la lista de apps del equipo, aparecen como fila en el Inicio y, si se quiere, como ícono en la barra lateral.
   Se guarda en este equipo (cada TV o celular tiene sus propias apps). */
(function () {
  'use strict';
  var MV = window.MV, A = MV.A;
  var esc = MV.esc;
  var cache = null;   // lista de apps instaladas (se lee del sistema al abrir el selector)

  function can() { return !!(A && A.installedGames && A.launchGame) && !(MV.device && MV.device.desktop); }
  function list() { return MV.load('myApps', []) || []; }
  function icons() { return MV.load('myAppIcons', {}) || {}; }
  function saveList(l) { MV.save('myApps', l); }
  function installed(refresh) {
    if (cache && !refresh) return cache;
    try { cache = JSON.parse(A.installedGames(true) || '[]') || []; } catch (e) { cache = []; }
    cache.sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'es'); });
    return cache;
  }
  function img(pkg, cls) {
    var ic = icons()[pkg];
    return ic ? '<img class="' + cls + (ic.banner ? ' wide' : '') + '" src="' + esc(ic.img) + '" alt="">' : '<span class="' + cls + ' mono">' + esc((pkg.split('.').pop() || '?').charAt(0).toUpperCase()) + '</span>';
  }
  function changed() { if (MV.hwRedraw) MV.hwRedraw(); MV.rerender(); }

  function tile(a) {
    return '<button class="matile f" data-act="myAppOpen" data-arg="' + esc(a.pkg) + '" data-fid="ma-' + esc(a.pkg) + '" aria-label="Abrir ' + esc(a.name) + '">' +
      '<span class="maimg">' + img(a.pkg, 'maic') + '</span><b>' + esc(a.name) + '</b></button>';
  }

  MV.myApps = {
    can: can,
    /** Fila "Mis apps" del Inicio */
    row: function () {
      if (!can() || (MV.isKids && MV.isKids())) return '';
      var l = list();
      return '<section class="row"><h3>Mis apps' + (l.length ? ' <small>' + l.length + '</small>' : '') + '</h3><div class="strip">' + l.map(tile).join('') +
        '<button class="matile add f" data-act="myAppsPick" data-fid="ma-add"><span class="maimg"><span class="maplus">+</span></span><b>' + (l.length ? 'Agregar' : 'Agregar apps del equipo') + '</b></button></div></section>';
    },
    /** Íconos en la barra lateral (las apps marcadas "en la barra") */
    sideHtml: function () {
      if (!can() || (MV.isKids && MV.isKids())) return '';
      return list().filter(function (a) { return a.side; }).map(function (a) {
        return '<button class="nav ico f" data-act="myAppOpen" data-arg="' + esc(a.pkg) + '" data-fid="na-' + esc(a.pkg) + '">' + img(a.pkg, 'navimg app') + '<span>' + esc(a.name) + '</span></button>';
      }).join('');
    },
    /** Sección del panel Personalizar */
    editorHtml: function (tog) {
      if (!can()) return '<h4 class="hwh">Mis apps</h4><p class="muted">Disponible en la app instalada en el TV o el celular.</p>';
      var l = list();
      return '<h4 class="hwh">Mis apps (instaladas en este equipo)</h4>' +
        l.map(function (a) {
          return '<div class="hwrow"><b>' + esc(a.name) + '</b><small class="muted">En la barra lateral</small>' + tog(!!a.side, 'myAppSide', a.pkg) +
            '<button class="hwb f" data-act="myAppDel" data-arg="' + esc(a.pkg) + '" aria-label="Quitar">✕</button></div>';
        }).join('') +
        '<div class="hwrow"><b>' + (l.length ? 'Agregar más apps' : 'Agrega Netflix, Disney+, Prime Video y cualquier app instalada') + '</b><button class="btn ghost sm f" data-act="myAppsPick">Elegir apps</button></div>';
    }
  };

  function picker() {
    var all = installed(true), mine = {};
    list().forEach(function (a) { mine[a.pkg] = 1; });
    var q = (MV._maQ || '').toLowerCase();
    var shown = all.filter(function (a) { return !q || String(a.name).toLowerCase().indexOf(q) >= 0; });
    return '<h2>Agregar apps</h2><p class="muted">Toca las apps que quieres tener a mano. Aparecen en el Inicio, en la fila «Mis apps».</p>' +
      '<input class="in f" id="maQ" placeholder="Buscar app" value="' + esc(MV._maQ || '') + '" oninput="MV._maQ=this.value;clearTimeout(MV._maT);MV._maT=setTimeout(function(){MV.ACT.myAppsPick(true)},250)">' +
      '<div class="magrid">' + shown.map(function (a) {
        var on = !!mine[a.pkg];
        return '<button class="mapick f' + (on ? ' on' : '') + '" data-act="myAppToggle" data-arg="' + esc(a.pkg) + '" aria-pressed="' + on + '">' +
          '<span class="maimg">' + (a.img ? '<img class="maic' + (a.banner ? ' wide' : '') + '" src="' + esc(a.img) + '" alt="">' : '') + '</span><b>' + esc(a.name) + '</b>' +
          '<i class="mack" aria-hidden="true">' + (on ? '✓' : '+') + '</i></button>';
      }).join('') + (shown.length ? '' : '<p class="muted">No hay apps con ese nombre.</p>') + '</div>' +
      '<div class="btns" style="margin-top:16px"><button class="btn f" data-act="myAppsDone">Listo</button></div>';
  }
  function redrawPicker(focusPkg) {
    var d = document.querySelector('#modal .dialog'); if (!d || !d.querySelector('.magrid')) return;
    var y = d.scrollTop, hadQ = document.activeElement && document.activeElement.id === 'maQ';
    d.innerHTML = picker(); d.scrollTop = y;
    var el = hadQ ? d.querySelector('#maQ') : focusPkg && d.querySelector('[data-act="myAppToggle"][data-arg="' + focusPkg + '"]');
    if (el) { el.focus({ preventScroll: true }); if (hadQ) el.setSelectionRange(el.value.length, el.value.length); }
  }

  Object.assign(MV.ACT, {
    myAppOpen: function (pkg) {
      var ok = false; try { ok = A.launchGame(JSON.stringify({ pkg: pkg })); } catch (e) {}
      if (!ok) MV.toast('No se pudo abrir la app. Puede que ya no esté instalada.', 3500);
    },
    myAppsPick: function (again) {
      if (!can()) return MV.toast('Disponible en la app instalada en el TV o el celular', 3000);
      if (again === true && document.querySelector('#modal .magrid')) return redrawPicker();
      MV._maQ = '';
      MV.modal(picker(), { onOpen: function (d) { d.style.maxWidth = '860px'; d.style.width = 'min(860px, 94vw)'; }, onClose: function () { MV.rerender(); } });
    },
    myAppToggle: function (pkg) {
      var l = list(), i = -1, ic = icons();
      l.forEach(function (a, k) { if (a.pkg === pkg) i = k; });
      if (i >= 0) { l.splice(i, 1); delete ic[pkg]; }
      else {
        var app = installed().filter(function (a) { return a.pkg === pkg; })[0]; if (!app) return;
        l.push({ pkg: pkg, name: app.name, side: false });
        if (app.img) ic[pkg] = { img: app.img, banner: !!app.banner };
      }
      saveList(l); MV.save('myAppIcons', ic); redrawPicker(pkg);
    },
    myAppsDone: function () { MV.closeModal(); },
    myAppSide: function (pkg) { var l = list(); l.forEach(function (a) { if (a.pkg === pkg) a.side = !a.side; }); saveList(l); changed(); },
    myAppDel: function (pkg) { var ic = icons(); delete ic[pkg]; MV.save('myAppIcons', ic); saveList(list().filter(function (a) { return a.pkg !== pkg; })); changed(); }
  });

  var st = document.createElement('style');
  st.textContent =
    '.matile{flex:0 0 auto;width:190px;display:flex;flex-direction:column;gap:8px;padding:0;border:0;background:none;color:var(--text);text-align:left;cursor:pointer}' +
    '.matile .maimg,.mapick .maimg{display:grid;place-items:center;aspect-ratio:16/9;border-radius:14px;background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.04));border:1px solid var(--hair,rgba(255,255,255,.08));overflow:hidden}' +
    '.maic{width:44%;height:auto;max-height:70%;object-fit:contain;border-radius:12px}.maic.wide{width:100%;height:100%;max-height:none;object-fit:cover;border-radius:0}' +
    '.maic.mono{font:700 34px var(--brand);color:var(--muted)}.maplus{font:300 44px/1 var(--ui);color:var(--muted)}' +
    '.matile b{font:600 14px var(--ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 2px}' +
    'html .matile.f:focus-visible .maimg,html .matile.f.kf .maimg{box-shadow:0 0 0 3px rgba(255,255,255,.92),var(--lift,0 12px 30px rgba(0,0,0,.5))}' +
    '.magrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:14px}' +
    '.mapick{position:relative;display:flex;flex-direction:column;gap:6px;padding:0;border:0;background:none;color:var(--text);text-align:left;cursor:pointer}' +
    '.mapick b{font:500 13px var(--ui);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.mapick .mack{position:absolute;top:6px;right:6px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font:700 13px var(--ui);font-style:normal;background:rgba(0,0,0,.55);color:#fff}' +
    '.mapick.on .maimg{box-shadow:0 0 0 3px var(--accent)}.mapick.on .mack{background:var(--accent)}' +
    'html .mapick.f:focus-visible .maimg,html .mapick.f.kf .maimg{box-shadow:0 0 0 3px rgba(255,255,255,.92)}' +
    '.side .nav.ico .navimg.app{filter:none;border-radius:6px}.side .nav.ico .navimg.app.wide{width:32px;height:18px;object-fit:cover;border-radius:4px}' +
    '.side .nav.ico span.navimg.app{display:grid;place-items:center;font:700 12px var(--ui)}';
  document.head.appendChild(st);
})();
