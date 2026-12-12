/* 食安护航 · 离线交互逻辑（严格隔离工坊商品卡与消费者临时自查） */
(function () {
  const DATA = window.SHIAN_DATA;
  const STORAGE_KEY = "shian_huhang_confirmed_card_v1";

  // 全局状态
  const state = {
    view: "overview",
    regionFilter: "ALL",
    searchText: "",
    // 工坊端来源状态："empty" | "sample" | "uploaded"
    wsSourceMode: "empty",
    wsUploadedImgDataUrl: null,
    wsUploadedFileName: "",
    // 已确认并同步给消费者的工坊商品卡（默认 null，优先读取 localStorage）
    confirmedCard: loadConfirmedCard(),
    // 消费者端状态
    consumerSubTab: "card",
    consumerPieceWeight: 50,
    // 消费者独立自查状态（完全独立于 confirmedCard）
    cSelfMode: "empty", // "empty" | "sample" | "uploaded"
    cSelfImgDataUrl: null,
    cSelfFileName: ""
  };

  function loadConfirmedCard() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function saveConfirmedCard(card) {
    state.confirmedCard = card;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(card));
    } catch (e) {
      // file:// 环境下若浏览器限制 localStorage，仍保留内存状态
    }
  }

  // ===================== 工具函数 =====================
  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function calcNrv(val, base) {
    if (val === "" || val === null || isNaN(Number(val))) return null;
    const raw = (Number(val) / base) * 100;
    return {
      raw: raw,
      rounded: Math.round(raw)
    };
  }

  function splitIngredients(text) {
    return String(text || "")
      .split(/[、,，;；\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  function nowTimeText() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  // 生成模拟包装背面标签 SVG（明确水印“教学演示示例 · 模拟数据”，并随能量 NRV% 错/正高亮变化）
  function renderSampleLabelSvg(energyNrvLabel, isEnergyOk) {
    const highlightStroke = isEnergyOk ? "#256845" : "#a83c2d";
    const highlightFill = isEnergyOk ? "rgba(37,104,69,0.10)" : "rgba(168,60,45,0.12)";
    const highlightTag = isEnergyOk ? "已核正 16%" : "标示 18% ≠ 复算 16%";
    return `
      <svg viewBox="0 0 520 340" width="100%" style="max-width:480px;border-radius:8px;border:1px solid #cfc4b2;background:#fffdf8;" xmlns="http://www.w3.org/2000/svg">
        <rect x="0" y="0" width="520" height="44" fill="#1f4b3e"/>
        <text x="18" y="28" fill="#f6f3ec" font-size="16" font-weight="700" font-family="Songti SC, serif">杭州定胜糕（红豆沙味）· 背面标签示例</text>
        <rect x="352" y="10" width="152" height="24" rx="12" fill="#a86416"/>
        <text x="428" y="26" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="600">教学模拟示例 · 非实物</text>

        <text x="18" y="68" fill="#1e2a25" font-size="12.5" font-weight="700">配料表：</text>
        <text x="72" y="68" fill="#3c4742" font-size="12">粳米粉、糯米粉、白砂糖、红豆沙（红小豆、白砂糖、食用植物油）、</text>
        <text x="72" y="86" fill="#3c4742" font-size="12">饮用水、小麦粉、食用盐。</text>

        <text x="18" y="108" fill="#a83c2d" font-size="12" font-weight="700">致敏物质提示：</text>
        <text x="108" y="108" fill="#6b2a22" font-size="11.5">含麸质谷物（小麦粉）；本产线可能含有微量花生、芝麻。</text>

        <text x="18" y="130" fill="#59655f" font-size="11.5">净含量：200g（50g×4块）  |  保质期：30天  |  生产日期：见包装封口处喷码</text>
        <text x="18" y="148" fill="#59655f" font-size="11.5">产品标准代号：GB/T 20977  |  生产许可证：SC12433010200018</text>

        <!-- 营养成分表 -->
        <rect x="18" y="162" width="484" height="158" rx="6" fill="#ffffff" stroke="#cfc4b2"/>
        <rect x="18" y="162" width="484" height="26" fill="#f1ece2"/>
        <text x="32" y="179" fill="#1e2a25" font-size="12" font-weight="700">营养成分表（GB 28050-2011）</text>
        <text x="255" y="179" fill="#1e2a25" font-size="12" font-weight="700">每100克(g)</text>
        <text x="395" y="179" fill="#1e2a25" font-size="12" font-weight="700">NRV%</text>

        <!-- 能量高亮框 -->
        <rect x="22" y="191" width="476" height="26" rx="4" fill="${highlightFill}" stroke="${highlightStroke}" stroke-width="1.6"/>
        <text x="32" y="208" fill="#1e2a25" font-size="12" font-weight="700">能量</text>
        <text x="255" y="208" fill="#1e2a25" font-size="12" font-weight="700">1380 千焦(kJ)</text>
        <text x="395" y="208" fill="${highlightStroke}" font-size="12.5" font-weight="700">${escapeHtml(energyNrvLabel)}%</text>
        <rect x="424" y="195" width="70" height="18" rx="9" fill="${highlightStroke}"/>
        <text x="459" y="207" text-anchor="middle" fill="#ffffff" font-size="9.5">${isEnergyOk ? "核对通过" : "待更正"}</text>

        <line x1="18" y1="220" x2="502" y2="220" stroke="#e8e1d5"/>
        <text x="32" y="236" fill="#3c4742" font-size="12">蛋白质</text>
        <text x="255" y="236" fill="#3c4742" font-size="12">5.2 克(g)</text>
        <text x="395" y="236" fill="#3c4742" font-size="12">9%</text>

        <line x1="18" y1="244" x2="502" y2="244" stroke="#e8e1d5"/>
        <text x="32" y="260" fill="#3c4742" font-size="12">脂肪</text>
        <text x="255" y="260" fill="#3c4742" font-size="12">3.6 克(g)</text>
        <text x="395" y="260" fill="#3c4742" font-size="12">6%</text>

        <line x1="18" y1="268" x2="502" y2="268" stroke="#e8e1d5"/>
        <text x="32" y="284" fill="#3c4742" font-size="12">碳水化合物</text>
        <text x="255" y="284" fill="#3c4742" font-size="12">68.5 克(g)</text>
        <text x="395" y="284" fill="#3c4742" font-size="12">23%</text>

        <line x1="18" y1="292" x2="502" y2="292" stroke="#e8e1d5"/>
        <text x="32" y="309" fill="#3c4742" font-size="12">钠</text>
        <text x="255" y="309" fill="#3c4742" font-size="12">125 毫克(mg)</text>
        <text x="395" y="309" fill="#3c4742" font-size="12">6%</text>

        <text x="260" y="334" text-anchor="middle" fill="${highlightStroke}" font-size="11" font-weight="600">原图定位提示：${highlightTag}</text>
      </svg>
    `;
  }

  // ===================== 视图切换 =====================
  function switchView(viewName) {
    state.view = viewName;
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === "view-" + viewName);
    });
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === viewName);
    });
    if (viewName === "overview") {
      updateOverviewCardStatus();
    } else if (viewName === "consumer") {
      renderConsumerCardView();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===================== 视图一：总览首页 =====================
  function updateOverviewCardStatus() {
    const el = $("overviewCardStatus");
    if (!el) return;
    if (state.confirmedCard) {
      el.textContent = `当前已有工坊确认生成的商品卡：「${state.confirmedCard.foodName}」（确认时间：${state.confirmedCard.confirmedAt}）`;
    } else {
      el.textContent = "当前尚未在工坊端重新生成商品卡；可进入工坊端核对后生成，或直接到消费者端查看默认模拟示例卡。";
    }
  }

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

    $("atlasCount").textContent = filtered.length;

    if (filtered.length === 0) {
      grid.innerHTML = `<div class="panel" style="grid-column:1/-1;text-align:center;color:var(--ink-light);">未找到匹配的非遗食品，请更换关键词或清除地区筛选。</div>`;
      return;
    }

    grid.innerHTML = filtered
      .map(
        (item) => `
      <article class="food-card ${item.hasDemoCase ? "is-demo" : ""}" data-food-id="${item.id}" tabindex="0">
        <div class="food-card-top">
          <span class="food-num">No.${String(item.id).padStart(2, "0")}</span>
          ${
            item.hasDemoCase
              ? `<span class="badge badge-celadon">深度演示案例</span>`
              : `<span class="badge badge-neutral">通用技艺档案</span>`
          }
        </div>
        <h3>${escapeHtml(item.name)}</h3>
        <div class="food-meta">
          <span class="badge badge-neutral">${escapeHtml(item.region)}</span>
          <span class="badge badge-amber">${escapeHtml(item.level)}</span>
          <span class="badge badge-neutral">${escapeHtml(item.unit)}</span>
        </div>
        <p class="food-intro">${escapeHtml(item.craftIntro)}</p>
        <div class="food-card-foot">
          <span>${item.hasDemoCase ? "含模拟包装演示" : "包装资料待试点"}</span>
          <span style="color:var(--celadon);font-weight:600;">查看详情 →</span>
        </div>
      </article>
    `
      )
      .join("");

    grid.querySelectorAll(".food-card").forEach((card) => {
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
    $("modalBadges").innerHTML = `
      <span class="badge badge-neutral">目录第 ${item.id} 项</span>
      <span class="badge badge-celadon">${escapeHtml(item.region)}</span>
      <span class="badge badge-amber">${escapeHtml(item.level)}</span>
      <span class="badge badge-neutral">${escapeHtml(item.unit)}</span>
    `;
    $("modalCraft").textContent = item.craftIntro;
    $("modalPackNote").textContent = item.packagingNote;

    const actions = $("modalActions");
    if (item.hasDemoCase) {
      actions.innerHTML = `
        <button class="btn btn-primary btn-sm" id="modalGoWs">进入工坊端核对定胜糕示例</button>
        <button class="btn btn-sm" id="modalGoConsumer">进入消费者端看卡</button>
      `;
      $("modalGoWs").addEventListener("click", () => {
        closeFoodModal();
        switchView("workshop");
        loadWorkshopSample();
      });
      $("modalGoConsumer").addEventListener("click", () => {
        closeFoodModal();
        switchView("consumer");
        switchConsumerSubTab("card");
      });
    } else {
      actions.innerHTML = `
        <button class="btn btn-sm" id="modalGoWsBlank">我有这款商品的包装图 → 去工坊端手动核对</button>
        <button class="btn btn-sm" id="modalGoConsumerSelf">去消费者端选图自查</button>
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
  }

  function closeFoodModal() {
    $("foodModal").classList.remove("open");
  }

  // ===================== 视图二：工坊及销售者端 =====================
  function readWorkshopForm() {
    return {
      isSample: state.wsSourceMode === "sample",
      sourceMode: state.wsSourceMode,
      foodName: $("wsFoodName").value.trim(),
      workshopName: $("wsWorkshopName").value.trim(),
      netWeight: $("wsNetWeight").value.trim(),
      pieceWeight: Number($("wsPieceWeight").value) || 50,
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

  function loadWorkshopSample() {
    const s = DATA.workshopSample;
    state.wsSourceMode = "sample";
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
    $("wsSourceBanner").innerHTML = `<strong>当前为教学模拟示例（非真实在售商品）：</strong>已载入「杭州定胜糕（红豆沙味）」模拟包装标签。其中刻意构造了每 100g 能量 1380 kJ 标示 NRV% 为 <strong>18%</strong> 的错算（实际应为 <strong>16%</strong>），请体验下方自动复算、点击一键更正并人工确认生成商品卡。`;

    $("wsImgBadge").className = "badge badge-amber";
    $("wsImgBadge").textContent = "模拟示例包装图";

    evaluateWorkshopRules();
  }

  function resetWorkshopForm() {
    state.wsSourceMode = "empty";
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
    $("wsSourceBanner").innerHTML = `<strong>已清空：</strong>请点击「加载杭州定胜糕模拟示例」或「上传本机包装照片」开始核对。`;
    $("wsImgBadge").className = "badge badge-neutral";
    $("wsImgBadge").textContent = "未加载图片";
    $("wsImageStage").innerHTML = `<div class="empty-hint">暂未选择包装图。<br />可加载「杭州定胜糕模拟示例」，或上传本机包装照片对照核对。</div>`;

    evaluateWorkshopRules();
  }

  function handleWorkshopUpload(file) {
    if (!file) return;
    // 严格防串数据：上传新照片必须先清空所有示例字段！
    resetWorkshopForm();
    state.wsSourceMode = "uploaded";
    state.wsUploadedFileName = file.name;

    const reader = new FileReader();
    reader.onload = (e) => {
      state.wsUploadedImgDataUrl = e.target.result;
      $("wsImageStage").innerHTML = `
        <img src="${e.target.result}" alt="工坊上传的包装照片" />
        <div style="font-size:12px;color:var(--ink-muted);margin-top:8px;">已上传本地照片：${escapeHtml(file.name)}</div>
      `;
      $("wsImgBadge").className = "badge badge-celadon";
      $("wsImgBadge").textContent = "本机上传照片";
      $("wsSourceBanner").className = "notice-bar";
      $("wsSourceBanner").innerHTML = `<strong>已切换为新上传照片模式（已清空示例资料）：</strong>系统绝不会将示例数据套用到您的新照片上。本框架暂未接入正式 OCR，请对照左侧原图在右侧手动填写或核对字段，系统将实时执行 2011 版规则复算。`;
      evaluateWorkshopRules();
    };
    reader.readAsDataURL(file);
  }

  // 2011 版 5 条核心确定性规则实时评测
  function evaluateWorkshopRules() {
    const f = readWorkshopForm();
    $("ws2025Box").classList.toggle("hidden", !f.flags.plan2025);

    // 营养表 5 项 NRV% 复算
    const nutriSpecs = [
      { key: "energy", label: "能量", val: f.nutrition.energyKj, labelNrv: f.nutrition.energyNrvLabel, base: DATA.nrv2011.energyKj, unit: "kJ", zeroLimit: 17, inputNrvId: "nEnergyLabel" },
      { key: "protein", label: "蛋白质", val: f.nutrition.proteinG, labelNrv: f.nutrition.proteinNrvLabel, base: DATA.nrv2011.proteinG, unit: "g", zeroLimit: 0.5, inputNrvId: "nProteinLabel" },
      { key: "fat", label: "脂肪", val: f.nutrition.fatG, labelNrv: f.nutrition.fatNrvLabel, base: DATA.nrv2011.fatG, unit: "g", zeroLimit: 0.5, inputNrvId: "nFatLabel" },
      { key: "carb", label: "碳水化合物", val: f.nutrition.carbG, labelNrv: f.nutrition.carbNrvLabel, base: DATA.nrv2011.carbG, unit: "g", zeroLimit: 0.5, inputNrvId: "nCarbLabel" },
      { key: "sodium", label: "钠", val: f.nutrition.sodiumMg, labelNrv: f.nutrition.sodiumNrvLabel, base: DATA.nrv2011.sodiumMg, unit: "mg", zeroLimit: 5, inputNrvId: "nSodiumLabel" }
    ];

    let nrvMismatchList = [];
    let nrvMissingCount = 0;
    let energyRowOk = false;

    nutriSpecs.forEach((sp) => {
      const row = $("row-" + sp.key);
      const calcCell = $("calc-" + sp.key);
      const statusCell = $("status-" + sp.key);
      row.classList.remove("row-error", "row-ok");

      const res = calcNrv(sp.val, sp.base);
      if (!res || sp.labelNrv === "") {
        nrvMissingCount++;
        calcCell.textContent = res ? `${res.raw.toFixed(2)}% → ${res.rounded}%` : "待填入";
        statusCell.innerHTML = `<span style="color:var(--ink-light);">待核对</span>`;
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
          <span class="badge badge-seal">不符（应为 ${res.rounded}%）</span>
          <button type="button" class="btn btn-accent btn-sm" style="margin-top:4px;padding:2px 8px;font-size:12px;" data-fix-id="${sp.inputNrvId}" data-fix-val="${res.rounded}">一键更正为 ${res.rounded}%</button>
        `;
      }
    });

    // 绑定一键更正按钮
    $("wsNutriTable").querySelectorAll("[data-fix-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const target = $(btn.dataset.fixId);
        if (target) {
          target.value = btn.dataset.fixVal;
          evaluateWorkshopRules();
        }
      });
    });

    // 若当前是示例模式，同步更新左侧 SVG 原图高亮框
    if (state.wsSourceMode === "sample") {
      $("wsImageStage").innerHTML = renderSampleLabelSvg(f.nutrition.energyNrvLabel || "?", energyRowOk);
    }

    // 若表单全空且未加载图片
    if (state.wsSourceMode === "empty" && !f.foodName && !f.ingredients && f.nutrition.energyKj === "") {
      $("wsRuleList").innerHTML = `<div class="empty-hint" style="padding:10px 0;">加载示例或填写字段后，此处实时展示 5 条核对结果与对应国标条款。</div>`;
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
        title: "前置拦截 · 照片缺页，需补拍",
        detail: "您勾选了照片缺页（如缺背面营养表或 SC 编号），系统不输出“通过”结论，请补拍完整版面后再确认。",
        clause: "边界规则：缺页阻断机制"
      });
    }
    if (f.flags.glareBlur) {
      rules.push({
        status: "warn",
        title: "低置信度提醒 · 局部反光/模糊",
        detail: "存在模糊或反光区域，请对照实物手动核对并修正右侧数字、单位与致敏原后再勾选人工确认。",
        clause: "边界规则：低置信人工确认机制"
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

    // R3 & R4：1+4 强制营养项与 NRV% 复算
    if (nrvMissingCount > 0) {
      rules.push({
        status: "fail",
        title: "R3/R4 营养成分表“1+4”完整性与 NRV% 复算",
        detail: `尚有 ${nrvMissingCount} 项核心营养素（能量/蛋白质/脂肪/碳水化合物/钠）或标示 NRV% 未填写完整。`,
        clause: "依据：GB 28050-2011 第 4.1 条强制标示“1+4”及 NRV%"
      });
    } else if (nrvMismatchList.length > 0) {
      rules.push({
        status: "fail",
        title: "R4 NRV% 复算校核异常",
        detail: `检出计算不符：${nrvMismatchList.join("；")}。请在上方表格点击「一键更正」或核对原包装数值。`,
        clause: "依据：GB 28050-2011 附录 A（NRV 基准值与修约间隔 1%）"
      });
    } else {
      rules.push({
        status: "pass",
        title: "R3/R4 营养成分表“1+4”及 NRV% 复算通过",
        detail: "能量、蛋白质、脂肪、碳水化合物、钠 5 项均已齐全，标示 NRV% 与官方基准复算整数值完全一致。",
        clause: "依据：GB 28050-2011 第 4.1 条与附录 A"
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
      if (diffPct <= 15) {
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

    // 只要未触发缺页拦截且没有硬性 fail，且勾选人工确认，才允许生成商品卡
    const canGenerate = failCount === 0 && $("chkHumanConfirm").checked;
    updateGenerateButtons(canGenerate);
  }

  function updateGenerateButtons(canGenerate) {
    $("btnGenerateCard").disabled = !canGenerate;
    const f = readWorkshopForm();
    $("btnDownloadReport").disabled = !(f.foodName || f.ingredients);
  }

  function generateWorkshopCard() {
    const f = readWorkshopForm();
    const card = {
      id: "card-" + Date.now(),
      confirmedAt: nowTimeText(),
      isSample: f.isSample,
      sourceLabel: f.isSample
        ? "教学与演示示例（模拟包装数据 · 已由工坊端人工复核）"
        : `工坊上传照片手动核对（${state.wsUploadedFileName || "手动录入"}）`,
      foodName: f.foodName,
      workshopName: f.workshopName || "未填写工坊名称",
      netWeight: f.netWeight,
      pieceWeight: f.pieceWeight || 50,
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
      nutrition: {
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
      craftIntro:
        "通用技艺参考（杭州定胜糕，省级非遗）：以粳米粉、糯米粉过筛拌糖、夹馅入木模蒸制而成，属浙北江南水乡传统米糕技艺。"
    };

    saveConfirmedCard(card);
    state.consumerPieceWeight = card.pieceWeight;

    $("wsGeneratedNotice").classList.remove("hidden");
    $("wsGeneratedMeta").textContent = `商品「${card.foodName}」· 能量 ${card.nutrition.energyKj} kJ（NRV ${card.nutrition.energyNrv}%）· 确认时间 ${card.confirmedAt}`;
    updateOverviewCardStatus();
  }

  function downloadWorkshopReport() {
    const f = readWorkshopForm();
    const eRes = calcNrv(f.nutrition.energyKj, DATA.nrv2011.energyKj);
    const html = `<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="UTF-8"><title>食安护航 · 上架前标签预审参考记录</title>
<style>
  body{font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;max-width:780px;margin:24px auto;padding:0 18px;color:#1e2a25;line-height:1.6;}
  h1{font-size:20px;border-bottom:2px solid #1f4b3e;padding-bottom:8px;}
  .warn{background:#fdf4e4;border-left:4px solid #a86416;padding:10px 12px;font-size:13px;margin:12px 0;}
  table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13.5px;}
  th,td{border:1px solid #d7cfc2;padding:7px 9px;text-align:left;}
  th{background:#f6f3ec;}
</style></head><body>
<h1>食安护航 · 上架前标签预审参考记录</h1>
<div class="warn"><strong>声明：</strong>本报告为基于标签图面与 GB 7718-2011 / GB 28050-2011 核心规则子集的 AI 辅助预审参考记录，不构成法定检验结论或市场监管正式合规认定。</div>
<p><strong>记录时间：</strong>${nowTimeText()} ｜ <strong>资料属性：</strong>${f.isSample ? "教学模拟示例（非真实在售商品）" : "用户上传/手动录入"}</p>
<table>
  <tr><th>食品名称</th><td>${escapeHtml(f.foodName)}</td><th>工坊/主体</th><td>${escapeHtml(f.workshopName)}</td></tr>
  <tr><th>净含量与规格</th><td>${escapeHtml(f.netWeight)}</td><th>生产许可证号</th><td>${escapeHtml(f.scCode)}</td></tr>
  <tr><th>产品标准代号</th><td>${escapeHtml(f.standardCode)}</td><th>保质期</th><td>${escapeHtml(f.shelfLife)}</td></tr>
  <tr><th>日期标示/指引</th><td colspan="3">${escapeHtml(f.dateGuideText)}</td></tr>
  <tr><th>配料表</th><td colspan="3">${escapeHtml(f.ingredients)}</td></tr>
  <tr><th>致敏提示</th><td colspan="3">明确标示：${escapeHtml(f.allergenExplicit || "未填")} ｜ 可能含有：${escapeHtml(f.allergenMayContain || "未填")}</td></tr>
</table>
<h3>营养成分表复算核对（每 100g · GB 28050-2011）</h3>
<table>
  <tr><th>项目</th><th>标示含量</th><th>标示 NRV%</th><th>复算参考</th></tr>
  <tr><td>能量</td><td>${escapeHtml(f.nutrition.energyKj)} kJ</td><td>${escapeHtml(f.nutrition.energyNrvLabel)}%</td><td>${eRes ? eRes.rounded + "%" : "—"}</td></tr>
  <tr><td>蛋白质</td><td>${escapeHtml(f.nutrition.proteinG)} g</td><td>${escapeHtml(f.nutrition.proteinNrvLabel)}%</td><td>${calcNrv(f.nutrition.proteinG, 60)?.rounded ?? "—"}%</td></tr>
  <tr><td>脂肪</td><td>${escapeHtml(f.nutrition.fatG)} g</td><td>${escapeHtml(f.nutrition.fatNrvLabel)}%</td><td>${calcNrv(f.nutrition.fatG, 60)?.rounded ?? "—"}%</td></tr>
  <tr><td>碳水化合物</td><td>${escapeHtml(f.nutrition.carbG)} g</td><td>${escapeHtml(f.nutrition.carbNrvLabel)}%</td><td>${calcNrv(f.nutrition.carbG, 300)?.rounded ?? "—"}%</td></tr>
  <tr><td>钠</td><td>${escapeHtml(f.nutrition.sodiumMg)} mg</td><td>${escapeHtml(f.nutrition.sodiumNrvLabel)}%</td><td>${calcNrv(f.nutrition.sodiumMg, 2000)?.rounded ?? "—"}%</td></tr>
</table>
<p><strong>人工复核签字：</strong>________________　　<strong>复核日期：</strong>________________</p>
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
    state.consumerSubTab = tab;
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
    // 默认展示一份已更正的模拟示例卡，并明确标注“默认示例·尚未在工坊端重新确认”
    const s = DATA.workshopSample;
    return {
      isDefaultFallback: true,
      isSample: true,
      confirmedAt: "尚未在工坊端重新生成（当前为默认教学示例）",
      sourceLabel: "默认教学示例商品卡（模拟数据，非真实在售商品）",
      foodName: s.foodName,
      workshopName: s.workshopName,
      netWeight: s.netWeight,
      pieceWeight: s.pieceWeight,
      scCode: s.scCode,
      standardCode: s.standardCode,
      dateGuideText: s.dateGuideText,
      shelfLife: s.shelfLife,
      storage: s.storage,
      producerInfo: s.producerInfo,
      ingredients: s.ingredients,
      allergenExplicit: s.allergenExplicit,
      allergenMayContain: s.allergenMayContain,
      nutrition: {
        energyKj: 1380,
        energyNrv: 16,
        proteinG: 5.2,
        proteinNrv: 9,
        fatG: 3.6,
        fatNrv: 6,
        carbG: 68.5,
        carbNrv: 23,
        sodiumMg: 125,
        sodiumNrv: 6
      },
      craftIntro:
        "通用技艺参考（杭州定胜糕，省级非遗）：以粳米粉、糯米粉过筛拌糖、夹馅入木模蒸制而成，属浙北江南水乡传统米糕技艺。"
    };
  }

  function renderPortionBlock(nutri, pieceWeight, containerPrefix) {
    const w = Math.max(1, Number(pieceWeight) || 50);
    const ratio = w / 100;
    const eKj = Math.round(nutri.energyKj * ratio);
    const eKcal = Math.round(eKj / 4.184);
    const eNrv = Math.round((eKj / DATA.nrv2011.energyKj) * 100);
    const pG = (nutri.proteinG * ratio).toFixed(1);
    const pNrv = Math.round(((nutri.proteinG * ratio) / DATA.nrv2011.proteinG) * 100);
    const fG = (nutri.fatG * ratio).toFixed(1);
    const fNrv = Math.round(((nutri.fatG * ratio) / DATA.nrv2011.fatG) * 100);
    const cG = (nutri.carbG * ratio).toFixed(1);
    const cNrv = Math.round(((nutri.carbG * ratio) / DATA.nrv2011.carbG) * 100);
    const sMg = Math.round(nutri.sodiumMg * ratio);
    const sNrv = Math.round(((nutri.sodiumMg * ratio) / DATA.nrv2011.sodiumMg) * 100);

    return `
      <div class="portion-box">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <strong style="font-size:14.5px;">按一块重量换算能量与营养</strong>
          <span style="font-size:12px;color:var(--ink-light);">原表基准：每 100g（能量 ${nutri.energyKj} kJ）</span>
        </div>
        <div class="portion-controls">
          <button type="button" class="btn btn-sm ${w === 25 ? "btn-primary" : ""}" data-preset="${containerPrefix}" data-w="25">半块（25g）</button>
          <button type="button" class="btn btn-sm ${w === 50 ? "btn-primary" : ""}" data-preset="${containerPrefix}" data-w="50">一块（50g）</button>
          <button type="button" class="btn btn-sm ${w === 100 ? "btn-primary" : ""}" data-preset="${containerPrefix}" data-w="100">两块/基准（100g）</button>
          <div class="portion-input-wrap">
            <span>自定义重量</span>
            <input type="number" id="${containerPrefix}-weight-input" min="1" max="1000" step="1" value="${w}" />
            <span>g</span>
          </div>
        </div>
        <div class="macro-grid">
          <div class="macro-card">
            <div class="m-label">能量（这一份）</div>
            <div class="m-val">${eKj} kJ</div>
            <div class="m-sub">约 ${eKcal} kcal · 占全天 ${eNrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, eNrv)}%;"></span></div>
          </div>
          <div class="macro-card">
            <div class="m-label">蛋白质</div>
            <div class="m-val">${pG} g</div>
            <div class="m-sub">占全天 ${pNrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, pNrv)}%;"></span></div>
          </div>
          <div class="macro-card">
            <div class="m-label">脂肪</div>
            <div class="m-val">${fG} g</div>
            <div class="m-sub">占全天 ${fNrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, fNrv)}%;"></span></div>
          </div>
          <div class="macro-card">
            <div class="m-label">碳水化合物</div>
            <div class="m-val">${cG} g</div>
            <div class="m-sub">占全天 ${cNrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, cNrv)}%;"></span></div>
          </div>
          <div class="macro-card">
            <div class="m-label">钠</div>
            <div class="m-val">${sMg} mg</div>
            <div class="m-sub">占全天 ${sNrv}%</div>
            <div class="nrv-bar"><span style="width:${Math.min(100, sNrv)}%;"></span></div>
          </div>
        </div>
      </div>
    `;
  }

  function renderConsumerCardView() {
    const card = getActiveConsumerCard();
    const topNotice = $("consumerCardTopNotice");
    if (card.isDefaultFallback) {
      topNotice.className = "notice-bar warn";
      topNotice.innerHTML = `<strong>当前显示默认教学示例卡：</strong>您也可以先去「工坊及销售者」端核对并生成一张新商品卡，此处将自动同步为工坊刚确认的最新商品卡。`;
    } else {
      topNotice.className = "notice-bar ok";
      topNotice.innerHTML = `<strong>已同步工坊最新确认商品卡：</strong>确认时间 ${escapeHtml(card.confirmedAt)} · ${escapeHtml(card.sourceLabel)}（消费者在“自己选图自查”中的任何操作均不会改动本卡）。`;
    }

    const ingList = splitIngredients(card.ingredients);
    const top3 = ingList.slice(0, 3).join("、") || "未提供";

    $("consumerProductCard").innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
            <span class="badge ${card.isDefaultFallback ? "badge-amber" : "badge-ok"}">${card.isDefaultFallback ? "默认示例卡" : "工坊已人工确认"}</span>
            <span class="badge badge-neutral">${escapeHtml(card.workshopName)}</span>
          </div>
          <h3 style="margin:0;font-family:var(--font-serif);font-size:22px;">${escapeHtml(card.foodName)}</h3>
        </div>
        <div style="font-size:12.5px;color:var(--ink-muted);text-align:right;">
          <div>净含量：${escapeHtml(card.netWeight || "—")}</div>
          <div>保质期：${escapeHtml(card.shelfLife || "—")} ｜ ${escapeHtml(card.dateGuideText || "")}</div>
        </div>
      </div>

      <!-- 区分通用技艺与本品资料 -->
      <div style="background:var(--surface-tint);border:1px solid var(--border);border-radius:8px;padding:10px 12px;font-size:13px;color:var(--ink-muted);margin-bottom:14px;">
        <strong style="color:var(--celadon);">通用非遗技艺简介（文化背景）：</strong>${escapeHtml(card.craftIntro)}
      </div>

      <!-- 配料阅读 -->
      <div style="margin-bottom:14px;">
        <div style="font-size:14px;font-weight:600;margin-bottom:4px;">配料表阅读（按包装标示顺序）</div>
        <div style="font-size:13.5px;margin-bottom:4px;">
          <strong>配料前三位：</strong><span style="color:var(--celadon);font-weight:600;">${escapeHtml(top3)}</span>
        </div>
        <div style="font-size:13px;color:var(--ink-muted);">完整配料：${escapeHtml(card.ingredients || "未填写")}</div>
      </div>

      <!-- 三态致敏信息 -->
      <div style="font-size:14px;font-weight:600;margin-bottom:4px;">致敏信息三态提示</div>
      <div class="allergen-strip">
        <div class="allergen-box explicit">
          <strong style="color:var(--seal);">● 明确标示含有</strong>
          ${escapeHtml(card.allergenExplicit || "当前卡片未列出明确致敏项")}
        </div>
        <div class="allergen-box may">
          <strong style="color:var(--amber);">● 标签提示可能含有</strong>
          ${escapeHtml(card.allergenMayContain || "当前卡片未标注预防性提示")}
        </div>
        <div class="allergen-box unknown">
          <strong style="color:var(--ink-muted);">● 其他未列出致敏原</strong>
          当前资料未识别到，<strong>不能据此判断绝对不含</strong>，严重过敏人群请以实物包装及工坊说明为准。
        </div>
      </div>

      <!-- 一块重量换算 -->
      ${renderPortionBlock(card.nutrition, state.consumerPieceWeight, "card")}

      <div style="margin-top:14px;padding-top:10px;border-top:1px dashed var(--border-strong);font-size:12px;color:var(--ink-light);display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <span>标准代号：${escapeHtml(card.standardCode || "—")} ｜ 许可证：${escapeHtml(card.scCode || "—")}</span>
        <span>贮存条件：${escapeHtml(card.storage || "—")}</span>
      </div>
    `;

    // 绑定份量换算事件
    $("consumerProductCard").querySelectorAll('[data-preset="card"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        state.consumerPieceWeight = Number(btn.dataset.w);
        renderConsumerCardView();
      });
    });
    const wInput = $("card-weight-input");
    if (wInput) {
      wInput.addEventListener("change", () => {
        state.consumerPieceWeight = Math.max(1, Number(wInput.value) || 50);
        renderConsumerCardView();
      });
    }
  }

  // ===================== 消费者独立自查逻辑 =====================
  function loadConsumerSelfSample() {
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
      <div style="padding:14px;text-align:left;width:100%;">
        <span class="badge badge-amber" style="margin-bottom:6px;">${escapeHtml(s.sampleBadge)}</span>
        <div style="font-size:13px;color:var(--ink-muted);">已为您填入一组模拟自查数据（桂花定胜糕，单块 45g，每 100g 能量 1420 kJ），右侧可实时调整重量换算能量。</div>
      </div>
    `;
    renderConsumerSelfResult();
  }

  function clearConsumerSelf() {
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
    $("cSelfImageStage").innerHTML = `<div class="empty-hint">可上传您手头包装照片对照录入，或点击「加载自查示例（模拟数据）」体验。</div>`;
    renderConsumerSelfResult();
  }

  function handleConsumerSelfUpload(file) {
    if (!file) return;
    // 严格防串数据：消费者上传新照片时清空示例字段！
    clearConsumerSelf();
    state.cSelfMode = "uploaded";
    state.cSelfFileName = file.name;

    const reader = new FileReader();
    reader.onload = (e) => {
      state.cSelfImgDataUrl = e.target.result;
      $("cSelfImageStage").innerHTML = `
        <img src="${e.target.result}" alt="消费者自行上传的包装图" style="max-height:220px;" />
        <div style="font-size:12px;color:var(--ink-muted);margin-top:6px;">
          本次临时照片：${escapeHtml(file.name)}（未套用任何示例资料，请对照原图在下方手动输入）
        </div>
      `;
      renderConsumerSelfResult();
    };
    reader.readAsDataURL(file);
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
      retakeBox.innerHTML = `<strong>补拍与核对提示：</strong><ul style="margin:4px 0 0;padding-left:18px;">${hints.map((h) => `<li>${escapeHtml(h)}</li>`).join("")}</ul>`;
    } else {
      retakeBox.className = "notice-bar hidden";
    }

    const title = $("cTitle").value.trim();
    const ing = $("cIngredients").value.trim();
    const exp = $("cAllergenExp").value.trim();
    const may = $("cAllergenMay").value.trim();
    const energy = Number($("cEnergy").value) || 0;
    const pieceW = Number($("cPieceWeight").value) || 50;
    const protein = Number($("cProtein").value) || 0;
    const fat = Number($("cFat").value) || 0;
    const carb = Number($("cCarb").value) || 0;
    const sodium = Number($("cSodium").value) || 0;

    if (!title && !ing && !energy) {
      $("cSelfResultBody").innerHTML = `<div class="empty-hint">请先在左侧选择照片并手动填入配料与每 100g 营养数值，或点击「加载自查示例」查看演示效果。</div>`;
      return;
    }

    const ingArr = splitIngredients(ing);
    const top3 = ingArr.slice(0, 3).join("、") || "待填入配料表";

    $("cSelfResultBody").innerHTML = `
      <div style="margin-bottom:10px;">
        <span class="badge ${state.cSelfMode === "sample" ? "badge-amber" : "badge-celadon"}">
          ${state.cSelfMode === "sample" ? "模拟自查示例" : "个人临时自查（不改动工坊卡）"}
        </span>
        <h3 style="margin:6px 0 4px;font-family:var(--font-serif);font-size:19px;">${escapeHtml(title || "未命名包装样本")}</h3>
      </div>

      <div style="margin-bottom:12px;font-size:13.5px;">
        <div><strong>配料前三位：</strong><span style="color:var(--celadon);font-weight:600;">${escapeHtml(top3)}</span></div>
        <div style="font-size:12.5px;color:var(--ink-muted);margin-top:3px;">完整配料：${escapeHtml(ing || "未填写")}</div>
      </div>

      <div class="allergen-strip" style="grid-template-columns:1fr;">
        <div class="allergen-box explicit">
          <strong style="color:var(--seal);">● 明确标示含有</strong>
          ${escapeHtml(exp || "未填入（请核对包装配料表）")}
        </div>
        <div class="allergen-box may">
          <strong style="color:var(--amber);">● 标签提示可能含有</strong>
          ${escapeHtml(may || "未填入")}
        </div>
        <div class="allergen-box unknown">
          <strong style="color:var(--ink-muted);">● 未列出致敏原提示</strong>
          仅根据您当前输入整理，未识别到不代表绝对不含。
        </div>
      </div>

      ${
        energy > 0
          ? renderPortionBlock(
              { energyKj: energy, proteinG: protein, fatG: fat, carbG: carb, sodiumMg: sodium },
              pieceW,
              "self"
            )
          : `<div class="notice-bar" style="margin-top:10px;">填入每 100g 能量（kJ）后，将在此自动按一块重量换算能量与营养占比。</div>`
      }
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
      sw.addEventListener("change", () => {
        $("cPieceWeight").value = Math.max(1, Number(sw.value) || 50);
        renderConsumerSelfResult();
      });
    }
  }

  // ===================== 事件绑定与初始化 =====================
  function init() {
    // 顶部导航
    document.querySelectorAll(".nav-tab").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.view));
    });
    $("brandHome").addEventListener("click", () => switchView("overview"));

    // 首页入口按钮
    $("btnHeroWorkshop").addEventListener("click", () => switchView("workshop"));
    $("btnHeroConsumer").addEventListener("click", () => switchView("consumer"));
    $("btnBottomWorkshop").addEventListener("click", () => switchView("workshop"));
    $("btnBottomConsumer").addEventListener("click", () => switchView("consumer"));
    $("btnCaseToWorkshop").addEventListener("click", () => {
      switchView("workshop");
      loadWorkshopSample();
    });
    $("btnCaseToConsumer").addEventListener("click", () => {
      switchView("consumer");
      switchConsumerSubTab("card");
    });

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
    $("foodModal").addEventListener("click", (e) => {
      if (e.target === $("foodModal")) closeFoodModal();
    });

    // 工坊端事件
    $("btnWsLoadSample").addEventListener("click", loadWorkshopSample);
    $("btnWsReset").addEventListener("click", resetWorkshopForm);
    $("wsFileInput").addEventListener("change", (e) => handleWorkshopUpload(e.target.files[0]));
    $("btnGenerateCard").addEventListener("click", generateWorkshopCard);
    $("btnDownloadReport").addEventListener("click", downloadWorkshopReport);
    $("btnSwitchToConsumerCard").addEventListener("click", () => {
      switchView("consumer");
      switchConsumerSubTab("card");
    });

    // 工坊表单实时监听
    const wsInputs = $("view-workshop").querySelectorAll("input, textarea, select");
    wsInputs.forEach((el) => {
      if (el.type === "file") return;
      el.addEventListener("input", evaluateWorkshopRules);
      el.addEventListener("change", evaluateWorkshopRules);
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
      el.addEventListener("change", renderConsumerSelfResult);
    });

    // 初始渲染
    renderAtlas();
    updateOverviewCardStatus();
    renderConsumerCardView();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
