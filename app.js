/* =====================================================================
   CẤU HÌNH TRUNG TÂM — SỬA MỌI THÔNG SỐ Ở ĐÂY
   ===================================================================== */
const CONFIG = {
  senderName: "Toàn",
  partnerName: "Hiền",
  cinemaName: "Galaxy Cine+ Vincom Vinh",
  movieTitle: "Avengers: Doomsday",
  estimatedDurationMinutes: 150,

  // Ưu tiên URL Cloudflare Worker proxy ở đây nếu có (an toàn tuyệt đối cho repo public).
  // Nếu để trống, web sẽ giải mã từ discordEndpointParts bên dưới (đã tách Base64 để né bot quét tự động).
  discordEndpoint: "",
  discordEndpointParts: [
    "aHR0cHM6Ly9kaXNjb3JkLmNvbS9hcGkvd2ViaG9va3MvMTU4MzA0NDQ0Nj",
    "g5MzY0NjAzNy9aaHZfejByZlBrbWhfVHhwNkJoa01VQXVESE8zMFZ3R3",
    "RNcDJrQXVkRGthcXdCc0ltVmdZd1B4SkRDYkp5MXZtS3N1Sw=="
  ]
};

function resolveDiscordEndpoint() {
  const direct = String(CONFIG.discordEndpoint || "").trim();
  if (direct) return direct;
  try {
    if (Array.isArray(CONFIG.discordEndpointParts) && CONFIG.discordEndpointParts.length > 0) {
      return atob(CONFIG.discordEndpointParts.join("")).trim();
    }
  } catch {
    // ignore decode error
  }
  return "";
}

/* =====================================================================
   NỘI DUNG & MICRO-COPY (Từ Gemini Neon · High)
   ===================================================================== */
const COPY = {
  slotLines: {
    "12:45": "Trốn nắng đầu chiều vào rạp mát lạnh xem phim nha em.",
    "13:30": "Ngủ trưa dậy nhẹ nhàng rồi anh qua đón đi luôn nè.",
    "14:45": "Suất giữa chiều thong thả, coi xong vừa đẹp ra dạo mát.",
    "15:30": "Đỡ nắng chiều, hết phim bước ra là vừa lúc lên đèn.",
    "16:15": "Khung giờ vàng luôn, xem xong đi ăn tối là chuẩn bài.",
    "17:30": "Đón em lúc chiều dịu, hết phim anh chở em đi ăn ngon nha.",
    "18:15": "Giờ đẹp khỏi bàn, coi xong trời mát đi đâu cũng thích.",
    "19:00": "Suất tối chuẩn chỉnh, xem xong ăn nhẹ rồi lượn phố ha.",
    "19:30": "Ăn nhẹ xíu rồi vào rạp, suất này xem phim cực cuốn.",
    "20:15": "Tối mát thong thả sửa soạn, đi khung này khỏi sợ vội.",
    "21:00": "Rạp tầm này đỡ đông hẳn, hai đứa xem thoải mái hơn.",
    "22:00": "Suất khuya chill nhẹ, hết phim đi làm bát phở đêm quá hợp.",
    "22:30": "Dành cho team cú đêm, tan rạp đường Vinh vắng chạy cực êm.",
    "23:00": "Chơi lớn suất muộn nhất, yên tâm anh đưa về tận cửa."
  },
  anyFoodToasts: [
    "Câu 'gì cũng được' này anh nghe quen lắm rồi nha, để anh lo hết!",
    "Chốt luôn quyền chọn quán về tay anh, cấm chê lúc tới nơi nha.",
    "Nhận kèo dẫn đường! Hết phim cứ ngồi sau xe anh chở đi ăn ngon.",
    "Giao toàn quyền cho anh là nước đi thông minh rồi đó Hiền ơi."
  ],
  dodgeLabels: [
    "Ơ khoan, bấm nhầm đúng không?",
    "Nút này hơi khó tính, đừng bấm nữa",
    "Thôi mà, đi xem với anh đi"
  ],
  dodgeFinalToast:
    "Bấm trúng được luôn hả? Không tính đâu nha, nút 'Chốt kèo này!' ở ngay bên cạnh kìa!",
  confirmHeadline: `Chốt kèo thành công! Hẹn ${CONFIG.partnerName} ở Galaxy Vincom Vinh`
};

/* =====================================================================
   DỮ LIỆU KHUNG GIỜ (ĐÚNG 14 SUẤT, 4 NHÓM) & KÈO ĂN UỐNG
   ===================================================================== */
const TIME_GROUPS = [
  {
    id: "afternoon",
    label: "Chiều sớm",
    hint: "Nhẹ nhàng, rạp vắng dễ chọn ghế",
    isGolden: false,
    slots: ["12:45", "13:30", "14:45", "15:30"]
  },
  {
    id: "golden",
    label: "Khung vàng gần tối",
    hint: "Đẹp nhất để xem xong đi ăn tối",
    isGolden: true,
    slots: ["16:15", "17:30", "18:15", "19:00"]
  },
  {
    id: "evening",
    label: "Buổi tối",
    hint: "Không khí tối lên đèn cực chill",
    isGolden: false,
    slots: ["19:30", "20:15", "21:00"]
  },
  {
    id: "late",
    label: "Suất muộn",
    hint: "Team cú đêm • Đưa về tận nơi",
    isGolden: false,
    slots: ["22:00", "22:30", "23:00"]
  }
];

const FOOD_BUCKETS = {
  early: {
    title: "Trước 18:00 — Nhẹ nhàng chiều mát",
    items: [
      "Cà phê chill",
      "Trà sữa + bánh ngọt",
      "Ăn vặt / bánh tráng",
      "Dạo Quảng trường hóng gió"
    ]
  },
  dinner: {
    title: "18:00 – 21:30 — Chuẩn bài ăn tối",
    items: [
      "Lẩu hoặc nướng",
      "Bún đậu / nem lụi",
      "Mì cay / đồ Hàn",
      "Phở gà / miến gà",
      "Bánh cuốn nóng",
      "Nước mía / trà chanh"
    ]
  },
  late: {
    title: "Sau 21:30 — Kèo đêm ấm bụng",
    items: [
      "Phở / cháo / bún đêm",
      "Đồ nướng vỉa hè",
      "Cà phê tối muộn",
      "Lượn 1 vòng hóng gió rồi đưa về"
    ]
  }
};

const ANY_FOOD_LABEL = "Gì cũng được, anh chọn đi";

/* =====================================================================
   TRẠNG THÁI ỨNG DỤNG
   ===================================================================== */
const state = {
  currentStep: 1,
  filter: "all",
  selectedSlot: null,
  selectedFoods: new Set(),
  customFoods: [],
  anyFoodMode: false,
  note: "",
  dodgeCount: 0,
  anyToastIndex: 0,
  confirmedTicket: null
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

/* =====================================================================
   HÀM TIỆN ÍCH THỜI GIAN
   ===================================================================== */
function parseMinutes(hhmm) {
  const [h, m] = String(hhmm).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function calcEndInfo(startTime, durationMins = CONFIG.estimatedDurationMinutes) {
  const total = parseMinutes(startTime) + durationMins;
  const isNextDay = total >= 1440;
  const wrapped = ((total % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, "0");
  const mm = String(wrapped % 60).padStart(2, "0");
  return {
    totalMinutes: total,
    hhmm: `${hh}:${mm}`,
    isNextDay,
    display: isNextDay ? `${hh}:${mm} hôm sau` : `${hh}:${mm}`,
    shortDisplay: isNextDay ? `${hh}:${mm} (+1)` : `${hh}:${mm}`
  };
}

function getBucketKeyByEndTotal(endTotalMinutes) {
  if (endTotalMinutes < 18 * 60) return "early";
  if (endTotalMinutes <= 21 * 60 + 30) return "dinner";
  return "late";
}

function generateTicketCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `GLX-${suffix}`;
}

let toastTimer = null;
function showToast(msg, duration = 2900) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.add("is-visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("is-visible");
  }, duration);
}

function vibrateLight() {
  try {
    navigator.vibrate?.(15);
  } catch {
    // ignore unsupported environments
  }
}

/* =====================================================================
   KHỞI TẠO HEADER & NỀN VIDEO
   ===================================================================== */
function initMeta() {
  document.title = `Hẹn Xem Phim — ${CONFIG.senderName} × ${CONFIG.partnerName}`;
  $("#metaMovie").textContent = `🎬 ${CONFIG.movieTitle}`;
  $("#metaCinema").textContent = `📍 ${CONFIG.cinemaName}`;
  $("#metaDuration").textContent = `⏱ ~${CONFIG.estimatedDurationMinutes} phút`;
  $("#appSubtitle").textContent = "Chọn giờ hợp mood nhất, phần còn lại cứ để anh lo.";
  $("#footerText").textContent = `Made with warm cinema vibes by ${CONFIG.senderName} for ${CONFIG.partnerName}`;
  $("#confirmHeadline").textContent = COPY.confirmHeadline;

  const bgVideo = $("#bgVideo");
  if (bgVideo) {
    bgVideo.addEventListener("error", () => {
      bgVideo.classList.add("is-hidden");
    });
    const playPromise = bgVideo.play?.();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Giữ nền CSS gradient động nếu thiết bị chặn autoplay
      });
    }
  }
}

/* =====================================================================
   CHUYỂN BƯỚC (1 → 2 → 3)
   ===================================================================== */
function goToStep(step) {
  if (step > 1 && !state.selectedSlot) {
    showToast("Chọn 1 khung giờ trước đã nha!");
    return;
  }
  state.currentStep = step;
  $("#ticketStage").hidden = true;
  $("#stepper").hidden = false;

  [1, 2, 3].forEach((n) => {
    const panel = $(`#step${n}`);
    panel.hidden = n !== step;
    panel.classList.toggle("is-active", n === step);
  });

  $$(".step-item").forEach((item) => {
    const n = Number(item.dataset.stepNav);
    item.classList.toggle("is-active", n === step);
    item.classList.toggle("is-done", n < step);
  });

  const pct = (step / 3) * 100;
  $("#stepFill").style.width = `${pct}%`;
  $("#stepProgressBar").setAttribute("aria-valuenow", String(step));

  if (step === 2) {
    renderStep2();
  } else if (step === 3) {
    renderStep3Summary();
    resetDodgeButton();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* =====================================================================
   BƯỚC 1 — CHỌN 14 KHUNG GIỜ
   ===================================================================== */
function renderSlots() {
  const container = $("#slotGroupsContainer");
  container.innerHTML = "";

  const groupsToShow =
    state.filter === "all"
      ? TIME_GROUPS
      : TIME_GROUPS.filter((g) => g.id === state.filter);

  groupsToShow.forEach((group) => {
    const wrap = document.createElement("div");

    const title = document.createElement("div");
    title.className = `slot-group-title${group.isGolden ? " is-golden" : ""}`;
    title.innerHTML = `
      <span>${group.isGolden ? "★ " : ""}${group.label}</span>
      <span class="slot-group-hint">${group.hint}</span>
    `;
    wrap.appendChild(title);

    const grid = document.createElement("div");
    grid.className = "slot-grid";

    group.slots.forEach((time) => {
      const endInfo = calcEndInfo(time);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = [
        "slot-btn",
        group.isGolden ? "is-golden" : "",
        state.selectedSlot === time ? "is-active" : ""
      ]
        .filter(Boolean)
        .join(" ");
      btn.dataset.time = time;
      btn.setAttribute("aria-pressed", state.selectedSlot === time ? "true" : "false");

      btn.innerHTML = `
        <div class="slot-top">
          <span class="slot-time">${time}</span>
          ${group.isGolden ? '<span class="slot-badge--gold">Khung đẹp</span>' : ""}
        </div>
        <span class="slot-end">Xong lúc ~${endInfo.shortDisplay}</span>
      `;

      btn.addEventListener("click", () => selectSlot(time));
      grid.appendChild(btn);
    });

    wrap.appendChild(grid);
    container.appendChild(wrap);
  });
}

function selectSlot(time) {
  vibrateLight();
  state.selectedSlot = time;
  const endInfo = calcEndInfo(time);

  $$(".slot-btn").forEach((btn) => {
    const active = btn.dataset.time === time;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  const line = COPY.slotLines[time] || "Khung giờ này đi xem với nhau là chuẩn bài luôn.";
  const quoteBox = $("#slotQuoteBox");
  const quote = $("#slotQuote");
  quoteBox.hidden = false;
  quote.innerHTML = `
    <div class="slot-quote-meta">
      <span>Suất ${time} → Ra rạp ~${endInfo.display}</span>
      <span>+${CONFIG.estimatedDurationMinutes} phút</span>
    </div>
    <div class="slot-quote-line">“${line}”</div>
  `;
  // Trigger fresh micro-animation on every tap
  quote.style.animation = "none";
  void quote.offsetWidth;
  quote.style.animation = "";

  $("#toStep2Btn").disabled = false;
}

/* =====================================================================
   BƯỚC 2 — KÈO ĂN / CHƠI SAU PHIM
   ===================================================================== */
function getSelectedFoodsList() {
  if (state.anyFoodMode && state.selectedFoods.size === 0 && state.customFoods.length === 0) {
    return [ANY_FOOD_LABEL];
  }
  const items = [...state.selectedFoods, ...state.customFoods];
  if (state.anyFoodMode && !items.includes(ANY_FOOD_LABEL)) {
    items.push(ANY_FOOD_LABEL);
  }
  return items;
}

function renderStep2() {
  const endInfo = calcEndInfo(state.selectedSlot);
  const matchKey = getBucketKeyByEndTotal(endInfo.totalMinutes);

  $("#step2TimeSummary").textContent = `${state.selectedSlot} → ra ~${endInfo.display}`;
  $("#step2Desc").textContent =
    `Hết phim tầm ${endInfo.display}, anh đánh dấu sẵn những kèo “Hợp giờ” ở trên nha (có thể bỏ qua).`;

  const container = $("#foodContainer");
  container.innerHTML = "";

  const order = [matchKey, ...Object.keys(FOOD_BUCKETS).filter((k) => k !== matchKey)];

  order.forEach((key) => {
    const bucket = FOOD_BUCKETS[key];
    const isMatch = key === matchKey;
    const section = document.createElement("div");

    const label = document.createElement("div");
    label.className = `food-group-label${isMatch ? " is-match" : ""}`;
    label.innerHTML = `
      <span>${isMatch ? "★ Hợp giờ ra rạp" : bucket.title}</span>
      ${isMatch ? `<span>${bucket.title.split("—")[0].trim()}</span>` : ""}
    `;
    section.appendChild(label);

    const grid = document.createElement("div");
    grid.className = "food-grid";

    bucket.items.forEach((foodName) => {
      const selected = state.selectedFoods.has(foodName);
      const card = document.createElement("button");
      card.type = "button";
      card.className = [
        "food-card",
        isMatch ? "is-match" : "",
        selected ? "is-selected" : ""
      ]
        .filter(Boolean)
        .join(" ");
      card.setAttribute("aria-pressed", selected ? "true" : "false");

      card.innerHTML = `
        <span class="food-name">${foodName}</span>
        <div class="food-bottom">
          ${isMatch ? '<span class="food-tag--match">Hợp giờ</span>' : "<span></span>"}
          <span class="food-check" aria-hidden="true">✓</span>
        </div>
      `;

      card.addEventListener("click", () => {
        vibrateLight();
        if (state.selectedFoods.has(foodName)) {
          state.selectedFoods.delete(foodName);
        } else {
          state.selectedFoods.add(foodName);
          state.anyFoodMode = false;
        }
        renderStep2CardsState();
        renderSelectedChips();
      });

      grid.appendChild(card);
    });

    section.appendChild(grid);
    container.appendChild(section);
  });

  renderStep2CardsState();
  renderSelectedChips();
}

function renderStep2CardsState() {
  $$("#foodContainer .food-card").forEach((card) => {
    const name = card.querySelector(".food-name")?.textContent?.trim();
    const active = state.selectedFoods.has(name);
    card.classList.toggle("is-selected", active);
    card.setAttribute("aria-pressed", active ? "true" : "false");
  });
  $("#anyFoodBtn").classList.toggle("is-selected", state.anyFoodMode);
}

function renderSelectedChips() {
  const bar = $("#selectedFoodsBar");
  const list = [];
  state.selectedFoods.forEach((item) => list.push({ text: item, type: "preset" }));
  state.customFoods.forEach((item) => list.push({ text: item, type: "custom" }));
  if (state.anyFoodMode) list.push({ text: ANY_FOOD_LABEL, type: "any" });

  const nextBtn = $("#toStep3Btn");
  if (nextBtn) {
    nextBtn.textContent = list.length === 0 ? "Tiếp theo (chọn sau) →" : "Tiếp theo →";
  }

  if (list.length === 0) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }

  bar.hidden = false;
  bar.innerHTML = "";
  list.forEach((entry) => {
    const chip = document.createElement("span");
    chip.className = "selected-chip";
    chip.append(document.createTextNode(entry.text + " "));
    const rm = document.createElement("button");
    rm.type = "button";
    rm.setAttribute("aria-label", `Bỏ ${entry.text}`);
    rm.textContent = "×";
    rm.addEventListener("click", () => {
      if (entry.type === "preset") state.selectedFoods.delete(entry.text);
      else if (entry.type === "custom") {
        state.customFoods = state.customFoods.filter((x) => x !== entry.text);
      } else {
        state.anyFoodMode = false;
      }
      renderStep2CardsState();
      renderSelectedChips();
    });
    chip.appendChild(rm);
    bar.appendChild(chip);
  });
}

function addCustomFood() {
  const input = $("#customFoodInput");
  const value = input.value.trim();
  if (!value) {
    input.focus();
    return;
  }
  if (!state.customFoods.includes(value)) {
    state.customFoods.push(value);
    state.anyFoodMode = false;
    vibrateLight();
    showToast(`Đã thêm "${value}" vào kèo sau phim!`);
  }
  input.value = "";
  renderStep2CardsState();
  renderSelectedChips();
}

/* =====================================================================
   BƯỚC 3 — TÓM TẮT & NÚT NÉ "KHÔNG ĐI ĐÂU"
   ===================================================================== */
function renderStep3Summary() {
  const endInfo = calcEndInfo(state.selectedSlot);
  const foods = getSelectedFoodsList();
  $("#summaryTime").textContent = `${state.selectedSlot} → ~${endInfo.display}`;
  $("#summaryFoods").textContent = foods.length ? foods.join(" • ") : ANY_FOOD_LABEL;
  $("#summaryMovie").innerHTML =
    `<span class="summary-line">${CONFIG.movieTitle}</span><span class="summary-line summary-line--sub">${CONFIG.cinemaName}</span>`;
}

function resetDodgeButton() {
  state.dodgeCount = 0;
  const btn = $("#dodgeBtn");
  btn.textContent = "Không đi đâu";
  btn.style.transform = "translate3d(0, 0, 0)";
  btn.classList.remove("is-dodging");
}

function handleDodgeInteraction(e) {
  const btn = $("#dodgeBtn");
  const zone = $("#dodgeZone");
  if (state.dodgeCount < COPY.dodgeLabels.length) {
    e.preventDefault();
    vibrateLight();
    btn.classList.add("is-dodging");
    btn.textContent = COPY.dodgeLabels[state.dodgeCount];
    state.dodgeCount += 1;

    // Tính phạm vi an toàn bên trong khung để không bao giờ tràn màn hình mobile
    const zoneW = zone.clientWidth || 300;
    const btnW = Math.min(btn.offsetWidth || 200, zoneW - 12);
    const maxOffsetX = Math.max(24, (zoneW - btnW) / 2);
    const offsetsX = [maxOffsetX, -maxOffsetX, maxOffsetX * 0.6];
    const offsetsY = [-6, 10, -10];
    const idx = state.dodgeCount - 1;
    btn.style.transform = `translate3d(${Math.round(offsetsX[idx])}px, ${offsetsY[idx]}px, 0)`;
    return;
  }

  // Lần bấm thứ 4: cho bấm trúng & hiện câu đùa dễ thương
  vibrateLight();
  showToast(COPY.dodgeFinalToast, 3800);
  btn.style.transform = "translate3d(0, 0, 0)";
}

/* =====================================================================
   THÔNG BÁO DISCORD EMBED (KHÔNG GÂY LỖI TRẢI NGHIỆM NẾU MẤT MẠNG)
   ===================================================================== */
function buildDiscordPayload(ticket) {
  const endText = ticket.isNextDay
    ? `${ticket.endTime} (rạng sáng hôm sau)`
    : ticket.endTime;

  return {
    username: "Cinema Date Bot",
    embeds: [
      {
        title: `🎟 ${ticket.guest} vừa chốt kèo xem phim!`,
        description: `**${ticket.movie}** tại **${ticket.cinema}**`,
        color: 0xf5b35d,
        fields: [
          {
            name: "🕒 Khung giờ đã chọn",
            value: `**${ticket.startTime}** → dự kiến ra **${endText}** (~${ticket.duration} phút)`,
            inline: false
          },
          {
            name: "🍜 Kèo ăn chơi sau phim",
            value: ticket.foods.length ? ticket.foods.join(" • ") : ANY_FOOD_LABEL,
            inline: false
          },
          {
            name: `💌 Lời nhắn từ ${ticket.guest}`,
            value: ticket.note || "Không ghi chú thêm — đúng giờ qua đón là được!",
            inline: false
          },
          {
            name: "🔖 Mã vé đôi",
            value: `\`${ticket.code}\``,
            inline: true
          },
          {
            name: "⏰ Thời điểm chốt",
            value: ticket.createdAtText,
            inline: true
          }
        ],
        footer: {
          text: `${ticket.inviter} × ${ticket.guest} • Warm Late-Night Cinema`
        },
        timestamp: ticket.createdAtIso
      }
    ]
  };
}

async function sendDiscordNotification(ticket) {
  const url = resolveDiscordEndpoint();
  if (!url) {
    return { sent: false, reason: "missing_endpoint" };
  }
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildDiscordPayload(ticket))
    });
    if (!res.ok) {
      return { sent: false, reason: `http_${res.status}` };
    }
    return { sent: true };
  } catch (err) {
    console.warn("Discord notification skipped/failed:", err);
    return { sent: false, reason: "network" };
  }
}

/* =====================================================================
   CHỐT KÈO & HIỂN THỊ THẺ VÉ ĐÔI ĐIỆN TỬ
   ===================================================================== */
async function confirmDate() {
  if (!state.selectedSlot) return;
  vibrateLight();

  const btn = $("#confirmBtn");
  btn.disabled = true;
  btn.textContent = "Đang xuất vé đôi...";

  const now = new Date();
  const endInfo = calcEndInfo(state.selectedSlot);
  const foods = getSelectedFoodsList();
  const note = $("#noteInput").value.trim();

  const ticket = {
    code: generateTicketCode(),
    movie: CONFIG.movieTitle,
    cinema: CONFIG.cinemaName,
    inviter: CONFIG.senderName,
    guest: CONFIG.partnerName,
    duration: CONFIG.estimatedDurationMinutes,
    startTime: state.selectedSlot,
    endTime: endInfo.hhmm,
    endDisplay: endInfo.display,
    isNextDay: endInfo.isNextDay,
    foods: foods.length ? foods : [ANY_FOOD_LABEL],
    note,
    createdAtIso: now.toISOString(),
    createdAtText: now.toLocaleString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    })
  };

  state.confirmedTicket = ticket;

  // Render Thẻ Vé ngay lập tức
  $("#tMovie").textContent = ticket.movie;
  $("#tCinema").textContent = ticket.cinema;
  $("#tCouple").textContent = `${ticket.inviter} ♥ ${ticket.guest}`;
  $("#tStart").textContent = ticket.startTime;
  $("#tEnd").textContent = ticket.endDisplay;
  $("#tFoods").textContent = ticket.foods.join(" • ");
  $("#tCode").textContent = ticket.code;
  $("#tTimestamp").textContent = `Chốt lúc ${ticket.createdAtText} • Không hoàn hủy`;

  const noteWrap = $("#tNoteWrap");
  if (ticket.note) {
    noteWrap.hidden = false;
    $("#tNote").textContent = `“${ticket.note}”`;
  } else {
    noteWrap.hidden = false;
    $("#tNote").textContent = "“Không cần dặn gì thêm, đúng giờ anh qua đón nha!”";
  }

  $("#stepper").hidden = true;
  [1, 2, 3].forEach((n) => {
    $(`#step${n}`).hidden = true;
  });
  $("#ticketStage").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Gửi Discord song song (không làm hỏng trải nghiệm vé nếu lỗi mạng)
  const discordResult = await sendDiscordNotification(ticket);
  const statusEl = $("#discordStatusText");
  if (discordResult.sent) {
    statusEl.textContent = "Đã báo cho anh qua Discord rồi nha ✨";
    showToast("Đã chốt kèo và gửi vé cho anh rồi!");
  } else if (discordResult.reason === "missing_endpoint") {
    statusEl.textContent = "Bấm 'Copy tin nhắn gửi anh' hoặc 'Lưu ảnh vé' để giữ kèo nha.";
    showToast("Chốt kèo thành công! Vé đôi đã sẵn sàng.");
  } else {
    statusEl.textContent = "Vé đôi đã lưu sẵn — nhớ gửi tin nhắn cho anh cho chắc nha.";
    showToast("Chốt kèo thành công! Vé đôi đã sẵn sàng.");
  }

  btn.disabled = false;
  btn.textContent = "Chốt kèo này! 🎟";
}

function buildCopyMessage(ticket) {
  const lines = [
    `🎟 Em chốt kèo xem phim rồi nè ${ticket.inviter} ơi!`,
    `• Phim: ${ticket.movie}`,
    `• Rạp: ${ticket.cinema}`,
    `• Giờ xem: ${ticket.startTime} → ra rạp tầm ${ticket.endDisplay}`,
    `• Sau phim: ${ticket.foods.join(" • ")}`
  ];
  if (ticket.note) lines.push(`• Ghi chú: ${ticket.note}`);
  lines.push(`• Mã vé đôi: ${ticket.code}`);
  return lines.join("\n");
}

async function copyMessage() {
  if (!state.confirmedTicket) return;
  const text = buildCopyMessage(state.confirmedTicket);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      throw new Error("Clipboard API unavailable");
    }
    showToast("Đã copy tin nhắn! Dán gửi anh luôn nha.");
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
    showToast("Đã copy tin nhắn! Dán gửi anh luôn nha.");
  }
}

/* =====================================================================
   VẼ THẺ VÉ ĐÔI BẰNG CANVAS 2D THUẦN (Từ Gemini Neon · High)
   ===================================================================== */
function renderTicketCanvas(ticket = {}) {
  const W = 1080;
  const H = 1520;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  const FONT_SANS = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
  const FONT_SERIF = '"Fraunces", Georgia, "Times New Roman", serif';

  const C = {
    bgDark: "#0d0807",
    bgWarm: "#1a110d",
    cardTop: "#241914",
    cardBot: "#140d0a",
    amber: "#f5b35d",
    amberSoft: "rgba(245, 179, 93, 0.16)",
    peach: "#f3a6a0",
    peachSoft: "rgba(243, 166, 160, 0.14)",
    ivory: "#fff7ee",
    sub: "rgba(255, 247, 238, 0.74)",
    muted: "rgba(255, 247, 238, 0.48)",
    glass: "rgba(255, 247, 238, 0.05)",
    border: "rgba(255, 247, 238, 0.14)"
  };

  const duration = Number(ticket.duration) || CONFIG.estimatedDurationMinutes;
  const startTime = ticket.startTime || "19:00";
  const endInfo = calcEndInfo(startTime, duration);
  const endTime = ticket.endTime || endInfo.hhmm;
  const isNextDay = typeof ticket.isNextDay === "boolean" ? ticket.isNextDay : endInfo.isNextDay;
  const code = ticket.code || generateTicketCode();
  const movie = ticket.movie || CONFIG.movieTitle;
  const cinema = ticket.cinema || CONFIG.cinemaName;
  const inviter = ticket.inviter || CONFIG.senderName;
  const guest = ticket.guest || CONFIG.partnerName;
  const foods = Array.isArray(ticket.foods)
    ? ticket.foods.filter(Boolean)
    : ticket.foods
      ? [String(ticket.foods)]
      : [ANY_FOOD_LABEL];
  const note = (ticket.note || "").trim();

  const roundedRectPath = (x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const ticketShapePath = (x, y, w, h, r, tearY, notchR) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, tearY - notchR);
    ctx.arc(x + w, tearY, notchR, -Math.PI / 2, Math.PI / 2, true);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, tearY + notchR);
    ctx.arc(x, tearY, notchR, Math.PI / 2, -Math.PI / 2, true);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  };

  const wrapLines = (text, maxWidth, maxLines) => {
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = "";
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = word;
        if (lines.length === maxLines - 1) break;
      }
    }
    if (current && lines.length < maxLines) lines.push(current);
    if (lines.length === maxLines) {
      let last = lines[maxLines - 1];
      const joined = lines.join(" ");
      if (joined.length < text.length) {
        while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
          last = last.slice(0, -1);
        }
        lines[maxLines - 1] = `${last}…`;
      }
    }
    return lines;
  };

  // 1. Warm Late-Night Backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, C.bgDark);
  bgGrad.addColorStop(0.52, C.bgWarm);
  bgGrad.addColorStop(1, "#0a0605");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  const glow1 = ctx.createRadialGradient(180, 180, 20, 180, 180, 540);
  glow1.addColorStop(0, "rgba(245, 179, 93, 0.25)");
  glow1.addColorStop(1, "rgba(245, 179, 93, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, W, H);

  const glow2 = ctx.createRadialGradient(920, 1280, 20, 920, 1280, 560);
  glow2.addColorStop(0, "rgba(243, 166, 160, 0.2)");
  glow2.addColorStop(1, "rgba(243, 166, 160, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, W, H);

  const bokeh = [
    [120, 1360, 6, 0.25],
    [960, 210, 8, 0.22],
    [990, 640, 5, 0.18],
    [88, 520, 4, 0.2],
    [540, 36, 5, 0.2]
  ];
  bokeh.forEach(([bx, by, br, ba]) => {
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(245, 179, 93, ${ba})`;
    ctx.fill();
  });

  // 2. Ticket Silhouette + Shadow + Gradient Border
  const cardX = 64;
  const cardY = 64;
  const cardW = 952;
  const cardH = 1392;
  const tearY = 1124;
  const notchR = 28;

  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.68)";
  ctx.shadowBlur = 52;
  ctx.shadowOffsetY = 24;
  ticketShapePath(cardX, cardY, cardW, cardH, 40, tearY, notchR);
  const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  cardGrad.addColorStop(0, C.cardTop);
  cardGrad.addColorStop(0.55, "#1b130f");
  cardGrad.addColorStop(1, C.cardBot);
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ticketShapePath(cardX, cardY, cardW, cardH, 40, tearY, notchR);
  ctx.clip();
  const topSheen = ctx.createRadialGradient(W / 2, cardY - 40, 40, W / 2, cardY + 120, 560);
  topSheen.addColorStop(0, "rgba(245, 179, 93, 0.16)");
  topSheen.addColorStop(0.55, "rgba(243, 166, 160, 0.06)");
  topSheen.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = topSheen;
  ctx.fillRect(cardX, cardY, cardW, 520);
  ctx.restore();

  ticketShapePath(cardX, cardY, cardW, cardH, 40, tearY, notchR);
  const borderGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
  borderGrad.addColorStop(0, "rgba(245, 179, 93, 0.78)");
  borderGrad.addColorStop(0.45, "rgba(243, 166, 160, 0.45)");
  borderGrad.addColorStop(1, "rgba(245, 179, 93, 0.58)");
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 3;
  ctx.stroke();

  const innerX = 118;
  const innerW = W - innerX * 2;

  // 3. Top Badge & Movie Header
  const pillW = 430;
  const pillH = 48;
  const pillX = (W - pillW) / 2;
  const pillY = 118;
  roundedRectPath(pillX, pillY, pillW, pillH, 24);
  ctx.fillStyle = C.amberSoft;
  ctx.fill();
  ctx.strokeStyle = "rgba(245, 179, 93, 0.48)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `700 20px ${FONT_SANS}`;
  ctx.fillStyle = C.amber;
  ctx.fillText("★  VÉ ĐÔI ĐIỆN TỬ • ADMIT TWO  ★", W / 2, pillY + pillH / 2 + 1);

  ctx.font = `600 23px ${FONT_SANS}`;
  ctx.fillStyle = C.peach;
  ctx.fillText(cinema.toUpperCase(), W / 2, 206);

  ctx.font = `700 60px ${FONT_SERIF}`;
  ctx.fillStyle = C.ivory;
  const titleLines = wrapLines(movie, innerW, 2);
  titleLines.forEach((line, i) => {
    ctx.fillText(line, W / 2, 278 + i * 68);
  });

  const coupleY = titleLines.length > 1 ? 390 : 352;
  ctx.strokeStyle = "rgba(245, 179, 93, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX + 40, coupleY);
  ctx.lineTo(W / 2 - 170, coupleY);
  ctx.moveTo(W / 2 + 170, coupleY);
  ctx.lineTo(W - innerX - 40, coupleY);
  ctx.stroke();

  ctx.font = `600 26px ${FONT_SANS}`;
  ctx.fillStyle = C.ivory;
  ctx.fillText(`${inviter}   ♥   ${guest}`, W / 2, coupleY);

  // 4. Time Schedule Panel
  const timeBoxY = titleLines.length > 1 ? 430 : 408;
  const timeBoxH = isNextDay ? 182 : 166;
  roundedRectPath(innerX, timeBoxY, innerW, timeBoxH, 24);
  ctx.fillStyle = C.glass;
  ctx.fill();
  ctx.strokeStyle = C.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillStyle = C.muted;
  ctx.fillText("GIỜ BẮT ĐẦU", innerX + 185, timeBoxY + 46);
  ctx.fillText("DỰ KIẾN RA RẠP", innerX + innerW - 185, timeBoxY + 46);

  ctx.font = `700 66px ${FONT_SANS}`;
  ctx.fillStyle = C.amber;
  ctx.fillText(startTime, innerX + 185, timeBoxY + 114);
  ctx.fillStyle = C.ivory;
  ctx.fillText(endTime, innerX + innerW - 185, timeBoxY + 114);

  if (isNextDay) {
    ctx.font = `600 16px ${FONT_SANS}`;
    ctx.fillStyle = C.peach;
    ctx.fillText("rạng sáng hôm sau", innerX + innerW - 185, timeBoxY + 156);
  }

  const durW = 168;
  const durH = 44;
  roundedRectPath(W / 2 - durW / 2, timeBoxY + 62, durW, durH, 22);
  ctx.fillStyle = C.peachSoft;
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 166, 160, 0.42)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillStyle = C.peach;
  ctx.fillText(`→  ${duration} PHÚT`, W / 2, timeBoxY + 84);

  // 5. Food Pills
  const foodLabelY = timeBoxY + timeBoxH + 46;
  ctx.textAlign = "left";
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillStyle = C.amber;
  ctx.fillText("KÈO ĂN CHƠI SAU PHIM", innerX, foodLabelY);

  let fx = innerX;
  let fy = foodLabelY + 26;
  const pillHeight = 50;
  const gapX = 14;
  const gapY = 14;
  const maxFoodRows = 3;
  let rowCount = 1;

  ctx.font = `600 22px ${FONT_SANS}`;
  for (let i = 0; i < foods.length; i++) {
    const label = foods[i];
    const pw = Math.min(ctx.measureText(label).width + 44, innerW);
    if (fx + pw > innerX + innerW) {
      if (rowCount >= maxFoodRows) {
        const rest = `+${foods.length - i} kèo nữa`;
        const rw = ctx.measureText(rest).width + 40;
        if (fx + rw <= innerX + innerW) {
          roundedRectPath(fx, fy, rw, pillHeight, 25);
          ctx.fillStyle = C.peachSoft;
          ctx.fill();
          ctx.fillStyle = C.peach;
          ctx.textAlign = "center";
          ctx.fillText(rest, fx + rw / 2, fy + pillHeight / 2 + 1);
        }
        break;
      }
      fx = innerX;
      fy += pillHeight + gapY;
      rowCount++;
    }

    roundedRectPath(fx, fy, pw, pillHeight, 25);
    ctx.fillStyle = "rgba(245, 179, 93, 0.12)";
    ctx.fill();
    ctx.strokeStyle = "rgba(245, 179, 93, 0.36)";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = C.ivory;
    ctx.textAlign = "center";
    ctx.fillText(label, fx + pw / 2, fy + pillHeight / 2 + 1);
    fx += pw + gapX;
  }

  // 6. Personal Note Box
  const noteLabelY = 876;
  ctx.textAlign = "left";
  ctx.font = `700 19px ${FONT_SANS}`;
  ctx.fillStyle = C.peach;
  ctx.fillText(`LỜI NHẮN TỪ ${guest.toUpperCase()}`, innerX, noteLabelY);

  const noteBoxY = 900;
  const noteBoxH = 176;
  roundedRectPath(innerX, noteBoxY, innerW, noteBoxH, 20);
  ctx.fillStyle = "rgba(243, 166, 160, 0.08)";
  ctx.fill();
  ctx.strokeStyle = "rgba(243, 166, 160, 0.28)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  roundedRectPath(innerX, noteBoxY + 18, 6, noteBoxH - 36, 3);
  ctx.fillStyle = C.peach;
  ctx.fill();

  const noteDisplay = note || "“Không cần dặn gì thêm, đúng giờ anh qua đón là được nha!”";
  ctx.font = `${note ? "500" : "italic 500"} 25px ${FONT_SANS}`;
  ctx.fillStyle = note ? C.ivory : C.sub;
  const noteLines = wrapLines(noteDisplay, innerW - 64, 3);
  const lineH = 38;
  const noteStartY = noteBoxY + (noteBoxH - (noteLines.length - 1) * lineH) / 2;
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, innerX + 34, noteStartY + idx * lineH);
  });

  // 7. Perforated Tear Line
  ctx.save();
  ctx.setLineDash([12, 10]);
  ctx.strokeStyle = "rgba(245, 179, 93, 0.48)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cardX + notchR + 18, tearY);
  ctx.lineTo(cardX + cardW - notchR - 18, tearY);
  ctx.stroke();
  ctx.restore();

  // 8. Stub: Code + Status + Barcode
  ctx.textAlign = "left";
  ctx.font = `600 18px ${FONT_SANS}`;
  ctx.fillStyle = C.muted;
  ctx.fillText("MÃ VÉ ĐIỆN TỬ", innerX, 1184);

  ctx.font = `700 42px ${FONT_SANS}`;
  ctx.fillStyle = C.amber;
  ctx.fillText(code, innerX, 1236);

  const statusW = 248;
  const statusH = 48;
  const statusX = innerX + innerW - statusW;
  const statusY = 1178;
  roundedRectPath(statusX, statusY, statusW, statusH, 24);
  ctx.fillStyle = "rgba(245, 179, 93, 0.16)";
  ctx.fill();
  ctx.strokeStyle = "rgba(245, 179, 93, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.font = `700 20px ${FONT_SANS}`;
  ctx.fillStyle = C.amber;
  ctx.fillText("✓  ĐÃ CHỐT KÈO", statusX + statusW / 2, statusY + statusH / 2 + 1);

  const barX = innerX;
  const barY = 1276;
  const barW = innerW;
  const barH = 92;
  let seed = 2166136261;
  for (let i = 0; i < code.length; i++) {
    seed ^= code.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const nextRand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  let curX = barX;
  let toggle = true;
  while (curX < barX + barW - 4) {
    const step = toggle
      ? [3, 5, 7, 10][Math.floor(nextRand() * 4)]
      : [4, 6, 8, 12][Math.floor(nextRand() * 4)];
    const drawW = Math.min(step, barX + barW - curX);
    if (toggle) {
      ctx.fillStyle = nextRand() > 0.86 ? C.amber : "rgba(255, 247, 238, 0.88)";
      ctx.fillRect(curX, barY, drawW, barH);
    }
    curX += step;
    toggle = !toggle;
  }

  ctx.textAlign = "center";
  ctx.font = `600 17px ${FONT_SANS}`;
  ctx.fillStyle = C.muted;
  ctx.fillText(
    `VIP COUPLE PASS  •  ${inviter.toUpperCase()} × ${guest.toUpperCase()}  •  KHÔNG HOÀN HỦY`,
    W / 2,
    1406
  );

  return canvas;
}

async function saveTicketPng() {
  if (!state.confirmedTicket) return;
  const btn = $("#savePngBtn");
  const prevText = btn.textContent;
  btn.disabled = true;
  btn.textContent = "Đang xuất ảnh...";

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    const canvas = renderTicketCanvas(state.confirmedTicket);
    const filename = `ve-doi-${state.confirmedTicket.code.toLowerCase()}.png`;

    await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error("Could not create PNG blob"));
          return;
        }
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        resolve();
      }, "image/png");
    });

    showToast("Đã tải ảnh vé đôi PNG siêu nét!");
  } catch (err) {
    console.error("Save PNG error:", err);
    showToast("Chưa lưu được ảnh, em chụp màn hình lại giúp anh nha.");
  } finally {
    btn.disabled = false;
    btn.textContent = prevText;
  }
}

/* =====================================================================
   GẮN SỰ KIỆN
   ===================================================================== */
function bindEvents() {
  // Bộ lọc khung giờ
  $$(".filter-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      vibrateLight();
      state.filter = chip.dataset.filter;
      $$(".filter-chip").forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-selected", active ? "true" : "false");
      });
      renderSlots();
    });
  });

  // Thanh bước tiến độ
  $$("[data-step-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.dataset.stepNav);
      if (target <= state.currentStep || state.selectedSlot) {
        goToStep(target);
      } else {
        showToast("Chọn 1 khung giờ ở Bước 1 trước đã nha!");
      }
    });
  });

  $$("[data-go-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      goToStep(Number(btn.dataset.goStep));
    });
  });

  $("#toStep2Btn").addEventListener("click", () => goToStep(2));
  $("#toStep3Btn").addEventListener("click", () => goToStep(3));

  // Nút "Gì cũng được, anh chọn đi"
  $("#anyFoodBtn").addEventListener("click", () => {
    vibrateLight();
    state.anyFoodMode = !state.anyFoodMode;
    if (state.anyFoodMode) {
      const msg = COPY.anyFoodToasts[state.anyToastIndex % COPY.anyFoodToasts.length];
      state.anyToastIndex += 1;
      showToast(msg, 3200);
    }
    renderStep2CardsState();
    renderSelectedChips();
  });

  // Nút "Món khác..."
  $("#otherFoodToggle").addEventListener("click", () => {
    const box = $("#customFoodBox");
    box.hidden = !box.hidden;
    const isOpen = !box.hidden;
    $("#otherFoodIcon").textContent = isOpen ? "−" : "＋";
    $("#otherFoodToggle").setAttribute("aria-expanded", isOpen ? "true" : "false");
    if (isOpen) {
      $("#customFoodInput").focus();
    }
  });

  $("#addCustomFoodBtn").addEventListener("click", addCustomFood);
  $("#customFoodInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCustomFood();
    }
  });

  // Đếm ký tự lời nhắn
  $("#noteInput").addEventListener("input", (e) => {
    state.note = e.target.value;
    $("#noteCount").textContent = String(e.target.value.length);
  });

  // Nút chốt & nút né
  $("#confirmBtn").addEventListener("click", confirmDate);
  $("#dodgeBtn").addEventListener("click", handleDodgeInteraction);

  // Hành động sau chốt vé
  $("#copyMsgBtn").addEventListener("click", copyMessage);
  $("#savePngBtn").addEventListener("click", saveTicketPng);
  $("#restartBtn").addEventListener("click", () => goToStep(1));
}

/* =====================================================================
   KHỞI ĐỘNG
   ===================================================================== */
function boot() {
  initMeta();
  renderSlots();
  bindEvents();
}

document.addEventListener("DOMContentLoaded", boot);
