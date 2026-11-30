/**
 * ログイン（デモ用）
 * ------------------------------------------------------------
 * ⚠ これは画面の流れを見せるためのダミーのログインです。
 *   ブラウザの中だけで照合しているため、セキュリティ対策にはなりません
 *   （ページのソースを見れば仕組みが分かり、画面を飛ばすこともできます）。
 *   本番では、サーバー側でのログイン（社内のアカウント連携など）に置き換えてください。
 *
 *   パスワードはそのまま書かず、SHA-256 のハッシュ値で照合しています。
 *   ログイン状態は sessionStorage に保存するので、ブラウザ（タブ）を閉じるとログアウトします。
 * ------------------------------------------------------------
 */
(function (App) {
  'use strict';

  const SESSION_KEY = 'airCargoTracker.auth';

  // デモ用アカウント（ID と、パスワードの SHA-256 ハッシュ値）
  const DEMO_USERS = [
    { id: '0000', passwordSha256: '5bce12374e6cf7995f97539b0d755314f41e3c1fc535914d1fc5d75abb5597f3' },
  ];

  async function sha256Hex(text) {
    if (!(window.crypto && crypto.subtle)) throw new Error('このブラウザではログインを確認できません（https で開いてください）');
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }

  const Auth = {
    /** ログイン中のユーザーID（ログインしていなければ null） */
    currentUser() {
      try { return sessionStorage.getItem(SESSION_KEY); } catch (e) { return Auth._memory || null; }
    },
    isLoggedIn() { return !!Auth.currentUser(); },

    /** ID とパスワードを確認する。正しければ true */
    async login(id, password) {
      const user = DEMO_USERS.find((u) => u.id === String(id).trim());
      if (!user) return false;
      const ok = (await sha256Hex(String(password))) === user.passwordSha256;
      if (ok) {
        try { sessionStorage.setItem(SESSION_KEY, user.id); } catch (e) { Auth._memory = user.id; }
      }
      return ok;
    },

    logout() {
      try { sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* noop */ }
      Auth._memory = null;
    },
  };

  App.auth = Auth;
})(window.App);
