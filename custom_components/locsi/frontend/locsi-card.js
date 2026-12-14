/* Locsi műszerfal-kártya – a slocsi.hu "Smart Home Dark + Neon" stílusában.
 * type: custom:locsi-card  (minden beállítás a vizuális szerkesztőben is elérhető) */

const SECTIONS = {
  header: "Fejléc",
  metrics: "Hőmérséklet / pára / eső",
  zones: "Zónák",
  duration: "Indítási idő",
  stop: "Összes leállítása",
  next: "Következő locsolás",
  smart: "Okos öntözés",
  calendar: "Naptár",
  agenda: "Eseménylista",
};
const TYPES = {
  w: { label: "Locsolás", icon: "mdi:water" },
  d: { label: "Lezajlott", icon: "mdi:check-circle-outline" },
  s: { label: "Kihagyva", icon: "mdi:water-off" },
  f: { label: "Trágyázás", icon: "mdi:sprout" },
  b: { label: "Kihagyás (naptár)", icon: "mdi:calendar-remove" },
};
const DEFAULTS = {
  theme: "locsi-dark",
  sections: Object.keys(SECTIONS),
  event_types: Object.keys(TYPES),
  columns: 0,
  durations: "5, 10, 20, 30",
  calendar_view: "week",
  agenda_days: 7,
  agenda_max: 6,
  animations: true,
  glow: true,
  compact: false,
  radius: 14,
};
const WEEKDAYS = ["H", "K", "Sze", "Cs", "P", "Szo", "V"];

const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 62V34" stroke="#10b981" stroke-width="4" stroke-linecap="round" fill="none"/>
<path d="M32 50c-10 0-15-5-16-12 9 0 15 4 16 12z" fill="#047857"/><g fill="#34d399"><ellipse cx="32" cy="10" rx="7" ry="10"/>
<ellipse cx="45" cy="20" rx="7" ry="10" transform="rotate(72 45 20)"/><ellipse cx="40" cy="34" rx="7" ry="10" transform="rotate(144 40 34)"/>
<ellipse cx="24" cy="34" rx="7" ry="10" transform="rotate(216 24 34)"/><ellipse cx="19" cy="20" rx="7" ry="10" transform="rotate(288 19 20)"/></g>
<circle cx="32" cy="23" r="7" fill="#ffb800"/></svg>`;

const CSS = `
:host{--mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace}
ha-card{display:block;overflow:hidden;color:var(--text);border-radius:calc(var(--r) + 4px);border:1px solid var(--border);
  background:radial-gradient(at 20% 0%,color-mix(in srgb,var(--accent) 7%,transparent),transparent 50%),
  radial-gradient(at 80% 100%,color-mix(in srgb,var(--accent2) 6%,transparent),transparent 50%),var(--bg);
  font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.locsi-dark{--bg:#0a0e1a;--bg2:#0f1422;--card:#131826;--border:#1f2740;--text:#e8edf5;--dim:#8a93a8;--accent:#00ff9f;--accent2:#00d9ff;--warm:#ffb800;--danger:#ff3b5c}
.locsi-light{--bg:#f6f7fb;--bg2:#eef1f8;--card:#fff;--border:#e3e7f0;--text:#0d1424;--dim:#5b6478;--accent:#00b478;--accent2:#0090c0;--warm:#b87f00;--danger:#e0264a}
.ha{--bg:var(--ha-card-background,var(--card-background-color));--bg2:var(--secondary-background-color);--card:var(--card-background-color);
  --border:var(--divider-color);--text:var(--primary-text-color);--dim:var(--secondary-text-color);--accent:var(--primary-color);--accent2:var(--accent-color);--warm:var(--warning-color,#ffa600);--danger:var(--error-color,#db4437)}
.wrap{padding:16px;display:flex;flex-direction:column;gap:14px;container-type:inline-size}
.compact .wrap{padding:10px;gap:9px}
.box{background:var(--card);border:1px solid var(--border);border-radius:var(--r);padding:14px}
.compact .box{padding:9px}
.label{font:500 11px var(--mono);color:var(--dim);text-transform:uppercase;letter-spacing:.12em}
.head{display:flex;align-items:center;gap:12px}
.head svg{width:34px;height:34px;filter:drop-shadow(0 0 10px rgba(16,185,129,.55));flex:none}
.title{font:600 22px var(--mono);letter-spacing:-.02em}
.sub{font:11px var(--mono);color:var(--dim)}
.dot{width:8px;height:8px;border-radius:50%;background:var(--danger);box-shadow:0 0 8px var(--danger);margin-left:auto;flex:none}
.dot.ok{background:var(--accent);box-shadow:0 0 8px var(--accent)}
.anim .dot.ok{animation:pulse 2s ease-in-out infinite}
@keyframes pulse{50%{opacity:.45}}
.metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:10px}
.metric{position:relative;overflow:hidden;cursor:pointer}
.metric .val{font:500 32px var(--mono);letter-spacing:-.02em;margin:4px 0 8px;white-space:nowrap}
.compact .metric .val{font-size:22px;margin:2px 0 6px}
.metric .val small{font-size:13px;color:var(--dim);margin-left:4px}
.bar{height:4px;background:var(--bg2);border-radius:2px;overflow:hidden}
.bar i{display:block;height:100%;background:var(--accent);box-shadow:0 0 8px var(--accent)}
.bar i.c2{background:var(--accent2);box-shadow:0 0 8px var(--accent2)}
button{font:inherit;color:inherit;cursor:pointer;background:var(--bg2);border:1px solid var(--border);border-radius:10px;transition:border-color .15s,transform .1s,box-shadow .2s}
button:hover:not(:disabled){border-color:var(--accent)}
button:active:not(:disabled){transform:scale(.96)}
button:focus-visible{outline:2px solid var(--accent2);outline-offset:2px}
button:disabled{opacity:.4;cursor:default}
.zones{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(105px,1fr))}
.zone{position:relative;overflow:hidden;padding:14px 8px;display:flex;flex-direction:column;align-items:center;gap:5px;background:var(--card)}
.compact .zone{padding:8px 6px;gap:2px}
.zone ha-icon{--mdc-icon-size:24px;color:var(--dim)}
.zone .zn{font:11px var(--mono);color:var(--dim);letter-spacing:.1em}
.zone .zl{font-weight:500;overflow-wrap:anywhere}
.zone.on{border-color:var(--accent);background:linear-gradient(135deg,color-mix(in srgb,var(--accent) 20%,var(--card)),color-mix(in srgb,var(--accent2) 14%,var(--card)))}
.zone.on ha-icon{color:var(--accent)}
.glow .zone.on{box-shadow:0 0 24px color-mix(in srgb,var(--accent) 30%,transparent)}
.anim .zone.on::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--accent) 18%,transparent),transparent);animation:shimmer 1.8s infinite}
@keyframes shimmer{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.chips{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.chips button{flex:1;min-width:48px;padding:8px 4px;font:13px var(--mono)}
.chips button.sel{background:var(--accent);border-color:var(--accent);color:#002414;font-weight:700}
.stop{width:100%;padding:12px;border-radius:999px;background:var(--danger);border-color:var(--danger);color:#fff;font-weight:600}
.stop:hover:not(:disabled){border-color:var(--danger);box-shadow:0 0 18px color-mix(in srgb,var(--danger) 45%,transparent)}
.big{font:500 22px var(--mono);margin-top:4px}
.row{display:flex;align-items:center;gap:8px}.row .grow{flex:1;text-align:center}
.nav{padding:4px 11px}
.grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px;margin-top:8px}
.wd{text-align:center;font:11px var(--mono);color:var(--dim)}.wd.we{color:var(--warm)}
.cell{height:62px;padding:3px;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-start;gap:2px;overflow:hidden;border-radius:7px;font:12px var(--mono);text-align:left}
.compact .cell{height:44px}
.cell b{font-size:12px}.cell.other{opacity:.35}.cell.we b{color:var(--warm)}
.cell.today{border-color:var(--accent2)}
.cell.sel{border-color:var(--accent);box-shadow:0 0 0 1px var(--accent)}
.cell.blocked{background-image:repeating-linear-gradient(135deg,color-mix(in srgb,var(--danger) 18%,transparent) 0 5px,transparent 5px 10px)}
.tag{font-size:9px;line-height:1.3;padding:0 3px;border-radius:3px;white-space:nowrap;overflow:hidden}
.w{--c:var(--accent2)}.d{--c:var(--accent)}.s,.b{--c:var(--danger)}.f{--c:var(--warm)}
.tag,.badge{background:color-mix(in srgb,var(--c) 18%,transparent);color:var(--c)}
.legend{display:flex;flex-wrap:wrap;gap:5px 10px;margin-top:8px;font:11px var(--mono)}
.badge{border-radius:999px;padding:1px 8px}
.item{display:flex;gap:10px;align-items:flex-start;padding:8px 0;border-top:1px solid var(--border)}
.item ha-icon{--mdc-icon-size:18px;color:var(--c);flex:none}
.item .t{font-size:14px;overflow-wrap:anywhere}.item.s .t{text-decoration:line-through;color:var(--dim)}
.note{font-size:12px;line-height:1.45;border:1px solid var(--warm);border-radius:var(--r);padding:9px 11px}
.empty{color:var(--dim);font-size:13px;padding-top:6px}
@media (prefers-reduced-motion:reduce){.anim *,.anim *::after{animation:none!important}}
`;

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));
const ok = (s) => s && !["unavailable", "unknown"].includes(s.state);

function eventType(summary) {
  if (summary.startsWith("Kihagyva")) return "s";
  if (summary.startsWith("Trágyázás")) return "f";
  if (summary.startsWith("Locsolás-kihagyás")) return "b";
  if (summary.startsWith("Lezajlott")) return "d";
  return "w";
}

class LocsiCard extends HTMLElement {
  static getStubConfig() { return {}; }
  static getConfigElement() { return document.createElement("locsi-card-editor"); }

  setConfig(config) {
    this._config = { ...DEFAULTS, ...config };
    this._events = [];
    this._range = null;
    this._fetchedAt = 0;
    this._offset = 0;
    this._selected = null;
    this._key = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: "open" });
      this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    }
    if (this._hass) this.hass = this._hass;
  }

  getCardSize() { return this._config?.compact ? 8 : 12; }

  set hass(hass) {
    this._hass = hass;
    this._ids = this._findEntities();
    this._loadEvents();
    this._render();
  }

  _findEntities() {
    const all = Object.values(this._hass.entities || {}).filter((e) => e.platform === "locsi");
    const device = this._config.device_id || all[0]?.device_id;
    const ids = { zones: [], device };
    for (const e of all) {
      if (e.device_id !== device) continue;
      const domain = e.entity_id.split(".")[0];
      const state = this._hass.states[e.entity_id];
      if (!state) continue;
      if (domain === "switch") ids.zones.push(e.entity_id);
      else if (domain === "button") ids.stopAll = e.entity_id;
      else if (domain === "number") ids.duration = e.entity_id;
      else if (domain === "calendar") ids.calendar = e.entity_id;
      else if (e.translation_key === "next_watering") ids.next = e.entity_id;
      else if (e.translation_key === "smart_multiplier") ids.smart = e.entity_id;
      else if (e.translation_key === "rain") ids.rain = e.entity_id;
      else if (state.attributes.device_class === "temperature") ids.temp = e.entity_id;
      else if (state.attributes.device_class === "humidity") ids.hum = e.entity_id;
    }
    ids.zones.sort((a, b) => this._hass.states[a].attributes.zone - this._hass.states[b].attributes.zone);
    return ids;
  }

  _visibleRange() {
    const today = addDays(new Date(), 0);
    let first;
    let count;
    if (this._config.calendar_view === "month") {
      const month = new Date(today.getFullYear(), today.getMonth() + this._offset, 1);
      first = monday(month);
      count = 42;
    } else {
      first = addDays(monday(today), this._offset * 7);
      count = this._config.calendar_view === "two_weeks" ? 14 : 7;
    }
    return { first, count };
  }

  async _loadEvents() {
    const id = this._ids?.calendar;
    if (!id) return;
    const { first, count } = this._visibleRange();
    const today = addDays(new Date(), 0);
    const start = first < today ? first : today;
    const viewEnd = addDays(first, count);
    const agendaEnd = addDays(today, this._config.agenda_days);
    const end = viewEnd > agendaEnd ? viewEnd : agendaEnd;
    // A felhő állapotának változásakor azonnal, egyébként percenként frissítünk.
    const range = `${id}|${isoDay(start)}|${isoDay(end)}|${this._hass.states[id]?.attributes.cloud}`;
    if (range === this._range && Date.now() - this._fetchedAt < 60000) return;
    this._range = range;
    this._fetchedAt = Date.now();
    try {
      const res = await this._hass.callWS({
        type: "call_service", domain: "calendar", service: "get_events",
        service_data: { start_date_time: start.toISOString(), end_date_time: end.toISOString() },
        target: { entity_id: id }, return_response: true,
      });
      if (range !== this._range) return;   // közben lapoztak
      this._events = (res.response?.[id]?.events || []).map((e) => {
        const allDay = e.start.length === 10;
        const date = new Date(allDay ? `${e.start}T00:00:00` : e.start);
        return { summary: e.summary, description: e.description, allDay, date, day: isoDay(date), type: eventType(e.summary) };
      });
      this._error = null;
    } catch (err) {
      this._error = err.message || String(err);
    }
    this._key = null;
    this._render();
  }

  _shown() { return this._events.filter((e) => this._config.event_types.includes(e.type)); }

  _zone(id) {
    const state = this._hass.states[id];
    const n = state.attributes.zone;
    const cloudName = this._hass.states[this._ids.calendar]?.attributes.zone_names?.[n - 1];
    return {
      id, n, state,
      name: this._config[`zone_${n}_name`] || cloudName || `Zóna ${n}`,
      icon: this._config[`zone_${n}_icon`] || "mdi:sprinkler-variant",
      hidden: this._config[`zone_${n}_hidden`],
    };
  }

  _time(event) {
    return event.allDay ? "egész nap" : event.date.toLocaleTimeString("hu", { hour: "2-digit", minute: "2-digit" });
  }

  _dayLabel(date) {
    return date.toLocaleDateString("hu", { month: "short", day: "numeric", weekday: "short" });
  }

  _item(event, withDay) {
    const when = `${withDay ? `${this._dayLabel(event.date)} · ` : ""}${this._time(event)}`;
    return `<div class="item ${event.type}"><ha-icon icon="${TYPES[event.type].icon}"></ha-icon><div>
      <div class="t">${esc(event.summary)}</div><div class="sub">${esc(when)}${event.description ? ` · ${esc(event.description)}` : ""}</div></div></div>`;
  }

  _section(name) {
    const ids = this._ids;
    const st = (id) => (id ? this._hass.states[id] : undefined);
    switch (name) {
      case "header": {
        const device = this._hass.devices?.[ids.device];
        const online = ids.zones.some((id) => st(id).state !== "unavailable") || ok(st(ids.temp));
        const running = ids.zones.filter((id) => st(id).state === "on").length;
        return `<div class="head">${LOGO}<div><div class="title">${esc(this._config.title || device?.name_by_user || device?.name || "Locsi")}</div>
          <div class="sub">${!online ? "nem elérhető" : running ? `${running} zóna locsol` : "minden zóna áll"}</div></div><span class="dot ${online ? "ok" : ""}"></span></div>`;
      }
      case "metrics": {
        const metric = (id, label, max, cls) => {
          const s = st(id);
          if (!ok(s)) return "";
          const width = Math.min(100, Math.max(0, (Number(s.state) / max) * 100));
          return `<div class="box metric" data-act="info" data-id="${id}"><div class="label">${label}</div>
            <div class="val">${esc(s.state)}<small>${esc(s.attributes.unit_of_measurement)}</small></div><div class="bar"><i class="${cls}" style="width:${width}%"></i></div></div>`;
        };
        return `<div class="metrics">${metric(ids.temp, "Hőmérséklet", 45, "")}${metric(ids.hum, "Pára", 100, "c2")}${metric(ids.rain, "Eső", 20, "c2")}</div>`;
      }
      case "zones": {
        const columns = Number(this._config.columns);
        const style = columns ? ` style="grid-template-columns:repeat(${Math.min(8, columns)},minmax(0,1fr))"` : "";
        const buttons = ids.zones.map((id) => this._zone(id)).filter((z) => !z.hidden).map((z) => {
          const on = z.state.state === "on";
          return `<button class="zone ${on ? "on" : ""}" data-act="zone" data-id="${z.id}" aria-pressed="${on}" ${z.state.state === "unavailable" ? "disabled" : ""}>
            <ha-icon icon="${esc(z.icon)}"></ha-icon><span class="zn">Z${esc(z.n)}</span><span class="zl">${esc(z.name)}</span></button>`;
        }).join("");
        return buttons ? `<div class="zones"${style}>${buttons}</div>` : "";
      }
      case "duration": {
        const s = st(ids.duration);
        if (!ok(s)) return "";
        const current = Number(s.state);
        const presets = String(this._config.durations).split(",").map(Number).filter((n) => n >= 1 && n <= 180);
        return `<div class="box"><div class="row"><div class="label">Indítási idő</div><span class="grow"></span>
          <button class="nav" data-act="dur" data-v="${current - 1}" aria-label="Kevesebb">−</button><b>${current} perc</b>
          <button class="nav" data-act="dur" data-v="${current + 1}" aria-label="Több">+</button></div>
          <div class="chips">${presets.map((n) => `<button class="${n === current ? "sel" : ""}" data-act="dur" data-v="${n}">${n}p</button>`).join("")}</div></div>`;
      }
      case "stop": {
        const s = st(ids.stopAll);
        return s ? `<button class="stop" data-act="stop" ${s.state === "unavailable" ? "disabled" : ""}>Összes leállítása</button>` : "";
      }
      case "next": {
        const s = st(ids.next);
        if (!ok(s)) return "";
        const date = new Date(s.state);
        return `<div class="box"><div class="label">Következő locsolás</div>
          <div class="big">${esc(date.toLocaleTimeString("hu", { hour: "2-digit", minute: "2-digit" }))}</div>
          <div class="sub">${esc(this._dayLabel(date))} · ${esc(s.attributes.summary)}</div></div>`;
      }
      case "smart": {
        const s = st(ids.smart);
        if (!ok(s)) return "";
        const zones = (s.attributes.zones || []).map((z) => `<span class="badge w">${esc(z.name)} ${esc(z.minutes)} p</span>`).join("");
        return `<div class="box"><div class="label">Okos öntözés ma</div><div class="big">×${esc(s.state)}</div><div class="legend">${zones}</div></div>`;
      }
      case "calendar": return ids.calendar ? this._calendar() : "";
      case "agenda": {
        if (!ids.calendar) return "";
        const today = addDays(new Date(), 0);
        const limit = addDays(today, this._config.agenda_days);
        const list = this._shown().filter((e) => e.date >= today && e.date < limit).slice(0, this._config.agenda_max);
        return `<div class="box"><div class="label">Következő ${esc(this._config.agenda_days)} nap</div>
          ${list.map((e) => this._item(e, true)).join("") || `<div class="empty">Nincs esemény.</div>`}</div>`;
      }
      default: return "";
    }
  }

  _calendar() {
    const { first, count } = this._visibleRange();
    const month = this._config.calendar_view === "month" ? addDays(first, 15).getMonth() : null;
    const today = isoDay(new Date());
    const byDay = {};
    for (const e of this._shown()) (byDay[e.day] ||= []).push(e);
    const title = month === null
      ? `${this._dayLabel(first)} – ${this._dayLabel(addDays(first, count - 1))}`
      : addDays(first, 15).toLocaleDateString("hu", { year: "numeric", month: "long" });
    let cells = WEEKDAYS.map((d, i) => `<div class="wd ${i > 4 ? "we" : ""}">${d}</div>`).join("");
    for (let i = 0; i < count; i++) {
      const date = addDays(first, i);
      const key = isoDay(date);
      const events = byDay[key] || [];
      const types = [...new Set(events.map((e) => e.type))];
      const cls = [i % 7 > 4 && "we", key === today && "today", key === this._selected && "sel",
        month !== null && date.getMonth() !== month && "other", types.includes("b") && "blocked"].filter(Boolean).join(" ");
      const tags = types.slice(0, 3).map((t) => {
        const n = events.filter((e) => e.type === t).length;
        return `<span class="tag ${t}">${{ w: "💧", d: "✓", s: "⊘", f: "🌱", b: "✕" }[t]}${n > 1 ? n : ""}</span>`;
      }).join("");
      cells += `<button class="cell ${cls}" data-act="day" data-v="${key}" aria-label="${esc(this._dayLabel(date))}, ${events.length} esemény"><b>${date.getDate()}</b>${tags}</button>`;
    }
    const legend = this._config.event_types.map((t) => `<span class="badge ${t}">${TYPES[t]?.label}</span>`).join("");
    const selected = this._selected
      ? (byDay[this._selected] || []).map((e) => this._item(e, false)).join("") || `<div class="empty">Ezen a napon nincs esemény.</div>`
      : "";
    return `<div class="box"><div class="row"><button class="nav" data-act="page" data-v="-1" aria-label="Előző">‹</button>
      <div class="grow label">${esc(title)}</div><button class="nav" data-act="page" data-v="1" aria-label="Következő">›</button></div>
      <div class="grid">${cells}</div><div class="legend">${legend}</div>${selected}</div>`;
  }

  _notice() {
    if (this._error) return `<div class="note">A naptár nem tölthető be: ${esc(this._error)}</div>`;
    const attrs = this._hass.states[this._ids.calendar]?.attributes;
    if (!this._config.sections.some((s) => s === "calendar" || s === "agenda")) return "";
    if (attrs?.cloud === "off") return `<div class="note">A trágyázás, a kihagyások és az előzmények a Locsi felhőből jönnek. Kapcsold be: Eszközök és szolgáltatások → Locsi → Beállítás (fogaskerék).</div>`;
    if (attrs?.cloud === "error") return `<div class="note">A Locsi felhő nem érhető el: ${esc(attrs.cloud_error)}</div>`;
    return "";
  }

  _render() {
    const ids = this._ids;
    const watched = [...ids.zones, ids.stopAll, ids.duration, ids.temp, ids.hum, ids.rain, ids.next, ids.smart, ids.calendar];
    const key = JSON.stringify([isoDay(new Date()), watched.map((id) => id && [this._hass.states[id]?.state, this._hass.states[id]?.attributes])]);
    if (key === this._key) return;
    this._key = key;
    const c = this._config;
    const theme = ["locsi-dark", "locsi-light", "ha"].includes(c.theme) ? c.theme
      : this._hass.themes?.darkMode ? "locsi-dark" : "locsi-light";
    const rgb = (v) => (Array.isArray(v) ? `rgb(${v.map(Number).join(",")})` : null);
    const vars = [`--r:${Number(c.radius)}px`, rgb(c.accent) && `--accent:${rgb(c.accent)}`, rgb(c.accent2) && `--accent2:${rgb(c.accent2)}`]
      .filter(Boolean).join(";");
    const body = ids.device
      ? c.sections.map((s) => this._section(s)).join("") + this._notice()
      : `<div class="empty">Nincs hozzáadott Locsi eszköz.</div>`;
    const cls = [theme, c.animations && "anim", c.glow && "glow", c.compact && "compact"].filter(Boolean).join(" ");
    this.shadowRoot.innerHTML = `<style>${CSS}</style><ha-card class="${cls}" style="${vars}"><div class="wrap">${body}</div></ha-card>`;
  }

  _redraw() {
    this._key = null;
    this._render();
  }

  _onClick(ev) {
    const target = ev.target.closest("[data-act]");
    if (!target || target.disabled) return;
    const { act, id, v } = target.dataset;
    const call = (domain, service, entity_id, data = {}) => this._hass.callService(domain, service, { entity_id, ...data });
    if (act === "zone") call("switch", this._hass.states[id].state === "on" ? "turn_off" : "turn_on", id);
    else if (act === "stop") call("button", "press", this._ids.stopAll);
    else if (act === "dur") call("number", "set_value", this._ids.duration, { value: Math.min(180, Math.max(1, Number(v))) });
    else if (act === "info") this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } }));
    else if (act === "day") { this._selected = this._selected === v ? null : v; this._redraw(); }
    else if (act === "page") {
      this._offset += Number(v);
      this._selected = null;
      this._loadEvents();
      this._redraw();
    }
  }
}

const select = (options, extra = {}) => ({
  select: { mode: "dropdown", options: Object.entries(options).map(([value, label]) => ({ value, label })), ...extra },
});
const number = (min, max) => ({ number: { min, max, mode: "box" } });

const SCHEMA = [
  { name: "device_id", label: "Locsi eszköz", selector: { device: { integration: "locsi" } } },
  { name: "title", label: "Cím", selector: { text: {} } },
  { name: "sections", label: "Megjelenő részek (húzással rendezhető)", selector: select(SECTIONS, { multiple: true, reorder: true, mode: "dropdown" }) },
  { type: "expandable", name: "look", title: "Kinézet", flatten: true, schema: [
    { name: "theme", label: "Téma", selector: select({ "locsi-dark": "Locsi sötét", "locsi-light": "Locsi világos", auto: "Locsi, HA sötét/világos szerint", ha: "Home Assistant téma" }) },
    { name: "accent", label: "Kiemelő szín", selector: { color_rgb: {} } },
    { name: "accent2", label: "Második szín", selector: { color_rgb: {} } },
    { name: "radius", label: "Sarkok lekerekítése (px)", selector: number(0, 28) },
    { name: "columns", label: "Zóna-oszlopok (0 = automatikus)", selector: number(0, 8) },
    { name: "compact", label: "Kompakt nézet", selector: { boolean: {} } },
    { name: "animations", label: "Animációk", selector: { boolean: {} } },
    { name: "glow", label: "Neon ragyogás", selector: { boolean: {} } },
  ] },
  { type: "expandable", name: "cal", title: "Naptár és indítás", flatten: true, schema: [
    { name: "calendar_view", label: "Naptár nézet", selector: select({ week: "Heti", two_weeks: "Kétheti", month: "Havi" }) },
    { name: "event_types", label: "Megjelenő események", selector: select(Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, t.label])), { multiple: true }) },
    { name: "agenda_days", label: "Eseménylista: napok", selector: number(1, 30) },
    { name: "agenda_max", label: "Eseménylista: legfeljebb ennyi sor", selector: number(1, 30) },
    { name: "durations", label: "Gyors időtartamok (percek, vesszővel)", selector: { text: {} } },
  ] },
  ...Array.from({ length: 8 }, (_, i) => ({ type: "expandable", name: `z${i + 1}`, title: `Zóna ${i + 1}`, flatten: true, schema: [
    { name: `zone_${i + 1}_name`, label: "Név", selector: { text: {} } },
    { name: `zone_${i + 1}_icon`, label: "Ikon", selector: { icon: {} } },
    { name: `zone_${i + 1}_hidden`, label: "Elrejtés", selector: { boolean: {} } },
  ] })),
];

class LocsiCardEditor extends HTMLElement {
  setConfig(config) { this._config = config; this._update(); }
  set hass(hass) { this._hass = hass; this._update(); }

  _update() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (schema) => schema.label || schema.title || schema.name;
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config: ev.detail.value } }));
      });
      this.append(this._form);
    }
    this._form.hass = this._hass;
    this._form.schema = SCHEMA;
    this._form.data = { ...DEFAULTS, ...this._config };
  }
}

if (!customElements.get("locsi-card")) {
  customElements.define("locsi-card", LocsiCard);
  customElements.define("locsi-card-editor", LocsiCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "locsi-card", name: "Locsi öntözés", preview: true, description: "Zónák, időjárás, naptár és okos öntözés" });
}
