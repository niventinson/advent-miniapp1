(() => {
  "use strict";

  const MONTHS = [
    "января", "февраля", "марта", "апреля", "мая", "июня",
    "июля", "августа", "сентября", "октября", "ноября", "декабря",
  ];
  const WEEKDAYS = [
    "воскресенье", "понедельник", "вторник", "среда",
    "четверг", "пятница", "суббота",
  ];

  const THEMES = {
    cinema: {
      tagline: "Вечер, который хочется запомнить.",
      kicker: "зимний сеанс",
      watermark: "🎬",
      header: "#f1e1d5",
      background: "#f4e3da",
      bottom: "#e8cfc2",
    },
    bowling: {
      tagline: "Смех, яркие шары и гирлянды.",
      kicker: "огоньки и смех",
      watermark: "🎳",
      header: "#e8f1ea",
      background: "#eef4ec",
      bottom: "#dcebe2",
    },
    food: {
      tagline: "Тёплый ужин и много вкусного.",
      kicker: "тёплый ужин",
      watermark: "🍽️",
      header: "#f8e6d7",
      background: "#f8e8dc",
      bottom: "#f0d6c4",
    },
    zoo: {
      tagline: "Снежная прогулка и звери с характером.",
      kicker: "прогулка в снегу",
      watermark: "🐾",
      header: "#e7ede2",
      background: "#edf0e5",
      bottom: "#dce4d3",
    },
    coffee: {
      tagline: "Кофе, снег и разговоры без спешки.",
      kicker: "тёплый разговор",
      watermark: "☕",
      header: "#f7e3e8",
      background: "#f8e4e9",
      bottom: "#f3d7df",
    },
    joker: {
      tagline: "Ты выбираешь — я с удовольствием подыгрываю.",
      kicker: "твой ход",
      watermark: "🃏",
      header: "#ece4f7",
      background: "#f0e9f8",
      bottom: "#e2d8f0",
    },
  };

  const SCENE_SPECS = {
    cinema: [
      { type: "star", count: 14, colors: ["#d9b878", "#f3dfb4", "#a95d6b"] },
      { type: "glint", count: 6, colors: ["#e8c98e", "#fff1cf"] },
    ],
    bowling: [
      {
        type: "confetti",
        count: 16,
        colors: ["#b64e6c", "#276b61", "#cfa257", "#f3b9c8", "#ffffff"],
      },
    ],
    food: [
      { type: "steam", count: 6 },
      { type: "glint", count: 9, colors: ["#c08d4a", "#d17b64", "#f2d4a1"] },
    ],
    zoo: [
      { type: "paw", count: 9, colors: ["#8fae8a", "#6f8f72", "#b99754"] },
      { type: "star", count: 8, colors: ["#d8c07c", "#a8bea0", "#f5e9c8"] },
    ],
    coffee: [
      { type: "steam", count: 6 },
      { type: "glint", count: 9, colors: ["#c9a26b", "#a9526b", "#f5e3cb"] },
    ],
    joker: [
      {
        type: "suit",
        count: 9,
        glyphs: ["♠", "♥", "♣", "♦"],
        colors: ["#7c58a6", "#c49bd6", "#c6a05b"],
      },
      { type: "glint", count: 7, colors: ["#c6a05b", "#efdfae"] },
    ],
  };

  const DEMO_DATA = {
    v: 1,
    token: "",
    title: "Кофе",
    emoji: "☕",
    description: "Кофе на твой вкус, разговоры обо всём и, может быть, десерт.",
    letter:
      "Мне нравится, когда мы никуда не спешим. Этот купон именно про такой вечер — тёплый и без часов.",
    places: ["Кофейня", "Решим вместе"],
    name: "",
    theme: "coffee",
    window_days: 90,
  };

  const TIME_PRESETS = ["12:00", "15:00", "18:00", "19:00", "20:00", "21:00"];
  const DRAFT_PREFIX = "advent-draft-";

  const tg = window.Telegram && window.Telegram.WebApp;
  const isTelegram = Boolean(
    tg && (tg.initData || (tg.platform && tg.platform !== "unknown"))
  );
  const canSend = Boolean(isTelegram && typeof tg.sendData === "function");
  let preview = !canSend;

  let data = DEMO_DATA;
  let activeTheme = THEMES.coffee;
  let dateKind = null;
  let selectedDateIso = null;
  let selectedPlace = "";
  let toastTimer = null;
  let closingConfirmation = false;

  const $ = (id) => document.getElementById(id);
  const dateOptions = $("dateOptions");
  const placeOptions = $("placeOptions");
  const customDateWrap = $("customDateWrap");
  const customDate = $("customDate");
  const customPlace = $("customPlace");
  const customPlaceWrap = $("customPlaceWrap");
  const placeSection = $("placeSection");
  const surpriseNote = $("surpriseNote");
  const note = $("note");
  const noteCounter = $("noteCounter");
  const timeInput = $("time");
  const timeOptions = $("timeOptions");
  const selectedDateLabel = $("selectedDateLabel");
  const couponLetter = $("couponLetter");
  const formError = $("formError");
  const submitButton = $("submitButton");
  const previewBadge = $("previewBadge");
  const toast = $("toast");

  function pad(value) {
    return String(value).padStart(2, "0");
  }

  function toIso(value) {
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
  }

  function fromIso(value) {
    if (!value) return null;
    const [year, month, day] = value.split("-").map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day, 12, 0, 0);
  }

  function startOfDay(value) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate(), 12, 0, 0);
  }

  function todayLocal() {
    return startOfDay(new Date());
  }

  function addDays(value, amount) {
    const result = new Date(value);
    result.setDate(result.getDate() + amount);
    return startOfDay(result);
  }

  function formatDate(value) {
    return `${value.getDate()} ${MONTHS[value.getMonth()]}`;
  }

  function formatWeekdayDate(value) {
    const weekday = WEEKDAYS[value.getDay()];
    return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${formatDate(value)}`;
  }

  function formatRange(start, end) {
    if (start.getMonth() === end.getMonth()) {
      return `${start.getDate()}–${end.getDate()} ${MONTHS[start.getMonth()]}`;
    }
    return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]}`;
  }

  function weekendStart(today) {
    if (today.getDay() === 6) return today;
    const delta = (6 - today.getDay() + 7) % 7 || 7;
    return addDays(today, delta);
  }

  function haptic(type = "light") {
    if (!tg || !tg.HapticFeedback) return;
    try {
      if (type === "success" || type === "error" || type === "warning") {
        tg.HapticFeedback.notificationOccurred(type);
      } else {
        tg.HapticFeedback.impactOccurred(type);
      }
    } catch (error) {
      // HapticFeedback есть не во всех клиентах Telegram.
    }
  }

  function enableClosingConfirmation() {
    if (
      !isTelegram ||
      closingConfirmation ||
      !tg ||
      typeof tg.enableClosingConfirmation !== "function"
    ) {
      return;
    }
    try {
      tg.enableClosingConfirmation();
      closingConfirmation = true;
    } catch (error) {
      // Не критично, просто не защищаем форму от случайного закрытия.
    }
  }

  function nextTimeSlot() {
    const now = new Date();
    let total = now.getHours() * 60 + now.getMinutes() + 30;
    total = Math.ceil(total / 15) * 15;
    if (total >= 24 * 60) return "23:59";
    return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
  }

  function markTimeChip() {
    if (!timeOptions) return;
    [...timeOptions.querySelectorAll(".chip")].forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.time === timeInput.value));
    });
  }

  function updateTimeBounds() {
    if (!selectedDateIso) {
      timeInput.removeAttribute("min");
      markTimeChip();
      return;
    }
    if (selectedDateIso === toIso(todayLocal())) {
      const min = nextTimeSlot();
      timeInput.min = min;
      if (!timeInput.value || timeInput.value < min) {
        timeInput.value = min;
      }
    } else {
      timeInput.removeAttribute("min");
    }
    markTimeChip();
  }

  function renderTimeOptions() {
    if (!timeOptions) return;
    timeOptions.innerHTML = "";
    TIME_PRESETS.forEach((value) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.dataset.time = value;
      button.textContent = value;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        timeInput.value = value;
        markTimeChip();
        clearError();
        haptic("light");
        saveDraft();
        enableClosingConfirmation();
      });
      timeOptions.appendChild(button);
    });
    markTimeChip();
  }

  function draftKey() {
    return data.token ? `${DRAFT_PREFIX}${data.token}` : "";
  }

  function saveDraft() {
    const key = draftKey();
    if (!key) return;
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          savedAt: Date.now(),
          dateKind,
          dateIso: selectedDateIso,
          dateLabel: selectedDateLabel.textContent,
          time: timeInput.value,
          place: currentPlace(),
          note: note.value,
        })
      );
    } catch (error) {
      // localStorage может быть недоступен — не мешаем заполнять форму.
    }
  }

  function clearDraft() {
    const key = draftKey();
    if (!key) return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
      // ignore
    }
  }

  function restoreDraft() {
    const key = draftKey();
    if (!key) return;
    let raw = null;
    try {
      raw = localStorage.getItem(key);
    } catch (error) {
      return;
    }
    if (!raw) return;

    let draft = null;
    try {
      draft = JSON.parse(raw);
    } catch (error) {
      clearDraft();
      return;
    }
    if (!draft || !draft.dateIso) return;
    if (Date.now() - Number(draft.savedAt || 0) > 24 * 60 * 60 * 1000) {
      clearDraft();
      return;
    }

    const todayIso = toIso(todayLocal());
    const maxIso = toIso(addDays(todayLocal(), Math.max(1, data.window_days)));
    if (draft.dateIso < todayIso || draft.dateIso > maxIso) {
      clearDraft();
      return;
    }

    const chosen = fromIso(draft.dateIso);
    if (!chosen) return;

    dateKind = draft.dateKind || "custom";
    selectedDateIso = draft.dateIso;
    selectedDateLabel.textContent = draft.dateLabel || formatWeekdayDate(chosen);
    [...dateOptions.querySelectorAll(".chip")].forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.kind === dateKind));
    });
    if (dateKind === "custom") {
      customDateWrap.hidden = false;
      customDate.value = draft.dateIso;
    }
    if (draft.time) timeInput.value = draft.time;
    updateTimeBounds();

    if (draft.place) {
      const chip = [...placeOptions.querySelectorAll(".chip")].find(
        (item) => item.textContent === draft.place
      );
      if (chip) {
        selectedPlace = draft.place;
        chip.setAttribute("aria-pressed", "true");
      } else {
        customPlace.value = draft.place;
      }
    }
    if (draft.note) {
      note.value = draft.note;
      noteCounter.textContent = `${note.value.length} / 300`;
    }
    enableClosingConfirmation();
  }

  function decodePayload(value) {
    let base64 = value.replace(/-/g, "+").replace(/_/g, "/");
    base64 += "=".repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(base64);
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder("utf-8").decode(bytes));
  }

  function normaliseData(value) {
    const places = Array.isArray(value.places)
      ? value.places.filter((item) => typeof item === "string" && item.trim()).slice(0, 8)
      : [];
    return {
      ...DEMO_DATA,
      ...value,
      token: typeof value.token === "string" ? value.token : "",
      title: typeof value.title === "string" ? value.title : DEMO_DATA.title,
      emoji: typeof value.emoji === "string" ? value.emoji : DEMO_DATA.emoji,
      description: typeof value.description === "string" ? value.description : DEMO_DATA.description,
      letter: typeof value.letter === "string" ? value.letter : "",
      places,
      name: typeof value.name === "string" ? value.name : "",
      theme: typeof value.theme === "string" ? value.theme : "coffee",
      window_days: Number.isFinite(Number(value.window_days)) ? Number(value.window_days) : 90,
    };
  }

  function loadData() {
    const raw = new URLSearchParams(window.location.search).get("d");
    if (!raw) return;
    try {
      data = normaliseData(decodePayload(raw));
    } catch (error) {
      console.warn("Не удалось разобрать данные открытки", error);
      preview = true;
    }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 3600);
  }

  function setFieldText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  function fillCoupon() {
    setFieldText("couponTitle", data.title);
    setFieldText("couponEmoji", data.emoji || "❄️");
    setFieldText("couponDescription", data.description);
    const letter = (data.letter || "").trim();
    if (couponLetter) {
      couponLetter.textContent = letter;
      couponLetter.hidden = !letter;
    }
    setFieldText(
      "eyebrow",
      data.name
        ? `для тебя, ${data.name} · маленький сюрприз`
        : "для тебя · маленький сюрприз"
    );

    const themeKey = THEMES[data.theme] ? data.theme : "coffee";
    activeTheme = THEMES[themeKey];
    document.body.dataset.theme = themeKey;
    document.documentElement.style.backgroundColor = activeTheme.background;
    setFieldText("couponKicker", activeTheme.kicker);
    setFieldText("heroSub", activeTheme.tagline);
    setFieldText("themeWatermark", activeTheme.watermark);
    renderThemeScene(themeKey);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", activeTheme.header);

    document.title = `${data.title} · новогодний купон`;

    if (preview) {
      previewBadge.hidden = false;
      previewBadge.textContent = isTelegram
        ? "Открой через кнопку в боте, чтобы отправить"
        : "Предпросмотр · открой через Telegram";
    }
  }

  function initTelegram() {
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      tg.setHeaderColor(activeTheme.header);
      tg.setBackgroundColor(activeTheme.background);
      if (typeof tg.setBottomBarColor === "function") {
        tg.setBottomBarColor(activeTheme.bottom);
      }
      if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes();
    } catch (error) {
      console.warn("Telegram WebApp недоступен", error);
    }
  }

  function createSnow() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const container = $("snow");
    if (!container) return;
    const flakes = ["❄", "❅", "✻", "·", "❆"];
    for (let index = 0; index < 34; index += 1) {
      const flake = document.createElement("span");
      const giant = index < 8;
      const big = giant || Math.random() < 0.38;
      const soft = giant || Math.random() < 0.32;
      flake.className = `snowflake${big ? " is-big" : ""}${soft ? " is-soft" : ""}`;
      flake.textContent = flakes[index % flakes.length];
      flake.style.left = `${Math.random() * 100}%`;
      flake.style.fontSize = `${(
        giant ? between(27, 39) : big ? between(17, 28) : between(8, 16)
      ).toFixed(1)}px`;
      flake.style.opacity = `${(
        giant ? between(0.32, 0.58) : between(0.5, 0.96)
      ).toFixed(2)}`;
      flake.style.animationDuration = `${(
        giant ? between(18, 30) : between(9, 24)
      ).toFixed(1)}s`;
      flake.style.animationDelay = `${(-Math.random() * 32).toFixed(1)}s`;
      container.appendChild(flake);
    }
  }

  function between(min, max) {
    return min + Math.random() * (max - min);
  }

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function sceneItem(container, className) {
    const item = document.createElement("span");
    item.className = `scene-item ${className}`;
    item.setAttribute("aria-hidden", "true");
    container.appendChild(item);
    return item;
  }

  function placeSceneItem(item, topMin, topMax, leftMin = 3, leftMax = 97) {
    item.style.top = `${between(topMin, topMax)}%`;
    item.style.left = `${between(leftMin, leftMax)}%`;
    item.style.setProperty("--dur", `${between(11, 23).toFixed(1)}s`);
    item.style.setProperty("--delay", `${(-between(0, 23)).toFixed(1)}s`);
    item.style.setProperty("--drift", `${between(-30, 30).toFixed(0)}px`);
  }

  function addStars(container, count, colors) {
    for (let index = 0; index < count; index += 1) {
      const star = sceneItem(container, "scene-star");
      const size = between(2.8, 6.5).toFixed(1);
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.color = pick(colors);
      placeSceneItem(star, 6, 88);
    }
  }

  function addGlints(container, count, colors) {
    for (let index = 0; index < count; index += 1) {
      const glint = sceneItem(container, "scene-glint");
      glint.textContent = "✦";
      glint.style.fontSize = `${between(12, 21).toFixed(0)}px`;
      glint.style.color = pick(colors);
      glint.style.top = `${between(8, 86)}%`;
      glint.style.left = `${between(4, 96)}%`;
      glint.style.setProperty("--dur", `${between(4.5, 9).toFixed(1)}s`);
      glint.style.setProperty("--delay", `${(-between(0, 9)).toFixed(1)}s`);
    }
  }

  function addConfetti(container, count, colors) {
    for (let index = 0; index < count; index += 1) {
      const confetti = sceneItem(container, "scene-confetti");
      confetti.style.width = `${between(5.5, 8.5).toFixed(1)}px`;
      confetti.style.height = `${between(11, 19).toFixed(1)}px`;
      confetti.style.color = pick(colors);
      confetti.style.setProperty("--rot", `${between(-40, 40).toFixed(0)}deg`);
      placeSceneItem(confetti, 16, 86);
    }
  }

  function addSteam(container, count) {
    for (let index = 0; index < count; index += 1) {
      const steam = sceneItem(container, "scene-steam");
      const onLeft = Math.random() < 0.5;
      steam.style.left = `${(onLeft ? between(2, 17) : between(83, 98)).toFixed(1)}%`;
      steam.style.top = `${between(24, 80).toFixed(1)}%`;
      steam.style.setProperty("--w", `${between(30, 56).toFixed(0)}px`);
      steam.style.setProperty("--h", `${between(82, 150).toFixed(0)}px`);
      steam.style.setProperty("--dur", `${between(13, 23).toFixed(1)}s`);
      steam.style.setProperty("--delay", `${(-between(0, 23)).toFixed(1)}s`);
      steam.style.setProperty(
        "--drift",
        `${(onLeft ? between(18, 40) : between(-40, -18)).toFixed(0)}px`
      );
    }
  }

  function addPaws(container, count, colors) {
    for (let index = 0; index < count; index += 1) {
      const paw = sceneItem(container, "scene-paw");
      paw.textContent = "🐾";
      paw.style.fontSize = `${between(15, 23).toFixed(0)}px`;
      paw.style.color = pick(colors);
      paw.style.setProperty("--rot", `${between(-14, 14).toFixed(0)}deg`);
      placeSceneItem(paw, 14, 84);
    }
  }

  function addSuits(container, count, glyphs, colors) {
    for (let index = 0; index < count; index += 1) {
      const suit = sceneItem(container, "scene-suit");
      suit.textContent = pick(glyphs);
      suit.style.fontSize = `${between(18, 31).toFixed(0)}px`;
      suit.style.color = pick(colors);
      suit.style.setProperty("--rot", `${between(-16, 16).toFixed(0)}deg`);
      placeSceneItem(suit, 7, 84);
    }
  }

  function renderThemeScene(themeKey) {
    const container = $("themeScene");
    if (!container) return;
    container.replaceChildren();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const specs = SCENE_SPECS[themeKey] || SCENE_SPECS.coffee;
    for (const spec of specs) {
      if (spec.type === "star") addStars(container, spec.count, spec.colors);
      if (spec.type === "glint") addGlints(container, spec.count, spec.colors);
      if (spec.type === "confetti") addConfetti(container, spec.count, spec.colors);
      if (spec.type === "steam") addSteam(container, spec.count);
      if (spec.type === "paw") addPaws(container, spec.count, spec.colors);
      if (spec.type === "suit") addSuits(container, spec.count, spec.glyphs, spec.colors);
    }
  }

  function setDateSelection(kind, iso, label) {
    dateKind = kind;
    selectedDateIso = iso || null;
    selectedDateLabel.textContent = label || "";
    [...dateOptions.querySelectorAll(".chip")].forEach((chip) => {
      chip.setAttribute("aria-pressed", String(chip.dataset.kind === kind));
    });
    updateTimeBounds();
    clearError();
    saveDraft();
    enableClosingConfirmation();
  }

  function renderDateOptions() {
    const today = todayLocal();
    const tomorrow = addDays(today, 1);
    const weekend = weekendStart(today);
    const options = [
      { kind: "today", label: "Сегодня", note: `Сегодня, ${formatDate(today)}`, iso: toIso(today) },
      { kind: "tomorrow", label: "Завтра", note: `Завтра, ${formatDate(tomorrow)}`, iso: toIso(tomorrow) },
      {
        kind: "weekend",
        label: "На выходных",
        note: `Выходные, ${formatRange(weekend, addDays(weekend, 1))}`,
        iso: toIso(weekend),
      },
      { kind: "custom", label: "Другая дата", note: "", iso: null },
    ];

    dateOptions.innerHTML = "";
    options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.dataset.kind = option.kind;
      button.textContent = option.label;
      button.setAttribute("aria-pressed", "false");

      if (option.kind === "custom") {
        button.dataset.custom = "true";
        button.addEventListener("click", () => {
          customDateWrap.hidden = false;
          if (!customDate.value) {
            customDate.value = toIso(today);
          }
          const chosen = fromIso(customDate.value);
          if (chosen) {
            setDateSelection("custom", customDate.value, formatWeekdayDate(chosen));
          } else {
            setDateSelection("custom", null, "Выбери день в календаре");
          }
          customDate.focus({ preventScroll: true });
          customDate.scrollIntoView({ behavior: "smooth", block: "nearest" });
          haptic("light");
        });
      } else {
        button.addEventListener("click", () => {
          customDateWrap.hidden = true;
          setDateSelection(option.kind, option.iso, option.note);
          haptic("light");
        });
      }

      dateOptions.appendChild(button);
    });

    const maxDate = addDays(today, Math.max(1, data.window_days));
    customDate.min = toIso(today);
    customDate.max = toIso(maxDate);
    customDate.value = toIso(today);
    customDate.addEventListener("change", () => {
      const chosen = fromIso(customDate.value);
      if (!chosen) {
        setDateSelection("custom", null, "Выбери день в календаре");
        return;
      }
      setDateSelection("custom", customDate.value, formatWeekdayDate(chosen));
      haptic("light");
    });
  }

  function renderPlaces() {
    const places = data.places || [];
    placeOptions.innerHTML = "";
    selectedPlace = "";

    if (!places.length) {
      surpriseNote.hidden = false;
      customPlaceWrap.hidden = true;
      placeOptions.hidden = true;
      const heading = placeSection.querySelector("h3");
      if (heading) heading.textContent = "Место — сюрприз";
      return;
    }

    places.forEach((place) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.textContent = place;
      button.setAttribute("aria-pressed", "false");
      button.addEventListener("click", () => {
        selectedPlace = place;
        customPlace.value = "";
        [...placeOptions.querySelectorAll(".chip")].forEach((chip) => {
          chip.setAttribute("aria-pressed", String(chip === button));
        });
        clearError();
        haptic("light");
        saveDraft();
        enableClosingConfirmation();
      });
      placeOptions.appendChild(button);
    });

    customPlace.addEventListener("input", () => {
      if (!customPlace.value.trim()) {
        return;
      }
      selectedPlace = "";
      [...placeOptions.querySelectorAll(".chip")].forEach((chip) => {
        chip.setAttribute("aria-pressed", "false");
      });
      clearError();
      saveDraft();
      enableClosingConfirmation();
    });
  }

  function clearError() {
    formError.textContent = "";
  }

  function showError(message) {
    formError.textContent = message;
    formError.scrollIntoView({ behavior: "smooth", block: "center" });
    haptic("error");
  }

  function currentPlace() {
    const custom = customPlace.value.trim();
    if (custom) return custom;
    return selectedPlace;
  }

  function submit(event) {
    event.preventDefault();
    clearError();

    if (!dateKind || !selectedDateIso) {
      showError("Выбери, пожалуйста, день.");
      return;
    }
    const time = timeInput.value;
    if (!time) {
      showError("Выбери точное время.");
      timeInput.focus();
      return;
    }
    if (
      selectedDateIso === toIso(todayLocal()) &&
      timeInput.min &&
      time < timeInput.min
    ) {
      showError(`На сегодня ближайшее доступное время — ${timeInput.min}.`);
      timeInput.focus();
      return;
    }
    if ((data.places || []).length && !currentPlace()) {
      showError("Выбери место или напиши своё.");
      return;
    }
    if (preview) {
      showError("Это предпросмотр. Открой открытку через кнопку в боте.");
      showToast("Здесь только пример — отправка доступна в Telegram.");
      return;
    }
    if (!canSend) {
      showError("Открой эту страницу через кнопку в боте, чтобы отправить выбор.");
      return;
    }

    const payload = {
      v: 1,
      token: data.token,
      date_kind: dateKind,
      date_iso: selectedDateIso,
      time,
      place: currentPlace(),
      note: note.value.trim(),
    };

    submitButton.classList.add("is-loading");
    submitButton.querySelector(".seal-label").textContent = "Заворачиваю купон…";
    submitButton.disabled = true;
    haptic("medium");

    try {
      tg.sendData(JSON.stringify(payload));
      haptic("success");
      clearDraft();
      if (typeof tg.disableClosingConfirmation === "function") {
        tg.disableClosingConfirmation();
      }
    } catch (error) {
      console.error("Не удалось отправить данные", error);
      submitButton.classList.remove("is-loading");
      submitButton.disabled = false;
      submitButton.querySelector(".seal-label").textContent = "Запечатать купон";
      showError("Не получилось отправить. Попробуй ещё раз или вернись в чат.");
    }
  }

  function initNoteCounter() {
    const update = () => {
      noteCounter.textContent = `${note.value.length} / 300`;
    };
    note.addEventListener("input", () => {
      update();
      saveDraft();
      enableClosingConfirmation();
    });
    update();
  }

  function initCloseButton() {
    $("closeButton").addEventListener("click", () => {
      if (tg && typeof tg.close === "function" && isTelegram) {
        tg.close();
        return;
      }
      if (window.history.length > 1) {
        window.history.back();
        return;
      }
      window.close();
    });
  }

  function init() {
    loadData();
    fillCoupon();
    initTelegram();
    createSnow();
    renderDateOptions();
    renderPlaces();
    renderTimeOptions();
    initNoteCounter();
    initCloseButton();
    timeInput.addEventListener("input", () => {
      markTimeChip();
      clearError();
      saveDraft();
      enableClosingConfirmation();
    });
    restoreDraft();
    $("couponForm").addEventListener("submit", submit);
  }

  init();
})();
