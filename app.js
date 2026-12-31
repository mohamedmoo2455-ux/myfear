const enc = (o) => {
  const b = new TextEncoder().encode(JSON.stringify(o));
  let s = "";
  b.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const dec = (t) => {
  try {
    const b64 = t.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (t.length % 4)) % 4);
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
};

const fx = document.getElementById("fx");
if (fx) {
  const ctx = fx.getContext("2d");
  let ps = [];
  const fit = () => {
    fx.width = innerWidth;
    fx.height = innerHeight;
  };
  fit();
  addEventListener("resize", fit);

  window.boom = (n = 65) => {
    const cx = fx.width * (0.2 + Math.random() * 0.6);
    const cy = fx.height * (0.15 + Math.random() * 0.35);
    const cols = ["#f5c451", "#ff2e7a", "#38bdf8", "#a78bfa", "#34d399"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 5;
      ps.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col: cols[i % cols.length] });
    }
  };

  (function tick() {
    ctx.clearRect(0, 0, fx.width, fx.height);
    ps.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.life -= 0.018;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
      ctx.fill();
    });
    ps = ps.filter((p) => p.life > 0);
    requestAnimationFrame(tick);
  })();
}

// index.html
const form = document.getElementById("form");
if (form) {
  const intro = document.getElementById("intro");
  const ready = document.getElementById("ready");
  let mode = "gift";
  let generatedLink = "";

  const openMode = (m) => {
    mode = m;
    intro.style.display = "none";
    form.style.display = "flex";
    document.getElementById("modeTitle").textContent = m === "confess" ? "صراحة 2027" : "كارت 2027";
    document.getElementById("giftFields").style.display = m === "gift" ? "block" : "none";
    document.getElementById("confessFields").style.display = m === "confess" ? "block" : "none";
  };

  document.getElementById("goGift").onclick = () => openMode("gift");
  document.getElementById("goConfess").onclick = () => openMode("confess");
  document.getElementById("backIntro").onclick = () => {
    form.style.display = "none";
    intro.style.display = "flex";
  };
  document.getElementById("newOne").onclick = () => {
    ready.style.display = "none";
    intro.style.display = "flex";
  };

  form.onsubmit = (e) => {
    e.preventDefault();
    const payload = {
      mode,
      s: sender.value.trim() || "صاحبك",
      r: receiver.value.trim() || "يا غالي",
      m: mode === "confess" ? confessOnly.value.trim() : msg.value.trim() || "2027 أحلى معاك.",
      confess: mode === "gift" ? confess.value.trim() : "",
    };

    const url = new URL("gift.html", location.href);
    url.searchParams.set("d", enc(payload));
    generatedLink = url.toString();

    form.style.display = "none";
    ready.style.display = "flex";
    document.getElementById("waShare").href = `https://wa.me/?text=${encodeURIComponent("عملتلك هدية لـ 2027، افتحها من هنا: " + generatedLink)}`;
    const copyBtn = document.getElementById("copyBtn");
    copyBtn.textContent = "انسخ اللينك";
    copyBtn.onclick = () => {
      navigator.clipboard?.writeText(generatedLink);
      copyBtn.textContent = "اتنسخ ✓";
    };
  };
}

// gift.html
const view = document.getElementById("view");
if (view) {
  const token = new URLSearchParams(location.search).get("d") || "";
  const d = dec(token);
  const lock = document.getElementById("lock");
  const bgm = document.getElementById("bgm");

  if (!d) {
    lock.style.display = "none";
    view.style.display = "flex";
    view.innerHTML = `<p style="text-align:center">الرابط غير صالح.</p><a class="btn open" href="index.html">اعمل هديتك</a>`;
  } else {
    lockTitle.textContent = `إلى ${d.r}`;
    lockSub.textContent = d.mode === "confess" ? `كلمة صراحة من ${d.s}` : `كارت 2027 من ${d.s}`;

    view.innerHTML = `
      <div>
        <div class="top">
          <span class="chip">${d.mode === "confess" ? "صراحة 2027" : "EDITION 2027"}</span>
          <span style="color:var(--muted)">من ${d.s}</span>
        </div>
        <h2 style="margin:12px 0 6px;font-size:32px;font-weight:900">إلى ${d.r}</h2>
      </div>

      <div>
        <div class="eq-bar">
          <span style="display:flex;align-items:center;gap:8px">
            <span class="bars" id="eqBars"><i></i><i></i><i></i><i></i></span>
            <span>Mariah Carey • Christmas</span>
          </span>
          <button type="button" class="audio-btn" id="toggleAudio">إيقاف</button>
        </div>
        <div class="quote">${d.m}</div>
        ${d.confess ? `<div class="quote" style="border-color:rgba(255,46,122,0.5);color:#ffd6e7">${d.confess}</div>` : ""}
        <a class="btn make" href="index.html">اعمل واحدة أنت كمان</a>
      </div>
    `;

    const eqBars = document.getElementById("eqBars");
    const toggleBtn = document.getElementById("toggleAudio");

    document.getElementById("openBtn").onclick = () => {
      lock.style.display = "none";
      view.style.display = "flex";
      window.boom?.(85);
      setTimeout(() => window.boom?.(60), 350);
      bgm?.play().then(() => {
        eqBars?.classList.remove("paused");
        if (toggleBtn) toggleBtn.textContent = "إيقاف";
      }).catch(() => {
        eqBars?.classList.add("paused");
        if (toggleBtn) toggleBtn.textContent = "تشغيل";
      });
    };

    toggleBtn?.addEventListener("click", () => {
      if (!bgm) return;
      if (bgm.paused) {
        bgm.play().catch(() => {});
        eqBars?.classList.remove("paused");
        toggleBtn.textContent = "إيقاف";
      } else {
        bgm.pause();
        eqBars?.classList.add("paused");
        toggleBtn.textContent = "تشغيل";
      }
    });
  }
}