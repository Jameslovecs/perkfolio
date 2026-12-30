// Untrusted remote data is limited to checked identifiers and merchant fields.
// Issuer URLs, wallet state and card definitions never come from the feed.
const feedURL =
  "https://raw.githubusercontent.com/Jameslovecs/perkfolio/main/dist/feed.json";
const ttl = 36 * 3600000;
let feed,
  feedState = "loading",
  kind = 0;
const fresh = (stamp) =>
  Date.now() - Date.parse(stamp) < ttl &&
  Date.parse(stamp) <= Date.now() + 300000;
const fmt = (stamp) =>
  new Date(stamp).toLocaleString(t("en-US", "zh-CN"), {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
function merchantOffer(key, row, checked) {
  const { name, amount, minimum, end, limit } = row;
  if (
    typeof name !== "string" ||
    !name.trim() ||
    name.length > 100 ||
    !/^(\$[\d.,]+|[\d.]+%)$/.test(amount)
  )
    return null;
  const amex = key === "amex";
  if (
    amex &&
    (!/^\$[\d,]+$/.test(minimum) ||
      !Number.isInteger(limit) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
      !Date.parse(end))
  )
    return null;
  const category =
    {
      Turo: 1,
      SeatGeek: 4,
      "YouTube TV": 4,
      "Little Caesars": 2,
      "Guardian Bikes - Bikes for Kids": 3,
      CLEARSTEM: 3,
      "Jack Rogers - Women's Footwear": 3,
    }[name] || 5;
  return {
    id: [key, name, amount, minimum, end, limit].join("|"),
    name,
    card: key,
    category,
    checked,
    targeted: true,
    end: amex ? end : undefined,
    en: amex
      ? amount + " back on " + minimum + "+"
      : "Up to " + amount + " back",
    zh: amex ? "满 " + minimum + " 返 " + amount : "最高返 " + amount,
    sub: amex
      ? "Ends " + end + " · Limit " + limit
      : "Check your account for dates and terms",
    cn: amex
      ? "截止 " + end + " · 限 " + limit + " 次"
      : "请登录账户查看日期和条款",
    terms: amex
      ? "Only selected accounts qualify. Find this offer in Amex Offers, add it to your card before spending, and confirm eligible purchases, merchant website and exclusions."
      : "Chase features this headline publicly. Your account determines eligibility, minimum spend, limits and expiration. Check Chase Offers and activate before paying.",
    termsCN: amex
      ? "仅限受邀账户。消费前请在 Amex Offers 中找到并激活优惠，核对适用消费、商家网址和排除条款。"
      : "Chase 公开展示此优惠。请在账户中确认资格、门槛、上限和到期日，付款前激活。",
  };
}
function publicItems() {
  if (!feed || !fresh(feed.updated)) return [];
  const items = [];
  for (const key of ["amex", "chase"]) {
    const s = feed.sources[key];
    if (s?.status === "ok" && fresh(s.checked))
      for (const row of s.offers) {
        const item = merchantOffer(key, row, s.checked);
        if (item) items.push(item);
      }
  }
  const fixed = catalog
    .filter((o) => {
      const s = feed.sources[o.card];
      return s && fresh(s.checked) && s.matched.includes(o.id);
    })
    .map((o) => ({ ...o, checked: feed.sources[o.card].checked }));
  return [...items, ...fixed];
}
function validFeed(data) {
  return (
    data &&
    Number.isFinite(Date.parse(data.updated)) &&
    Date.parse(data.updated) <= Date.now() + 300000 &&
    Object.keys(links).every((k) => {
      const s = data.sources?.[k];
      return (
        s &&
        ["ok", "changed", "unavailable"].includes(s.status) &&
        Array.isArray(s.matched) &&
        Array.isArray(s.offers) &&
        s.offers.every(
          (x) =>
            x && typeof x.name === "string" && typeof x.amount === "string",
        ) &&
        (s.status === "unavailable" || Number.isFinite(Date.parse(s.checked)))
      );
    })
  );
}
function useFeed(data, state) {
  if (!validFeed(data)) throw Error("Invalid issuer data");
  if (!feed || Date.parse(data.updated) >= Date.parse(feed.updated)) {
    feed = data;
    feedState = state;
  }
  list();
}
async function loadFeed() {
  const read = async (url) => {
    const res = await fetch(url, {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) throw Error("Feed unavailable");
    return res.json();
  };
  if (!feed) {
    try {
      useFeed(JSON.parse(localStorage.getItem("issuerFeed")), "cached");
    } catch {}
    try {
      useFeed(await read("feed.json"), "snapshot");
    } catch {}
  }
  try {
    useFeed(await read(feedURL), "live");
    try {
      localStorage.setItem("issuerFeed", JSON.stringify(feed));
    } catch {}
  } catch {
    feedState = "offline";
    list();
  }
}
function statusLine() {
  const stale = !feed || !fresh(feed.updated);
  const count = Object.keys(links).filter(
    (k) => feed?.sources[k]?.status === "ok",
  ).length;
  const status =
    feedState === "loading"
      ? t("Checking issuers…", "正在检查来源…")
      : stale
        ? t(
            "Refresh overdue · Public results hidden",
            "更新已逾期 · 公开结果已隐藏",
          )
        : (feedState === "live" ? "" : t("Snapshot · ", "快照 · ")) +
          t("Last check ", "上次检查 ") +
          fmt(feed.updated) +
          " · " +
          count +
          "/" +
          Object.keys(links).length +
          t(" sources matched", " 个来源匹配");
  $("#health").textContent = status;
  $("#health").className =
    stale || count !== Object.keys(links).length ? "warn" : "";
  $("#health").onclick = about;
  $("#types").innerHTML =
    page === 0
      ? t(
          ["All", "Merchant offers", "Card benefits", "Personal"],
          ["全部", "商家优惠", "卡片权益", "个人"],
        )
          .map(
            (n, i) =>
              '<button aria-pressed="' + (i === kind) + '">' + n + "</button>",
          )
          .join("")
      : "";
  document.querySelectorAll("#types button").forEach(
    (btn, i) =>
      (btn.onclick = () => {
        kind = i;
        list();
      }),
  );
}
function report() {
  return (
    '<button class="secondary" id="retry">' +
    t("Refresh data", "刷新数据") +
    "</button>" +
    Object.keys(links)
      .map((k) => {
        const s = feed?.sources[k],
          name =
            k === "amex"
              ? "Amex Offers"
              : k === "chase"
                ? "Chase Offers"
                : label(k);
        const info = !fresh(s?.checked)
          ? t("Unavailable or stale", "不可用或已逾期")
          : s.status === "changed"
            ? t("Some terms unmatched", "部分条款未匹配")
            : t("Matched", "已匹配");
        return (
          '<div class="source"><a target="_blank" rel="noopener noreferrer" href="' +
          links[k] +
          '">' +
          name +
          "</a><br><small>" +
          info +
          (s?.checked ? " · " + fmt(s.checked) : "") +
          "</small></div>"
        );
      })
      .join("")
  );
}
