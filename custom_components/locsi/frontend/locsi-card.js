/* Locsi műszerfal-kártya. Konfig: { type: "custom:locsi-card", device_id?: "...", title?: "..." } */
const EVENT_REFRESH_MS = 60000;

class LocsiCard extends HTMLElement {
  static getStubConfig() { return {}; }

  setConfig(config) {
    this._config = config || {};
    this._events = [];
    this._eventsAt = 0;
    this._key = null;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" });
  }

  getCardSize() { return 7; }

  set hass(hass) {
    this._hass = hass;
    this._ids = this._findEntities();
    if (this._ids.calendar && Date.now() - this._eventsAt > EVENT_REFRESH_MS) this._loadEvents();
    this._render();
  }

  _findEntities() {
    const all = Object.values(this._hass.entities || {}).filter((e) => e.platform === "locsi");
    const device = this._config.device_id || all[0]?.device_id;
    const ids = { zones: [], device };
    for (const e of all) {
      if (e.device_id !== device) continue;
      const [domain] = e.entity_id.split(".");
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

  async _loadEvents() {
    this._eventsAt = Date.now();
    const start = new Date();
    const end = new Date(start.getTime() + 7 * 86400000);
    try {
      const res = await this._hass.callWS({
        type: "call_service", domain: "calendar", service: "get_events",
        service_data: { start_date_time: start.toISOString(), end_date_time: end.toISOString() },
        target: { entity_id: this._ids.calendar }, return_response: true,
      });
      this._events = res.response?.[this._ids.calendar]?.events || [];
      this._key = null;
      this._render();
    } catch (err) {
      console.warn("locsi-card: naptár lekérése sikertelen", err);
    }
  }

  _el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  _when(value) {
    const allDay = value.length === 10;
    const date = new Date(allDay ? `${value}T00:00:00` : value);
    const opts = { weekday: "short", month: "2-digit", day: "2-digit" };
    if (!allDay) Object.assign(opts, { hour: "2-digit", minute: "2-digit" });
    return date.toLocaleString(this._hass.locale?.language || "hu", opts);
  }

  _call(domain, service, entity_id, data = {}) {
    this._hass.callService(domain, service, { entity_id, ...data });
  }

  _render() {
    const ids = this._ids;
    const st = (id) => (id ? this._hass.states[id] : undefined);
    const used = [...ids.zones, ids.stopAll, ids.duration, ids.temp, ids.hum, ids.rain, ids.next, ids.smart];
    const key = JSON.stringify(used.map((id) => st(id) && [st(id).state, st(id).attributes]));
    if (key === this._key) return;   // csak változáskor rajzolunk újra
    this._key = key;

    const card = this._el("ha-card");
    const style = this._el("style");
    style.textContent = `
      .wrap{color:var(--primary-text-color);padding:16px;display:flex;flex-direction:column;gap:14px}
      .head{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px}
      .title{font-size:1.3rem;font-weight:500}.dim{color:var(--secondary-text-color);font-size:.9rem}
      .zones{display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px}
      button{font:inherit;cursor:pointer;border:1px solid var(--divider-color);border-radius:12px;
        background:transparent;color:var(--primary-text-color);padding:10px}
      button.on{background:var(--primary-color);border-color:var(--primary-color);color:var(--text-primary-color)}
      button:disabled{opacity:.4;cursor:default}
      .row{display:flex;align-items:center;gap:8px}.grow{flex:1}
      .stop{color:var(--error-color);border-color:var(--error-color);width:100%}
      .ev{display:flex;gap:10px;font-size:.9rem;padding:3px 0}.ev .dim{min-width:110px}`;
    const wrap = this._el("div", "wrap");
    card.append(style, wrap);

    if (!ids.device) {
      wrap.append(this._el("div", "dim", "Nincs hozzáadott Locsi eszköz."));
      this.shadowRoot.replaceChildren(card);
      return;
    }
    const ok = (s) => s && !["unavailable", "unknown"].includes(s.state);
    const head = this._el("div", "head");
    const name = this._hass.devices?.[ids.device];
    head.append(this._el("div", "title", this._config.title || name?.name_by_user || name?.name || "Locsi"));
    const env = [ids.temp, ids.hum, ids.rain].map(st).filter(ok)
      .map((s) => `${s.state} ${s.attributes.unit_of_measurement || ""}`).join(" · ");
    head.append(this._el("div", "dim", env));
    wrap.append(head);

    const zones = this._el("div", "zones");
    for (const id of ids.zones) {
      const s = st(id);
      const on = s.state === "on";
      const btn = this._el("button", on ? "on" : "", `Zóna ${s.attributes.zone ?? "?"}${on ? " 💧" : ""}`);
      btn.disabled = !ok(s);
      btn.onclick = () => this._call("switch", on ? "turn_off" : "turn_on", id);
      zones.append(btn);
    }
    wrap.append(zones);

    const dur = st(ids.duration);
    if (ok(dur)) {
      const row = this._el("div", "row");
      const value = Number(dur.state);
      const step = (d) => this._call("number", "set_value", ids.duration, { value: Math.min(180, Math.max(1, value + d)) });
      const minus = this._el("button", "", "−5");
      const plus = this._el("button", "", "+5");
      minus.onclick = () => step(-5);
      plus.onclick = () => step(5);
      row.append(this._el("div", "grow", `Indítási idő: ${value} perc`), minus, plus);
      wrap.append(row);
    }
    if (st(ids.stopAll)) {
      const stop = this._el("button", "stop", "Összes leállítása");
      stop.disabled = st(ids.stopAll).state === "unavailable";
      stop.onclick = () => this._call("button", "press", ids.stopAll);
      wrap.append(stop);
    }

    const next = st(ids.next);
    if (ok(next)) wrap.append(this._el("div", "", `Következő: ${this._when(next.state)} · ${next.attributes.summary || ""}`));
    const smart = st(ids.smart);
    if (ok(smart)) {
      const zonesText = (smart.attributes.zones || []).map((z) => `${z.name} ${z.minutes} p`).join(", ");
      wrap.append(this._el("div", "", `Okos öntözés ma: ×${smart.state}`), this._el("div", "dim", zonesText));
    }

    if (this._events.length) {
      const list = this._el("div");
      list.append(this._el("div", "dim", "Következő 7 nap"));
      for (const ev of this._events.slice(0, 8)) {
        const row = this._el("div", "ev");
        row.append(this._el("span", "dim", this._when(ev.start)), this._el("span", "", ev.summary));
        list.append(row);
      }
      wrap.append(list);
    }
    this.shadowRoot.replaceChildren(card);
  }
}

if (!customElements.get("locsi-card")) {
  customElements.define("locsi-card", LocsiCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "locsi-card", name: "Locsi öntözés", description: "Zónák, időjárás, naptár és okos öntözés" });
}
