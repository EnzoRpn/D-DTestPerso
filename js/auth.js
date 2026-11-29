/* ===== auth.js — comptes locaux (pseudo + mot de passe haché) =====
   Mots de passe hachés avec SHA-256 salé (SubtleCrypto), fallback sans
   crypto.subtle. Stockage : localStorage (aucune donnée ne quitte le navigateur). */
"use strict";

const Auth = (() => {
  const KEY = "gs-dnd-accounts";
  const CURRENT = "gs-current-user";

  function accounts() {
    try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; }
    catch (e) { return {}; }
  }

  function saveAccounts(a) { localStorage.setItem(KEY, JSON.stringify(a)); }

  function currentUser() { return localStorage.getItem(CURRENT) || null; }

  function randomSalt() {
    if (window.crypto && crypto.getRandomValues) {
      const b = crypto.getRandomValues(new Uint8Array(16));
      return Array.from(b).map(x => x.toString(16).padStart(2, "0")).join("");
    }
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  async function sha256Hex(str) {
    if (window.crypto && crypto.subtle && crypto.subtle.digest) {
      try {
        const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
        return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
      } catch (e) { /* fallback ci-dessous */ }
    }
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < str.length; i++) {
      h1 ^= str.charCodeAt(i); h1 = (h1 * 16777619) >>> 0;
      h2 = ((h2 + str.charCodeAt(i) * 31) * 2246822519) >>> 0;
    }
    return "f" + h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
  }

  async function hashPassword(pw, salt) { return sha256Hex(salt + ":" + pw); }

  function normalize(name) { return String(name || "").trim(); }

  async function register(name, password) {
    const user = normalize(name);
    if (!user || !password) return { ok: false, error: "Pseudo et mot de passe requis." };
    if (user.length > 24) return { ok: false, error: "Pseudo trop long (24 max)." };
    if (password.length < 4) return { ok: false, error: "Mot de passe : 4 caractères minimum." };
    const all = accounts();
    const key = user.toLowerCase();
    if (all[key]) return { ok: false, error: "Ce pseudo est déjà pris." };
    const salt = randomSalt();
    all[key] = { name: user, salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString() };
    saveAccounts(all);
    localStorage.setItem(CURRENT, user);
    notify();
    return { ok: true, user };
  }

  async function login(name, password) {
    const user = normalize(name);
    const all = accounts();
    const acc = all[user.toLowerCase()];
    if (!acc) return { ok: false, error: "Compte inconnu." };
    const hash = await hashPassword(password, acc.salt);
    if (hash !== acc.hash) return { ok: false, error: "Mot de passe incorrect." };
    localStorage.setItem(CURRENT, acc.name);
    notify();
    return { ok: true, user: acc.name };
  }

  function logout() {
    localStorage.removeItem(CURRENT);
    notify();
  }

  function notify() { window.dispatchEvent(new Event("auth-changed")); }

  /* Widget dans la barre du haut (#topbar-auth) */
  function renderWidget() {
    const el = document.getElementById("topbar-auth");
    if (!el) return;
    const user = currentUser();
    if (user) {
      el.innerHTML = `<span class="badge gold">👤 ${esc(user)}</span>
        <button class="small ghost" id="auth-logout">Déconnexion</button>`;
      el.querySelector("#auth-logout").addEventListener("click", () => {
        logout(); toast(`À bientôt ! Vous êtes déconnecté.`);
      });
    } else {
      el.innerHTML = `<button class="small" id="auth-open">👤 Connexion / Inscription</button>`;
      el.querySelector("#auth-open").addEventListener("click", openAuthModal);
    }
  }

  function openAuthModal(mode) {
    const isRegister = mode === "register";
    openModal(isRegister ? "Créer un compte" : "Connexion", `
      <div class="field"><label>Pseudo</label><input id="au-name" maxlength="24" autocomplete="username"></div>
      <div class="field mt"><label>Mot de passe</label><input id="au-pass" type="password" autocomplete="${isRegister ? "new-password" : "current-password"}"></div>
      ${isRegister ? `<div class="field mt"><label>Confirmer le mot de passe</label><input id="au-pass2" type="password"></div>` : ""}
      <div class="muted tiny mt">Vos comptes, campagnes et personnages sont sauvegardés dans ce navigateur (mots de passe hachés, jamais en clair).</div>
      <div class="row mt">
        ${isRegister
          ? `<button class="small ghost" id="au-switch">Déjà un compte ? Se connecter</button>`
          : `<button class="small ghost" id="au-switch">Pas de compte ? S'inscrire</button>`}
      </div>
    `, (modal) => {
      const actions = modal.querySelector(".modal-actions");
      const ok = document.createElement("button");
      ok.className = "primary";
      ok.textContent = isRegister ? "Créer le compte" : "Se connecter";
      ok.addEventListener("click", async () => {
        const name = modal.querySelector("#au-name").value;
        const pass = modal.querySelector("#au-pass").value;
        if (isRegister && pass !== modal.querySelector("#au-pass2").value) {
          toast("Les mots de passe ne correspondent pas", "error"); return;
        }
        ok.disabled = true;
        const res = isRegister ? await register(name, pass) : await login(name, pass);
        ok.disabled = false;
        if (!res.ok) { toast(res.error, "error"); return; }
        modal.closest(".modal-backdrop").remove();
        toast(isRegister ? `Bienvenue, ${res.user} !` : `Bon retour, ${res.user} !`);
      });
      actions.prepend(ok);
      modal.querySelector("#au-switch").addEventListener("click", () => {
        modal.closest(".modal-backdrop").remove();
        openAuthModal(!isRegister ? "register" : "login");
      });
      modal.querySelector("#au-pass").addEventListener("keydown", e => {
        if (e.key === "Enter") ok.click();
      });
    });
  }

  return { accounts, currentUser, register, login, logout, renderWidget, openAuthModal };
})();
