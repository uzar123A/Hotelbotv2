(() => {
  const tg = window.Telegram && Telegram.WebApp;
  const API = ((window.HOTEL_CONFIG || {}).BACKEND_URL || '').replace(/\/$/, '');
  const KEY = 'hotel_save_v1';
  document.documentElement.dataset.theme = 'dark';
  const st = document.createElement('style');
  st.textContent = 'html,body{overscroll-behavior:none;-webkit-tap-highlight-color:transparent}';
  document.head.appendChild(st);
  if (tg) {
    tg.ready(); tg.expand();
    try { tg.disableVerticalSwipes(); } catch (e) {}
    try { tg.setHeaderColor('#141a22'); tg.setBackgroundColor('#141a22'); } catch (e) {}
    try {
      tg.BackButton.show();
      tg.BackButton.onClick(() => tg.showConfirm('Закрыть игру? Прогресс сохраняется автоматически.', ok => ok && tg.close()));
    } catch (e) {}
  }
  const cloud = tg && tg.CloudStorage && tg.isVersionAtLeast && tg.isVersionAtLeast('6.9');
  const lsGet = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const store = {
    get(cb) { if (cloud) tg.CloudStorage.getItem(KEY, (e, v) => cb(!e && v ? v : lsGet())); else cb(lsGet()); },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) {} if (cloud && v.length < 4000) tg.CloudStorage.setItem(KEY, v, () => {}); },
    clear() { try { localStorage.removeItem(KEY); } catch (e) {} if (cloud) tg.CloudStorage.removeItem(KEY, () => {}); }
  };
  function load(v) {
    try {
      const s = JSON.parse(v);
      if (!s || !s.lv || !s.loc) return;
      s.busy = 0; s.g = 0; S = s;
      if (S.mx && S.phase != 2) { S.phase = 2; S.plots = Array.from({ length: 6 }, () => ({ own: 0, b: null })); }
      show('game'); start(); if (S.phase == 2) openCx();
    } catch (e) { store.clear(); }
  }
  store.get(v => {
    if (!v) return;
    let d; try { d = JSON.parse(v); } catch (e) { return; }
    if (!d || (d.day >= 365 && !d.won)) { store.clear(); return; }
    const ask = tg && tg.showConfirm ? tg.showConfirm.bind(tg) : (t, cb) => cb(confirm(t));
    ask('Найдено сохранение (день ' + d.day + '). Продолжить игру?', ok => ok ? load(v) : store.clear());
  });
  const rp = { w: 0, p: 0 };
  function report() {
    if (!API || !tg || !tg.initData || !S) return;
    fetch(API + '/api/stats', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Init-Data': tg.initData },
      body: JSON.stringify({ loc: S.loc, day: S.day, visits: S.visits, money: Math.round(S.money), won: !!S.won, complex: S.phase == 2 ? 1 : 0 }) }).catch(() => {});
  }
  const tk = tick;
  tick = function () {
    tk();
    if (!S || !S.loc) return;
    if (S.day >= 365 && !S.won) { store.clear(); report(); return; }
    store.set(JSON.stringify(S));
    const w = S.won ? 1 : 0, p = S.phase == 2 ? 1 : 0;
    if (S.day % 5 == 0 || w != rp.w || p != rp.p) { rp.w = w; rp.p = p; report(); }
  };
  const el = (t, txt, css) => { const e = document.createElement(t); if (txt != null) e.textContent = txt; if (css) e.style.cssText = css; return e; };
  const btn = el('button', '👤 Профиль', 'position:fixed;top:calc(env(safe-area-inset-top,0px) + 8px);right:8px;z-index:8;padding:6px 10px;font-size:13px');
  btn.onclick = async () => {
    const ov = el('div'); ov.className = 'ov on';
    const box = el('div'); const info = el('p', 'Загрузка…'); info.className = 'mut';
    const close = el('button', 'Закрыть'); close.onclick = () => ov.remove();
    box.append(el('h3', 'Профиль'), info, close); ov.appendChild(box); document.body.appendChild(ov);
    try {
      const r = await fetch(API + '/api/profile', { method: 'POST', headers: { 'X-Init-Data': tg ? tg.initData : '' } });
      const d = await r.json(); if (!d.ok) throw 0;
      const p = d.profile, s = p.stats, photo = tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.photo_url;
      info.remove();
      if (photo) { const im = el('img', null, 'width:64px;height:64px;border-radius:50%'); im.src = photo; box.insertBefore(im, close); }
      [p.first_name + (p.username ? ' @' + p.username : ''), 'В боте с ' + new Date(p.reg_at * 1000).toLocaleDateString('ru-RU'),
       'Лучший результат гостей: ' + s.best_visits, 'Дней сыграно: ' + s.best_day, 'Максимум денег: ' + s.best_money.toLocaleString('ru-RU') + ' ₽',
       'Достижения: ' + (p.achievements.join(', ') || 'пока нет')].forEach(t => box.insertBefore(el('p', t), close));
    } catch (e) { info.textContent = 'Профиль доступен при запуске из Telegram и подключённом сервере бота (BACKEND_URL).'; }
  };
  document.body.appendChild(btn);
})();
