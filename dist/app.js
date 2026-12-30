const $ = (s) => document.querySelector(s),
  modal = $("dialog"),
  q = $("#query");
let db = { zh: false, saved: [], mine: [], personal: [] },
  page = 0,
  bank = "",
  category = 0,
  sort = 0;
try {
  Object.assign(db, JSON.parse(localStorage.perkfolio || "{}"));
} catch {}
const t = (en, zh) => (db.zh ? zh : en);
const esc = (x) =>
  String(x ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
function persist() {
  try {
    localStorage.perkfolio = JSON.stringify(db);
  } catch {
    alert(
      t(
        "Storage unavailable. Changes will last only until reload.",
        "存储不可用，刷新后更改将丢失。",
      ),
    );
  }
}
const paths = {
  book: "M6 3h12q1 0 1 1v17l-7-5-7 5V4q0-1 1-1Z",
  plus: "M12 5v14M5 12h14",
  close: "M6 6l12 12M6 18 18 6",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20",
  search: "M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5",
  card: "M4 5h16q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2M2 10h20M6 15h3",
};
const icon = (key, n = 19) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[key]}"/></svg>`;
const marks = new Map([
  [
    "Uber",
    ["black", '<span style="font-size:18px;font-weight:500">Uber</span>'],
  ],
  [
    "DoorDash",
    [
      "#ff3414",
      '<svg width="34" viewBox="0 0 36 22"><path fill="white" d="M1 2h23a9 9 0 0 1 0 18h-9l-5-6h14a3 3 0 0 0 0-6H6Z"/></svg>',
    ],
  ],
  [
    "Hilton",
    [
      "#06377d",
      '<span style="font: bold 15px Georgia;letter-spacing:-.7px">Hilton</span>',
    ],
  ],
  ["lululemon", ["#d31334", '<span style="font:32px Georgia">Ω</span>']],
  [
    "Citi Travel",
    [
      "#08477f",
      '<span style="border-top:3px solid #ff4438;border-radius:50%;line-height:1">citi</span>',
    ],
  ],
  ["Lyft", ["#ff00b6", "lyft"]],
  ["Dunkin’", ["#ff7417", "D’"]],
  ["StubHub", ["#4514be", "SH"]],
  [
    "Delta Stays",
    ["#092a53", '<span style="color:#ff3147;font-size:28px">▲</span>'],
  ],
  ["Resy", ["#e73520", "R"]],
  ["Peloton", ["#141414", "P"]],
  ["CLEAR+", ["#174abf", "C+"]],
  ["Chase Travel", ["#0064ab", "C"]],
]);
function mark(name) {
  const [bg, body] = marks.get(name) || ["#197259", esc(Array.from(name)[0])];
  return `<span class="mark" style="--bg:${bg}">${body}</span>`;
}
const label = (k) =>
  k === "amex"
    ? "Amex Offers"
    : k === "chase"
      ? "Chase Offers"
      : cards[k].join(" ");
const issuer = (k) =>
  k === "amex" ? "Amex" : k === "chase" ? "Chase" : cards[k][0];
const originNote = (o) =>
  o.user
    ? t("Personal · Entered by you", "个人 · 自行录入")
    : (o.targeted
        ? t("Targeted · Check eligibility", "定向 · 请确认资格")
        : t("Card benefit", "卡片权益")) +
      " · " +
      t("Checked ", "核对于 ") +
      new Date(o.checked).toISOString().slice(0, 10) +
      " UTC";
const bottom = (k) =>
  `<div class="row bottom"><i class="mini ${issuer(k)} ${k}"></i>${label(k)}</div>`;
const cats = () =>
  t(
    [
      "All categories",
      "Travel",
      "Dining",
      "Shopping",
      "Entertainment",
      "Other",
    ],
    ["所有类别", "旅行", "餐饮", "购物", "娱乐", "其他"],
  );
const options = (list, v) =>
  list
    .map(
      (name, i) =>
        `<option value="${i}" ${i === v ? "selected" : ""}>${name}</option>`,
    )
    .join("");
const pages = () =>
  t(["Discover", "Saved", "My cards"], ["发现", "已收藏", "我的卡"]);
const all = () => db.personal.concat(publicItems());
const expired = (o) => o.end && new Date(o.end + "T23:59:59.999") < new Date();
const title = (o) => esc(t(o.en, o.zh));
const subtitle = (o) =>
  o.user
    ? o.end
      ? t("Ends ", "截止 ") + o.end
      : t("Personal offer", "个人优惠")
    : esc(t(o.sub, o.cn));
const saved = (o) => db.saved.includes(o.id);
function toggle(o) {
  db.saved = saved(o)
    ? db.saved.filter((i) => i !== o.id)
    : db.saved.concat(o.id);
  persist();
  list();
}
function reset() {
  kind = 0;
  bank = "";
  category = sort = 0;
  q.value = "";
  render();
}
function render() {
  document.documentElement.lang = t("en", "zh-CN");
  document.title = "Perkfolio · " + pages()[page];
  $("nav").innerHTML = pages()
    .map(
      (v, i) => `<button class="${i === page ? "active" : ""}">${v}</button>`,
    )
    .join("");
  $("nav")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          page = i;
          reset();
        }),
    );
  $("#lang").innerHTML = icon("globe") + t("中文", "EN");
  $("#add").innerHTML = icon("plus") + t("Add offer", "添加优惠");
  $("h1").textContent = [
    t("Card offers", "信用卡优惠"),
    t("Saved offers", "已收藏的优惠"),
    pages()[2],
  ][page];
  $("#intro").textContent = [
    t(
      "Explore public offers and benefits. Check eligibility with your bank.",
      "浏览公开优惠与权益，资格请以银行账户为准。",
    ),
    t(
      "Bookmarks and personal offers on this device.",
      "本设备收藏的权益和个人优惠。",
    ),
    t("Browse offers for the cards in your wallet.", "查看已选信用卡的优惠。"),
  ][page];
  $("#search span").innerHTML = icon("search", 22);
  q.placeholder = t(
    "Search merchants, cards, or offers",
    "搜索商家、信用卡或优惠",
  );
  q.setAttribute("aria-label", q.placeholder);
  $("#filters").innerHTML =
    ["", "Chase", "Amex", "Citi"]
      .map(
        (b) =>
          `<button class="chip ${b === bank ? "active" : ""}" data-bank="${b}">${b || t("All banks", "全部银行")}</button>`,
      )
      .join("") +
    `<select aria-label="${cats()[0]}">${options(cats(), category)}</select>`;
  $("#filters select").onchange = (e) => {
    category = +e.target.value;
    list();
  };
  document.querySelectorAll(".chip").forEach(
    (b) =>
      (b.onclick = () => {
        bank = b.dataset.bank;
        render();
      }),
  );
  $("footer").innerHTML =
    `<span>${t("U.S. card benefits · Confirm eligibility and terms with your issuer.", "美国信用卡权益 · 请向发卡行确认资格和条款。")}</span><button>${t("Sources & privacy", "数据来源与隐私")}</button>`;
  $("footer button").onclick = about;
  list();
}
function list() {
  statusLine();
  const search = q.value.toLowerCase().trim().split(/\s+/);
  let items = all().filter(
    (o) =>
      (page === 1 ? saved(o) : !expired(o)) &&
      (page !== 0 ||
        !kind ||
        (kind === 1
          ? o.targeted
          : kind === 2
            ? !o.user && !o.targeted
            : o.user)) &&
      (page !== 2 || db.mine.includes(o.card)) &&
      (!bank || issuer(o.card) === bank) &&
      (!category || o.category === category) &&
      search.every((term) =>
        [
          o.name,
          o.en,
          o.zh,
          o.sub,
          o.cn,
          o.card,
          label(o.card),
          o.card === "plat" ? "platnum" : "",
          cats()[o.category],
        ]
          .join(" ")
          .toLowerCase()
          .includes(term),
      ),
  );
  if (sort === 1) items.sort((a, b) => a.name.localeCompare(b.name));
  if (sort === 2)
    items.sort((a, b) => (a.end || "9999").localeCompare(b.end || "9999"));
  $("#summary").innerHTML =
    `<h2>${t(items.length + " offer" + (items.length === 1 ? "" : "s"), items.length + " 项优惠")}</h2>${page === 2 ? '<button id="manage">' + icon("card") + t("Manage cards", "管理卡片") + " (" + db.mine.length + ")</button>" : '<select aria-label="' + t("Sort", "排序") + '">' + options(t(["Featured", "Merchant A–Z", "Expiring soon"], ["精选推荐", "商家名称", "即将到期"]), sort) + "</select>"}`;
  if (page === 2) $("#manage").onclick = manage;
  else
    $("#summary select").onchange = (e) => {
      sort = +e.target.value;
      list();
    };
  $("#grid").innerHTML = items
    .map(
      (o) =>
        `<article><div class="row">${mark(o.name)}<button class="merchant">${esc(o.name)}</button><button class="book ${saved(o) ? "on" : ""}" aria-label="${esc(o.name)} · ${saved(o) ? t("Unsave", "取消收藏") : t("Save", "收藏")}" aria-pressed="${saved(o)}">${icon("book", 23)}</button></div><strong>${title(o)}</strong><div class="sub">${expired(o) ? t("Expired · ", "已过期 · ") : ""}${subtitle(o)}${o.active ? t(" · Activated", " · 已激活") : ""}</div>${bottom(o.card)}<small class="provenance">${originNote(o)}</small></article>`,
    )
    .join("");
  document.querySelectorAll("article").forEach((el, i) => {
    el.querySelector(".merchant").onclick = () => detail(items[i]);
    el.querySelector(".book").onclick = () => toggle(items[i]);
  });
  if (!items.length) {
    let setup = page === 2 && !db.mine.length,
      empty = page === 1 && !db.saved.length;
    $("#grid").innerHTML =
      `<div class="empty"><h2>${setup ? t("Which cards do you use?", "你使用哪些卡？") : empty ? t("No saved offers yet", "还没有收藏") : page === 1 && !all().some(saved) ? t("Saved offers are no longer listed or awaiting verification", "收藏的优惠已下架或正在等待核对") : t("No matching offers", "没有匹配的优惠")}</h2><button>${setup ? t("Choose cards", "选择卡片") : empty ? t("Discover offers", "浏览优惠") : t("Clear filters", "清除筛选")}</button></div>`;
    $(".empty button").onclick = setup
      ? manage
      : () => {
          if (empty) page = 0;
          reset();
        };
  }
}
function show(html) {
  modal.innerHTML =
    '<button class="close" aria-label="' +
    t("Close", "关闭") +
    '">' +
    icon("close", 23) +
    "</button>" +
    html;
  $(".close").onclick = () => modal.close();
  modal.showModal();
  modal.scrollTop = 0;
}
function detail(o) {
  show(
    `<div class="row">${mark(o.name)}<h2>${esc(o.name)}</h2></div><strong>${title(o)}</strong>${subtitle(o)}${bottom(o.card)}<small class="provenance">${originNote(o)}</small><p>${esc(t(o.terms, o.termsCN))}</p>${o.user ? '<button class="secondary" id="edit">' + t("Edit personal offer", "编辑个人优惠") + "</button>" : `<a href="${links[o.card]}" target="_blank" rel="noopener noreferrer">${t("Open issuer page", "查看发卡行页面")}</a>`}${o.targeted ? '<button class="secondary" id="copy">' + t("Record on my card", "记录到我的卡") + "</button>" : ""}<button class="primary" id="save">${saved(o) ? t("Remove from saved", "取消收藏") : t("Save offer", "收藏优惠")}</button>${o.user ? '<button class="danger">' + t("Delete offer", "删除优惠") + "</button>" : ""}`,
  );
  if (o.targeted)
    $("#copy").onclick = () =>
      add({
        name: o.name,
        bank: issuer(o.card),
        category: o.category,
        end: o.end,
        en: t(o.en, o.zh),
        terms: t(o.sub, o.cn) + " · " + t(o.terms, o.termsCN),
      });
  $("#save").onclick = () => {
    toggle(o);
    modal.close();
  };
  if (o.user) {
    $("#edit").onclick = () => add(o);
    $(".danger").onclick = () => {
      if (confirm(t("Delete this offer?", "删除这项优惠？"))) {
        db.personal = db.personal.filter((x) => x.id !== o.id);
        db.saved = db.saved.filter((id) => id !== o.id);
        persist();
        modal.close();
        list();
      }
    };
  }
}
function manage() {
  show(
    `<h2>${t("Choose cards", "选择卡片")}</h2><p>${t("Only card names are stored on this device.", "仅在本设备保存卡片名称。")}</p>${Object.keys(
      cards,
    )
      .map(
        (k) =>
          `<label class="check"><input type="checkbox" value="${k}" ${db.mine.includes(k) ? "checked" : ""}>${label(k)}</label>`,
      )
      .join(
        "",
      )}<button class="primary">${t("Show offers", "查看优惠")}</button>`,
  );
  $("dialog .primary").onclick = () => {
    db.mine = Array.from(modal.querySelectorAll(":checked"), (el) => el.value);
    persist();
    modal.close();
    reset();
  };
}
function add(o = {}) {
  show(`<h2>${o.id ? t("Edit offer", "编辑优惠") : t("Add offer", "添加优惠")}</h2><p>${t("Saved on this device. Leave out card numbers and account details.", "仅存于此设备。请勿输入卡号和账户信息。")}</p><form>
 <label>${t("Merchant", "商家")}<input required maxlength="100" name="merchant" placeholder="Best Buy" value="${esc(o.name)}"></label>
 <label>${t("Card", "信用卡")}<select name="card">${Object.keys(cards)
   .filter((k) => !o.bank || issuer(k) === o.bank)
   .map(
     (k) =>
       `<option value="${k}" ${k === (o.card || db.mine[0]) ? "selected" : ""}>${label(k)}</option>`,
   )
   .join("")}</select></label>
 <label>${t("Offer", "优惠")}<input name="offer" required maxlength="90" placeholder="${t("Spend $100, get $20 back", "满 $100 返 $20")}" value="${esc(o.en)}"></label>
 <label>${t("Category", "类别")}<select name="cat">${options(cats().slice(1), (o.category || 5) - 1)}</select></label>
 <label>${t("Expires (optional)", "截止日期（选填）")}<input type="date" name="end" value="${esc(o.end)}"></label>
 <label>${t("Terms (optional)", "条款（选填）")}<textarea name="terms" maxlength="1200">${esc(o.terms)}</textarea></label>
 <label class="check"><input name="active" type="checkbox" ${o.active ? "checked" : ""}>${t("Already activated with my bank", "我已在银行激活")}</label>
 <button class="primary">${t("Save offer", "保存优惠")}</button></form>`);
  $("form").onsubmit = (e) => {
    e.preventDefault();
    let f = Object.fromEntries(new FormData(e.target));
    if (!f.merchant.trim() || !f.offer.trim())
      return alert(t("Enter a merchant and an offer.", "请输入商家和优惠。"));
    const id = o.id || crypto.randomUUID();
    db.personal = [
      {
        user: true,
        id,
        name: f.merchant.trim(),
        card: f.card,
        category: +f.cat + 1,
        en: f.offer,
        zh: f.offer,
        terms: f.terms,
        termsCN: f.terms,
        end: f.end,
        active: !!f.active,
      },
      ...db.personal.filter((x) => x.id !== id),
    ];
    if (!db.saved.includes(id)) db.saved.push(id);
    if (!db.mine.includes(f.card)) db.mine.push(f.card);
    persist();
    modal.close();
    page = 1;
    reset();
  };
}
function about() {
  show(
    `<h2>${t("Sources & privacy", "数据来源与隐私")}</h2><p>${t("Daily checks compare selected benefit terms with issuer pages and import supported public Amex and Chase offers. Unmatched benefits are hidden. After 36 hours without a fresh check, public results are hidden. Only your bank can confirm eligibility.", "每日检查部分权益条款，并导入支持的 Amex 和 Chase 公开商家优惠。未匹配或超过 36 小时未更新的结果将隐藏。请向银行核实资格。")}</p><p>${t("Add targeted bank offers manually. Saving does not activate an offer. We never connect to your bank.", "定向优惠需手动添加。收藏不会激活优惠。本站不连接银行账户。")}</p><p>${t("Cards, bookmarks and personal offers stay in this browser. Clearing site data removes them. Anyone using this browser profile can see them.", "卡片、收藏和个人优惠保存在本浏览器。清除网站数据后记录将丢失。使用同一浏览器配置的人也可查看。")}</p>${report()}`,
  );
  $("#retry").onclick = () => {
    modal.close();
    loadFeed();
  };
}
$("#logo").onclick = () => {
  page = 0;
  reset();
};
$("#lang").onclick = () => {
  db.zh = !db.zh;
  persist();
  render();
};
$("#add").onclick = () => add();
q.oninput = list;
render();

if (typeof fetch === "function") {
  loadFeed();
  setInterval(loadFeed, 3600000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      list();
      loadFeed();
    }
  });
}
