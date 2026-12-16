// Day strip: clock, weekday and date, Tbilisi weather, and today's tasks.
const M = Modifier, P = ColorProvider;
const LAT = 41.72, LON = 44.73;
// Clear ground: the wallpaper shows through. The ink is dark in light mode and white in dark mode.
const K = { ground: Color.Transparent, ink: P("#062B4A", "#FFFFFF"), soft: P("#2E4A63", "#DCE4EC"), muted: P("#3E5A73", "#C4CED8"), box: P(Color(0x14062B4A), Color(0x33FFFFFF)),
  accent: P("#0F55B5", "#8CCBFF"), onAccent: P("#FFFFFF", "#0B2C47"), track: P("#AAC6E0", "#5A7084"), sun: P("#9A5B00", "#FFC23D") };
const WD = ["კვირა", "ორშაბათი", "სამშაბათი", "ოთხშაბათი", "ხუთშაბათი", "პარასკევი", "შაბათი"];
const WDS = ["კვი", "ორშ", "სამ", "ოთხ", "ხუთ", "პარ", "შაბ"];
const MON = ["იანვარი", "თებერვალი", "მარტი", "აპრილი", "მაისი", "ივნისი", "ივლისი", "აგვისტო", "სექტემბერი", "ოქტომბერი", "ნოემბერი", "დეკემბერი"];
const MONS = ["იან", "თებ", "მარ", "აპრ", "მაი", "ივნ", "ივლ", "აგვ", "სექ", "ოქტ", "ნოე", "დეკ"];
const SKY_WORD = { clear: "მოწმენდილი", partly: "მცირედ ღრუბლიანი", cloud: "ღრუბლიანი", fog: "ნისლი", drizzle: "ჟინჟღილი", rain: "წვიმა", snow: "თოვლი", storm: "ჭექა-ქუხილი" };
const kindOf = c => (c <= 0 ? "clear" : c <= 2 ? "partly" : c === 3 ? "cloud" : c <= 48 ? "fog" : c <= 57 ? "drizzle" : c <= 67 || (c >= 80 && c <= 82) ? "rain" : c <= 77 || c === 85 || c === 86 ? "snow" : "storm");

// DATES
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

// SYSTEM
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const disc = (icon, says, onClick, fill, ink, m = M, size = 40, enabled = true) => FilledIconButton(m.size(size), { onClick, enabled, colors: IconButtonDefaults.filledIconButtonColors({ containerColor: fill, contentColor: ink }) }, Icon(icon, M.size(20), { bold: true, contentDescription: says }));
const tick = (done, ring, fill, mark, says) => Box((done ? M.size(22).background(fill, CircleShape) : M.size(22).border(2, ring, CircleShape)).semantics({ contentDescription: says }), { contentAlignment: Alignment.Center }, done ? Icon("check", M.size(14), { tint: mark, bold: true }) : null);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));
const line = (width = 2) => ({ style: Stroke({ width, cap: StrokeCap.Round }) });
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, s, cloud, sun, wet = cloud, night = false) => kind === "clear" ? Icon(night ? "moonFilled" : "sunFilled", M.size(s), { tint: sun, contentDescription: SKY_WORD[kind] }) : Canvas(M.size(s).semantics({ contentDescription: SKY_WORD[kind] }), { viewport: [20, 20] }, d => {
  const fill = (k, color) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color }), rule = (k, color, w = 13) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color, ...line(s / w) });
  if (kind === "partly") { fill("low", cloud); fill(night ? "moon" : "sun", sun); if (!night) rule("rays", sun, 16); } else if (kind === "cloud") fill("mid", cloud); else { fill("high", cloud); if (kind === "storm") fill(kind, sun); else rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13); } });

const isFull = s => s.tasks.length >= 100 || unescape(encodeURIComponent(JSON.stringify(s))).length > 60000;
const prune = (s, today) => { s.tasks = s.tasks.filter(t => !t.done || t.done >= today); };   // ticked tasks leave the next day
const fitsIn = (text, size, room) => [...text].length * 0.8 * size <= room * 0.9;

widget = {
  initialState: { tasks: [], next: 1, wx: null },
  refreshMinutes: 30,
  async load(ctx) {
    prune(ctx.state, dayOf(ctx.now, ctx.timeZone));
    const f = ctx.units.temperature === "fahrenheit" ? "&temperature_unit=fahrenheit" : "";
    const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + LAT + "&longitude=" + LON + "&current=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&forecast_days=6&timezone=auto" + f);
    if (!r.ok) throw new Error("weather " + r.status);
    const j = await r.json();
    if (typeof j?.current?.temperature_2m !== "number") throw new Error("weather shape");
    ctx.state.wx = { t: Math.round(j.current.temperature_2m), code: j.current.weather_code, night: j.current.is_day === 0, at: ctx.now,
      days: (j.daily?.time ?? []).map((d, i) => ({ d, code: j.daily.weather_code[i], hi: Math.round(j.daily.temperature_2m_max[i]), lo: Math.round(j.daily.temperature_2m_min[i]) })) };
  },
  timeline(ctx) { return midnights(ctx.now); },
  actions: {
    add(ctx, a) {
      prune(ctx.state, dayOf(ctx.now, ctx.timeZone));
      if (isFull(ctx.state)) throw new Error("full");
      const words = String(a.text ?? "").trim();
      if (!words) throw new Error("empty");
      ctx.state.tasks = [{ id: ctx.state.next++, words, done: 0 }, ...ctx.state.tasks];
    },
    toggle(ctx, a) {
      const today = dayOf(ctx.now, ctx.timeZone);
      ctx.state.tasks = ctx.state.tasks.map(t => (t.id === a.id ? { ...t, done: t.done ? 0 : today } : t));
    },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, E = edge(ctx), size = ctx.size, flat = size === "wide" && H < 160, high = H >= 280, roomyFlat = flat && W >= 340;
    const today = dayOf(ctx.now, ctx.timeZone), p = partsOf(today), wx = ctx.state.wx, unit = ctx.units.temperature === "fahrenheit" ? "°F" : "°C";
    const tasks = ctx.state.tasks.filter(t => !t.done || t.done >= today), full = isFull(ctx.state);
    const temp = wx ? (wx.t < 0 ? "−" : "") + Math.abs(wx.t) + unit : "", kind = wx ? kindOf(wx.code) : "cloud";
    const age = wx && ctx.now - wx.at > 3 * 3600000 ? " · " + Math.round((ctx.now - wx.at) / 3600000) + " სთ" : "";
    const sky = s => Box(M.alpha(wx ? 1 : 0.35), skyGlyph(kind, s, K.soft, K.sun, K.accent, !!wx?.night));
    // head: clock and date
    const headW = flat ? (roomyFlat ? Math.min(150, W * 0.36) : 100) : size === "wide" ? Math.max(140, Math.round(W * 0.45)) : W;
    const room = headW - (flat ? E : 2 * E);
    const ts = flat ? (roomyFlat ? 34 : 28) : size === "small" ? 28 : room >= 150 && high ? 48 : room >= 110 ? 34 : 28;
    const clock = TextClock(M, { format24Hour: "H:mm", format12Hour: "h:mm", fontSize: ts, fontWeight: FontWeight.Bold, color: K.ink, style: TextStyle({ fontFeatureSettings: "tnum" }) });
    const ds = flat || room < 110 ? 13 : 15;
    const gs0 = flat ? 44 : size === "wide" ? 56 : size === "small" || H < 340 ? 44 : size === "large" ? 72 : 56;   // the sky symbol
    const tight = !flat && size !== "wide" && room - gs0 - 40 - 16 < 64;   // no room for the temperature beside the symbol: it joins the date
    const gs = tight ? 44 : gs0;
    const tempSize = [15, 13].find(s => room - gs - 40 - 20 >= [...temp].length * 0.62 * s);
    const tempBeside = tight && temp && !!tempSize;   // the temperature fits beside the small symbol
    const dates = [WD[p.weekday] + ", " + p.n + " " + MON[p.month - 1], WDS[p.weekday] + ", " + p.n + " " + MON[p.month - 1], WDS[p.weekday] + " " + p.n + " " + MONS[p.month - 1], WDS[p.weekday] + " " + p.n];
    const choices = ((flat && !roomyFlat) || (tight && !tempBeside)) && temp ? dates.map(t => t + " · " + temp) : dates;
    const dateText = choices.find(t => fitsIn(t, ds, room));
    const date = say(dateText ?? choices[choices.length - 1], ds, FontWeight.Medium, K.soft, M.fillMaxWidth(), { maxLines: dateText ? 1 : 2 });
    // weather row, with the add button at its end
    const addBtn = disc("add", full ? "სია სავსეა" : "საქმის დამატება", action("add"), K.accent, K.onAccent, M, 40, !full);
    const wordRoom = W - 2 * E - gs - 12 - 52;
    const wxRow = (words, btn) => tight ? Row(M.fillMaxWidth().heightIn({ min: gs }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(6) },
        sky(gs), tempBeside ? say(temp, tempSize, FontWeight.Bold, K.ink) : null, Spacer(M.weight(1)), btn ? addBtn : null)
      : Row(M.fillMaxWidth().heightIn({ min: gs }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) },
      sky(gs), Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) },
        wx && !tight ? say(temp, 17, FontWeight.Bold, K.ink) : null,
        words && wx && wordRoom >= 130 ? say(SKY_WORD[kind] + age, 15, FontWeight.Normal, K.soft, M, { maxLines: 2 }) : null),
      btn ? addBtn : null);
    // the next 3 days
    const nextDays = (size === "tall" && H >= 480 ? [1, 2, 3, 4, 5] : [1, 2, 3]).map(i => ({ day: today + i, f: wx?.days?.find(d => dayOf(d.d, ctx.timeZone) === today + i) }));
    const hilo = f => (f ? f.hi + "° " + f.lo + "°" : "");
    const forecast = across => across
      ? Row(M.fillMaxWidth().background(K.box, RoundedCornerShape(16)).padding({ horizontal: 12, vertical: 10 }), nextDays.map(({ day, f }) => Column(M.weight(1), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
          say(WDS[partsOf(day).weekday], 13, FontWeight.Medium, K.soft), Box(M.alpha(f ? 1 : 0.35), skyGlyph(f ? kindOf(f.code) : "cloud", 28, K.soft, K.sun, K.accent)), say(hilo(f), 13, FontWeight.Medium, K.ink))))
      : Column(M.fillMaxWidth(), nextDays.map(({ day, f }) => Row(M.fillMaxWidth().height(30), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(8) },
          say(WDS[partsOf(day).weekday], 13, FontWeight.Medium, K.soft, M.weight(1)), room >= 130 ? Box(M.alpha(f ? 1 : 0.35), skyGlyph(f ? kindOf(f.code) : "cloud", 20, K.soft, K.sun, K.accent)) : null, say(hilo(f), 13, FontWeight.Medium, K.ink))));
    // tasks
    const narrow = (size === "small" || size === "tall") && W < 170, rs = narrow || flat ? 13 : 15;
    const row = (i, t, k) => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k).toggleable(!!t.done, action("toggle", { id: t.id })), { horizontalArrangement: Arrangement.spacedBy(narrow ? 8 : 10), verticalAlignment: Alignment.CenterVertically },
      tick(!!t.done, K.soft, K.accent, K.onAccent, (i + 1) + ": " + (t.done ? "შესრულებულია" : "შესასრულებელია")), say(t.words, rs, FontWeight.Medium, t.done ? K.muted : K.ink, M.weight(1), { maxLines: 2 }));
    const empty = (m, roomy, w) => { const words = flat ? null : ["სია ცარიელია", "ცარიელია"].find(t => fitsIn(t, 13, w - (roomy ? 24 : 0)));
      return Column(roomy ? m.background(K.box, RoundedCornerShape(16)).padding(12) : m, { verticalArrangement: Arrangement.Center, horizontalAlignment: roomy ? Alignment.CenterHorizontally : Alignment.Start },
        roomy || !words ? Icon("checkCircle", M.size(20), { tint: K.accent, contentDescription: words ? null : "სია ცარიელია" }) : null, roomy && words ? Spacer(M.height(6)) : null,
        words ? say(words, 13, FontWeight.Medium, K.soft, M, { textAlign: roomy ? TextAlign.Center : TextAlign.Start }) : null); };
    const listW = flat ? 0 : size === "wide" ? W - headW - E : W - 2 * E;
    const list = (m, inner, pitch = 40) => tasks.length ? LazyColumn(m, itemsIndexed(tasks, { key: (i, t) => t.id }, (i, t) => row(i, t, Math.min(tasks.length, fits(inner, pitch, ctx))))) : empty(m.fillMaxWidth(), inner >= 72 && !flat, listW);
    const root = kid => MaterialTheme({ colorScheme: { primary: K.accent, onPrimary: K.onAccent } }, Surface({ color: K.ground, contentColor: K.ink }, kid));

    if (flat) {
      return root(Row(M.fillMaxSize().padding({ horizontal: E, vertical: 12 }), { verticalAlignment: Alignment.CenterVertically, horizontalArrangement: Arrangement.spacedBy(12) },
        Column(M.width(room), { verticalArrangement: Arrangement.Center }, clock, date),
        roomyFlat ? Column(M.width(56), { horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(2, Alignment.CenterVertically) }, sky(gs), wx ? say(temp, 15, FontWeight.Bold, K.ink) : null) : null,
        list(M.weight(1).fillMaxHeight(), H - 24, 37),
        addBtn));
    }
    if (size === "wide") {
      return root(Row(M.fillMaxSize(),
        Column(M.width(headW).fillMaxHeight().padding({ start: E, end: 8, top: E, bottom: 12 }), clock, Spacer(M.height(4)), date, Spacer(M.weight(1)), wxRow(false, false)),
        Column(M.weight(1).fillMaxHeight().padding({ end: E, top: 12, bottom: 16 }),
          Row(M.fillMaxWidth().height(48), { verticalAlignment: Alignment.CenterVertically }, Spacer(M.weight(1)), addBtn),
          list(M.weight(1), H - 28 - 48))));
    }
    if (size === "small") {
      const gap = H < 180 ? 0 : 8, inner = H - E - 8 - ts * 1.2 - ds * 1.2 - gap - gs;
      return root(Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 8 }), clock, date, Spacer(M.height(gap)),
        list(M.weight(1), inner, 40), wxRow(false, true)));
    }
    // tall and large
    const more = H >= 340, across = size === "large";
    const inner = H - E - 16 - ts * 1.2 - 4 - ds * 1.2 - 12 - Math.max(gs, 48) - 12 - (more ? (across ? 88 : nextDays.length * 30) + 12 : 0);
    return root(Column(M.fillMaxSize().padding({ horizontal: E, top: E, bottom: 16 }),
      clock, Spacer(M.height(4)), date, Spacer(M.height(12)), wxRow(size === "large", true),
      more ? [Spacer(M.height(12)), forecast(across)] : null,
      Spacer(M.height(12)),
      list(M.weight(1), inner, 40)));
  },
};
