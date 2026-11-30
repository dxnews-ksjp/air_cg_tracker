/**
 * アプリ本体：画面の切り替え（URLの # で管理）とタブ表示
 *   #/progress     進捗管理（一覧）
 *   #/mawb/{id}    MAWB詳細
 *   #/hawb/{id}    HAWB詳細
 *   #/data         CSV・データ管理
 *   #/tasks        タスク管理
 */
(function (App) {
  'use strict';
  const U = App.util;

  const routes = [
    // assistant: true の画面では、ヘッダー下に固定表示の「今日のまとめ」を出す
    { re: /^#\/progress$/, tab: 'progress', view: () => App.views.progress, title: '進捗管理', assistant: true },
    { re: /^#\/mawb\/([\w-]+)$/, tab: 'progress', view: () => App.views.mawb, title: 'MAWB詳細' },
    { re: /^#\/hawb\/([\w-]+)$/, tab: 'progress', view: () => App.views.hawb, title: 'HAWB詳細' },
    { re: /^#\/data$/, tab: 'progress', view: () => App.views.data, title: 'CSV・データ管理' },
    { re: /^#\/tasks$/, tab: 'tasks', view: () => App.views.tasks, title: 'タスク管理', assistant: true },
  ];

  let lastHash = null;

  async function updateTabs(active) {
    // 今どのメニューの画面かを body に記録（タスク管理だけ背景色を変えるため）
    document.body.dataset.tab = active;
    document.querySelectorAll('.tab, .tab-pill').forEach((t) => {
      const on = t.dataset.tab === active;
      t.classList.toggle('active', on);
      if (on) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current');
    });
  }

  async function route() {
    if (!App.auth.isLoggedIn()) return; // ログインするまで画面は作らない
    const hash = location.hash || '#/progress';
    const r = routes.find((x) => x.re.test(hash));
    if (!r) { location.replace('#/progress'); return; }
    const param = (hash.match(r.re) || [])[1];
    const main = document.getElementById('main');
    // 画面を移動したら開いているモーダルは閉じる
    if (hash !== lastHash) {
      document.querySelectorAll('.modal-backdrop').forEach((m) => m.remove());
      document.body.classList.remove('modal-open');
    }
    try {
      await r.view().render(main, param);
    } catch (e) {
      console.error(e);
      main.innerHTML = '<div class="notice err">画面の表示中にエラーが発生しました：' + U.esc(e.message) + '</div>';
    }
    // 固定表示の「今日のまとめ」（進捗管理・タスク管理のみ。データが変わるたびに作り直す）
    const slot = document.getElementById('assistant-slot');
    slot.innerHTML = r.assistant ? App.ui.assistant(await App.repo.snapshot(), U.today()) : '';
    document.title = r.title + '｜荷捌ダッシュボード（デモ）';
    await updateTabs(r.tab);
    if (hash !== lastHash) window.scrollTo(0, 0);
    lastHash = hash;
  }

  /** 今の画面を再描画（データ更新後に呼ぶ） */
  App.refresh = function () {
    const y = window.scrollY;
    return route().then(() => window.scrollTo(0, y));
  };

  /** ヘッダーの日付（スマホでは「今日：」と年を省いて短く表示） */
  function setTodayLabel(d) {
    document.getElementById('today-label').innerHTML =
      '<span class="tl-pre">今日：</span><span class="tl-year">' + d.slice(0, 4) + '/</span>' + U.fmtDate(d);
  }

  async function start() {
    await App.repo.init();
    setTodayLabel(U.today());
    window.addEventListener('hashchange', route);
    // 日付が変わったら（タブを開きっぱなしの場合）遅延判定を更新
    let day = U.today();
    setInterval(() => {
      if (U.today() !== day) {
        day = U.today();
        setTodayLabel(day);
        App.refresh();
      }
    }, 60 * 1000);
    document.getElementById('logout-btn').addEventListener('click', () => {
      App.auth.logout();
      location.replace(location.pathname + location.search); // ページを読み込み直してログイン画面に戻す
    });
    if (App.auth.isLoggedIn()) enterApp(); else showLogin();
  }

  /** ログイン後：アプリ本体を表示する */
  function enterApp() {
    document.body.classList.remove('logged-out');
    if (!location.hash || location.hash === '#/login') location.replace('#/progress');
    route();
  }

  /** ログイン画面を表示する（デモ用のダミーログイン） */
  function showLogin() {
    document.body.classList.add('logged-out');
    const form = document.getElementById('login-form');
    const err = form.querySelector('.login-error');
    form.loginId.focus();
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      err.hidden = true;
      if (!form.loginId.value.trim() || !form.loginPw.value) {
        err.textContent = 'IDとパスワードを入力してください。'; err.hidden = false; return;
      }
      let ok = false;
      try { ok = await App.auth.login(form.loginId.value, form.loginPw.value); }
      catch (ex) { err.textContent = ex.message; err.hidden = false; return; }
      if (!ok) {
        err.textContent = 'IDまたはパスワードが正しくありません。';
        err.hidden = false; form.loginPw.value = ''; form.loginPw.focus();
        return;
      }
      form.reset();
      enterApp();
    });
  }

  document.addEventListener('DOMContentLoaded', start);
})(window.App);
