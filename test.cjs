const { JSDOM } = require("jsdom"),
  fs = require("node:fs"),
  assert = require("node:assert/strict");
function start(data) {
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
  w.eval(read("data.js") + "\n" + read("app.js"));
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
count(15);
search("uber");
count(2);
click(".merchant");
assert.match(el("dialog a").href, /americanexpress/);
click("#save");
click("nav button:nth-child(2)");
count(1);
click("#logo");
click('[data-bank="Citi"]');
count(1);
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
count(1);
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
