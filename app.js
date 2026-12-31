const enc = (o) => {
  const b = new TextEncoder().encode(JSON.stringify(o));
  let s = ""; b.forEach(x => s += String.fromCharCode(x));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const dec = (t) => {
  try {
    const b64 = t.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - t.length % 4) % 4);
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
};

const ytId = (url = "") => {
  const clean = url.trim();
  const m = clean.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : "";
};

const compress = (file, maxW = 640, q = 0.62) => new Promise(res => {
  const r = new FileReader();
  r.onload = e => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, maxW / img.width);
      const c = document.createElement("canvas");
      c.width = img.width * s; c.height = img.height * s;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", q));
    };
    img.src = e.target.result;
  };
  r.readAsDataURL(file);
});

const fx = document.getElementById("fx");
if (fx) {
  const ctx = fx.getContext("2d"); let ps = [];
  const fit = () => { fx.width = innerWidth; fx.height = innerHeight; }; fit(); addEventListener("resize", fit);
  window.boom = (n = 65) => {
    const cx = fx.width * (.2 + Math.random() * .6), cy = fx.height * (.15 + Math.random() * .35);
    const cols = ["#f5c451", "#ff3e7f", "#38bdf8", "#a78bfa", "#34d399"];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.5 + Math.random() * 5;
      ps.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, col: cols[i % cols.length] });
    }
  };
  (function tick() {
    ctx.clearRect(0, 0, fx.width, fx.height);
    ps.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.vy += .08; p.life -= .018;
      ctx.globalAlpha = Math.max(0, p.life); ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    });
    ps = ps.filter(p => p.life > 0); requestAnimationFrame(tick);
  })();
}

// index.html
const form = document.getElementById("form");
if (form) {
  const intro = document.getElementById("intro");
  const ready = document.getElementById("ready");
  let mode = "gift", photos = [], generatedLink = "";

  const openMode = (m) => {
    mode = m;
    intro.style.display = "none";
    form.style.display = "block";
    document.getElementById("modeTitle").textContent = m === "confess" ? "صراحة 2027" : "كارت 2027";
    document.getElementById("giftFields").style.display = m === "gift" ? "block" : "none";
    document.getElementById("confessFields").style.display = m === "confess" ? "block" : "none";
  };

  document.getElementById("goGift").onclick = () => openMode("gift");
  document.getElementById("goConfess").onclick = () => openMode("confess");
  document.getElementById("backIntro").onclick = () => { form.style.display = "none"; intro.style.display = "block"; };
  document.getElementById("newOne").onclick = () => { ready.style.display = "none"; intro.style.display = "block"; };

  document.getElementById("photos").onchange = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    photos = await Promise.all(files.map(f => compress(f)));
    document.getElementById("thumbs").innerHTML = photos.map(src => `<img src="${src}" />`).join("");
  };

  form.onsubmit = (e) => {
    e.preventDefault();
    const payload = {
      mode,
      s: sender.value.trim() || "صاحبك",
      r: receiver.value.trim() || "يا غالي",
      m: mode === "confess" ? confessOnly.value.trim() : (msg.value.trim() || "2027 أحلى معاك."),
      confess: mode === "gift" ? confess.value.trim() : "",
      yt: mode === "gift" ? ytId(ytUrl.value) : ""
    };
    const token = enc(payload);
    try { sessionStorage.setItem("hedyty_g_" + token.slice(0, 20), JSON.stringify(photos)); } catch {}

    const url = new URL("gift.html", location.href);
    url.searchParams.set("d", token);
    generatedLink = url.toString();

    form.style.display = "none";
    ready.style.display = "block";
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

  if (!d) {
    lock.style.display = "none"; view.style.display = "block";
    view.innerHTML = `<p>الرابط غير صالح.</p><a class="btn open" href="index.html">اعمل هديتك</a>`;
  } else {
    lockTitle.textContent = `إلى ${d.r}`;
    lockSub.textContent = d.mode === "confess" ? `كلمة صراحة من ${d.s}` : `كارت 2027 من ${d.s}`;
    let imgs = []; try { imgs = JSON.parse(sessionStorage.getItem("hedyty_g_" + token.slice(0, 20)) || "[]"); } catch {}

    const ytWatchUrl = d.yt ? `https://www.youtube.com/watch?v=${d.yt}` : "";

    view.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#f5c451;font-weight:800;margin-bottom:8px">
        <span>${d.mode === "confess" ? "صراحة 2027" : "2027 EDITION"}</span>
        <span style="color:rgba(255,255,255,0.65)">من ${d.s}</span>
      </div>
      <h2 style="margin:6px 0 10px;font-size:26px;font-weight:900">إلى ${d.r}</h2>
      ${d.yt ? `<iframe id="ytFrame" class="yt" allow="autoplay; encrypted-media" allowfullscreen></iframe><a class="btn yt-link" href="${ytWatchUrl}" target="_blank" rel="noreferrer">افتح الأغنية على يوتيوب</a>` : ""}
      ${imgs.length ? `<div class="deck" id="deck"><div class="bars" id="bars"></div>${imgs.map((s, i) => `<img src="${s}" class="${i === 0 ? "show" : ""}" />`).join("")}</div>` : `<p style="font-size:11px;color:rgba(255,255,255,0.45);margin:6px 0 10px">الصور المحلية لا تظهر على جهاز مختلف في هذه النسخة.</p>`}
      <div class="quote">${d.m}</div>
      ${d.confess ? `<div class="quote" style="border-color:rgba(255,62,127,0.45);color:#ffd6e7">${d.confess}</div>` : ""}
      <a class="btn make" href="index.html">اعمل واحدة أنت كمان</a>
    `;

    document.getElementById("openBtn").onclick = () => {
      lock.style.display = "none"; view.style.display = "block";
      window.boom?.(85); setTimeout(() => window.boom?.(60), 350);
      const yt = document.getElementById("ytFrame");
      if (yt && d.yt) {
        yt.style.display = "block";
        yt.src = `https://www.youtube.com/embed/${d.yt}?autoplay=1&playsinline=1`;
      }
    };

    if (imgs.length) {
      let cur = 0; const deck = document.getElementById("deck"), bars = document.getElementById("bars"), slides = [...deck.querySelectorAll("img")];
      const paint = () => { slides.forEach((im, i) => im.classList.toggle("show", i === cur)); bars.innerHTML = imgs.map((_, i) => `<i class="${i <= cur ? "on" : ""}"></i>`).join(""); };
      paint(); deck.onclick = () => { cur = (cur + 1) % imgs.length; paint(); window.boom?.(25); };
    }
  }
}