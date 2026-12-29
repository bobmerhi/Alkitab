const books = {
  quran: { label: "القرآن · العربية", language: "ar", direction: "rtl", roots: [] },
  torah: { label: "التوراة · العبرية", language: "he", direction: "rtl", roots: [] },
  gospel: { label: "الإنجيل · اليونانية", language: "el", direction: "ltr", roots: [] }
};
let activeBook = "quran";
let selectedRoot = null;
const list = document.querySelector("#root-list");
const detail = document.querySelector("#root-detail");
const search = document.querySelector("#root-search");
const count = document.querySelector("#result-count");
const label = document.querySelector("#book-label");

// Buckwalter is retained as the source form; this map is display-only transliteration.
const bw = {
  "'":"ء", "|":"آ", ">":"أ", "&":"ؤ", "<":"إ", "}":"ئ", "A":"ا", "b":"ب", "p":"ة",
  "t":"ت", "v":"ث", "j":"ج", "H":"ح", "x":"خ", "d":"د", "*":"ذ", "r":"ر", "z":"ز",
  "s":"س", "$":"ش", "S":"ص", "D":"ض", "T":"ط", "Z":"ظ", "E":"ع", "g":"غ", "f":"ف",
  "q":"ق", "k":"ك", "l":"ل", "m":"م", "n":"ن", "h":"ه", "w":"و", "Y":"ى", "y":"ي",
  "a":"َ", "u":"ُ", "i":"ِ", "~":"ّ", "o":"ْ", "F":"ً", "N":"ٌ", "K":"ٍ"
};
bw[String.fromCharCode(96)] = "ٰ";
function toArabic(value) {
  return [...(value || "")].map(char => bw[char] ?? char).join("");
}
function parseQac(text) {
  const roots = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith("#") || line.startsWith("LOCATION")) continue;
    const cols = line.split("\t");
    if (cols.length < 4) continue;
    const [location, form, tag, features] = cols;
    const rootMatch = features.match(/(?:^|\|)ROOT:([^|]+)/);
    if (!rootMatch) continue;
    const rawRoot = rootMatch[1];
    const loc = location.match(/^\((\d+):(\d+):(\d+):(\d+)\)$/);
    if (!loc) continue;
    const key = rawRoot; // Preserve exact, case-sensitive corpus root identity.
    if (!roots.has(key)) roots.set(key, { root: toArabic(rawRoot), source_root: rawRoot, root_system: "arabic", forms: new Map(), occurrenceSet: new Set() });
    const item = roots.get(key);
    const wordLocation = loc[1] + ":" + loc[2] + ":" + loc[3];
    item.occurrenceSet.add(wordLocation);
    if (!item.forms.has(form)) item.forms.set(form, { form: toArabic(form), source_form: form, locations: new Set() });
    item.forms.get(form).locations.add(wordLocation);
  }
  return [...roots.values()].map(item => ({
    root: item.root,
    source_root: item.source_root,
    root_system: item.root_system,
    occurrence_count: item.occurrenceSet.size,
    forms: [...item.forms.values()].map(form => ({
      form: form.form,
      source_form: form.source_form,
      occurrences: [...form.locations].sort()
    })).sort((a,b) => a.form.localeCompare(b.form, "ar")),
    occurrences: [...item.occurrenceSet].sort((a,b) => {
      const aa=a.split(":").map(Number), bb=b.split(":").map(Number);
      return aa[0]-bb[0] || aa[1]-bb[1] || aa[2]-bb[2];
    })
  })).sort((a,b) => a.root.localeCompare(b.root, "ar") || a.source_root.localeCompare(b.source_root));
}
function render() {
  const book = books[activeBook];
  const term = search.value.trim().toLocaleLowerCase();
  const roots = book.roots.filter(item => [item.root, item.source_root || "", ...(item.forms || []).flatMap(x => [x.form, x.source_form || ""])].join(" ").toLocaleLowerCase().includes(term));
  label.textContent = book.label;
  count.textContent = roots.length + " جذر";
  list.replaceChildren();
  if (!roots.length) {
    const empty = document.createElement("p");
    empty.className = "empty-list";
    empty.textContent = activeBook === "quran"
      ? "لم تُحمّل بيانات الجذور بعد. سنضيف corpus موثقاً مع حفظ مصدر كل تحليل."
      : "هذا القسم جاهز لبنية الجذور الأصلية. لم تُضف بيانات بعد.";
    list.append(empty);
  }
  roots.forEach(item => {
    const button = document.createElement("button");
    button.className = "root-item" + (selectedRoot === item.source_root ? " selected" : "");
    button.type = "button";
    const name = document.createElement("span");
    name.textContent = item.root;
    const meta = document.createElement("small");
    meta.textContent = (item.occurrence_count ?? "—") + " ورود";
    button.append(name, meta);
    button.addEventListener("click", () => { selectedRoot = item.source_root; showRoot(item); render(); });
    list.append(button);
  });
  if (!selectedRoot || !roots.some(item => item.source_root === selectedRoot)) showEmpty();
}
function showEmpty() {
  detail.className = "empty-detail";
  detail.replaceChildren();
  const symbol = document.createElement("div"); symbol.className = "empty-symbol"; symbol.textContent = "جذر";
  const heading = document.createElement("h3"); heading.textContent = "اختر جذراً لعرض تفاصيله";
  const para = document.createElement("p"); para.textContent = "ستظهر هنا صيغ الكلمات المشتقة ومواضع ورودها عند إضافة بيانات corpus الموثقة.";
  detail.append(symbol, heading, para);
}
function showRoot(item) {
  detail.className = "";
  detail.replaceChildren();
  const root = document.createElement("div"); root.className = "detail-root"; root.textContent = item.root;
  const raw = document.createElement("p"); raw.className = "detail-meta"; raw.textContent = "رمز الجذر في المصدر: " + item.source_root;
  const meta = document.createElement("p"); meta.className = "detail-meta"; meta.textContent = "عدد مواضع الكلمات: " + item.occurrence_count;
  const heading = document.createElement("h3"); heading.textContent = "الكلمات والصيغ الواردة";
  const forms = document.createElement("div"); forms.className = "form-list";
  for (const form of item.forms || []) {
    const row = document.createElement("div"); row.className = "form-row";
    const word = document.createElement("strong"); word.textContent = form.form;
    const source = document.createElement("small"); source.textContent = form.source_form;
    const places = document.createElement("small"); places.textContent = (form.occurrences || []).length + " موضع";
    row.append(word, source, places); forms.append(row);
  }
  const placesHeading = document.createElement("h3"); placesHeading.textContent = "المواضع (سورة:آية:كلمة)";
  const places = document.createElement("p"); places.className = "detail-meta"; places.textContent = (item.occurrences || []).join(" · ");
  detail.append(root, raw, meta, heading, forms, placesHeading, places);
}
document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => {
  activeBook = button.dataset.book; selectedRoot = null;
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab === button));
  search.value = ""; render();
}));
search.addEventListener("input", render);
async function loadRootData() {
  try {
    const response = await fetch("https://raw.githubusercontent.com/bnjasim/quranic-corpus/master/quranic-corpus-morphology-0.4.txt");
    if (!response.ok) throw new Error("Quranic Arabic Corpus source unavailable (" + response.status + ")");
    const corpus = await response.text();
    books.quran.roots = parseQac(corpus);
    console.info("Loaded Quranic Arabic Corpus v0.4:", books.quran.roots.length, "distinct source roots");
  } catch (error) {
    console.error("Al-Kitab corpus load failed:", error);
    const message = document.createElement("p");
    message.className = "empty-list";
    message.textContent = "تعذّر تحميل مصدر الجذور حالياً. أعد المحاولة لاحقاً.";
    list.replaceChildren(message);
  }
  render();
}
render();
loadRootData();
