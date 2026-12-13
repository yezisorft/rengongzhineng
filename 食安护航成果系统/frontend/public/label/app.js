/* 食安护航 · 离线交互逻辑（严格隔离工坊商品卡与消费者临时自查） */
(function () {
  const DATA = window.SHIAN_DATA;
  const params = new URLSearchParams(location.search);
  const productId = Number(params.get("product")) || null;
  const chosenFood = Number(params.get("food"));
  const legacySample = !productId && params.get("sample") === "1";
  // 有商品号时只允许按商城返回的商品编号和名称匹配，失败时不混入独立示例。
  let sample = productId ? null : DATA.samples.find(s => s.foodId === chosenFood || (legacySample && s.productId)) || null;
  let workshopDirty = false;
  let workshopFormVersion = 0;
  let activeSubmitId = 0;
  let isSubmittingCard = false;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const wsEmpty = $("wsImageStage").innerHTML;
  const selfEmpty = $("cSelfImageStage").innerHTML;
  const findFood = id => DATA.ichFoods.find(f => f.id === id);
  const intro = name => {
    const food = DATA.samples.find(s => s.foodName === name);
    return food ? findFood(food.foodId).craftIntro : "未关联非遗档案，具体信息以实物包装为准。";
  };
  // 只有从具体商品进入且当前登录为商品所属农户才能同步。图册示例和未登录/非所属账号仅本页预览。
  let product = null;
  let linked = false;

  function readCurrentAuth() {
    try {
      const token = localStorage.getItem("token") || "";
      const role = localStorage.getItem("role") || "";
      const userInfo = JSON.parse(localStorage.getItem("userInfo") || "null");
      return {
        token,
        role: userInfo?.role || role,
        userInfo
      };
    } catch {
      return { token: "", role: "", userInfo: null };
    }
  }

  function getSyncEligibility(foodName) {
    if (!linked || !product) {
      return { canSync: false, token: "", reason: "未关联商城商品，仅本页预览" };
    }
    if (foodName != null && product.title !== foodName) {
      return { canSync: false, token: "", reason: "食品名称与关联商城商品不一致，仅本页预览，未覆盖商城商品卡" };
    }
    const auth = readCurrentAuth();
    if (!auth.token || !auth.userInfo) {
      return { canSync: false, token: "", reason: "当前未登录农户账号，仅本页预览（请登录该商品所属农户账号后再主动同步至商城）" };
    }
    if (auth.role !== "farmer") {
      return { canSync: false, token: "", reason: "当前登录身份非农户工坊，仅本页预览（不会改动商城商品卡）" };
    }
    if (!product.ownName || (auth.userInfo.realName ?? auth.userInfo.userName) !== product.ownName) {
      return { canSync: false, token: "", reason: "当前农户账号不是该商品所属工坊，仅本页预览（不能覆盖他人商品卡）" };
    }
    return { canSync: true, token: auth.token, reason: "已登录商品所属农户账号，人工确认后可主动同步至本机商城" };
  }

  function updateMarketLinkBanner() {
    if (!linked || !product) return;
    const elig = getSyncEligibility($("wsFoodName").value.trim());
    $("marketLink").textContent = `关联商品「${product.title}」：${elig.reason}。`;
  }

  // 消费者只读取商城已同步的卡。其他包装的练习数据在当前页面展示。
  async function linkMarket() {
    if (!productId) {
      $("marketLink").textContent = "本页供练习。要同步至商城，请用所属农户账号从「我的发布」进入。";
      return;
    }
    try {
      const [item,resp] = await Promise.all([fetch("/api/product/"+productId),fetch("/api/home/card/"+productId)]);
      const detail = await item.json();
      const record = await resp.json();
      if (!item.ok || !resp.ok || detail.code !== 200 || record.code !== 200 ||
          Number(detail.data?.productId) !== productId || detail.data.type !== "goods") throw Error("商品不存在");
      product = detail.data;
      state.confirmedCard = record.data;
      if (record.data?.pieceWeight > 0) {
        state.consumerPieceWeight = record.data.pieceWeight;
        state.consumerWeightInput = String(record.data.pieceWeight);
        state.consumerWeightBadInput = false;
      }
      linked = true;
      $("marketDetail").href="/product/"+productId;
      $("linkedName").textContent=product.title;
      $("linkedImage").src=product.picPath || "/seal.svg";
      sample = DATA.samples.find(s => s.productId === productId && s.foodName === product.title) || null;
      $("wsFoodName").value = product.title;
      updateMarketLinkBanner();
    } catch(e) {
      $("marketDetail").classList.add("hidden");
      $("marketLink").textContent="未关联商城，仅在本页练习。";
    }
  }

  async function syncCard(card) {
    const elig = getSyncEligibility(card.foodName);
    if (!elig.canSync) {
      return { synced: false, previewOnly: true, message: elig.reason };
    }
    const response = await fetch("/api/label/card/" + productId, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + elig.token
      },
      body: JSON.stringify(card)
    });
    let result = null;
    try {
      result = await response.json();
    } catch {
      throw Error("服务器返回格式异常（HTTP " + response.status + "）");
    }
    if (!response.ok || result?.code !== 200) {
      throw Error(result?.message || ("同步失败（HTTP " + response.status + "）"));
    }
    return { synced: true, previewOnly: false, message: "已由当前所属农户账号同步至本机商城，消费者可以查看" };
  }

  // 全局状态
  const state = {
    view: "overview",
    regionFilter: "ALL",
    searchText: "",
    // 工坊端来源状态："empty" | "sample" | "uploaded"
    wsSourceMode: "empty",
    wsUploadedImgDataUrl: null,
    wsUploadedFileName: "",
    // 当前商品的确认卡，练习时只保留在当前页面
    confirmedCard: null,
    // 消费者端状态
    consumerSubTab: "card",
    consumerPieceWeight: null,
    consumerWeightInput: "",
    consumerWeightBadInput: false,
    // 消费者独立自查状态（完全独立于 confirmedCard）
    cSelfMode: "empty", // "empty" | "sample" | "uploaded"
    cSelfImgDataUrl: null,
    cSelfFileName: ""
  };

  const ocr = window.createWorkshopOcr?.(() => workshopFormVersion);
  let photoRevision = 0;
  let selfPhotoRevision = 0;
  let latestReview = [];

  // 小幅食物线描仅表示品类；配料和营养数据仍以所选示例为准。
  function drawSample(id) {
    const sesame = [
      [38,33],[45,29],[54,27],[59,32],[65,30],[71,35],[78,35],
      [33,40],[40,42],[48,36],[57,39],[63,37],[69,42],[75,41],
      [37,49],[48,45],[52,50],[59,46],[65,49],[56,35],[53,42],
      [45,39],[76,47],[68,32],[51,31],[66,44],[42,47],[57,52]
    ].map(([x,y],i)=>`<ellipse cx="${x}" cy="${y}" rx="2.2" ry="1" transform="rotate(${i*47} ${x} ${y})"/>`).join("");
    const drawings = {
      5: `<g stroke="#945121">
        <path fill="#ce7930" d="M27 47q-1 18 22 21c19 3 36-5 36-18v-5z"/>
        <ellipse cx="56" cy="46" rx="29" ry="16" fill="#e0953b"/>
        <path d="M27 38q-1 17 22 21c17 3 36-4 36-17v-4" fill="#d68b3f"/>
        <ellipse cx="56" cy="39" rx="29" ry="16" fill="#f2b961"/>
        <ellipse cx="56" cy="39" rx="26" ry="13" fill="none" stroke="#c87c30" stroke-dasharray="2 3"/>
        <path fill="none" stroke-width=".85" d="M31 53l2 5m2-2 2 5m2-3 2 5m3-4 2 5m2-4 2 5m2-5 2 5m3-5 2 5m2-6 2 5m2-5 2 4"/>
        <g fill="#fff1cb" stroke-width=".55">${sesame}</g>
      </g>`,
      9: `<g stroke="#9b5549">
        <path fill="#ca7967" d="M24 38q17-2 23-11l23-7 9 17-19 7-23 5-10 6z"/>
        <path fill="#efbaa2" d="m24 38 11-15q15 8 32-6l12 4q-6 5-3 12l-20 8q-11-7-23 1z"/>
        <path fill="#d5866d" d="m32 36 17-4q7 13 31 4l6 16-7 12q-22-3-33 8L29 61z"/>
        <path fill="#f3bda9" d="m32 36 15-7q11 9 31-3l9 11-8 11q-17-6-32 8L30 46z"/>
        <path fill="none" d="M30 46l-1 15m18-5-1 16m33-24v16m8-27-1 15"/>
        <path fill="none" stroke="#b77564" stroke-width=".9" d="M37 39l10-5q15 8 30-3l5 6-5 6q-18-4-30 8L35 44z"/>
        <g fill="#ad6253" stroke="none"><circle cx="50" cy="42" r="1.3"/><circle cx="59" cy="39" r="1"/><circle cx="72" cy="37" r="1.2"/><circle cx="47" cy="38" r=".9"/><circle cx="49" cy="63" r="1.2"/><circle cx="56" cy="56" r="1"/><circle cx="67" cy="55" r="1.2"/><circle cx="41" cy="59" r=".9"/></g>
        <path fill="none" stroke="#fff2e5" stroke-width="1" d="M36 44l10 5m6-3q8-6 19-5m7-10 3 6"/>
      </g>`,
      11: `<g stroke="#82765a">
        <g transform="rotate(-18 55 45)">
          <path fill="#b9b093" d="M31 25h44q10 2 7 13l-2 4q7 6 1 12l-4 4q2 7-6 8H32z"/>
          <rect x="26" y="24" width="55" height="12" rx="6" fill="#fffef2"/>
          <ellipse cx="32" cy="30" rx="6" ry="6" fill="#e7e0c9"/>
          <rect x="23" y="37" width="53" height="13" rx="6" fill="#fcfaed"/>
          <ellipse cx="29" cy="43.5" rx="6" ry="6.5" fill="#e7e0c9"/>
          <rect x="32" y="51" width="50" height="13" rx="6" fill="#fffef5"/>
          <ellipse cx="38" cy="57.5" rx="6" ry="6.5" fill="#e7e0c9"/>
          <path stroke="#c9bea2" stroke-width="1.5" d="M42 33h31M39 47h30M46 61h27"/>
        </g>
        <g fill="#fffef5"><ellipse cx="73" cy="63" rx="10" ry="5"/><ellipse cx="75" cy="60" rx="10" ry="5"/><ellipse cx="66" cy="58" rx="10" ry="5"/></g>
      </g>`
    };
    return `<svg class="food-sketch" aria-hidden="true" viewBox="0 0 112 90" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.35">
      <ellipse cx="55" cy="61" rx="45" ry="19" fill="#2d5546" opacity=".1"/>
      <ellipse cx="55" cy="53" rx="46" ry="23" fill="#b3c5af" stroke="#4f7566"/>
      <ellipse cx="55" cy="51" rx="46" ry="22" fill="#eef0dd" stroke="#4f7566"/>
      <ellipse cx="55" cy="51" rx="40" ry="18.5" stroke="#799180" stroke-width=".85"/>
      <path fill="#759166" stroke="#456145" d="M64 52Q50 21 99 12L86 39q-3 12-22 13Z"/>
      <path stroke="#e0d9a6" stroke-width=".85" d="m65 50 30-33m-9 10 1-7m-7 15 11-7m-6 9-12 5"/>
      ${drawings[id] || ""}
    </svg>`;
  }

  function buildPicker(id, view) {
    const node = $(id);
    if (productId && view === "workshop") {
      if (!sample) { node.classList.add("hidden"); return; }
      node.innerHTML = '<button type="button" id="btnWsLoadSample" class="btn">重新载入关联示例</button><a class="btn" href="?view=workshop">切换至独立练习</a>';
      $("btnWsLoadSample").onclick = loadWorkshopSample;
      return;
    }
    node.innerHTML = DATA.samples.map(s => {
      const [name] = s.foodName.replace("）", "").split("（");
      return `<a href="?view=${view}&amp;food=${s.foodId}" data-food="${s.foodId}" class="sample-option">
        ${drawSample(s.foodId)}
        <div class="sample-copy">
          <strong>${escapeHtml(name)}</strong>
          <span>${escapeHtml(findFood(s.foodId).region)}　每份 ${s.pieceWeight} g</span>
        </div>
      </a>`;
    }).join("");
    node.querySelectorAll("a").forEach(a => {
      if (!productId && Number(a.dataset.food) === sample?.foodId) a.setAttribute("aria-current","true");
      a.onclick = e => {
        if (workshopDirty && !confirm("切换食品将清空当前未生成的核对内容。继续切换吗？")) e.preventDefault();
      };
    });
  }

  async function showPublishedCards() {
    try {
      const response = await fetch("/api/home/cards");
      const {data} = await response.json();
      if (!data?.length) return;
      const box = $("publishedCards");
      box.innerHTML = "<strong>工坊已核对</strong>" + data.map(item =>
        `<a class="btn btn-sm" href="?view=consumer&amp;product=${Number(item.id)}">${escapeHtml(item.title)}</a>`
      ).join("");
      box.classList.remove("hidden");
    } catch { /* 无商城连接时，模拟食品仍可单独使用。 */ }
  }

  // ===================== 工具函数 =====================
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // 将十进制输入还原为整数比，与后端 HALF_UP 一致。8.7 ÷ 60 × 100 是 14.5，不能误舍为 14。
  function roundedNrv(per100, grams, base) {
    const decimal = value => {
      const [mantissa, exponent = "0"] = String(Number(value)).split("e");
      const places = (mantissa.split(".")[1] || "").length;
      return [BigInt(mantissa.replace(".", "")), Number(exponent) - places];
    };
    const [value, a] = decimal(per100), [weight, b] = decimal(grams);
    const numerator = value * weight * 10n ** BigInt(Math.max(0, a + b));
    const denominator = BigInt(base) * 10n ** BigInt(Math.max(0, -a - b));
    return Number((2n * numerator + denominator) / (2n * denominator));
  }

  function calcNrv(val, base) {
    if (val === "" || val == null || !Number.isFinite(Number(val)) || Number(val) < 0) return null;
    const raw = (Number(val) / base) * 100;
    return {
      raw: raw,
      rounded: roundedNrv(val, 100, base)
    };
  }

  // 与 AI 问答引擎统一的数值格式化：适度保留有效小数，非零绝不误标 0，近似值带“约”字
  function formatScaledNumber(n) {
    if (!Number.isFinite(n)) return { text: "—", approx: false, display: "—" };
    const clean = Number(n.toPrecision(12));
    if (clean === 0) return { text: "0", approx: false, display: "0" };
    if (Number.isInteger(clean)) {
      const s = String(clean);
      return { text: s, approx: false, display: s };
    }
    const str = String(clean);
    const dotIdx = str.indexOf(".");
    const decLen = dotIdx === -1 ? 0 : str.length - dotIdx - 1;
    if (decLen <= 4) {
      return { text: str, approx: false, display: str };
    }
    if (Math.abs(clean) < 0.01) {
      const sig = Number(clean.toPrecision(2)).toString();
      const approx = Math.abs(Number(sig) - clean) > 1e-12;
      return { text: sig, approx, display: approx ? `约 ${sig}` : sig };
    }
    const rounded2 = Number(clean.toFixed(2)).toString();
    const approx = Math.abs(Number(rounded2) - clean) > 1e-12;
    return { text: rounded2, approx, display: approx ? `约 ${rounded2}` : rounded2 };
  }

  function formatKcalApprox(kj) {
    if (!Number.isFinite(kj)) return "—";
    if (kj === 0) return "0";
    const kcal = kj / 4.184;
    if (kcal < 0.1) return `约 ${Number(kcal.toPrecision(2))}`;
    if (kcal < 10) return `约 ${Number(kcal.toFixed(1))}`;
    return `约 ${Math.round(kcal)}`;
  }

  // 从未舍入的换算值计算 NRV%，避免提前舍入导致的 NRV% 跳变（如 139 kJ × 30g = 41.7 kJ -> 0.496% -> 0%）
  function computeScaledNutrient(per100Val, grams, nrvBase) {
    const rawScaled = Number(per100Val) * (Number(grams) / 100);
    const formatted = formatScaledNumber(rawScaled);
    const nrvRaw = (rawScaled / nrvBase) * 100;
    const nrvRounded = Number.isFinite(nrvRaw) ? roundedNrv(per100Val, grams, nrvBase) : null;
    return {
      raw: rawScaled,
      text: formatted.text,
      approx: formatted.approx,
      display: formatted.display,
      nrvRaw,
      nrv: nrvRounded
    };
  }

  // 按括号外分隔符拆分配料：支持中文全角、英文半角及嵌套括号，完整保留原配料文本
  function splitIngredients(text) {
    const src = String(text || "");
    const out = [];
    const openToClose = { "(": ")", "（": "）", "[": "]", "【": "】" };
    const closeSet = new Set([")", "）", "]", "】"]);
    const sepRe = /^[、,，;；\n]$/;
    const stack = [];
    let buf = "";

    for (let i = 0; i < src.length; i++) {
      const ch = src[i];
      if (openToClose[ch]) {
        stack.push(openToClose[ch]);
        buf += ch;
      } else if (closeSet.has(ch)) {
        if (stack.length > 0) {
          const idx = stack.lastIndexOf(ch);
          if (idx !== -1) stack.splice(idx);
          else stack.pop();
        }
        buf += ch;
      } else if (stack.length === 0 && sepRe.test(ch)) {
        const item = buf.trim();
        if (item) out.push(item);
        buf = "";
      } else {
        buf += ch;
      }
    }
    const tail = buf.trim();
    if (tail) out.push(tail);
    return out;
  }

  // 严格四态数值解析：未录入(empty) / 有效0(zero) / 正数(valid) / 非法负数(negative) / 非数值(invalid)
  function parseSelfNumericInput(el, options = {}) {
    const { mustBePositive = false, label = "数值" } = options;
    if (el && el.validity && el.validity.badInput) {
      return { status: "invalid", raw: "", label, message: `${label}：请输入有效数字（检测到非数值输入）` };
    }
    const raw = el ? String(el.value || "").trim() : "";
    if (raw === "") {
      return { status: "empty", raw: "", label };
    }
    // 严格拒绝如 "12abc"、"NaN"、"Infinity"、"1e" 等非规范数字串
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(raw)) {
      return { status: "invalid", raw, label, message: `${label}：非有效数值（当前输入“${raw}”）` };
    }
    const num = Number(raw);
    if (!Number.isFinite(num) || (num === 0 && /[1-9]/.test(raw))) {
      return { status: "invalid", raw, label, message: `${label}：非有效数值（当前输入“${raw}”）` };
    }
    if (num < 0) {
      return { status: "negative", value: num, raw, label, message: `${label}：不能为负数（当前输入 ${raw}）` };
    }
    if (mustBePositive && num === 0) {
      return { status: "invalid", value: 0, raw, label, message: `${label}：须大于 0（当前输入 0）` };
    }
    if (num === 0) {
      return { status: "zero", value: 0, raw, label };
    }
    return { status: "valid", value: num, raw, label };
  }

  function nowTimeText() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // 预览与表单共用同一份模拟数据，动态换行，避免小屏上文字互相覆盖。
  function renderSampleLabel(energyNrvLabel, isEnergyOk) {
    const s = sample, n = s.nutrition;
    const rows = [
      ["能量", n.energyKj, "kJ", energyNrvLabel],
      ["蛋白质", n.proteinG, "g", n.proteinNrvLabel],
      ["脂肪", n.fatG, "g", n.fatNrvLabel],
      ["碳水化合物", n.carbG, "g", n.carbNrvLabel],
      ["钠", n.sodiumMg, "mg", n.sodiumNrvLabel]
    ];
    return `<div class="mock-label">
      <div><strong>${escapeHtml(s.foodName)}</strong><small>模拟标签</small></div>
      <p>配料　${escapeHtml(s.ingredients)}</p>
      <p>致敏提示　${escapeHtml(s.allergenExplicit)}。${escapeHtml(s.allergenMayContain)}</p>
      <p>净含量　${escapeHtml(s.netWeight)}　　保质期　${escapeHtml(s.shelfLife)}</p>
      <p>${escapeHtml(s.dateGuideText)}　　${escapeHtml(s.storage)}</p>
      <p>${escapeHtml(s.standardCode)}　　${escapeHtml(s.scCode)}</p>
      <table><thead><tr><th>营养成分</th><th>每 100 g</th><th>NRV%</th></tr></thead>
      <tbody>${rows.map(([key,val,unit,nrv], i) => `<tr class="${i===0 ? (isEnergyOk?"ok":"error") : ""}"><td>${key}</td><td>${val} ${unit}</td><td>${escapeHtml(nrv)}%</td></tr>`).join("")}</tbody></table>
    </div>`;
  }

  // ===================== 视图切换 =====================
  function switchView(viewName) {
    state.view = viewName;
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === "view-" + viewName);
    });
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
      btn.setAttribute("aria-pressed", String(btn.dataset.view === viewName));
    });
    const next = new URL(location.href);
    next.searchParams.set("view", viewName);
    next.hash = "";
    if (viewName === "consumer" && state.consumerSubTab === "self") next.searchParams.set("tab", "self");
    else next.searchParams.delete("tab");
    if (location.protocol !== "file:") history.replaceState(null, "", next);
    if (viewName === "consumer") {
      renderConsumerCardView();
    }
    window.scrollTo({ top: 0, behavior: reduceMotion.matches ? "instant" : "smooth" });
  }

  // ===================== 视图一：总览首页 =====================
  function renderAtlas() {
    const grid = $("foodGrid");
    const q = state.searchText.trim().toLowerCase();
    const region = state.regionFilter;
    const majorRegions = ["杭州市", "绍兴市", "金华市", "温州市", "宁波市", "嘉兴市"];

    const filtered = DATA.ichFoods.filter((item) => {
      const matchRegion =
        region === "ALL" ||
        (region === "OTHER" ? !majorRegions.includes(item.region) : item.region === region);
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.shortName.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.craftIntro.toLowerCase().includes(q) ||
        item.unit.toLowerCase().includes(q);
      return matchRegion && matchQuery;
    });

    if (filtered.length === 0) {
      grid.innerHTML = `<p class="empty-hint atlas-empty">未找到匹配的非遗食品，请更换关键词或清除地区筛选。</p>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (item) => `
      <article role="button" class="food-card" data-food-id="${item.id}" tabindex="0" aria-label="${escapeHtml(item.name)}，查看详情">
        <div class="food-card-top">
          <h3>${escapeHtml(item.shortName)}</h3>
          ${item.hasDemoCase ? `<span class="has-label">标签示例</span>` : ""}
        </div>
        <span class="food-region">${escapeHtml(item.region)}</span>
        <p class="food-intro">${escapeHtml(item.craftIntro)}</p>
      </article>
    `
      )
      .join("");

    grid.querySelectorAll(".food-card").forEach((card) => {
      card.addEventListener("keydown", e => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      });
      card.addEventListener("click", () => {
        const id = Number(card.dataset.foodId);
        openFoodModal(id);
      });
    });
  }

  function openFoodModal(id) {
    const item = DATA.ichFoods.find((f) => f.id === id);
    if (!item) return;
    $("modalTitle").textContent = `${item.name}`;
    $("modalBadges").innerHTML = [item.region, item.level, item.unit]
      .map((text) => `<span>${escapeHtml(text)}</span>`).join("");
    $("modalCraft").textContent = item.craftIntro;
    $("modalPackNote").textContent = item.packagingNote;

    const actions = $("modalActions");
    if (item.hasDemoCase) {
      actions.innerHTML = `
        <a class="btn btn-primary" href="?view=workshop&amp;food=${item.id}">核对模拟标签</a>
        <a class="btn" href="?view=consumer&amp;food=${item.id}">查看示例商品卡</a>`;
    } else {
      actions.innerHTML = `
        <button class="btn btn-primary" id="modalGoWsBlank">工坊手动核对</button>
        <button class="btn" id="modalGoConsumerSelf">消费者选图自查</button>
      `;
      $("modalGoWsBlank").addEventListener("click", () => {
        closeFoodModal();
        switchView("workshop");
        resetWorkshopForm();
        $("wsFoodName").value = item.shortName + "（请补充具体商品名称）";
        evaluateWorkshopRules();
      });
      $("modalGoConsumerSelf").addEventListener("click", () => {
        closeFoodModal();
        switchView("consumer");
        switchConsumerSubTab("self");
      });
    }

    $("foodModal").classList.add("open");
    $("foodModal").dataset.foodId = id;
    $("btnCloseModal").focus();
    document.querySelector("main").inert = true;
    document.querySelector(".topbar").inert = true;
  }

  function closeFoodModal() {
    $("foodModal").classList.remove("open");
    document.querySelector("main").inert = false;
    document.querySelector(".topbar").inert = false;
    $("foodGrid").querySelector(`[data-food-id="${$("foodModal").dataset.foodId}"]`)?.focus({ preventScroll: true });
  }

  // ===================== 视图二：工坊及销售者端 =====================
  function readWorkshopForm() {
    const pieceWeightState = parseSelfNumericInput($("wsPieceWeight"), {
      mustBePositive: true,
      label: "每份参考重量（g）"
    });
    return {
      isSample: state.wsSourceMode === "sample",
      sourceMode: state.wsSourceMode,
      standardVersion: $("chkPlan2025").checked ? "2025" : "2011",
      expiryDate: $("wsExpiry").value,
      layoutConfirmed: $("chkLayout").checked,
      foodName: $("wsFoodName").value.trim(),
      workshopName: $("wsWorkshopName").value.trim(),
      netWeight: $("wsNetWeight").value.trim(),
      pieceWeightState,
      pieceWeight: pieceWeightState.status === "valid" ? pieceWeightState.value : null,
      scCode: $("wsScCode").value.trim(),
      standardCode: $("wsStdCode").value.trim(),
      dateMode: $("wsDateMode").value,
      dateGuideText: $("wsDateGuide").value.trim(),
      shelfLife: $("wsShelfLife").value.trim(),
      storage: $("wsStorage").value.trim(),
      producerInfo: $("wsProducer").value.trim(),
      ingredients: $("wsIngredients").value.trim(),
      allergenExplicit: $("wsAllergenExplicit").value.trim(),
      allergenMayContain: $("wsAllergenMay").value.trim(),
      nutrition: {
        energyKj: $("nEnergy").value,
        energyNrvLabel: $("nEnergyLabel").value,
        proteinG: $("nProtein").value,
        proteinNrvLabel: $("nProteinLabel").value,
        fatG: $("nFat").value,
        fatNrvLabel: $("nFatLabel").value,
        saturatedFatG: $("nSaturated").value,
        saturatedFatNrvLabel: $("nSaturatedLabel").value,
        sugarG: $("nSugar").value,
        carbG: $("nCarb").value,
        carbNrvLabel: $("nCarbLabel").value,
        sodiumMg: $("nSodium").value,
        sodiumNrvLabel: $("nSodiumLabel").value
      },
      flags: {
        missingPage: $("chkMissingPage").checked,
        glareBlur: $("chkGlareBlur").checked,
        plan2025: $("chkPlan2025").checked
      }
    };
  }

  function clearEditionFields() {
    $("chkPlan2025").checked = false;
    $("chkLayout").checked = false;
    for (const id of ["nSaturated", "nSaturatedLabel", "nSugar", "wsExpiry"]) $(id).value = "";
  }

  function loadWorkshopSample() {
    const s = sample;
    if (!s) return;
    photoRevision++;
    ocr?.reset();
    workshopFormVersion++;
    activeSubmitId++;
    isSubmittingCard = false;
    state.wsSourceMode = "sample";
    clearEditionFields();
    state.wsUploadedImgDataUrl = null;
    state.wsUploadedFileName = "";
    $("wsFileInput").value = "";

    $("wsFoodName").value = s.foodName;
    $("wsWorkshopName").value = s.workshopName;
    $("wsNetWeight").value = s.netWeight;
    $("wsPieceWeight").value = s.pieceWeight;
    $("wsScCode").value = s.scCode;
    $("wsStdCode").value = s.standardCode;
    $("wsDateMode").value = s.dateMode;
    $("wsDateGuide").value = s.dateGuideText;
    $("wsShelfLife").value = s.shelfLife;
    $("wsStorage").value = s.storage;
    $("wsProducer").value = s.producerInfo;
    $("wsIngredients").value = s.ingredients;
    $("wsAllergenExplicit").value = s.allergenExplicit;
    $("wsAllergenMay").value = s.allergenMayContain;

    $("nEnergy").value = s.nutrition.energyKj;
    $("nEnergyLabel").value = s.nutrition.energyNrvLabel;
    $("nProtein").value = s.nutrition.proteinG;
    $("nProteinLabel").value = s.nutrition.proteinNrvLabel;
    $("nFat").value = s.nutrition.fatG;
    $("nFatLabel").value = s.nutrition.fatNrvLabel;
    $("nCarb").value = s.nutrition.carbG;
    $("nCarbLabel").value = s.nutrition.carbNrvLabel;
    $("nSodium").value = s.nutrition.sodiumMg;
    $("nSodiumLabel").value = s.nutrition.sodiumNrvLabel;

    $("chkMissingPage").checked = false;
    $("chkGlareBlur").checked = false;
    $("chkHumanConfirm").checked = false;
    $("wsGeneratedNotice").classList.add("hidden");

    $("wsSourceBanner").className = "notice-bar warn";
    $("wsSourceBanner").textContent = "教学示例中有一处错误。请对照营养复算表，核对能量占比。";
    workshopDirty = false;

    evaluateWorkshopRules();
  }

  function resetWorkshopForm() {
    photoRevision++;
    ocr?.reset();
    workshopFormVersion++;
    activeSubmitId++;
    isSubmittingCard = false;
    state.wsSourceMode = "empty";
    clearEditionFields();
    workshopDirty = false;
    $("wsPicker").querySelectorAll("[aria-current]").forEach(a => a.removeAttribute("aria-current"));
    state.wsUploadedImgDataUrl = null;
    state.wsUploadedFileName = "";
    $("wsFileInput").value = "";

    [
      "wsFoodName", "wsWorkshopName", "wsNetWeight", "wsPieceWeight", "wsScCode",
      "wsStdCode", "wsDateGuide", "wsShelfLife", "wsStorage", "wsProducer",
      "wsIngredients", "wsAllergenExplicit", "wsAllergenMay",
      "nEnergy", "nEnergyLabel", "nProtein", "nProteinLabel", "nFat", "nFatLabel",
      "nCarb", "nCarbLabel", "nSodium", "nSodiumLabel"
    ].forEach((id) => ($(id).value = ""));

    $("wsDateMode").value = "see_pack";
    $("chkMissingPage").checked = false;
    $("chkGlareBlur").checked = false;
    $("chkPlan2025").checked = false;
    $("chkHumanConfirm").checked = false;
    $("wsGeneratedNotice").classList.add("hidden");

    $("wsSourceBanner").className = "notice-bar";
    $("wsSourceBanner").textContent = "已清空。请选择上方示例或上传包装照片。";
    $("wsImageStage").innerHTML = wsEmpty;
    updateMarketLinkBanner();
    evaluateWorkshopRules();
  }

  function handleWorkshopUpload(file) {
    if (!file?.type.startsWith("image/")) return;
    // 严格防串数据：上传新照片必须先清空所有示例字段！
    const use2025 = $("chkPlan2025").checked;
    resetWorkshopForm();
    $("chkPlan2025").checked = use2025;
    state.wsSourceMode = "uploaded";
    workshopDirty = true;
    state.wsUploadedFileName = file.name;

    const revision = photoRevision;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (revision !== photoRevision) return;
      state.wsUploadedImgDataUrl = e.target.result;
      $("wsImageStage").innerHTML = `
        <div class="ocr-photo"><img id="wsPhoto" alt="工坊上传的包装照片" /><span id="ocrBox" hidden></span></div>
        <div class="stage-caption">${escapeHtml(file.name)}</div>
      `;
      $("wsPhoto").src = e.target.result;
      ocr?.attach(file);
      $("wsSourceBanner").className = "notice-bar";
      $("wsSourceBanner").textContent = "已载入照片并清空旧资料。请对照原图逐项核对，系统会实时复算。";
      evaluateWorkshopRules();
    };
    reader.readAsDataURL(file);
  }

  // 版本切换不补造新字段。日期与版式由人工转录、确认。
  function evaluateWorkshopRules() {
    const f = readWorkshopForm();
    latestReview = [];
    $("ws2025Box").classList.toggle("hidden", !f.flags.plan2025);
    const next = f.standardVersion === "2025";
    $("row-saturated").classList.toggle("hidden", !next);
    $("row-sugar").classList.toggle("hidden", !next);
    $("nutritionEdition").textContent = "营养成分表复算（GB 28050-" + f.standardVersion + "，每 100 g）";
    $("wsRulesEdition").textContent = next ? "2025 版 1+6 教学核对，饱和脂肪 NRV 为 20 g。日期与版式需人工复核。" : "按 2011 版部分教学规则复核。";

    // 营养表 5 项 NRV% 复算
    const nutriSpecs = [
      { key: "energy", label: "能量", val: f.nutrition.energyKj, labelNrv: f.nutrition.energyNrvLabel, base: DATA.nrv2011.energyKj, unit: "kJ", zeroLimit: 17, inputNrvId: "nEnergyLabel" },
      { key: "protein", label: "蛋白质", val: f.nutrition.proteinG, labelNrv: f.nutrition.proteinNrvLabel, base: DATA.nrv2011.proteinG, unit: "g", zeroLimit: 0.5, inputNrvId: "nProteinLabel" },
      { key: "fat", label: "脂肪", val: f.nutrition.fatG, labelNrv: f.nutrition.fatNrvLabel, base: DATA.nrv2011.fatG, unit: "g", zeroLimit: 0.5, inputNrvId: "nFatLabel" },
      { key: "carb", label: "碳水化合物", val: f.nutrition.carbG, labelNrv: f.nutrition.carbNrvLabel, base: DATA.nrv2011.carbG, unit: "g", zeroLimit: 0.5, inputNrvId: "nCarbLabel" },
      { key: "sodium", label: "钠", val: f.nutrition.sodiumMg, labelNrv: f.nutrition.sodiumNrvLabel, base: DATA.nrv2011.sodiumMg, unit: "mg", zeroLimit: 5, inputNrvId: "nSodiumLabel" }
    ];

    if (next) nutriSpecs.push({ key: "saturated", label: "饱和脂肪", val: f.nutrition.saturatedFatG,
      labelNrv: f.nutrition.saturatedFatNrvLabel, base: 20, inputNrvId: "nSaturatedLabel" });
    let nrvMismatchList = [];
    let nrvMissingCount = 0;
    let energyRowOk = false;

    nutriSpecs.forEach((sp) => {
      const row = $("row-" + sp.key);
      const calcCell = $("calc-" + sp.key);
      const statusCell = $("status-" + sp.key);
      row.classList.remove("row-error", "row-ok");

      const res = calcNrv(sp.val, sp.base);
      if (!res || Number(sp.val)<0 || Number(sp.labelNrv)<0 || sp.labelNrv === "") {
        nrvMissingCount++;
        calcCell.textContent = res ? `${res.raw.toFixed(2)}% → ${res.rounded}%` : "待填入";
        statusCell.innerHTML = `<span class="status-pending">待核对</span>`;
        return;
      }

      calcCell.innerHTML = `${res.raw.toFixed(2)}% → <strong>${res.rounded}%</strong>`;
      const labeledNum = Number(sp.labelNrv);
      const isMatch = labeledNum === res.rounded || (res.raw > 0 && res.raw < 1 && (labeledNum === 0 || labeledNum === 1));

      if (isMatch) {
        row.classList.add("row-ok");
        statusCell.innerHTML = `<span class="badge badge-ok">核验一致</span>`;
        if (sp.key === "energy") energyRowOk = true;
      } else {
        row.classList.add("row-error");
        nrvMismatchList.push(`${sp.label}标示 ${labeledNum}%，按 ${sp.val}÷${sp.base}×100% 复算应为 ${res.rounded}%`);
        statusCell.innerHTML = `
          <span class="badge badge-seal">不符，应为 ${res.rounded}%</span>
          <button type="button" class="btn btn-accent btn-fix" data-fix-id="${sp.inputNrvId}" data-fix-val="${res.rounded}">一键更正为 ${res.rounded}%</button>
        `;
      }
    });

    // 绑定一键更正按钮
    $("wsNutriTable").querySelectorAll("[data-fix-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = $(btn.dataset.fixId);
        if (target) {
          target.value = btn.dataset.fixVal;
          target.dispatchEvent(new Event("input", { bubbles: true }));
          target.focus({ preventScroll: true });
          if (!reduceMotion.matches) {
            target.animate([{ boxShadow: "0 0 0 5px #80b29188" }, { boxShadow: "0 0 0 0 #80b29100" }], { duration: 590 });
          }
        }
      });
    });

    // 保持预览与复算进度一致。
    if (state.wsSourceMode === "sample") {
      $("wsImageStage").innerHTML = renderSampleLabel(f.nutrition.energyNrvLabel || "?", energyRowOk);
      const banner = $("wsSourceBanner");
      banner.className = "notice-bar " + (energyRowOk ? "ok" : "warn");
      banner.textContent = energyRowOk
        ? "能量占比已核对。请检查其他字段和预审结果，再确认生成商品卡。"
        : "教学示例中有一处错误。请对照营养复算表，核对能量占比。";
    }

    // 若表单全空且未加载图片
    if (state.wsSourceMode === "empty" && !f.foodName && !f.ingredients && f.nutrition.energyKj === "") {
      $("wsRuleList").innerHTML = `<div class="empty-hint">加载示例或填写字段后，这里实时列出核对结果与对应国标条款。</div>`;
      $("wsRuleSummaryBadge").className = "badge badge-neutral";
      $("wsRuleSummaryBadge").textContent = "待核对";
      updateGenerateButtons(false);
      return;
    }

    // 组装 5 条确定性规则结果
    const rules = [];

    // 前置图片质量拦截
    if (f.flags.missingPage) {
      rules.push({
        status: "fail",
        title: "前置拦截：照片缺页，需补拍",
        detail: "您勾选了照片缺页（如缺背面营养表或 SC 编号），系统不输出“通过”结论，请补拍完整版面后再确认。",
        clause: "边界规则：缺页阻断机制"
      });
    }
    if (f.flags.glareBlur) {
      rules.push({
        status: "warn",
        title: "人工标记提醒：照片反光或模糊",
        detail: "您已人工勾选照片反光或模糊，请对照实物手动核对右侧数字、单位与致敏原，必要时重拍清晰照片后再确认。",
        clause: "照片质量需由人工核对。遇到反光或模糊请补拍。"
      });
    }

    // R1：GB 7718-2011 基础必填项
    const missingBasic = [];
    if (!f.foodName) missingBasic.push("食品名称");
    if (!f.ingredients) missingBasic.push("配料表");
    if (!f.netWeight) missingBasic.push("净含量与规格");
    if (!f.producerInfo) missingBasic.push("生产者名称地址联系方式");
    if (!f.shelfLife) missingBasic.push("保质期");
    if (!f.storage) missingBasic.push("贮存条件");
    if (!f.standardCode) missingBasic.push("产品标准代号");
    const scOk = /^SC\d{14}$/i.test(f.scCode);
    if (!f.scCode) missingBasic.push("SC生产许可证号");

    if (missingBasic.length > 0 || !scOk) {
      const scTip = f.scCode && !scOk ? `；SC 编号“${f.scCode}”不符合“SC+14位数字”格式` : "";
      rules.push({
        status: "fail",
        title: "R1 基础强制标示字段完整性",
        detail: `存在缺项或格式待修正：${missingBasic.length ? "缺少 " + missingBasic.join("、") : "必填项已填"}${scTip}。`,
        clause: "依据：GB 7718-2011 第 4.1 条预包装食品强制标示内容"
      });
    } else {
      rules.push({
        status: "pass",
        title: "R1 基础强制标示字段完整性",
        detail: "食品名称、配料表、净含量、生产者信息、保质期、贮存条件、标准代号及 14 位 SC 编号格式均已齐全。",
        clause: "依据：GB 7718-2011 第 4.1 条"
      });
    }

    // R2：日期另处标示指引
    if (f.dateMode === "missing" || (f.dateMode === "see_pack" && !f.dateGuideText)) {
      rules.push({
        status: "fail",
        title: "R2 日期标示与另处指引核查",
        detail: "未标示生产日期且缺少“见包装物某部位”具体指向，请在包装稿补充日期或明确喷码部位指引。",
        clause: "依据：GB 7718-2011 第 4.1.7 条日期标示"
      });
    } else if (f.dateMode === "see_pack") {
      rules.push({
        status: "warn",
        title: "R2 日期另处标示指引（喷码待出厂目检）",
        detail: `版面已写明指引（${f.dateGuideText}）。请于印刷/生产喷码环节由人工目检实际喷码清晰度与日期准确性。`,
        clause: "依据：GB 7718-2011 第 4.1.7.1 条“见包装物某部位”"
      });
    } else {
      rules.push({
        status: "pass",
        title: "R2 日期标示与另处指引核查",
        detail: `当前版面已直接印制日期信息（${f.dateGuideText || "已填写"}）。`,
        clause: "依据：GB 7718-2011 第 4.1.7 条"
      });
    }

    if (next) {
      const sugar = parseSelfNumericInput($("nSugar"));
      const pending = [];
      if (!["valid", "zero"].includes(sugar.status)) pending.push("糖含量");
      if (!f.expiryDate || !$("wsExpiry").validity.valid) pending.push("保质期到期日");
      if (!f.layoutConfirmed) pending.push("日期、致敏物质和提示语的人工复核");
      rules.push({ status: pending.length ? "fail" : "pass", title: "2025 版补充核对",
        detail: pending.length ? "请补充" + pending.join("、") + "。" : "已填写糖含量、到期日并勾选版面复核。",
        clause: "仅作教学预审，版式和豁免需人工核实。" });
      if (Number(f.nutrition.saturatedFatG) > Number(f.nutrition.fatG) || Number(f.nutrition.sugarG) > Number(f.nutrition.carbG))
        rules.push({status:"warn", title:"分项与总量需核对", detail:"饱和脂肪或糖高于所列总量，请核实原图。", clause:"人工核查提示"});
    }
    const spec = next ? "1+6" : "1+4";
    const nrvClause = "依据 GB 28050-" + f.standardVersion + " 第 4.1 条与附录 A";
    if (nrvMissingCount > 0) {
      rules.push({
        status: "fail",
        title: "R3/R4 营养成分表“" + spec + "”完整性与 NRV% 复算",
        detail: `尚有 ${nrvMissingCount} 项含量或标示 NRV% 待核对。`,
        clause: nrvClause
      });
    } else if (nrvMismatchList.length > 0) {
      rules.push({
        status: "fail",
        title: "R4 NRV% 复算校核异常",
        detail: `检出计算不符：${nrvMismatchList.join("；")}。请在上方表格点击「一键更正」或核对原包装数值。`,
        clause: nrvClause
      });
    } else {
      rules.push({
        status: "pass",
        title: "R3/R4 营养成分表“" + spec + "”及 NRV% 复算通过",
        detail: "已复算 " + nutriSpecs.length + " 项带 NRV% 的营养数据。",
        clause: nrvClause
      });
    }

    // R5：能量交叉估算核查
    const eVal = Number(f.nutrition.energyKj);
    const pVal = Number(f.nutrition.proteinG);
    const fatVal = Number(f.nutrition.fatG);
    const cVal = Number(f.nutrition.carbG);
    if (f.nutrition.energyKj !== "" && f.nutrition.proteinG !== "" && f.nutrition.fatG !== "" && f.nutrition.carbG !== "") {
      const est = 17 * pVal + 37 * fatVal + 17 * cVal;
      const diffPct = eVal > 0 ? Math.abs(est - eVal) / eVal * 100 : 0;
      if (eVal === 0 && est > 0) {
        rules.push({
          status: "warn",
          title: "R5 能量估算偏差提示（待核检测报告）",
          detail: `宏量营养素估算能量为 ${formatScaledNumber(est).display} kJ，标示能量为 0 kJ，无法计算相对偏差。请核对原标签。`,
          clause: "人工核查提示"
        });
      } else if (diffPct <= 15) {
        rules.push({
          status: "pass",
          title: "R5 能量估算交叉核查",
          detail: `按 17×蛋白 + 37×脂肪 + 17×碳水估算为 ${est.toFixed(1)} kJ，与标示 ${eVal} kJ 偏差 ${diffPct.toFixed(2)}%，数值自洽。`,
          clause: "依据：GB 28050-2011 能量折算系数交叉验算"
        });
      } else {
        rules.push({
          status: "warn",
          title: "R5 能量估算偏差提示（待核检测报告）",
          detail: `宏量营养素估算能量为 ${est.toFixed(1)} kJ，与标示 ${eVal} kJ 偏差 ${diffPct.toFixed(1)}%（较大），请核对送检检测报告或确认是否含膳食纤维/有机酸。`,
          clause: "依据：GB 28050-2011 能量折算交叉提示（不直接判错）"
        });
      }
    }

    // 平台份量换算所需字段：每份参考重量（g）校验（明确非 GB 7718 法定必填项，但缺/0/负数/非数时禁止静默回填 50g）
    if (f.pieceWeightState.status !== "valid") {
      const pwMsg =
        f.pieceWeightState.status === "empty"
          ? "每份参考重量（g）未填写，系统不会静默回填 50 g。"
          : `${f.pieceWeightState.message}，系统不会静默回填 50 g。`;
      rules.push({
        status: "fail",
        title: "平台换算字段：每份参考重量（g）待修正",
        detail: `${pwMsg}请填写大于 0 的每份参考重量（g），恢复合法值后方可人工确认生成商品卡。`,
        clause: "说明：此项为平台消费者端份量换算所需，并非 GB 7718 法定强制标示必填项"
      });
    }

    if (next) for (const rule of rules) {
      if (rule.clause.includes("2011")) rule.clause = "通用教学检查。2025 版适用范围和原包装需另行人工复核。";
    }
    latestReview = rules;
    // 渲染规则列表
    $("wsRuleList").innerHTML = rules
      .map(
        (r) => `
      <div class="rule-item ${r.status}">
        <div class="rule-item-head">
          <strong>${escapeHtml(r.title)}</strong>
          <span class="badge ${r.status === "pass" ? "badge-ok" : r.status === "fail" ? "badge-seal" : "badge-amber"}">
            ${r.status === "pass" ? "通过" : r.status === "fail" ? "需修正" : "人工提示"}
          </span>
        </div>
        <div>${escapeHtml(r.detail)}</div>
        <div class="rule-clause">${escapeHtml(r.clause)}</div>
      </div>
    `
      )
      .join("");

    const failCount = rules.filter((r) => r.status === "fail").length;
    const badge = $("wsRuleSummaryBadge");
    if (failCount > 0) {
      badge.className = "badge badge-seal";
      badge.textContent = `${failCount} 项待修正`;
    } else {
      badge.className = "badge badge-ok";
      badge.textContent = "确定性规则已通过";
    }

    // 只要未触发缺页拦截且没有硬性 fail（含平台参考份重校验），且勾选人工确认，才允许生成商品卡
    const canGenerate = failCount === 0 && f.pieceWeightState.status === "valid" && $("chkHumanConfirm").checked;
    updateGenerateButtons(canGenerate);
  }

  function updateGenerateButtons(canGenerate) {
    const btn = $("btnGenerateCard");
    btn.disabled = isSubmittingCard || !canGenerate;
    btn.textContent = isSubmittingCard ? "提交核验中…" : "人工确认并生成商品卡";
    const f = readWorkshopForm();
    $("btnDownloadReport").disabled = !(f.foodName || f.ingredients);
  }

  async function generateWorkshopCard() {
    if ($("btnGenerateCard").disabled || isSubmittingCard) return;
    const f = readWorkshopForm();
    if (f.pieceWeightState.status !== "valid" || !f.pieceWeight) {
      evaluateWorkshopRules();
      return;
    }
    const card = {
      id: "card-" + Date.now(),
      humanConfirmed: $("chkHumanConfirm").checked,
      missingPage: f.flags.missingPage,
      confirmedAt: nowTimeText(),
      isSample: f.isSample,
      sourceLabel: f.isSample
        ? "教学与演示示例（模拟包装数据，已由工坊端人工复核）"
        : (ocr?.used() ? "本机 OCR 辅助预填，工坊人工复核" : "工坊人工录入与复核"),
      foodName: f.foodName,
      workshopName: f.workshopName || "未填写工坊名称",
      netWeight: f.netWeight,
      pieceWeight: f.pieceWeight,
      scCode: f.scCode,
      standardCode: f.standardCode,
      dateMode: f.dateMode,
      dateGuideText: f.dateGuideText,
      shelfLife: f.shelfLife,
      storage: f.storage,
      producerInfo: f.producerInfo,
      ingredients: f.ingredients,
      allergenExplicit: f.allergenExplicit,
      allergenMayContain: f.allergenMayContain,
      plan2025Note: f.flags.plan2025,
      standardVersion: f.standardVersion,
      ...(f.flags.plan2025 ? {expiryDate:f.expiryDate, layoutConfirmed:f.layoutConfirmed} : {}),
      nutrition: {
        ...(f.flags.plan2025 ? {saturatedFatG:Number(f.nutrition.saturatedFatG),
          saturatedFatNrv:Number(f.nutrition.saturatedFatNrvLabel), sugarG:Number(f.nutrition.sugarG)} : {}),
        energyKj: Number(f.nutrition.energyKj),
        energyNrv: Number(f.nutrition.energyNrvLabel),
        proteinG: Number(f.nutrition.proteinG),
        proteinNrv: Number(f.nutrition.proteinNrvLabel),
        fatG: Number(f.nutrition.fatG),
        fatNrv: Number(f.nutrition.fatNrvLabel),
        carbG: Number(f.nutrition.carbG),
        carbNrv: Number(f.nutrition.carbNrvLabel),
        sodiumMg: Number(f.nutrition.sodiumMg),
        sodiumNrv: Number(f.nutrition.sodiumNrvLabel)
      },
      craftIntro: intro(f.foodName)
    };

    const submitVersion = workshopFormVersion;
    const submitId = ++activeSubmitId;
    isSubmittingCard = true;
    updateGenerateButtons(false);

    let syncRes = null;
    let syncErr = null;
    try {
      syncRes = await syncCard(card);
    } catch (e) {
      syncErr = e;
    } finally {
      if (submitId === activeSubmitId) {
        isSubmittingCard = false;
      }
    }

    // 慢回包防护：若提交期间表单已被修改、重置或已有新提交，彻底丢弃旧结果，不覆盖新编辑、不清除未保存状态
    if (submitVersion !== workshopFormVersion || submitId !== activeSubmitId) {
      evaluateWorkshopRules();
      return;
    }

    // 网络失败或后端拒绝：不覆盖已确认商品卡，不清除未保存状态 workshopDirty，明确提示失败
    if (syncErr) {
      $("btnSwitchToConsumerCard").classList.add("hidden");
      $("wsGeneratedNotice").className = "notice-bar danger";
      $("wsGeneratedNotice").classList.remove("hidden");
      $("publishResult").textContent = "同步失败（当前修改仍未保存至商城）：" + (syncErr.message || "网络或服务异常");
      $("wsGeneratedMeta").textContent = "未覆盖原商品卡，请检查网络或所属农户登录状态后重试。";
      evaluateWorkshopRules();
      return;
    }

    card.localOnly = !syncRes.synced;
    $("btnSwitchToConsumerCard").classList.remove("hidden");
    $("wsGeneratedNotice").className = card.localOnly ? "notice-bar warn" : "notice-bar ok";
    $("publishResult").textContent = syncRes.message;
    state.confirmedCard = card;
    workshopDirty = false;
    if (!card.localOnly) showPublishedCards();
    state.consumerPieceWeight = card.pieceWeight;
    state.consumerWeightInput = String(card.pieceWeight);
    state.consumerWeightBadInput = false;

    $("wsGeneratedNotice").classList.remove("hidden");
    requestAnimationFrame(() => $("wsGeneratedNotice").scrollIntoView({
      block: "nearest", behavior: reduceMotion.matches ? "instant" : "smooth"
    }));
    $("wsGeneratedMeta").textContent = `商品「${card.foodName}」，能量 ${card.nutrition.energyKj} kJ（NRV ${card.nutrition.energyNrv}%），确认于 ${card.confirmedAt}`;
    // 严格按当前表单状态重算按钮可用性（绝不盲目解除缺页禁发）
    evaluateWorkshopRules();
  }

  function downloadWorkshopReport() {
    const f = readWorkshopForm();
    const eRes = calcNrv(f.nutrition.energyKj, DATA.nrv2011.energyKj);
    const dataOrigin = f.isSample ? "教学模拟示例（非真实在售商品）"
      : state.wsSourceMode === "uploaded" ? "本地照片对照" : "人工手动录入";
    const execPath = (ocr?.used() ? "本机 OCR 辅助预填" : f.isSample ? "载入模拟标签" : "人工录入")
      + " → 本地规则复算 → " + (!$("chkHumanConfirm").checked ? "尚未确认，草稿"
        : latestReview.some(rule => rule.status === "fail") ? "已勾选人工复核，仍有待修正项，草稿" : "已勾选人工复核");
    const photo = ocr?.thumbnail();
    const ruleRows = latestReview.map(r => `<tr><td>${escapeHtml(r.title)}</td>
      <td>${r.status === "fail" ? "需修正" : r.status === "warn" ? "人工复核" : "通过"}</td>
      <td>${escapeHtml(r.detail)}</td></tr>`).join("");
    const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>食安护航 上架前标签预审参考记录</title>
<style>
  body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:780px;margin:24px auto;padding:0 18px;color:#1e2a25;line-height:1.6;}
  h1{font-size:20px;border-bottom:2px solid #1f4b3e;padding-bottom:8px;}
  .warn{background:#fdf4e4;border-left:4px solid #a86416;padding:10px 12px;font-size:13px;margin:12px 0;}
  table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13.5px;}
  th,td{border:1px solid #d7cfc2;padding:7px 9px;text-align:left;}
  th{background:#f6f3ec;}
  tr,figure{break-inside:avoid}td{overflow-wrap:anywhere}img{max-width:100%;max-height:390px}
</style></head><body>
<h1>食安护航 上架前标签预审参考记录</h1>
<div class="warn"><strong>声明：</strong>本记录使用 ${f.standardVersion} 版部分教学规则复算，须人工核对原包装，仅供上架前自查参考，不构成法定检验结论或监管认定。</div>
<p><strong>记录时间：</strong>${nowTimeText()} ｜ <strong>数据来源：</strong>${dataOrigin}</p>
<p><strong>实际执行路径：</strong>${execPath}</p>
${photo ? `<figure><img alt="包装缩略图" src="${photo}"><figcaption>原包装照片缩略图，仅供复核</figcaption></figure>` : ""}
<table>
  <tr><th>食品名称</th><td>${escapeHtml(f.foodName)}</td><th>工坊/主体</th><td>${escapeHtml(f.workshopName)}</td></tr>
  <tr><th>净含量与规格</th><td>${escapeHtml(f.netWeight)}</td><th>生产许可证号</th><td>${escapeHtml(f.scCode)}</td></tr>
  <tr><th>每份参考重量</th><td>${f.pieceWeight == null ? "待核对" : escapeHtml(f.pieceWeightState.raw) + " g"}</td><th>贮存条件</th><td>${escapeHtml(f.storage)}</td></tr>
  <tr><th>生产者或经销者</th><td colspan="3">${escapeHtml(f.producerInfo)}</td></tr>
  <tr><th>产品标准代号</th><td>${escapeHtml(f.standardCode)}</td><th>保质期</th><td>${escapeHtml(f.shelfLife)}</td></tr>
  <tr><th>日期标示/指引</th><td colspan="3">${escapeHtml(f.dateGuideText)}</td></tr>
  ${f.flags.plan2025 ? `<tr><th>到期日</th><td>${escapeHtml(f.expiryDate || "待填")}</td><th>版面复核</th><td>${f.layoutConfirmed ? "已勾选" : "待核对"}</td></tr>` : ""}
  <tr><th>配料表</th><td colspan="3">${escapeHtml(f.ingredients)}</td></tr>
  <tr><th>致敏提示</th><td colspan="3">明确标示：${escapeHtml(f.allergenExplicit || "未填")} ｜ 可能含有：${escapeHtml(f.allergenMayContain || "未填")}</td></tr>
</table>
<h3>营养成分表复算核对（每 100 g，GB 28050-${f.standardVersion}）</h3>
<table>
  <tr><th>项目</th><th>标示含量</th><th>标示 NRV%</th><th>复算参考</th></tr>
  <tr><td>能量</td><td>${escapeHtml(f.nutrition.energyKj)} kJ</td><td>${escapeHtml(f.nutrition.energyNrvLabel)}%</td><td>${eRes ? eRes.rounded + "%" : "—"}</td></tr>
  <tr><td>蛋白质</td><td>${escapeHtml(f.nutrition.proteinG)} g</td><td>${escapeHtml(f.nutrition.proteinNrvLabel)}%</td><td>${calcNrv(f.nutrition.proteinG, 60)?.rounded ?? "—"}%</td></tr>
  <tr><td>脂肪</td><td>${escapeHtml(f.nutrition.fatG)} g</td><td>${escapeHtml(f.nutrition.fatNrvLabel)}%</td><td>${calcNrv(f.nutrition.fatG, 60)?.rounded ?? "—"}%</td></tr>
  ${f.flags.plan2025 ? `<tr><td>饱和脂肪</td><td>${escapeHtml(f.nutrition.saturatedFatG)} g</td><td>${escapeHtml(f.nutrition.saturatedFatNrvLabel)}%</td><td>${calcNrv(f.nutrition.saturatedFatG,20)?.rounded ?? "—"}%（基准 20 g）</td></tr>` : ""}
  <tr><td>碳水化合物</td><td>${escapeHtml(f.nutrition.carbG)} g</td><td>${escapeHtml(f.nutrition.carbNrvLabel)}%</td><td>${calcNrv(f.nutrition.carbG, 300)?.rounded ?? "—"}%</td></tr>
  ${f.flags.plan2025 ? `<tr><td>糖</td><td>${escapeHtml(f.nutrition.sugarG)} g</td><td colspan="2">不计算 NRV%</td></tr>` : ""}
  <tr><td>钠</td><td>${escapeHtml(f.nutrition.sodiumMg)} mg</td><td>${escapeHtml(f.nutrition.sodiumNrvLabel)}%</td><td>${calcNrv(f.nutrition.sodiumMg, 2000)?.rounded ?? "—"}%</td></tr>
</table>
<p>NRV% 按标示含量 ÷ 参考值 × 100% 复算。能量、蛋白质、脂肪、碳水化合物和钠分别采用 8400 kJ、60 g、60 g、300 g 和 2000 mg。</p>
<h3>逐项预审记录</h3>
<table><tr><th>检查项</th><th>状态</th><th>说明</th></tr>${ruleRows}</table>
<p>初核签字 ______________　复核签字 ______________　日期 ______________</p>
</body></html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `食安护航-预审参考记录-${(f.foodName || "样本").replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, "")}.html`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // ===================== 视图三：消费者端 =====================
  function switchConsumerSubTab(tab) {
    if (state.view === "consumer") {
      const next = new URL(location.href);
      if (tab === "self") next.searchParams.set("tab","self");
      else next.searchParams.delete("tab");
      if (location.protocol !== "file:") history.replaceState(null, "", next);
    }
    state.consumerSubTab = tab;
    $("csub-card").setAttribute("aria-pressed", String(tab === "card"));
    $("csub-self").setAttribute("aria-pressed", String(tab === "self"));
    $("csub-card").classList.toggle("active", tab === "card");
    $("csub-self").classList.toggle("active", tab === "self");
    $("consumer-panel-card").classList.toggle("hidden", tab !== "card");
    $("consumer-panel-self").classList.toggle("hidden", tab !== "self");
    if (tab === "card") {
      renderConsumerCardView();
    }
  }

  function getActiveConsumerCard() {
    if (state.confirmedCard) return state.confirmedCard;
    if (!sample) return null;
    const n = sample.nutrition;
    return {
      ...sample, isSample: true, isDefaultFallback: true,
      nutrition: {
        ...n, energyNrv: calcNrv(n.energyKj, DATA.nrv2011.energyKj).rounded,
        proteinNrv: n.proteinNrvLabel, fatNrv: n.fatNrvLabel,
        carbNrv: n.carbNrvLabel, sodiumNrv: n.sodiumNrvLabel
      },
      craftIntro: intro(sample.foodName)
    };
  }

  // 保留输入框与快捷键本身，输入时实时更新结果，不让失焦重绘吞掉紧接着的点击。
  function refreshPortion(box, grams, html, heading) {
    if (heading) box.querySelector(".portion-head strong").textContent = heading;
    box.querySelectorAll(".seg").forEach(btn => btn.setAttribute("aria-pressed", String(Number(btn.dataset.w) === grams)));
    box.querySelector(".portion-result").innerHTML = html;
  }

  function renderPortionBlock(nutri, weightInputStr, containerPrefix, portion, badInput = false, target = null) {
    const serving = Number(portion) > 0 ? Number(portion) : null;
    const weightState = parseSelfNumericInput(
      { value: weightInputStr, validity: { badInput: Boolean(badInput) } },
      { mustBePositive: true, label: "自定义食用重量（g）" }
    );
    const isValidWeight = weightState.status === "valid";
    const w = isValidWeight ? weightState.value : null;

    const presetButtons = serving
      ? [
          [Number((serving / 2).toPrecision(12)), "半份"],
          [serving, "一份"],
          [Number((serving * 2).toPrecision(12)), "两份"]
        ]
          .map(
            ([grams, label]) =>
              `<button type="button" class="seg" aria-pressed="${w === grams}" data-preset="${containerPrefix}" data-w="${grams}">${label}（${formatScaledNumber(grams).text} g）</button>`
          )
          .join("")
      : "";

    let bodyHtml = "";
    if (!isValidWeight) {
      const errText =
        weightState.status === "empty"
          ? "自定义食用重量不能为空，请输入大于 0 的克数"
          : weightState.message;
      const restoreBtn = serving
        ? `<button type="button" class="btn btn-sm" data-preset="${containerPrefix}" data-w="${serving}">恢复本卡参考份重（${formatScaledNumber(serving).text} g）</button>`
        : "";
      bodyHtml = `
        <div class="notice-bar danger notice-stack" role="alert">
          <div><strong>食用重量待修正（已隐藏旧换算结果）：</strong>${escapeHtml(errText)}。</div>
          ${restoreBtn}
        </div>
      `;
    } else {
      const e = computeScaledNutrient(nutri.energyKj, w, DATA.nrv2011.energyKj);
      const p = computeScaledNutrient(nutri.proteinG, w, DATA.nrv2011.proteinG);
      const f = computeScaledNutrient(nutri.fatG, w, DATA.nrv2011.fatG);
      const c = computeScaledNutrient(nutri.carbG, w, DATA.nrv2011.carbG);
      const s = computeScaledNutrient(nutri.sodiumMg, w, DATA.nrv2011.sodiumMg);
      const saturated = nutri.saturatedFatG != null ? computeScaledNutrient(nutri.saturatedFatG, w, 20) : null;
      const sugar = nutri.sugarG != null ? formatScaledNumber(Number(nutri.sugarG) * w / 100).display : null;
      const wText = formatScaledNumber(w).display;
      const kcalText = formatKcalApprox(e.raw);
      bodyHtml = `
        <div class="macro-grid">
          <div class="macro-card">
            <div class="m-label">能量（按 ${wText} g）</div>
            <div class="m-val">${e.display} kJ</div>
            <div class="m-sub">${kcalText} kcal，占全天 ${e.nrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, e.nrv)}%;"></span></div>
          </div>
          <div class="macro-card">
            <div class="m-label">蛋白质</div>
            <div class="m-val">${p.display} g</div>
            <div class="m-sub">占全天 ${p.nrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, p.nrv)}%;"></span></div>
          </div>
          <div class="macro-card">
            <div class="m-label">脂肪</div>
            <div class="m-val">${f.display} g</div>
            <div class="m-sub">占全天 ${f.nrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, f.nrv)}%;"></span></div>
            ${saturated ? `<div class="m-sub m-extra">其中饱和脂肪 ${saturated.display} g（${saturated.nrv}%）</div>` : ""}
          </div>
          <div class="macro-card">
            <div class="m-label">碳水化合物</div>
            <div class="m-val">${c.display} g</div>
            <div class="m-sub">占全天 ${c.nrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, c.nrv)}%;"></span></div>
            ${sugar !== null ? `<div class="m-sub m-extra">其中糖 ${sugar} g</div>` : ""}
          </div>
          <div class="macro-card">
            <div class="m-label">钠</div>
            <div class="m-val">${s.display} mg</div>
            <div class="m-sub">占全天 ${s.nrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, s.nrv)}%;"></span></div>
          </div>
        </div>
      `;
    }

    if (target) return refreshPortion(target, w, bodyHtml);
    return `
      <div class="portion-box">
        <div class="portion-head">
          <strong>按食用重量换算</strong>
          <span>原表基准：每 100 g 含能量 ${escapeHtml(nutri.energyKj)} kJ</span>
        </div>
        <div class="portion-controls">
          ${presetButtons ? `<div class="segmented">${presetButtons}</div>` : ""}
          <label class="portion-input-wrap">
            <span>自定义</span>
            <input aria-label="自定义食用重量，单位克" type="text" inputmode="decimal" id="${containerPrefix}-weight-input" value="${escapeHtml(String(weightInputStr ?? ""))}" placeholder="克数" />
            <span>g</span>
          </label>
        </div>
        <div class="portion-result">${bodyHtml}</div>
      </div>
    `;
  }

  function renderConsumerCardView() {
    const card = getActiveConsumerCard();
    const topNotice = $("consumerCardTopNotice");
    $("marketDetail").classList.toggle("hidden", !linked || !!card?.localOnly);
    $("cardWelcome").classList.toggle("hidden", !!card || !!productId);
    $("consumerProductCard").classList.toggle("hidden", !card);
    topNotice.classList.toggle("hidden", !card && !productId);
    if (!card) {
      topNotice.textContent = linked ? "该商品尚无确认卡，可选择上方教学示例或选图自查。" : "未找到该商品的确认卡。";
      $("consumerProductCard").replaceChildren();
      return;
    }
    if(card.localOnly) {
      topNotice.className="notice-bar warn";
      topNotice.textContent="本页临时商品卡，未同步至商城。";
    } else if (card.isDefaultFallback) {
      topNotice.className = "notice-bar warn";
      topNotice.textContent = "教学示例，数据来自模拟标签，实际选购请核对商品包装。";
    } else {
      topNotice.className = "notice-bar ok";
      topNotice.innerHTML = `<strong>已同步工坊最新确认的商品卡：</strong>确认于 ${escapeHtml(card.confirmedAt)}，${escapeHtml(card.sourceLabel)}。选图自查中的任何操作都不会改动本卡。`;
    }

    const ingList = splitIngredients(card.ingredients);
    const top3 = ingList.slice(0, 3).join("、") || "未提供";

    const cardBox = $("consumerProductCard");
    cardBox.innerHTML = `
      <div class="card-head">
        <div>
          <p class="card-kicker"><span class="${card.isDefaultFallback ? "is-sample" : "is-confirmed"}">${card.isDefaultFallback ? "模拟商品卡" : "工坊已人工确认"}</span><span>${escapeHtml(card.workshopName)}</span></p>
          <h3 class="card-title">${escapeHtml(card.foodName)}</h3>
        </div>
        <dl class="card-facts">
          <div><dt>净含量</dt><dd>${escapeHtml(card.netWeight || "—")}</dd></div>
          <div><dt>保质期</dt><dd>${escapeHtml(card.shelfLife || "—")}</dd></div>
          ${card.standardVersion === "2025" ? `<div><dt>到期日</dt><dd>${escapeHtml(card.expiryDate || "待核对")}（2025 版教学核对）</dd></div>` : ""}
          <div><dt>生产日期</dt><dd>${escapeHtml(card.dateGuideText || "—")}</dd></div>
        </dl>
      </div>

      <p class="card-craft"><b>传统技艺</b>${escapeHtml(card.craftIntro)}</p>

      <section class="card-section">
        <h4>配料表</h4>
        <p class="card-top3">前三位：<strong>${escapeHtml(top3)}</strong></p>
        <p class="card-ingredients">${escapeHtml(card.ingredients || "未填写")}</p>
      </section>

      <section class="card-section">
        <h4>致敏提示</h4>
        <div class="allergen-strip">
          <div class="allergen-box explicit">
            <strong>明确标示含有</strong>
            ${escapeHtml(card.allergenExplicit || "当前卡片未列出明确致敏项")}
          </div>
          <div class="allergen-box may">
            <strong>标签提示可能含有</strong>
            ${escapeHtml(card.allergenMayContain || "当前卡片未标注预防性提示")}
          </div>
          <div class="allergen-box unknown">
            <strong>其他未列出致敏原</strong>
            当前资料未识别到，<b>不能据此判断绝对不含</b>，严重过敏人群请以实物包装及工坊说明为准。
          </div>
        </div>
      </section>

      ${renderPortionBlock(card.nutrition, state.consumerWeightInput, "card", card.pieceWeight, state.consumerWeightBadInput)}

      <div class="card-foot">
        <span>标准代号　${escapeHtml(card.standardCode || "—")}</span>
        <span>许可证　${escapeHtml(card.scCode || "—")}</span>
        <span>贮存条件　${escapeHtml(card.storage || "—")}</span>
      </div>
    `;

    // 绑定份量换算事件（绝不静默改写为 50g 或 1g）
    const wInput = $("card-weight-input");
    if (wInput) {
      wInput.addEventListener("input", () => {
        state.consumerWeightInput = wInput.value;
        state.consumerWeightBadInput = Boolean(wInput.validity && wInput.validity.badInput);
        const parsedW = parseSelfNumericInput(wInput, { mustBePositive: true, label: "自定义食用重量（g）" });
        state.consumerPieceWeight = parsedW.status === "valid" ? parsedW.value : null;
        renderPortionBlock(card.nutrition, wInput.value, "card", card.pieceWeight,
          state.consumerWeightBadInput, wInput.closest(".portion-box"));
      });
      cardBox.onclick = e => {
        const btn = e.target.closest('[data-preset="card"]');
        if (!btn) return;
        wInput.value = btn.dataset.w;
        wInput.dispatchEvent(new Event("input", {bubbles:true}));
        cardBox.querySelector('.seg[aria-pressed="true"]')?.focus({preventScroll:true});
      };
    }
  }

  // ===================== 消费者独立自查逻辑 =====================
  function loadConsumerSelfSample() {
    selfPhotoRevision++;
    const s = DATA.consumerSample;
    state.cSelfMode = "sample";
    state.cSelfImgDataUrl = null;
    state.cSelfFileName = "";
    $("cSelfFileInput").value = "";

    $("cTitle").value = s.productTitle;
    $("cIngredients").value = s.ingredients;
    $("cAllergenExp").value = s.allergenExplicit;
    $("cAllergenMay").value = s.allergenMayContain;
    $("cEnergy").value = s.energyKj;
    $("cPieceWeight").value = s.pieceWeight;
    $("cProtein").value = s.proteinG;
    $("cFat").value = s.fatG;
    $("cCarb").value = s.carbG;
    $("cSodium").value = s.sodiumMg;

    $("cChkNoBack").checked = false;
    $("cChkBlur").checked = false;
    $("cChkDateOther").checked = false;

    $("cSelfImageStage").innerHTML = `
      <div class="stage-note">
        <strong>${escapeHtml(s.sampleBadge)}</strong>
        <span>已填入桂花米饼的模拟数据：每份 45 g，每 100 g 含能量 1420 kJ。可在结果区调整食用重量。</span>
      </div>
    `;
    renderConsumerSelfResult();
  }

  function clearConsumerSelf() {
    selfPhotoRevision++;
    state.cSelfMode = "empty";
    state.cSelfImgDataUrl = null;
    state.cSelfFileName = "";
    $("cSelfFileInput").value = "";

    [
      "cTitle", "cIngredients", "cAllergenExp", "cAllergenMay",
      "cEnergy", "cPieceWeight", "cProtein", "cFat", "cCarb", "cSodium"
    ].forEach((id) => ($(id).value = ""));

    $("cChkNoBack").checked = false;
    $("cChkBlur").checked = false;
    $("cChkDateOther").checked = false;
    $("cSelfImageStage").innerHTML = selfEmpty;
    renderConsumerSelfResult();
  }

  function handleConsumerSelfUpload(file) {
    if (!file?.type.startsWith("image/")) return;
    // 严格防串数据：消费者上传新照片时清空示例字段！
    clearConsumerSelf();
    state.cSelfMode = "uploaded";
    state.cSelfFileName = file.name;

    const revision = selfPhotoRevision;
    const reader = new FileReader();
    reader.onload = (e) => {
      if (revision !== selfPhotoRevision) return;
      state.cSelfImgDataUrl = e.target.result;
      $("cSelfImageStage").innerHTML = `
        <img alt="消费者自行上传的包装图" class="self-photo" />
        <div class="stage-caption">${escapeHtml(file.name)}，请对照照片在下方手动填写</div>
      `;
      $("cSelfImageStage").querySelector("img").src = e.target.result;
      renderConsumerSelfResult();
    };
    reader.readAsDataURL(file);
  }

  // 消费者选图自查专用换算区：严格区分未录入（无伪0与进度条）、有效0/正数，且绝不虚构默认 50g 份重
  function renderSelfPortionBlock(parsed, sampleServing = null, target = null) {
    const hasWeight = parsed.pieceWeight.status === "valid";
    const badWeight = ["invalid", "negative"].includes(parsed.pieceWeight.status);
    const w = hasWeight ? parsed.pieceWeight.value : null;
    const calcGrams = hasWeight ? w : 100;
    const wText = hasWeight ? formatScaledNumber(w).display : "";

    function buildMacroCard(item, opts) {
      const { title, unit, base, isEnergy } = opts;
      if (item.status === "empty") {
        return `
          <div class="macro-card macro-card--empty">
            <div class="m-label">${title}</div>
            <div class="m-val is-empty">未录入</div>
            <div class="m-sub">未填写，不计算</div>
          </div>
        `;
      }
      const res = computeScaledNutrient(item.value, calcGrams, base);
      const zeroTag = item.status === "zero" ? "标示 0，" : "";
      const subText = isEnergy
        ? `${zeroTag}${formatKcalApprox(res.raw)} kcal，占全天 ${res.nrv}%`
        : `${zeroTag}占全天 ${res.nrv}%`;
      return `
        <div class="macro-card">
          <div class="m-label">${title}</div>
          <div class="m-val">${res.display} ${unit}</div>
          <div class="m-sub">${subText}</div>
          <div class="nrv-bar"><span style="width:${Math.min(100, res.nrv)}%;"></span></div>
        </div>
      `;
    }

    const baseEnergyText =
      parsed.energy.status === "empty"
        ? "每 100g（能量未录入）"
        : `每 100g（能量 ${parsed.energy.value} kJ）`;

    // 仅当载入已知份重的自查示例时展示半份/一份/两份；手录模式无份重，只提供明确克数快捷键，禁止虚构“一份 50g”
    const presetHtml = sampleServing
      ? [
          [Number((sampleServing / 2).toPrecision(12)), "半份"],
          [sampleServing, "一份"],
          [Number((sampleServing * 2).toPrecision(12)), "两份"]
        ]
          .map(
            ([grams, label]) =>
              `<button type="button" class="seg" aria-pressed="${w === grams}" data-preset="self" data-w="${grams}">${label}（${formatScaledNumber(grams).text} g）</button>`
          )
          .join("")
      : [30, 50, 100]
          .map(
            (grams) =>
              `<button type="button" class="seg" aria-pressed="${w === grams}" data-preset="self" data-w="${grams}">${grams} g</button>`
          )
          .join("");

    const modeTipHtml = hasWeight
      ? ""
      : `<div class="notice-bar">尚未填写食用重量，当前仅展示<strong>每 100 g 基准</strong>；补填食用克数后即可换算这一次实际摄入量。</div>`;

    const headingTitle = badWeight ? "食用重量待修正" : hasWeight
      ? `按本次食用重量（${wText} g）换算能量与营养`
      : "每 100 g 基准营养（补填食用重量后换算本次）";
    const energyLabel = hasWeight ? `能量（本次 ${wText} g）` : "能量（每 100 g 基准）";
    const resultHtml = badWeight
      ? `<div class="notice-bar danger" role="alert">已停止营养换算。${escapeHtml(parsed.pieceWeight.message)}</div>`
      : `${modeTipHtml}
        <div class="macro-grid">
          ${buildMacroCard(parsed.energy, { title: energyLabel, unit: "kJ", base: DATA.nrv2011.energyKj, isEnergy: true })}
          ${buildMacroCard(parsed.protein, { title: "蛋白质", unit: "g", base: DATA.nrv2011.proteinG })}
          ${buildMacroCard(parsed.fat, { title: "脂肪", unit: "g", base: DATA.nrv2011.fatG })}
          ${buildMacroCard(parsed.carb, { title: "碳水化合物", unit: "g", base: DATA.nrv2011.carbG })}
          ${buildMacroCard(parsed.sodium, { title: "钠", unit: "mg", base: DATA.nrv2011.sodiumMg })}
        </div>`;
    if (target) return refreshPortion(target, w, resultHtml, headingTitle);

    return `
      <div class="portion-box">
        <div class="portion-head">
          <strong>${headingTitle}</strong>
          <span>原表基准：${baseEnergyText}</span>
        </div>
        <div class="portion-controls">
          <div class="segmented">${presetHtml}</div>
          <label class="portion-input-wrap">
            <span>食用重量</span>
            <input aria-label="自定义食用重量，单位克" type="text" inputmode="decimal" id="self-weight-input" value="${escapeHtml(parsed.pieceWeight.raw)}" placeholder="克数" />
            <span>g</span>
          </label>
        </div>
        <div class="portion-result">${resultHtml}</div>
      </div>
    `;
  }

  function renderConsumerSelfResult() {
    // 补拍与核对提示
    const hints = [];
    if ($("cChkNoBack").checked) {
      hints.push("照片缺少背面营养成分表或配料表：请补拍包装背面平整清晰照片后再录入。");
    }
    if ($("cChkBlur").checked) {
      hints.push("局部反光或模糊：建议避开灯光直射平铺重拍，或直接对照实物包装手动输入数字。");
    }
    if ($("cChkDateOther").checked) {
      hints.push("生产日期在封口/喷码处：请单独查看封口喷码日期，核对是否在保质期内。");
    }

    const retakeBox = $("cSelfRetakeBox");
    if (hints.length > 0) {
      retakeBox.className = "notice-bar danger";
      retakeBox.innerHTML = `<strong>补拍与核对提示</strong><ul>${hints.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`;
    } else {
      retakeBox.className = "notice-bar hidden";
    }

    const title = $("cTitle").value.trim();
    const ing = $("cIngredients").value.trim();
    const exp = $("cAllergenExp").value.trim();
    const may = $("cAllergenMay").value.trim();

    const parsed = {
      energy: parseSelfNumericInput($("cEnergy"), { label: "每 100g 能量（kJ）" }),
      pieceWeight: parseSelfNumericInput($("cPieceWeight"), { mustBePositive: true, label: "食用重量（g）" }),
      protein: parseSelfNumericInput($("cProtein"), { label: "每 100g 蛋白质（g）" }),
      fat: parseSelfNumericInput($("cFat"), { label: "每 100g 脂肪（g）" }),
      carb: parseSelfNumericInput($("cCarb"), { label: "每 100g 碳水化合物（g）" }),
      sodium: parseSelfNumericInput($("cSodium"), { label: "每 100g 钠（mg）" })
    };

    const allNumList = [parsed.energy, parsed.pieceWeight, parsed.protein, parsed.fat, parsed.carb, parsed.sodium];
    const errors = allNumList.filter((x) => x.status === "negative" || x.status === "invalid");
    const nutriList = [parsed.energy, parsed.protein, parsed.fat, parsed.carb, parsed.sodium];
    const hasAnyNutri = nutriList.some((x) => x.status === "valid" || x.status === "zero");
    const hasAnyInput = Boolean(title || ing || exp || may || hasAnyNutri || errors.length > 0 || parsed.pieceWeight.status !== "empty");

    if (!hasAnyInput) {
      $("cSelfResultBody").innerHTML = `<div class="empty-hint">输入配料和每 100 g 营养数值，或点击「加载示例」查看结果。</div>`;
      return;
    }

    const ingArr = splitIngredients(ing);
    const top3 = ingArr.slice(0, 3).join("、") || "待填入配料表";
    const sampleServing = state.cSelfMode === "sample" ? DATA.consumerSample.pieceWeight : null;

    let nutriSectionHtml = "";
    if (errors.length > 0 && !(hasAnyNutri && errors.length === 1 && errors[0] === parsed.pieceWeight)) {
      // 有非法负数或非数值时：明确报错且绝不保留陈旧换算结果
      nutriSectionHtml = `
        <div class="notice-bar danger" role="alert">
          <strong>输入校验未通过，已停止营养换算（不保留旧结果）：</strong>
          <ul>
            ${errors.map((e) => `<li>${escapeHtml(e.message)}</li>`).join("")}
          </ul>
        </div>
      `;
    } else if (hasAnyNutri) {
      nutriSectionHtml = renderSelfPortionBlock(parsed, sampleServing);
    } else {
      nutriSectionHtml = `<div class="notice-bar">填入每 100 g 营养数值后，在此按食用重量换算；未填项保持“未录入”，不显示伪 0。</div>`;
    }

    $("cSelfResultBody").innerHTML = `
      <div class="self-head">
        <p class="card-kicker"><span class="${state.cSelfMode === "sample" ? "is-sample" : "is-confirmed"}">${state.cSelfMode === "sample" ? "模拟自查示例" : "个人临时自查，不改动工坊卡"}</span></p>
        <h3>${escapeHtml(title || "未命名包装样本")}</h3>
      </div>

      <section class="card-section">
        <h4>配料表</h4>
        <p class="card-top3">前三位：<strong>${escapeHtml(top3)}</strong></p>
        <p class="card-ingredients">${escapeHtml(ing || "未填写")}</p>
      </section>

      <section class="card-section">
        <h4>致敏提示</h4>
        <div class="allergen-strip allergen-strip--stack">
          <div class="allergen-box explicit">
            <strong>明确标示含有</strong>
            ${escapeHtml(exp || "未填入（请核对包装配料表）")}
          </div>
          <div class="allergen-box may">
            <strong>标签提示可能含有</strong>
            ${escapeHtml(may || "未填入")}
          </div>
          <div class="allergen-box unknown">
            <strong>未列出致敏原提示</strong>
            仅根据您当前输入整理，未识别到不代表绝对不含。
          </div>
        </div>
      </section>

      ${nutriSectionHtml}
    `;

    // 绑定自查区份量换算按钮
    $("cSelfResultBody").querySelectorAll('[data-preset="self"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        $("cPieceWeight").value = btn.dataset.w;
        renderConsumerSelfResult();
      });
    });
    const sw = $("self-weight-input");
    if (sw) {
      sw.addEventListener("input", () => {
        $("cPieceWeight").value = sw.value;
        parsed.pieceWeight = parseSelfNumericInput(sw, {mustBePositive:true, label:"食用重量（g）"});
        renderSelfPortionBlock(parsed, sampleServing, sw.closest(".portion-box"));
      });
    }
  }

  function registerDropZone(zone, onFile) {
    const containsFiles = e => Array.from(e.dataTransfer.types).includes("Files");
    zone.addEventListener("dragover", e => {
      if (!containsFiles(e)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "copy";
      zone.classList.add("drop-ready");
    });
    zone.addEventListener("dragleave", e => {
      if (!zone.contains(e.relatedTarget)) zone.classList.remove("drop-ready");
    });
    zone.addEventListener("drop", e => {
      e.preventDefault();
      zone.classList.remove("drop-ready");
      const file = e.dataTransfer.files[0];
      if (!file?.type.startsWith("image/")) return;
      if (zone === $("wsImageStage") && workshopDirty &&
          !confirm("新照片会清空当前未生成的核对内容。继续上传吗？")) return;
      onFile(file);
    });
  }

  // ===================== 事件绑定与初始化 =====================
  async function init() {
    // 顶部导航
    $("tab-overview").setAttribute("aria-pressed", "true");
    $("wsNutriTable").querySelectorAll("tbody tr").forEach(row => {
      const [value, percent] = row.querySelectorAll("input");
      value.setAttribute("aria-label", row.cells[0].innerText + "每 100 g 含量");
      // 糖只录入克数，没有 NRV% 输入框。
      percent?.setAttribute("aria-label", row.cells[0].textContent + "标签标示 NRV 百分比");
    });
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });
    $("btnStartSelf").addEventListener("click", () => switchConsumerSubTab("self"));
    document.addEventListener("click", e => {
      const trigger = e.target.closest("[data-upload]");
      if (trigger) $(trigger.dataset.upload).click();
    });
    registerDropZone($("wsImageStage"), handleWorkshopUpload);
    registerDropZone($("cSelfImageStage"), handleConsumerSelfUpload);

    // 22 项搜索与地区筛选
    $("atlasSearch").addEventListener("input", (e) => {
      state.searchText = e.target.value;
      renderAtlas();
    });
    $("regionFilters").querySelectorAll(".pill").forEach((pill) => {
      pill.addEventListener("click", () => {
        $("regionFilters").querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        state.regionFilter = pill.dataset.region;
        renderAtlas();
      });
    });

    // 弹窗关闭
    $("btnCloseModal").addEventListener("click", closeFoodModal);
    document.addEventListener("keydown", e => {
      if (e.key === "Escape" && $("foodModal").classList.contains("open")) closeFoodModal();
    });
    $("foodModal").addEventListener("click", (e) => {
      if (e.target === $("foodModal")) closeFoodModal();
    });

    // 工坊端事件

    $("btnWsReset").addEventListener("click", resetWorkshopForm);
    $("wsFileInput").addEventListener("change", (e) => handleWorkshopUpload(e.target.files[0]));
    $("btnGenerateCard").addEventListener("click", generateWorkshopCard);
    $("btnDownloadReport").addEventListener("click", downloadWorkshopReport);
    $("btnSwitchToConsumerCard").addEventListener("click", () => {
      switchView("consumer");
      switchConsumerSubTab("card");
    });

    // 工坊表单实时监听（任何字段编辑或勾选变更均推进版本号，防止慢回包覆盖新编辑或解除缺页禁发）
    const wsInputs = $("view-workshop").querySelectorAll("input, textarea, select");
    const onWorkshopFieldChange = (el) => {
      if (["chkPlan2025", "wsExpiry", "wsDateGuide", "wsDateMode", "wsIngredients",
        "wsAllergenExplicit", "wsAllergenMay", "chkMissingPage"].includes(el.id)) $("chkLayout").checked = false;
      if (el.id === "chkHumanConfirm") {
        if (!el.checked) {
          workshopFormVersion++;
        }
        evaluateWorkshopRules();
        return;
      }
      workshopFormVersion++;
      if (isSubmittingCard) {
        activeSubmitId++;
        isSubmittingCard = false;
      }
      workshopDirty = true;
      $("chkHumanConfirm").checked = false;
      $("wsGeneratedNotice").classList.add("hidden");
      if (el.id === "wsFoodName") updateMarketLinkBanner();
      evaluateWorkshopRules();
    };
    wsInputs.forEach((el) => {
      if (el.type === "file" || el.id === "reportPhoto") return;
      el.addEventListener("input", () => onWorkshopFieldChange(el));
      el.addEventListener("change", () => onWorkshopFieldChange(el));
    });

    // 消费者端事件
    $("csub-card").addEventListener("click", () => switchConsumerSubTab("card"));
    $("csub-self").addEventListener("click", () => switchConsumerSubTab("self"));
    $("btnCSelfSample").addEventListener("click", loadConsumerSelfSample);
    $("btnCSelfClear").addEventListener("click", clearConsumerSelf);
    $("cSelfFileInput").addEventListener("change", (e) => handleConsumerSelfUpload(e.target.files[0]));

    const cSelfInputs = $("consumer-panel-self").querySelectorAll("input, textarea");
    cSelfInputs.forEach((el) => {
      if (el.type === "file") return;
      el.addEventListener("input", renderConsumerSelfResult);
    });

    // 初始渲染
    await linkMarket();
    if (sample && !state.confirmedCard) {
      state.consumerPieceWeight = sample.pieceWeight;
      state.consumerWeightInput = String(sample.pieceWeight);
      state.consumerWeightBadInput = false;
    }
    buildPicker("wsPicker", "workshop");
    buildPicker("cardPicker", "consumer");
    showPublishedCards();
    const view=params.get("view");
    if (sample && (!productId || params.get("sample")==="1")) loadWorkshopSample();
    if (view==="workshop") {
      switchView("workshop");

    } else if(view==="consumer" || view==="self") {
      switchView("consumer");
      switchConsumerSubTab(view==="self" || params.get("tab")==="self" ? "self":"card");
    }
    if(view==="atlas") requestAnimationFrame(()=>$("atlasHeading").scrollIntoView());
    renderAtlas();

    renderConsumerCardView();
  }

  // 暴露纯函数与渲染入口供离线行为测试直接调用（不改变页面交互）
  window.SHIAN_LABEL_LOGIC = {
    state,
    splitIngredients,
    parseSelfNumericInput,
    formatScaledNumber,
    formatKcalApprox,
    computeScaledNutrient,
    readWorkshopForm,
    loadWorkshopSample,
    resetWorkshopForm,
    evaluateWorkshopRules,
    renderPortionBlock,
    renderConsumerCardView,
    renderSelfPortionBlock,
    renderConsumerSelfResult,
    loadConsumerSelfSample,
    clearConsumerSelf
  };

  document.addEventListener("DOMContentLoaded", init);
})();
