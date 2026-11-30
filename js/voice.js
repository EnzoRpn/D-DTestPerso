/* ===== voice.js v10 — vocal de table (WebRTC mesh, signalisation via server.js) =====
   Expérimental : bouton 🎙️ dans la table (MJ et joueurs). Audio seul, pair-à-pair.
   Sans serveur (ouverture du fichier en local) : le bouton signale l'indisponibilité. */
"use strict";

window.Voice = (function () {
  const state = {
    joined: false, muted: false,
    stream: null, pcs: {}, peers: {},   // peers: clientId -> { name, last }
    name: "", session: "",
    beaconTimer: null, uiTimer: null, onPeers: null,
  };
  const ICE = [{ urls: "stun:stun.l.google.com:19302" }];

  function supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia
      && typeof window.RTCPeerConnection !== "undefined" && window.Sync && Sync.isActive());
  }

  function sendSignal(to, data) {
    try {
      fetch("/api/signal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ from: Sync.clientId, to, name: state.name, data }),
      }).catch(() => {});
    } catch (e) {}
  }

  function beacon() {
    state.peers[Sync.clientId] = { name: state.name, last: Date.now() };
    sendSignal("*", { t: "hello", name: state.name, session: state.session });
  }

  function ensurePc(id) {
    if (state.pcs[id]) return state.pcs[id];
    let pc;
    try { pc = new RTCPeerConnection({ iceServers: ICE }); } catch (e) { return null; }
    state.pcs[id] = pc;
    if (state.stream) state.stream.getAudioTracks().forEach(t => { try { pc.addTrack(t, state.stream); } catch (e) {} });
    pc.onicecandidate = e => { if (e.candidate) sendSignal(id, { t: "ice", candidate: e.candidate }); };
    pc.ontrack = e => {
      try {
        let au = document.getElementById("voice-remote-" + id);
        if (!au) {
          au = document.createElement("audio");
          au.id = "voice-remote-" + id;
          au.autoplay = true;
          document.body.appendChild(au);
        }
        au.srcObject = e.streams[0];
      } catch (err) {}
    };
    pc.onconnectionstatechange = () => {
      if (["failed", "closed", "disconnected"].includes(pc.connectionState)) dropPc(id);
    };
    return pc;
  }

  function dropPc(id) {
    const pc = state.pcs[id];
    if (pc) { try { pc.close(); } catch (e) {} }
    delete state.pcs[id];
    delete state.peers[id];
    const au = document.getElementById("voice-remote-" + id);
    if (au) au.remove();
  }

  async function makeOffer(id) {
    const pc = ensurePc(id);
    if (!pc) return;
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      sendSignal(id, { t: "offer", sdp: pc.localDescription });
    } catch (e) {}
  }

  async function handleSignal(d) {
    if (!state.joined) return;
    if (d.from === Sync.clientId) return;
    if (d.to && d.to !== "*" && d.to !== Sync.clientId) return;
    const data = d.data || {};
    if (data.t === "hello") {
      if (data.session !== state.session) return;
      state.peers[d.from] = { name: data.name || "?", last: Date.now() };
      /* Le clientId le plus bas initie l'offre (évite les offres croisées). */
      if (Sync.clientId < d.from && !state.pcs[d.from]) makeOffer(d.from);
      notify();
      return;
    }
    const pc = ensurePc(d.from);
    if (!pc) return;
    try {
      if (data.t === "offer") {
        await pc.setRemoteDescription(data.sdp);
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        sendSignal(d.from, { t: "answer", sdp: pc.localDescription });
      } else if (data.t === "answer") {
        if (pc.signalingState !== "stable") await pc.setRemoteDescription(data.sdp);
      } else if (data.t === "ice" && data.candidate) {
        try { await pc.addIceCandidate(data.candidate); } catch (e) {}
      } else if (data.t === "bye") {
        dropPc(d.from);
        notify();
      }
    } catch (e) {}
  }

  function notify() { if (state.onPeers) { try { state.onPeers(Voice.peerNames()); } catch (e) {} } }

  window.addEventListener("sync-update", e => {
    try {
      const d = e.detail;
      if (d && d.type === "signal") handleSignal(d);
    } catch (err) {}
  });

  async function join(sessionId, name, onPeers) {
    if (state.joined) return true;
    if (!supported()) { toast("🎙️ Vocal indisponible (serveur inactif ou navigateur non compatible)"); return false; }
    state.onPeers = onPeers || null;
    try { state.stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch (e) { toast("Micro refusé ou indisponible"); return false; }
    state.joined = true;
    state.name = name || "Joueur";
    state.session = sessionId || "";
    state.muted = false;
    beacon();
    state.beaconTimer = setInterval(beacon, 8000);
    state.uiTimer = setInterval(() => {
      const now = Date.now();
      for (const id of Object.keys(state.peers)) {
        if (now - state.peers[id].last > 25000) dropPc(id);
      }
      notify();
    }, 5000);
    toast("🎙️ Vocal activé — les membres connectés à la même campagne vous entendent");
    return true;
  }

  function leave() {
    if (!state.joined) return;
    sendSignal("*", { t: "bye" });
    for (const id of Object.keys(state.pcs)) dropPc(id);
    if (state.stream) { state.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {} }); }
    state.stream = null;
    state.joined = false;
    if (state.beaconTimer) { clearInterval(state.beaconTimer); state.beaconTimer = null; }
    if (state.uiTimer) { clearInterval(state.uiTimer); state.uiTimer = null; }
    toast("🎙️ Vocal désactivé");
  }

  function toggleMute() {
    if (!state.stream) return state.muted;
    state.muted = !state.muted;
    state.stream.getAudioTracks().forEach(t => { try { t.enabled = !state.muted; } catch (e) {} });
    return state.muted;
  }

  function peerNames() {
    return Object.entries(state.peers).map(([id, p]) => (id === Sync.clientId ? p.name + " (vous)" : p.name));
  }

  return { supported, join, leave, toggleMute, peerNames, isJoined: () => state.joined, isMuted: () => state.muted };
})();
