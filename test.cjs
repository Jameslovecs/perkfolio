const { JSDOM } = require("jsdom"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
const rules = JSON.parse(fs.readFileSync("rules.json", "utf8"));
const now = new Date().toISOString();
const fixture = {
  updated: now,
  sources: Object.fromEntries(
    Object.entries(rules).map(([key, r]) => [
      key,
      {
        status: "ok",
        checked: now,
        matched: Object.keys(r.checks).map((name) => name + key),
        offers: [],
      },
    ]),
  ),
};
fixture.sources.chase.offers = [{ name: "Example Store", amount: "5%" }];
function start(data, feed = fixture) {
  const read = (f) => fs.readFileSync("dist/" + f, "utf8");
  const { window: w } = new JSDOM(read("index.html"), {
    url: "https://example.org/",
    runScripts: "outside-only",
  });
  if (data) w.localStorage.perkfolio = data;
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  w.confirm = () => true;
  w.eval(
    read("data.js") +
      "\n" +
      read("live.js") +
      "\n" +
      read("app.js") +
      "\nuseFeed(" +
      JSON.stringify(feed) +
      ",'live');",
  );
  return w;
}
let w = start();
const el = (s) => w.document.querySelector(s),
  click = (s) => el(s).click(),
  count = (n) => assert.equal(w.document.querySelectorAll("article").length, n);
const search = (value) => {
  el("input").value = value;
  el("input").oninput();
};
count(23);
click("#health");
assert.equal(w.document.querySelectorAll(".source").length, 14);
click(".close");
click("#types button:nth-child(2)");
count(1);
click(".merchant");
click("#copy");
assert.equal(el("form").elements.merchant.value, "Example Store");
assert.ok(
  [...el("form").elements.card.options].every((o) =>
    o.text.startsWith("Chase"),
  ),
);
click(".close");
click("#logo");
search("uber");
count(2);
click(".merchant");
assert.match(el("dialog a").href, /americanexpress/);
click("#save");
click("nav button:nth-child(2)");
count(1);
click("#logo");
click('[data-bank="Citi"]');
count(2);
click("#lang");
assert.equal(el("h1").textContent, "信用卡优惠");
click("#add");
const form = el("form").elements;
form.merchant.value = "Test <img>";
form.offer.value = "10% back";
form.card.value = "quest";
form.active.checked = true;
el("form").requestSubmit();
count(2);
assert.equal(el("img"), null);
w = start(w.localStorage.perkfolio);
click("nav button:last-child");
count(3);
assert.match(el(".bottom").textContent, /United Quest/);
click(".merchant");
click("#edit");
el("form").elements.offer.value = "20% back";
el("form").requestSubmit();
assert.equal(el("strong").textContent, "20% back");
click(".merchant");
click(".danger");
count(1);
click(".book");
count(0);
click("#logo");
search("csp");
count(3);
console.log(
  "Passed catalog, search, issuer filter, issuer link, bookmarks, Chinese, safe personal entry, reload, wallet, edit and delete",
);

w = start(null, { ...fixture, updated: "2020-01-01T00:00:00Z" });
count(0);
assert.match(el("#health").textContent, /overdue/);
const snapshot = JSON.parse(fs.readFileSync("dist/feed.json", "utf8"));
const rulesByKey = Object.entries(rules);
for (const [key, rule] of rulesByKey) {
  assert.ok(snapshot.sources[key]);
  assert.ok(fs.readFileSync("dist/data.js", "utf8").includes(rule.url));
}
if (process.env.CHECK_LIVE) {
  const actual=JSON.parse(fs.readFileSync(process.env.CHECK_LIVE,'utf8'));
  w=start(null,actual);
  console.log(el("#health").textContent);
  assert.ok(el("#health").textContent.includes("14/14"));
  click("#types button:nth-child(2)");
  count(actual.sources.chase.offers.length + actual.sources.amex.offers.length);
  click(".merchant");
  assert.equal(el("dialog a").href,rules.amex.url);
  click(".close");
  click("#types button:nth-child(3)");
  count(22);
}
