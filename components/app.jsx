// HairMatch — hairstyle discovery & saving prototype
// Entry: Match Me persona builder. Plus Search (keyword bar) and Saved.

const { useState, useEffect, useMemo, useRef, useCallback } = React;

// ── Storage ─────────────────────────────────────────────────────────────
const LS_SAVED = "coif.saved";
const LS_ALBUMS = "coif.albums";
const LS_PREFS = "coif.prefs";

function readLS(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; }
  catch { return fallback; }
}
function writeLS(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); } catch {} }
function uid() { return Math.random().toString(36).slice(2, 9); }

// ── Theme ───────────────────────────────────────────────────────────────
const SCHEMES = {
  warm: {
    bg: "#f6f1ea", surface: "#ffffff", ink: "#1c1814", muted: "#79716a",
    line: "#ece3d6", accent: "#c89517", accentInk: "#ffffff", chip: "#ede2c8", heart: "#c89517",
  },
  light: {
    bg: "#f7f6f4", surface: "#ffffff", ink: "#1a1a1a", muted: "#737373",
    line: "#ebe9e6", accent: "#1a1a1a", accentInk: "#ffffff", chip: "#efedea", heart: "#e4344b",
  },
  cool: {
    bg: "#eef0f5", surface: "#ffffff", ink: "#15181f", muted: "#6c7280",
    line: "#dde1e9", accent: "#3b4cc8", accentInk: "#ffffff", chip: "#dde1ea", heart: "#3b4cc8",
  },
  dark: {
    bg: "#171513", surface: "#1f1d1a", ink: "#f3efe8", muted: "#9b948a",
    line: "#2c2925", accent: "#e3a45e", accentInk: "#1c1814", chip: "#2a2622", heart: "#e3a45e",
  },
};
const TYPE_PAIRS = {
  modern: { sans: '"Geist", "Inter", ui-sans-serif, system-ui, sans-serif',
            serif: '"Instrument Serif", Georgia, serif' },
  classic:{ sans: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
            serif: '"Newsreader", "Source Serif Pro", Georgia, serif' },
};
function applyTheme(scheme, type) {
  const s = SCHEMES[scheme] || SCHEMES.warm;
  const t = TYPE_PAIRS[type] || TYPE_PAIRS.modern;
  const r = document.documentElement.style;
  Object.entries(s).forEach(([k, v]) => r.setProperty(`--${k}`, v));
  r.setProperty("--font-sans", t.sans);
  r.setProperty("--font-serif", t.serif);
  document.documentElement.dataset.scheme = scheme;
}

// ── Image w/ fallback (always top-aligned) ──────────────────────────────
function HairImg({ src, alt, style, className, onClick }) {
  const [err, setErr] = useState(false);
  const seed = (alt || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const hue = (seed * 13) % 360;
  if (err || !src) {
    return (
      <div
        className={className}
        onClick={onClick}
        style={{
          ...style,
          background: `linear-gradient(135deg, hsl(${hue} 22% 78%), hsl(${(hue+40)%360} 28% 60%))`,
          display: "flex", alignItems: "flex-end", padding: 14,
          color: "rgba(0,0,0,.5)", fontFamily: "var(--font-sans)", fontSize: 11,
          letterSpacing: ".05em", textTransform: "uppercase",
        }}
      >{alt}</div>
    );
  }
  return (
    <img
      src={src} alt={alt}
      className={className}
      onClick={onClick}
      onError={() => setErr(true)}
      loading="lazy"
      style={{ objectPosition: "center top", ...style }}
      draggable={false}
    />
  );
}

// ── Right-rail navigation ───────────────────────────────────────────────
function RightRail({ view, setView, savedCount }) {
  const items = [
    { id: "match",  label: "Match me" },
    { id: "search", label: "Search" },
    { id: "saved",  label: "Saved", badge: savedCount },
  ];
  return (
    <aside className="coif-rail">
      <div className="coif-rail-logo" onClick={() => setView("match")}>
        HairMatch
      </div>
      <nav className="coif-rail-nav">
        {items.map(it => (
          <button
            key={it.id}
            onClick={() => setView(it.id)}
            className={"coif-rail-item" + (view === it.id || (it.id === "saved" && (view === "album" || view === "detail")) ? " is-active" : "")}
          >
            <span className="coif-rail-dot"/>
            <span className="coif-rail-label">{it.label}</span>
            {it.badge ? <span className="coif-rail-badge">{it.badge}</span> : null}
          </button>
        ))}
      </nav>
      <div className="coif-rail-foot">
        <p style={{ margin: 0, color: "var(--muted)", fontSize: 11, lineHeight: 1.5 }}>
          A prototype.<br/>Saves persist locally.
        </p>
      </div>
    </aside>
  );
}

// ── Hairstyle card + masonry ────────────────────────────────────────────
function Card({ h, saved, onSave, onOpen, height }) {
  return (
    <article className="coif-card">
      <div className="coif-card-img-wrap" onClick={onOpen}>
        <HairImg
          src={h.img} alt={h.name} className="coif-card-img"
          style={height ? { aspectRatio: `3 / ${(height/600).toFixed(2)}` } : null}
        />
        <button
          className={"coif-heart" + (saved ? " is-on" : "")}
          onClick={(e) => { e.stopPropagation(); onSave(); }}
          aria-label={saved ? "Unsave" : "Save"}
        >
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
            <path d="M12 21s-7-4.5-9.5-9C.7 8.7 2.5 4 6.5 4c2 0 3.7 1.2 4.5 2.7C11.8 5.2 13.5 4 15.5 4c4 0 5.8 4.7 4 8-2.5 4.5-9.5 9-9.5 9z"
                  fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/>
          </svg>
        </button>
        <div className="coif-card-overlay">
          <span className="coif-card-name">{h.name}</span>
          <span className="coif-card-meta">{h.texture} · {h.color}</span>
        </div>
      </div>
    </article>
  );
}
function Masonry({ items, savedSet, toggleSave, openDetail }) {
  return (
    <div className="coif-masonry">
      {items.map(h => (
        <Card key={h.id} h={h} height={h.h}
              saved={savedSet.has(h.id)}
              onSave={() => toggleSave(h.id)}
              onOpen={() => openDetail(h.id)} />
      ))}
    </div>
  );
}

// ── Search screen ───────────────────────────────────────────────────────
const SYNONYMS = {
  man: ["men"], male: ["men"], guy: ["men"], guys: ["men"], boy: ["men"], boys: ["men"],
  woman: ["women"], female: ["women"], girl: ["women"], girls: ["women"], lady: ["women"], ladies: ["women"],
  cropped: ["short"], buzzed: ["short"], shortish: ["short"],
  longhair: ["long"], "long-haired": ["long"],
  natural: ["coily","curly"],
  blond: ["blonde"], copper: ["auburn"], grey: ["salt-pepper"], gray: ["salt-pepper"],
  silver: ["platinum"], white: ["platinum"], brown: ["brunette"],
  formal: ["formal"], everyday: ["everyday"], casual: ["everyday"],
};
function matchesQuery(h, q) {
  const tokens = q.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const hay = [
    h.gender, h.texture, h.color, h.length, h.maintenance, h.occasion,
    ...h.faceShapes, h.name.toLowerCase(), h.desc.toLowerCase(),
  ].join(" ");
  return tokens.every(t => {
    const candidates = [t, ...(SYNONYMS[t] || [])];
    return candidates.some(c => hay.includes(c));
  });
}

function SearchScreen({ query, setQuery, savedSet, toggleSave, openDetail }) {
  const results = useMemo(
    () => window.HAIRSTYLES.filter(h => matchesQuery(h, query)),
    [query]
  );
  const suggestions = ["curly woman", "buzz man", "long blonde", "short coily", "wavy oval face", "wedding"];

  return (
    <section className="coif-screen coif-search-screen">
      <div className="coif-search-hero">
        <p className="coif-eyebrow" style={{ textAlign: "center" }}>Browse</p>
        <h1 className="coif-h1" style={{ textAlign: "center", maxWidth: 920, margin: "8px auto 0" }}>
          Search <span style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontWeight: 400 }}>hairstyles</span>
        </h1>
        <div className="coif-search-bar-wrap">
          <div className="coif-search-bar">
            <svg viewBox="0 0 16 16" width="18" height="18" aria-hidden>
              <circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" strokeWidth="1.4"/>
              <line x1="10.8" y1="10.8" x2="14" y2="14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try 'curly woman' or 'long blonde wavy'…"
            />
            {query && <button className="coif-search-clear" onClick={() => setQuery("")} aria-label="Clear">×</button>}
          </div>
          <div className="coif-search-sugs">
            <span className="coif-sug-label">Try:</span>
            {suggestions.map(s => (
              <button key={s} className="coif-sug" onClick={() => setQuery(s)}>{s}</button>
            ))}
          </div>
        </div>
      </div>

      <div className="coif-results">
        <div className="coif-results-head">
          <h2>
            {results.length} {results.length === 1 ? "result" : "results"}
            {query && <span className="coif-results-q"> for "{query}"</span>}
          </h2>
        </div>
        {results.length === 0 ? (
          <div className="coif-empty">
            <p style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 28 }}>Nothing quite matches.</p>
            <p>Try a single keyword like <em>"curly"</em>, <em>"man"</em>, or <em>"blonde"</em>.</p>
          </div>
        ) : (
          <Masonry items={results} savedSet={savedSet} toggleSave={toggleSave} openDetail={openDetail}/>
        )}
      </div>
    </section>
  );
}

// ── Detail ──────────────────────────────────────────────────────────────
function DetailScreen({ id, back, savedSet, toggleSave, albums, addToAlbum, openDetail }) {
  const h = window.HAIRSTYLES.find(x => x.id === id);
  const [showAlbumMenu, setShowAlbumMenu] = useState(false);
  const [downloading, setDownloading] = useState(false);
  if (!h) return null;
  const saved = savedSet.has(h.id);
  const related = window.HAIRSTYLES
    .filter(x => x.id !== h.id && (x.texture === h.texture || x.gender === h.gender))
    .slice(0, 8);
  const onDownload = async () => {
    setDownloading(true);
    try {
      const res = await fetch(h.img, { mode: "cors" });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `${h.name.replace(/\s+/g,"-").toLowerCase()}.jpg`;
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch { window.open(h.img, "_blank"); }
    finally { setDownloading(false); }
  };
  return (
    <section className="coif-screen coif-detail">
      <button className="coif-back" onClick={back}>← Back</button>
      <div className="coif-detail-grid">
        <div className="coif-detail-img-wrap">
          <HairImg src={h.img} alt={h.name} className="coif-detail-img"/>
        </div>
        <div className="coif-detail-info">
          <p className="coif-eyebrow">{h.gender} · {h.length} length</p>
          <h1 className="coif-detail-title">{h.name}</h1>
          <p className="coif-detail-desc">{h.desc}</p>
          <dl className="coif-spec">
            <div><dt>Texture</dt><dd>{h.texture}</dd></div>
            <div><dt>Color</dt><dd><span className="coif-swatch" style={{ background: swatchFor(h.color) }}/>{h.color}</dd></div>
            <div><dt>Maintenance</dt><dd>{h.maintenance}</dd></div>
            <div><dt>Occasion</dt><dd>{h.occasion}</dd></div>
            <div className="coif-spec-wide"><dt>Suits face shape</dt><dd>{h.faceShapes.join(" · ")}</dd></div>
          </dl>
          <div className="coif-detail-actions">
            <button className={"coif-btn coif-btn-primary" + (saved ? " is-saved" : "")} onClick={() => toggleSave(h.id)}>
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
                <path d="M12 21s-7-4.5-9.5-9C.7 8.7 2.5 4 6.5 4c2 0 3.7 1.2 4.5 2.7C11.8 5.2 13.5 4 15.5 4c4 0 5.8 4.7 4 8-2.5 4.5-9.5 9-9.5 9z"
                      fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6"/>
              </svg>
              {saved ? "Saved" : "Save"}
            </button>
            <button className="coif-btn" onClick={() => setShowAlbumMenu(s => !s)}>+ Add to album</button>
            <button className="coif-btn" onClick={onDownload} disabled={downloading}>
              <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden>
                <path d="M12 4v12m-5-5l5 5 5-5M4 20h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              {downloading ? "Saving…" : "Download"}
            </button>
            {showAlbumMenu && (
              <div className="coif-album-menu">
                {albums.length === 0 ? (
                  <p className="coif-album-empty">No albums yet — make one in Saved.</p>
                ) : (
                  albums.map(a => (
                    <button key={a.id} onClick={() => { addToAlbum(a.id, h.id); setShowAlbumMenu(false); }}>
                      <span>{a.name}</span><span className="coif-album-count">{a.hairstyleIds.length}</span>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="coif-related">
        <h3>More like this</h3>
        <div className="coif-related-row">
          {related.map(r => (
            <div key={r.id} className="coif-related-tile" onClick={() => openDetail(r.id)}>
              <HairImg src={r.img} alt={r.name} className="coif-related-img"/>
              <span>{r.name}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ── Color swatch helper (used in detail) ─────────────────────────────────
function swatchFor(color) {
  const m = {
    black: "#1a1410", brunette: "#5a3a23", blonde: "#e8c984", bronde: "#9a6f3c",
    platinum: "#ece3d3", auburn: "#8a3a1a", red: "#b13a1a", pink: "#e89cb3",
    bleached: "#f3e8d2", "salt-pepper": "linear-gradient(135deg,#3a3530 50%,#bdb6ad 50%)",
  };
  return m[color] || "#999";
}
function hairColorHex(c) {
  const m = {
    black: "#1a1410", brunette: "#5a3a23", blonde: "#d9b35a", bronde: "#9a6f3c",
    platinum: "#d8cdb5", auburn: "#8a3a1a", red: "#a53420", pink: "#e89cb3",
    bleached: "#e9d99c", "salt-pepper": "#7a7570",
  };
  return m[c] || "#7a7570";
}

// ── Saved + Albums ──────────────────────────────────────────────────────
function SavedScreen({ saved, savedSet, toggleSave, openDetail, albums, setAlbums, openAlbum }) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const items = window.HAIRSTYLES.filter(h => saved.includes(h.id));
  const createAlbum = () => {
    const name = newName.trim();
    if (!name) return;
    setAlbums([...albums, { id: uid(), name, hairstyleIds: [] }]);
    setNewName(""); setCreating(false);
  };
  return (
    <section className="coif-screen coif-saved">
      <header className="coif-saved-head">
        <div>
          <p className="coif-eyebrow">Your boards</p>
          <h1 className="coif-h1" style={{ marginTop: 4 }}>
            <span style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontWeight: 400 }}>{saved.length}</span> saved
            {saved.length > 0 && <span style={{ color: "var(--muted)" }}> · {albums.length} album{albums.length !== 1 ? "s" : ""}</span>}
          </h1>
        </div>
      </header>
      <section className="coif-albums-section">
        <div className="coif-section-head">
          <h2>Albums</h2>
          {!creating && <button className="coif-btn coif-btn-ghost" onClick={() => setCreating(true)}>+ New album</button>}
        </div>
        <div className="coif-albums-grid">
          {creating && (
            <div className="coif-album-card coif-album-create">
              <input autoFocus value={newName}
                     onChange={e => setNewName(e.target.value)}
                     onKeyDown={e => { if (e.key === "Enter") createAlbum(); if (e.key === "Escape") { setCreating(false); setNewName(""); } }}
                     placeholder="Album name"/>
              <div className="coif-album-create-actions">
                <button onClick={() => { setCreating(false); setNewName(""); }} className="coif-btn coif-btn-ghost">Cancel</button>
                <button onClick={createAlbum} className="coif-btn coif-btn-primary">Create</button>
              </div>
            </div>
          )}
          {albums.map(a => {
            const covers = a.hairstyleIds.slice(0, 4).map(id => window.HAIRSTYLES.find(h => h.id === id)).filter(Boolean);
            return (
              <button key={a.id} className="coif-album-card" onClick={() => openAlbum(a.id)}>
                <div className="coif-album-mosaic">
                  {covers.length === 0
                    ? <div className="coif-album-empty-cover">empty</div>
                    : covers.map(c => <HairImg key={c.id} src={c.img} alt={c.name} className="coif-album-tile"/>)}
                </div>
                <div className="coif-album-meta">
                  <span className="coif-album-name">{a.name}</span>
                  <span className="coif-album-count">{a.hairstyleIds.length} saved</span>
                </div>
              </button>
            );
          })}
          {albums.length === 0 && !creating && (
            <div className="coif-album-placeholder">
              <p style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 22, margin: 0 }}>No albums yet.</p>
              <p style={{ color: "var(--muted)", marginTop: 6 }}>Group saved hairstyles by occasion, mood, or client.</p>
            </div>
          )}
        </div>
      </section>
      <section className="coif-all-saved">
        <div className="coif-section-head"><h2>All saves</h2></div>
        {items.length === 0 ? (
          <div className="coif-empty">
            <p style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 28 }}>Nothing saved yet.</p>
            <p>Tap the heart on any hairstyle to save it here.</p>
          </div>
        ) : (
          <Masonry items={items} savedSet={savedSet} toggleSave={toggleSave} openDetail={openDetail}/>
        )}
      </section>
    </section>
  );
}
function AlbumDetailScreen({ album, back, renameAlbum, deleteAlbum, removeFromAlbum, savedSet, toggleSave, openDetail }) {
  const items = album.hairstyleIds.map(id => window.HAIRSTYLES.find(h => h.id === id)).filter(Boolean);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(album.name);
  return (
    <section className="coif-screen coif-saved">
      <button className="coif-back" onClick={back}>← All albums</button>
      <header className="coif-saved-head">
        <div>
          <p className="coif-eyebrow">Album · {items.length} saved</p>
          {editing ? (
            <input className="coif-album-rename" value={name}
                   onChange={e => setName(e.target.value)}
                   onBlur={() => { renameAlbum(album.id, name); setEditing(false); }}
                   onKeyDown={e => { if (e.key === "Enter") { renameAlbum(album.id, name); setEditing(false); } }} autoFocus/>
          ) : (
            <h1 className="coif-h1" onClick={() => setEditing(true)} style={{ cursor: "text" }}>{album.name}</h1>
          )}
        </div>
        <button className="coif-btn coif-btn-ghost" onClick={() => { if (confirm(`Delete "${album.name}"?`)) deleteAlbum(album.id); }}>Delete album</button>
      </header>
      {items.length === 0 ? (
        <div className="coif-empty">
          <p style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: 28 }}>This album is empty.</p>
          <p>From any hairstyle page, choose "+ Add to album".</p>
        </div>
      ) : (
        <div className="coif-album-grid">
          {items.map(h => (
            <div key={h.id} className="coif-album-item">
              <HairImg src={h.img} alt={h.name} className="coif-album-item-img" onClick={() => openDetail(h.id)}/>
              <div className="coif-album-item-row">
                <span>{h.name}</span>
                <button onClick={() => removeFromAlbum(album.id, h.id)} aria-label="Remove">×</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

// ── PERSONA (mock SVG portrait) ─────────────────────────────────────────
// Builds an illustrated head where the hair shape, color, length, and face
// shape update based on prefs. Not generated — assembled from a handful of
// hand-drawn paths.

function hairBackPath(texture, length) {
  const sideX = 100, sideY = 180;
  const cx = 160, topY = 95;
  const bottomY = { short: 220, medium: 305, long: 395 }[length] || 220;
  const flare   = { short: 0,   medium: 14, long: 30  }[length] || 0;
  const right = 320 - sideX;

  // Top of head curve depending on texture
  let top = "";
  if (texture === "straight") {
    top = `M ${sideX} ${sideY} C ${sideX} ${topY-5}, ${right} ${topY-5}, ${right} ${sideY}`;
  } else if (texture === "wavy") {
    top = `M ${sideX-4} ${sideY} C ${sideX-6} ${topY}, ${right+6} ${topY}, ${right+4} ${sideY}`;
  } else if (texture === "curly") {
    top = `M ${sideX-8} ${sideY}
           Q ${sideX-12} ${topY-12}, ${cx-30} ${topY-3}
           Q ${cx} ${topY-22}, ${cx+30} ${topY-3}
           Q ${right+12} ${topY-12}, ${right+8} ${sideY}`;
  } else { // coily
    top = `M ${sideX-14} ${sideY}
           Q ${sideX-22} ${topY-30}, ${cx-42} ${topY-18}
           Q ${cx-15} ${topY-50}, ${cx} ${topY-28}
           Q ${cx+15} ${topY-50}, ${cx+42} ${topY-18}
           Q ${right+22} ${topY-30}, ${right+14} ${sideY}`;
  }

  // Bottom edge — adds wavy/curly modulation at the ends for long hair
  let bottom;
  if (length === "long" && (texture === "wavy" || texture === "curly")) {
    bottom = `L ${right+flare} ${bottomY-10}
              Q ${right+flare+4} ${bottomY+10}, ${right+flare-10} ${bottomY+4}
              Q ${cx} ${bottomY+18}, ${sideX-flare+10} ${bottomY+4}
              Q ${sideX-flare-4} ${bottomY+10}, ${sideX-flare} ${bottomY-10}`;
  } else {
    bottom = `L ${right+flare} ${bottomY} L ${sideX-flare} ${bottomY}`;
  }

  return `${top} ${bottom} Z`;
}

function hairFrontPath(texture) {
  // Small fringe / front piece resting on forehead
  if (texture === "straight") {
    return "M 115 155 Q 160 130 205 155 L 205 175 Q 160 165 115 175 Z";
  }
  if (texture === "wavy") {
    return "M 115 155 Q 138 130 160 145 Q 185 130 205 155 L 205 175 Q 160 170 115 175 Z";
  }
  if (texture === "curly") {
    return "M 110 155 Q 130 125 150 148 Q 170 130 195 148 Q 215 125 215 158 L 210 178 Q 160 172 108 180 Z";
  }
  // coily
  return "M 102 158 Q 130 120 162 142 Q 198 118 220 158 L 215 182 Q 160 176 102 182 Z";
}

function Persona({ prefs }) {
  const skinTones = { men: "#e8c197", women: "#f4d4b7", unisex: "#eecaa6" };
  const skin = skinTones[prefs.gender] || "#eecaa6";
  const hairColor = hairColorHex(prefs.color);

  const hasGender = prefs.gender !== "any";
  const hasTexture = prefs.texture !== "any";
  const hasColor = prefs.color !== "any";
  const hasLength = prefs.length !== "any";
  const hasFace = prefs.face !== "any";

  // face shape modifies ellipse dimensions
  const faceShape = {
    oval:   { rx: 55, ry: 72 },
    round:  { rx: 65, ry: 65 },
    heart:  { rx: 58, ry: 70 },
    square: { rx: 62, ry: 62 },
    oblong: { rx: 50, ry: 76 },
  }[prefs.face] || { rx: 60, ry: 70 };

  const showHair = hasTexture && hasLength;

  return (
    <svg viewBox="0 0 320 440" className="coif-persona-svg" preserveAspectRatio="xMidYMid meet">
      {/* Body / shoulders silhouette */}
      <path d="M30 440 L30 380 Q160 330 290 380 L290 440 Z" fill="var(--chip)"/>
      {/* Neck */}
      <rect x="143" y="246" width="34" height="60" rx="6" fill={skin}/>
      {/* Long hair back */}
      {showHair && <path d={hairBackPath(prefs.texture, prefs.length)} fill={hasColor ? hairColor : "var(--chip)"}/>}
      {/* Head */}
      <ellipse cx="160" cy="180" rx={faceShape.rx} ry={faceShape.ry} fill={skin}/>
      {/* Ears */}
      <ellipse cx={160 - faceShape.rx + 2} cy="190" rx="9" ry="14" fill={skin}/>
      <ellipse cx={160 + faceShape.rx - 2} cy="190" rx="9" ry="14" fill={skin}/>
      {/* Eyes — only after gender chosen */}
      {hasGender && (
        <g>
          <ellipse cx="140" cy="180" rx="4" ry="3" fill="#2a2018"/>
          <ellipse cx="180" cy="180" rx="4" ry="3" fill="#2a2018"/>
          {/* eyebrows: thicker for men, arched for women */}
          {prefs.gender === "men" ? (
            <g stroke="#3a2a1c" strokeWidth="3" strokeLinecap="round">
              <line x1="130" y1="167" x2="150" y2="166"/>
              <line x1="170" y1="166" x2="190" y2="167"/>
            </g>
          ) : prefs.gender === "women" ? (
            <g stroke="#3a2a1c" strokeWidth="2" fill="none" strokeLinecap="round">
              <path d="M130 168 Q 140 163 150 167"/>
              <path d="M170 167 Q 180 163 190 168"/>
            </g>
          ) : (
            <g stroke="#3a2a1c" strokeWidth="2.2" strokeLinecap="round">
              <line x1="131" y1="167" x2="149" y2="167"/>
              <line x1="171" y1="167" x2="189" y2="167"/>
            </g>
          )}
          {/* nose */}
          <path d="M158 195 Q 156 210 160 215 Q 164 210 162 195" fill="none" stroke="rgba(0,0,0,.15)" strokeWidth="1.5"/>
          {/* mouth */}
          {prefs.gender === "women"
            ? <path d="M148 225 Q 160 232 172 225 Q 160 230 148 225 Z" fill="#c47878"/>
            : <path d="M150 225 Q 160 228 170 225" stroke="#8a4a3a" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
          }
        </g>
      )}
      {/* Front fringe / cap */}
      {showHair && <path d={hairFrontPath(prefs.texture)} fill={hasColor ? hairColor : "var(--chip)"}/>}
      {/* Placeholder hint when nothing set */}
      {!showHair && (
        <text x="160" y="100" textAnchor="middle"
              fill="var(--muted)" fontSize="11"
              style={{ letterSpacing: "0.12em", textTransform: "uppercase" }}>
          your persona
        </text>
      )}
    </svg>
  );
}

// ── Match Me — landing screen ───────────────────────────────────────────
function MatchMeScreen({ prefs, setPrefs, setView, savedSet, toggleSave, openDetail }) {
  const { COLORS, TEXTURES, FACE_SHAPES, GENDERS, LENGTHS } = window.HS_META;

  // Compute fidelity & top matches based on filled fields
  const filled = ["gender","texture","face","color","length","maintenance"].filter(k => prefs[k] !== "any");
  const fidelity = Math.round((filled.length / 6) * 100);

  const matches = useMemo(() => {
    const scored = window.HAIRSTYLES.map(h => {
      let score = 0;
      if (prefs.gender === "any" || h.gender === prefs.gender || h.gender === "unisex") score += 2;
      if (prefs.texture === "any" || h.texture === prefs.texture) score += 3;
      if (prefs.face === "any" || h.faceShapes.includes(prefs.face)) score += 2;
      if (prefs.color === "any" || h.color === prefs.color) score += 2;
      if (prefs.length === "any" || h.length === prefs.length) score += 2;
      if (prefs.maintenance === "any" || h.maintenance === prefs.maintenance) score += 1;
      return { h, score };
    });
    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, 3);
  }, [prefs]);

  const top = matches[0]?.h;

  return (
    <section className="coif-screen coif-match">
      <header className="coif-match-hero">
        <p className="coif-eyebrow">Match me</p>
        <h1 className="coif-h1">
          Build your <span style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontWeight: 400 }}>persona</span>.<br/>
          We'll find your cut.
        </h1>
        <p className="coif-lede" style={{ maxWidth: 580 }}>
          A mock builder for now. As you describe yourself, the silhouette on the right takes shape and the top matches from our catalogue reorder themselves to suit.
        </p>
      </header>

      <div className="coif-match-grid">
        {/* Form */}
        <div className="coif-match-form">
          <BuilderField label="Gender" options={["any", ...GENDERS]} value={prefs.gender} onChange={v => setPrefs({...prefs, gender: v})}/>
          <BuilderField label="Hair texture" options={["any", ...TEXTURES]} value={prefs.texture} onChange={v => setPrefs({...prefs, texture: v})}/>
          <BuilderField label="Face shape" options={["any", ...FACE_SHAPES]} value={prefs.face} onChange={v => setPrefs({...prefs, face: v})}/>
          <BuilderField label="Hair color" options={["any", ...COLORS]} value={prefs.color} onChange={v => setPrefs({...prefs, color: v})} swatches/>
          <BuilderField label="Length wanted" options={["any", ...LENGTHS]} value={prefs.length} onChange={v => setPrefs({...prefs, length: v})}/>
          <BuilderField label="Maintenance" options={["any","low","medium","high"]} value={prefs.maintenance} onChange={v => setPrefs({...prefs, maintenance: v})}/>
          <div className="coif-match-form-foot">
            <button className="coif-btn coif-btn-ghost" onClick={() => setPrefs({ gender:"any", texture:"any", face:"any", color:"any", length:"any", maintenance:"any" })}>Reset</button>
          </div>
        </div>

        {/* Persona stage */}
        <div className="coif-persona-stage">
          <div className="coif-persona-card">
            <Persona prefs={prefs}/>
            <div className="coif-persona-meter">
              <div className="coif-persona-meter-head">
                <span>Persona fidelity</span>
                <span className="coif-persona-pct">{fidelity}%</span>
              </div>
              <div className="coif-persona-bar"><div style={{ width: `${fidelity}%` }}/></div>
              <p className="coif-persona-note">
                {fidelity === 0 && "Start with gender or texture."}
                {fidelity > 0 && fidelity < 50 && "Keep going — add a few more traits."}
                {fidelity >= 50 && fidelity < 100 && "Almost there."}
                {fidelity === 100 && "Persona complete."}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Top match preview */}
      {top && (
        <section className="coif-top-match">
          <div className="coif-section-head">
            <h2>Your top match</h2>
            <button className="coif-btn coif-btn-ghost" onClick={() => setView("search")}>See more →</button>
          </div>
          <div className="coif-top-match-row">
            {matches.map(({ h, score }, i) => (
              <button key={h.id} className="coif-top-match-card" onClick={() => openDetail(h.id)}>
                <div className="coif-top-match-rank">{i === 0 ? "Top match" : i === 1 ? "Runner-up" : "Also good"}</div>
                <HairImg src={h.img} alt={h.name} className="coif-top-match-img"/>
                <div className="coif-top-match-body">
                  <h3>{h.name}</h3>
                  <p>{h.gender} · {h.texture} · {h.length}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Where next */}
      <section className="coif-nav-cards">
        <div className="coif-section-head"><h2>Where to next?</h2></div>
        <div className="coif-nav-card-grid">
          <button className="coif-nav-card" onClick={() => setView("search")}>
            <span className="coif-nav-card-eyebrow">Catalogue</span>
            <span className="coif-nav-card-title">Search hairstyles<span aria-hidden> →</span></span>
            <span className="coif-nav-card-desc">Browse all {window.HAIRSTYLES.length} styles with a single keyword bar.</span>
          </button>
          <button className="coif-nav-card" onClick={() => setView("saved")}>
            <span className="coif-nav-card-eyebrow">Library</span>
            <span className="coif-nav-card-title">View saved<span aria-hidden> →</span></span>
            <span className="coif-nav-card-desc">Your hearted hairstyles, plus albums you've made.</span>
          </button>
        </div>
      </section>
    </section>
  );
}

function BuilderField({ label, options, value, onChange, swatches }) {
  return (
    <div className="coif-builder-field">
      <p className="coif-filter-label">{label}</p>
      <div className="coif-chips">
        {options.map(o => (
          <button key={o}
            className={"coif-chip" + (value === o ? " is-active" : "")}
            onClick={() => onChange(o)}>
            {swatches && o !== "any" && <span className="coif-swatch" style={{ background: swatchFor(o) }}/>}
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Tweaks ──────────────────────────────────────────────────────────────
const TWEAK_DEFAULTS = /*EDITMODE-BEGIN*/{
  "scheme": "warm",
  "type": "modern"
}/*EDITMODE-END*/;

// ── App shell ───────────────────────────────────────────────────────────
function App() {
  const [t, setTweak] = useTweaks(TWEAK_DEFAULTS);
  useEffect(() => { applyTheme(t.scheme, t.type); }, [t.scheme, t.type]);

  const [view, setView] = useState("match");
  const [currentId, setCurrentId] = useState(null);
  const [currentAlbumId, setCurrentAlbumId] = useState(null);
  const [query, setQuery] = useState("");

  const [saved, setSaved] = useState(() => readLS(LS_SAVED, []));
  const [albums, setAlbums] = useState(() => readLS(LS_ALBUMS, []));
  const [prefs, setPrefs] = useState(() => readLS(LS_PREFS, { gender:"any", texture:"any", face:"any", color:"any", length:"any", maintenance:"any" }));
  useEffect(() => writeLS(LS_SAVED, saved), [saved]);
  useEffect(() => writeLS(LS_ALBUMS, albums), [albums]);
  useEffect(() => writeLS(LS_PREFS, prefs), [prefs]);

  const savedSet = useMemo(() => new Set(saved), [saved]);
  const toggleSave = useCallback((id) => {
    setSaved(s => s.includes(id) ? s.filter(x => x !== id) : [id, ...s]);
  }, []);
  const openDetail = useCallback((id) => { setCurrentId(id); setView("detail"); window.scrollTo(0, 0); }, []);
  const back = useCallback(() => setView("search"), []);
  const openAlbum = useCallback((id) => { setCurrentAlbumId(id); setView("album"); window.scrollTo(0, 0); }, []);
  const addToAlbum = useCallback((albumId, hairId) => {
    setAlbums(as => as.map(a => a.id === albumId
      ? { ...a, hairstyleIds: a.hairstyleIds.includes(hairId) ? a.hairstyleIds : [hairId, ...a.hairstyleIds] }
      : a));
    if (!savedSet.has(hairId)) toggleSave(hairId);
  }, [savedSet, toggleSave]);
  const renameAlbum = useCallback((id, name) => {
    setAlbums(as => as.map(a => a.id === id ? { ...a, name: name.trim() || a.name } : a));
  }, []);
  const deleteAlbum = useCallback((id) => {
    setAlbums(as => as.filter(a => a.id !== id));
    setView("saved");
  }, []);
  const removeFromAlbum = useCallback((albumId, hairId) => {
    setAlbums(as => as.map(a => a.id === albumId
      ? { ...a, hairstyleIds: a.hairstyleIds.filter(x => x !== hairId) } : a));
  }, []);

  const currentAlbum = albums.find(a => a.id === currentAlbumId);

  return (
    <div className="coif-app">
      <main className="coif-main">
        {view === "match"   && <MatchMeScreen prefs={prefs} setPrefs={setPrefs} setView={setView} savedSet={savedSet} toggleSave={toggleSave} openDetail={openDetail}/>}
        {view === "search"  && <SearchScreen query={query} setQuery={setQuery} savedSet={savedSet} toggleSave={toggleSave} openDetail={openDetail}/>}
        {view === "detail"  && <DetailScreen id={currentId} back={back} savedSet={savedSet} toggleSave={toggleSave} albums={albums} addToAlbum={addToAlbum} openDetail={openDetail}/>}
        {view === "saved"   && <SavedScreen saved={saved} savedSet={savedSet} toggleSave={toggleSave} openDetail={openDetail} albums={albums} setAlbums={setAlbums} openAlbum={openAlbum}/>}
        {view === "album" && currentAlbum && <AlbumDetailScreen album={currentAlbum} back={() => setView("saved")} renameAlbum={renameAlbum} deleteAlbum={deleteAlbum} removeFromAlbum={removeFromAlbum} savedSet={savedSet} toggleSave={toggleSave} openDetail={openDetail}/>}
      </main>
      <RightRail view={view} setView={setView} savedCount={saved.length}/>

      <TweaksPanel title="Tweaks">
        <TweakSection label="Color scheme" />
        <TweakRadio label="" value={t.scheme} options={["warm","light","cool","dark"]} onChange={(v) => setTweak("scheme", v)} />
        <TweakSection label="Typography" />
        <TweakRadio label="" value={t.type} options={["modern","classic"]} onChange={(v) => setTweak("type", v)} />
        <TweakSection label="Reset" />
        <TweakButton label="Clear all saves & albums" onClick={() => {
          if (confirm("Clear all saved hairstyles and albums?")) { setSaved([]); setAlbums([]); }
        }} />
      </TweaksPanel>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App/>);
