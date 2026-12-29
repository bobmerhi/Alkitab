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

function render() {
  const book = books[activeBook];
  const term = search.value.trim().toLocaleLowerCase();
  const roots = book.roots.filter(item => [item.root, ...(item.forms || []).map(x => x.form)].join(" ").toLocaleLowerCase().includes(term));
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
    button.className = "root-item" + (selectedRoot === item.root ? " selected" : "");
    button.type = "button";
    const name = document.createElement("span");
    name.textContent = item.root;
    const meta = document.createElement("small");
    meta.textContent = (item.occurrence_count ?? "—") + " ورود";
    button.append(name, meta);
    button.addEventListener("click", () => { selectedRoot = item.root; showRoot(item); render(); });
    list.append(button);
  });
  if (!selectedRoot || !roots.some(item => item.root === selectedRoot)) showEmpty();
}
function showEmpty() {
  detail.className = "empty-detail";
  detail.innerHTML = '<div class="empty-symbol">جذر</div><h3>اختر جذراً لعرض تفاصيله</h3><p>ستظهر هنا صيغ الكلمات المشتقة ومواضع ورودها عند إضافة بيانات corpus الموثقة.</p>';
}
function showRoot(item) {
  detail.className = "";
  detail.replaceChildren();
  const root = document.createElement("div"); root.className = "detail-root"; root.textContent = item.root;
  const meta = document.createElement("p"); meta.className = "detail-meta"; meta.textContent = "عدد الورود: " + (item.occurrence_count ?? "غير محدد");
  const heading = document.createElement("h3"); heading.textContent = "الصيغ المشتقة";
  const forms = document.createElement("p"); forms.className = "detail-meta";
  forms.textContent = (item.forms || []).map(x => x.form).join(" · ") || "لا توجد صيغ مدخلة بعد.";
  detail.append(root, meta, heading, forms);
}
document.querySelectorAll(".tab").forEach(button => button.addEventListener("click", () => {
  activeBook = button.dataset.book; selectedRoot = null;
  document.querySelectorAll(".tab").forEach(tab => tab.classList.toggle("active", tab === button));
  search.value = ""; render();
}));
search.addEventListener("input", render);
async function loadRootData() {
  try {
    const response = await fetch("./data/roots.json");
    if (!response.ok) throw new Error("Could not load root data");
    const payload = await response.json();
    for (const dataset of payload.datasets || []) {
      if (books[dataset.book]) books[dataset.book].roots = dataset.roots || [];
    }
  } catch (error) {
    console.error("Al-Kitab data load failed:", error);
  }
  render();
}
render();
loadRootData();