const books = {
  quran: { label: "القرآن · العربية", language: "ar", direction: "rtl", roots: [] },
  torah: { label: "التوراة · العبرية", language: "he", direction: "rtl", roots: [] },
  gospel: { label: "الإنجيل · اليونانية", language: "el", direction: "ltr", roots: [] }
};

// Canonical Arabic names of the 114 surahs, indexed by Quranic surah number.
const surahNames = [
  "الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس",
  "هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه",
  "الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم",
  "لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر",
  "فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق",
  "الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة",
  "الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج",
  "نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس",
  "التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد",
  "الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات",
  "القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر",
  "المسد","الإخلاص","الفلق","الناس"
];
let activeBook = "quran";
let selectedRoot = null;
let rootConnectionContext = null;
let quranVersesByKey = new Map();
const list = document.querySelector("#root-list");
const detail = document.querySelector("#root-detail");
const search = document.querySelector("#root-search");
const count = document.querySelector("#result-count");
const label = document.querySelector("#book-label");
const scriptSection = document.querySelector("#script-section");
const scriptContainer = document.querySelector("#quran-script");
const scriptStatus = document.querySelector("#script-status");
const rootLetterIndex = document.querySelector("#root-letter-index");
const surahSelect = document.querySelector("#surah-select");
const ayahSelect = document.querySelector("#ayah-select");
const selectedVerseCount = document.querySelector("#selected-verse-count");
const hashtagInput = document.querySelector("#hashtag-input");
const applyHashtagsButton = document.querySelector("#apply-hashtags");
const clearVerseSelectionButton = document.querySelector("#clear-verse-selection");
const hashtagLibrary = document.querySelector("#hashtag-library");
const hashtagResults = document.querySelector("#hashtag-results");
const TAGS_KEY = "alkitab-verse-hashtags-v1";
let selectedVerseKeys = new Set();
const verseDataByKey = new Map();
let currentScriptBook = activeBook;
let currentScriptVerses = [];
const arabicRootLetters = ["ء","ا","ب","ت","ث","ج","ح","خ","د","ذ","ر","ز","س","ش","ص","ض","ط","ظ","ع","غ","ف","ق","ك","ل","م","ن","ه","و","ي"];
let selectedRootLetter = "ا";

const bw = {"'":"ء","|":"آ",">":"أ","&":"ؤ","<":"إ","}":"ئ","A":"ا","b":"ب","p":"ة","t":"ت","v":"ث","j":"ج","H":"ح","x":"خ","d":"د","*":"ذ","r":"ر","z":"ز","s":"س","$":"ش","S":"ص","D":"ض","T":"ط","Z":"ظ","E":"ع","g":"غ","f":"ف","q":"ق","k":"ك","l":"ل","m":"م","n":"ن","h":"ه","w":"و","Y":"ى","y":"ي","a":"َ","u":"ُ","i":"ِ","~":"ّ","o":"ْ","F":"ً","N":"ٌ","K":"ٍ"};
bw[String.fromCharCode(96)] = "ٰ";
// Extended Quranic-Corpus transcription marks.
bw["^"] = "ٓ";
function toArabic(value) {
  return [...(value || "")]
    .map(char => bw[char] ?? char)
    // The corpus writes hamza + kasra separately; Arabic orthography seats it on ya.
    .join("")
    .replace(/ءِ/gu, "ئِ")
    // These are corpus annotation/segmentation marks, not visible Arabic letters.
    .replace(/[!"#%+,\-.:;@\[\]_]/gu, "");
}

function parseQac(text) {
  const roots = new Map(), verses = new Map(), words = new Map();
  for (const line of text.split(/\r?\n/)) {
    if (!line || line.startsWith("#") || line.startsWith("LOCATION")) continue;
    const cols = line.split("\t");
    if (cols.length < 4) continue;
    const [location, form, tag, features] = cols;
    const loc = location.match(/^\((\d+):(\d+):(\d+):(\d+)\)$/);
    if (!loc) continue;
    const surah=+loc[1], ayah=+loc[2], wordNo=+loc[3], segmentNo=+loc[4];
    const wordKey=surah+":"+ayah+":"+wordNo, verseKey=surah+":"+ayah;
    const rootMatch=features.match(/(?:^|\|)ROOT:([^|]+)/), rawRoot=rootMatch?.[1]||null;
    if (!words.has(wordKey)) words.set(wordKey,{surah,ayah,wordNo,segments:[],root:null});
    const word=words.get(wordKey);
    word.segments.push({segmentNo,form:toArabic(form),sourceForm:form});
    if (rawRoot && !word.root) word.root=rawRoot;
    if (!verses.has(verseKey)) verses.set(verseKey,{surah,ayah,words:[]});
  }
  for (const [wordKey,word] of words) {
    word.segments.sort((a,b)=>a.segmentNo-b.segmentNo);
    word.form=word.segments.map(s=>s.form).join("");
    word.source_form=word.segments.map(s=>s.sourceForm).join("");

    // بِسْمِ is treated in this research corpus as the independent root بسم,
    // not as a form of سمو. Compare after removing Arabic marks only.
    const normalizedWord=word.form.normalize("NFC").replace(/[\\u064B-\\u065F\\u0670\\u0640]/g,"");
    if (normalizedWord==="بسم") word.root="bsm";

    verses.get(word.surah+":"+word.ayah).words.push(word);

    // A root belongs to the lexical segment, but its displayed form must be
    // the complete orthographic word, including attached conjunctions,
    // prepositions and the definite article.
    if (!word.root) continue;
    if (!roots.has(word.root)) roots.set(word.root,{
      root:toArabic(word.root),source_root:word.root,root_system:"arabic",
      forms:new Map(),occurrenceSet:new Set()
    });
    const item=roots.get(word.root);
    item.occurrenceSet.add(wordKey);
    if (!item.forms.has(word.form)) item.forms.set(word.form,{
      form:word.form,source_form:word.source_form,locations:new Set()
    });
    item.forms.get(word.form).locations.add(wordKey);
  }
  const rootItems=[...roots.values()].map(item=>({
    root:item.root,source_root:item.source_root,root_system:item.root_system,occurrence_count:item.occurrenceSet.size,
    forms:[...item.forms.values()].map(f=>({form:f.form,source_form:f.source_form,occurrences:[...f.locations].sort()})).sort((a,b)=>a.form.localeCompare(b.form,"ar")),
    occurrences:[...item.occurrenceSet].sort((a,b)=>{const aa=a.split(":").map(Number),bb=b.split(":").map(Number);return aa[0]-bb[0]||aa[1]-bb[1]||aa[2]-bb[2];})
  })).sort((a,b)=>a.root.localeCompare(b.root,"ar")||a.source_root.localeCompare(b.source_root));
  const verseItems=[...verses.values()].sort((a,b)=>a.surah-b.surah||a.ayah-b.ayah);
  for (const verse of verseItems) verse.words.sort((a,b)=>a.wordNo-b.wordNo);
  return {roots:rootItems,verses:verseItems};
}
function getVerseKey(bookId, verse) {
  if (bookId === "quran") return "quran:" + verse.surah + ":" + verse.ayah;
  return bookId + ":" + (verse.id || verse.reference || ((verse.chapter || "") + ":" + (verse.verse || verse.number || "")));
}
function getVerseReference(bookId, verse) {
  if (bookId === "quran") return "سورة " + (surahNames[verse.surah-1] || verse.surah) + " · الآية " + verse.ayah;
  return (verse.bookName || books[bookId]?.label || bookId) + " · " + (verse.reference || ((verse.chapter || "") + ":" + (verse.verse || verse.number || "")));
}
function getVerseText(verse) {
  if (typeof verse.text === "string") return verse.text;
  return (verse.words || []).map(word => word.form || word.text || "").filter(Boolean).join(" ");
}
function readVerseTags() {
  try { return JSON.parse(localStorage.getItem(TAGS_KEY) || "{}"); }
  catch (error) { console.warn("Al-Kitab verse tags could not be read:", error); return {}; }
}
function writeVerseTags(data) {
  try { localStorage.setItem(TAGS_KEY, JSON.stringify(data)); }
  catch (error) { alert("تعذّر حفظ الوسوم في هذا المتصفح."); }
}
function normalizeHashtags(value) {
  const tags = value.split(/[\s,،]+/u).map(part => part.trim()).filter(Boolean)
    .map(part => part.replace(/^#+|#+$/gu, "")).filter(Boolean)
    .map(part => part + "#");
  return [...new Set(tags)];
}
function updateSelectionToolbar() {
  const n = selectedVerseKeys.size;
  selectedVerseCount.textContent = n.toLocaleString("ar");
  applyHashtagsButton.disabled = n === 0 || !normalizeHashtags(hashtagInput.value).length;
  clearVerseSelectionButton.disabled = n === 0;
}
function renderHashtagLibrary() {
  const records = readVerseTags();
  const totals = new Map();
  Object.values(records).forEach(record => (record.tags || []).forEach(tag => totals.set(tag, (totals.get(tag) || 0) + 1)));
  hashtagLibrary.replaceChildren();
  const heading = document.createElement("strong");
  heading.className = "hashtag-library-title";
  heading.textContent = "وسوم البحث";
  hashtagLibrary.append(heading);
  if (!totals.size) {
    const empty = document.createElement("span");
    empty.className = "hashtag-empty";
    empty.textContent = "لم تُضف وسوم بعد.";
    hashtagLibrary.append(empty);
  } else {
    [...totals.entries()].sort((a,b) => a[0].localeCompare(b[0], "ar")).forEach(([tag,total]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "hashtag-chip";
      button.textContent = tag + " · " + total.toLocaleString("ar");
      button.addEventListener("click", () => showHashtagResults(tag));
      hashtagLibrary.append(button);
    });
  }
}
function showHashtagResults(tag) {
  const records = readVerseTags();
  const matches = Object.entries(records).filter(([,record]) => (record.tags || []).includes(tag));
  hashtagResults.hidden = false;
  hashtagResults.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = "الآيات المرتبطة بالوسم " + tag;
  hashtagResults.append(heading);
  const close = document.createElement("button");
  close.type = "button"; close.className = "hashtag-clear-button"; close.textContent = "إغلاق النتائج";
  close.addEventListener("click", () => { hashtagResults.hidden = true; hashtagResults.replaceChildren(); });
  hashtagResults.append(close);
  matches.forEach(([,record]) => {
    const card = document.createElement("article"); card.className = "hashtag-result-card";
    const ref = document.createElement("strong"); ref.textContent = getVerseReference(record.book, record);
    const book = document.createElement("small"); book.textContent = books[record.book]?.label || record.book;
    const verse = document.createElement("p"); verse.textContent = record.text || "النص غير محفوظ";
    const tags = document.createElement("div"); tags.className = "hashtag-result-tags";
    (record.tags || []).forEach(item => { const chip=document.createElement("span"); chip.textContent=item; tags.append(chip); });
    card.append(ref,book,verse,tags); hashtagResults.append(card);
  });
}
function applyHashtagsToSelection() {
  const tags = normalizeHashtags(hashtagInput.value);
  if (!selectedVerseKeys.size || !tags.length) return;
  const records = readVerseTags();
  selectedVerseKeys.forEach(key => {
    const entry = verseDataByKey.get(key);
    const existing = records[key] || {};
    const bookId = entry?.bookId || existing.book;
    const verse = entry?.verse;
    const reference = verse ? getVerseReference(bookId, verse) : (existing.reference || key);
    const text = verse ? getVerseText(verse) : (existing.text || "");
    records[key] = {
      ...existing, book: bookId, reference,
      surah: verse?.surah, ayah: verse?.ayah, text,
      tags: [...new Set([...(existing.tags || []), ...tags])]
    };
  });
  writeVerseTags(records);
  selectedVerseKeys.clear();
  hashtagInput.value = "";
  updateSelectionToolbar();
  renderScript(currentScriptVerses, currentScriptBook);
  renderHashtagLibrary();
}
function renderScript(verses, bookId = activeBook) {
  currentScriptBook = bookId;
  currentScriptVerses = verses;
  verses.forEach(verse => verseDataByKey.set(getVerseKey(bookId, verse), {bookId, verse}));
  const allVerseTags = readVerseTags();
  scriptContainer.replaceChildren();
  const fragment=document.createDocumentFragment();
  let currentSection="";
  for (const verse of verses) {
    const section = bookId==="quran" ? String(verse.surah) : String(verse.bookName || verse.book || verse.chapterName || "");
    if (section && section!==currentSection) {
      currentSection=section;
      const heading=document.createElement("h3");
      heading.className="surah-heading";
      heading.textContent=bookId==="quran" ? "سورة "+(surahNames[Number(section)-1]||section) : section;
      fragment.append(heading);
    }
    const verseKey = getVerseKey(bookId, verse);
    const line=document.createElement("p"); line.className="verse-line"; line.id=bookId==="quran" ? "verse-"+verse.surah+"-"+verse.ayah : "verse-"+encodeURIComponent(verseKey); line.dataset.verseKey=verseKey;
    if (bookId==="quran") { line.dataset.surah=String(verse.surah); line.dataset.ayah=String(verse.ayah); }
    if (Array.isArray(verse.words)) {
      for (const word of verse.words) {
        if (word.root) {
          const link=document.createElement("a");
          link.className="script-word"; link.href="#root="+encodeURIComponent(word.root);
          link.dataset.root=word.root; link.textContent=word.form; link.title="افتح الجذر "+toArabic(word.root);
          link.addEventListener("click",event=>{event.preventDefault();openRoot(word.root);});
          line.append(link,document.createTextNode(" "));
        } else line.append(document.createTextNode((word.form || word.text || "")+" "));
      }
    } else {
      line.append(document.createTextNode(getVerseText(verse)));
    }
    const marker=document.createElement("span"); marker.className="verse-marker"; marker.textContent=bookId==="quran" ? "۞ "+verse.ayah : (verse.marker || "");
    const selected = selectedVerseKeys.has(verseKey);
    line.classList.toggle("verse-selected", selected);
    const selectButton = document.createElement("button");
    selectButton.type = "button";
    selectButton.className = "verse-select-button";
    selectButton.textContent = selected ? "✓ محددة" : "+ تحديد";
    selectButton.setAttribute("aria-pressed", String(selected));
    selectButton.addEventListener("click", () => {
      if (selectedVerseKeys.has(verseKey)) selectedVerseKeys.delete(verseKey);
      else selectedVerseKeys.add(verseKey);
      const isSelected = selectedVerseKeys.has(verseKey);
      line.classList.toggle("verse-selected", isSelected);
      selectButton.textContent = isSelected ? "✓ محددة" : "+ تحديد";
      selectButton.setAttribute("aria-pressed", String(isSelected));
      updateSelectionToolbar();
    });
    const tagWrap = document.createElement("span"); tagWrap.className = "verse-hashtags";
    const savedTags = allVerseTags[verseKey]?.tags || [];
    savedTags.forEach(tag => { const chip=document.createElement("button"); chip.type="button"; chip.className="verse-hashtag-chip"; chip.textContent=tag; chip.addEventListener("click",()=>showHashtagResults(tag)); tagWrap.append(chip); });
    line.append(marker, selectButton, tagWrap); fragment.append(line);
  }
  scriptContainer.append(fragment);
  scriptStatus.textContent=verses.length.toLocaleString("ar")+" آية · حدّد آيات متعددة لإضافة الوسوم";
  updateSelectionToolbar();
}
function openRoot(sourceRoot, connectionContext=null) {
  // Resolve both the corpus transliteration and the displayed Arabic root.
  const arabicRoot=toArabic(sourceRoot||"");
  const item=books.quran.roots.find(x=>
    x.source_root===sourceRoot || x.root===sourceRoot || x.root===arabicRoot
  );
  if (!item) {
    console.warn("Al-Kitab: clicked word root was not found in the loaded root index:",sourceRoot);
    return;
  }
  activeBook="quran";
  selectedRoot=item.source_root;
  rootConnectionContext=connectionContext;
  // Synchronize the alphabet index before rendering the selected root.
  selectedRootLetter=rootInitial(item.root);
  document.querySelectorAll(".tab").forEach(tab=>tab.classList.toggle("active",tab.dataset.book==="quran"));
  scriptSection.hidden=false; showRoot(item); render();
  history.replaceState(null,"","#root="+encodeURIComponent(sourceRoot));
  detail.scrollIntoView({behavior:"smooth",block:"nearest"});
}
function rootInitial(root) {
  // Ignore Arabic combining marks so the index follows the actual first letter.
  const clean=(root||"").normalize("NFC").replace(/[\\u064B-\\u065F\\u0670\\u0640]/g,"");
  const first=[...clean][0]||"";
  return "أإآٱ".includes(first) ? "ا" : first;
}
function renderRootLetterIndex() {
  rootLetterIndex.replaceChildren();
  for (const letter of arabicRootLetters) {
    const button=document.createElement("button");
    button.type="button";
    button.className="root-letter"+(selectedRootLetter===letter?" active":"");
    button.textContent=letter;
    button.setAttribute("aria-pressed",String(selectedRootLetter===letter));
    button.addEventListener("click",()=>{
      selectedRootLetter=letter;
      render();
    });
    rootLetterIndex.append(button);
  }
}
function populateSurahNavigation(verses=[]) {
  const counts=new Map();
  for (const verse of verses) counts.set(verse.surah,Math.max(counts.get(verse.surah)||0,verse.ayah));
  // Always expose all 114 canonical surah names, even before the corpus is available.
  surahSelect.replaceChildren(new Option("اختر السورة",""));
  for (let number=1;number<=114;number++) {
    surahSelect.append(new Option("سورة "+surahNames[number-1],String(number)));
  }
  ayahSelect.replaceChildren(new Option("اختر الآية",""));
  ayahSelect.disabled=true;
  surahSelect.onchange=()=>{
    const surah=Number(surahSelect.value);
    ayahSelect.replaceChildren(new Option("اختر الآية",""));
    const maxAyah=counts.get(surah)||0;
    for(let ayah=1;ayah<=maxAyah;ayah++) ayahSelect.append(new Option("الآية "+ayah,String(ayah)));
    ayahSelect.disabled=!surah||!maxAyah;
  };
  ayahSelect.onchange=()=>{
    const surah=Number(surahSelect.value), ayah=Number(ayahSelect.value);
    if(!surah||!ayah) return;
    const target=document.getElementById("verse-"+surah+"-"+ayah);
    if(!target) return;
    target.scrollIntoView({behavior:"smooth",block:"center"});
    target.classList.remove("verse-navigation-target");
    void target.offsetWidth;
    target.classList.add("verse-navigation-target");
  };
}
function render() {
  const book=books[activeBook], term=search.value.trim().toLocaleLowerCase();
  const roots=book.roots.filter(item=>
    item.source_root===selectedRoot ||
    (rootInitial(item.root)===selectedRootLetter &&
    [item.root,item.source_root||"",...(item.forms||[]).flatMap(x=>[x.form,x.source_form||""])].join(" ").toLocaleLowerCase().includes(term))
  );
  label.textContent=book.label; count.textContent=roots.length.toLocaleString("ar")+" جذر"; list.replaceChildren(); renderRootLetterIndex();
  if (!roots.length) {
    const empty=document.createElement("p"); empty.className="empty-list";
    empty.textContent=activeBook==="quran"?(book.roots.length?"لا توجد جذور تبدأ بهذا الحرف.":"لم تُحمّل بيانات الجذور بعد."):"هذا القسم جاهز لبنية الجذور الأصلية. لم تُضف بيانات بعد.";
    list.append(empty);
  }
  roots.forEach(item=>{
    const button=document.createElement("button"); button.className="root-item"+(selectedRoot===item.source_root?" selected":""); button.type="button";
    const name=document.createElement("span"); name.textContent=item.root;
    const meta=document.createElement("small"); meta.textContent=(item.occurrence_count??"—").toLocaleString("ar")+" ورود";
    button.append(name,meta); button.addEventListener("click",()=>openRoot(item.source_root)); list.append(button);
  });
  if (!selectedRoot || !roots.some(item=>item.source_root===selectedRoot)) showEmpty();
}
function showEmpty() {
  detail.className="empty-detail"; detail.replaceChildren();
  const symbol=document.createElement("div"); symbol.className="empty-symbol"; symbol.textContent="جذر";
  const heading=document.createElement("h3"); heading.textContent="اختر جذراً لعرض تفاصيله";
  const para=document.createElement("p"); para.textContent="اضغط على كلمة في النص أو اختر جذراً لعرض صِيَغه ومواضع وروده.";
  detail.append(symbol,heading,para);
}

const LETTER_RESEARCH_KEY="alkitab-letter-research-v1";
function loadLetterResearch(){
  try{return JSON.parse(localStorage.getItem(LETTER_RESEARCH_KEY)||"{}");}
  catch(error){console.warn("Al-Kitab research data could not be read:",error);return {};}
}
function saveLetterResearch(data){
  try{localStorage.setItem(LETTER_RESEARCH_KEY,JSON.stringify(data));}
  catch(error){alert("تعذّر حفظ البحث في هذا المتصفح.");}
}

const RESEARCH_KEY="alkitab-research-v1", DAILY_KEY="alkitab-daily-log-v1";
const RESEARCH_STATES=[["not-started","لم يبدأ"],["in-progress","قيد البحث"],["blocked","متوقف / محجوب"],["waiting","بانتظار كلمة أخرى"],["ready","جاهز للاستئناف"],["completed","مكتمل"]];
const readStore=k=>{try{return JSON.parse(localStorage.getItem(k)||"{}");}catch(e){return {};}};
function researchPanel(item){
 const all=readStore(RESEARCH_KEY),r=all[item.source_root]||{status:"not-started",history:[]};
 const box=document.createElement("section");box.className="research-workspace";
 const h=document.createElement("h3");h.textContent="مساحة البحث · "+item.root;
 const p=document.createElement("p");p.className="research-help";p.textContent="وثّق السؤال، الدليل، الفرضية، نقطة التوقف، العائق، والكلمات المطلوبة. كل حفظ يضيف جلسة جديدة ولا يمحو السجل السابق.";
 const status=document.createElement("select");status.className="research-form-control";
 RESEARCH_STATES.forEach(([v,l])=>status.append(new Option(l,v)));status.value=r.status||"not-started";
 const statusLabel=document.createElement("label");statusLabel.className="research-form-field";statusLabel.textContent="حالة البحث";statusLabel.append(status);
 const fields=[["question","سؤال البحث"],["evidence","النصوص والأدلة والملاحظات"],["findings","ما اكتشفناه"],["hypotheses","فرضيات قيد البحث"],["stoppingPoint","أين توقفنا؟"],["obstacle","ما العائق؟"],["requiredWords","الكلمات اللازمة لفك العائق"],["dependencies","الأبحاث التي يعتمد عليها"],["nextAction","الخطوة التالية"]];
 const grid=document.createElement("div");grid.className="research-form-grid";const inputs={};
 fields.forEach(([key,label])=>{const wrap=document.createElement("label");wrap.className="research-form-field";wrap.textContent=label;const el=document.createElement(key==="question"||key==="requiredWords"||key==="dependencies"?"input":"textarea");el.className="research-form-control";el.value=r[key]||"";el.placeholder=label;if(el.tagName==="TEXTAREA")el.rows=3;inputs[key]=el;wrap.append(el);grid.append(wrap);});
 const save=document.createElement("button");save.className="research-save";save.type="button";save.textContent="حفظ البحث + تسجيل الجلسة";
 const stamp=document.createElement("small");stamp.className="research-help";stamp.textContent=r.updatedAt?"آخر تحديث: "+new Date(r.updatedAt).toLocaleString("ar"):"لم يُحفظ بعد";
 save.onclick=()=>{const store=readStore(RESEARCH_KEY),now=new Date().toISOString(),next={...r,sourceRoot:item.source_root,root:item.root,status:status.value,updatedAt:now,history:[...(r.history||[])]};Object.entries(inputs).forEach(([k,v])=>next[k]=v.value.trim());next.history.push({at:now,status:next.status,stoppingPoint:next.stoppingPoint,obstacle:next.obstacle,nextAction:next.nextAction});store[item.source_root]=next;localStorage.setItem(RESEARCH_KEY,JSON.stringify(store));stamp.textContent="حُفظ: "+new Date(now).toLocaleString("ar");drawResearchMap(map);};
 const histTitle=document.createElement("h4");histTitle.textContent="سجل الجلسات";
 const hist=document.createElement("div");hist.className="research-history";
 [...(r.history||[])].reverse().forEach(x=>{const row=document.createElement("article");row.className="research-history-entry";const d=document.createElement("small");d.textContent=new Date(x.at).toLocaleString("ar")+" · "+(RESEARCH_STATES.find(s=>s[0]===x.status)?.[1]||x.status);const t=document.createElement("p");t.textContent=x.stoppingPoint||x.obstacle||x.nextAction||"جلسة محفوظة";row.append(d,t);hist.append(row);});
 if(!r.history?.length)hist.textContent="لا توجد جلسات محفوظة بعد.";
 const mapTitle=document.createElement("h4");mapTitle.textContent="خريطة البحث لجميع الجذور";
 const map=document.createElement("div");map.className="research-map";drawResearchMap(map);
 const daily=document.createElement("button");daily.type="button";daily.className="research-save";daily.textContent="إغلاق جلسة اليوم وحفظ التقرير اليومي";daily.onclick=saveDailyResearch;
 box.append(h,statusLabel,p,grid,save,stamp,histTitle,hist,mapTitle,map,daily);return box;
}
function drawResearchMap(map){map.replaceChildren();const records=Object.values(readStore(RESEARCH_KEY));const counts=document.createElement("div");counts.className="research-status-summary";RESEARCH_STATES.forEach(([k,l])=>{const s=document.createElement("span");s.className="research-status-chip";s.textContent=l+" · "+records.filter(r=>(r.status||"not-started")===k).length;counts.append(s);});map.append(counts);records.sort((a,b)=>(b.updatedAt||"").localeCompare(a.updatedAt||"")).forEach(r=>{const b=document.createElement("button");b.type="button";b.className="research-map-row";const n=document.createElement("strong");n.textContent=r.root;const st=document.createElement("small");st.textContent=RESEARCH_STATES.find(x=>x[0]===r.status)?.[1]||"لم يبدأ";const nx=document.createElement("span");nx.textContent=r.nextAction||r.stoppingPoint||r.question||"لا توجد خطوة تالية";b.append(n,st,nx);b.onclick=()=>openRoot(r.sourceRoot);map.append(b);});if(!records.length)map.append("لا توجد أبحاث مسجلة بعد.");}
function localDay(){const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function saveDailyResearch(){const day=localDay(),logs=readStore(DAILY_KEY);if(logs[day]){alert("سجل اليوم موجود مسبقاً.");return;}const all=readStore(RESEARCH_KEY),roots=Object.values(all).filter(r=>(r.history||[]).some(h=>h.at.slice(0,10)===day));logs[day]={date:day,createdAt:new Date().toISOString(),roots:roots.map(r=>({...r,history:undefined}))};localStorage.setItem(DAILY_KEY,JSON.stringify(logs));alert("تم حفظ سجل "+day+" ويشمل "+roots.length+" جذراً. السجل اليومي محفوظ.");}
function check8pm(){const day=localDay(),logs=readStore(DAILY_KEY);if(new Date().getHours()>=20&&!logs[day]&&!sessionStorage.getItem("alkitab-reminder-"+day)){sessionStorage.setItem("alkitab-reminder-"+day,"1");if(Object.keys(readStore(RESEARCH_KEY)).length)alert("حان موعد مراجعة الكتاب اليومية (8 مساءً). احفظ تقرير اليوم من مساحة البحث.");}}
setInterval(check8pm,60000);document.addEventListener("visibilitychange",()=>{if(!document.hidden)check8pm();});

function showRoot(item) {
  detail.className=""; detail.replaceChildren();
  const root=document.createElement("div"); root.className="detail-root"; root.textContent=item.root;
  const raw=document.createElement("p"); raw.className="detail-meta"; raw.textContent="رمز الجذر في المصدر: "+item.source_root;
  const meta=document.createElement("p"); meta.className="detail-meta"; meta.textContent="عدد مواضع الكلمات: "+item.occurrence_count.toLocaleString("ar");
  const connectionHeading=document.createElement("h3");
  connectionHeading.className="letter-connections-heading";
  connectionHeading.textContent="روابط الحروف · البحث";
  const connectionNote=document.createElement("p");
  connectionNote.className="letter-connections-note";
  connectionNote.textContent="أضف كلمة قرآنية لكل حرف باختيار السورة والآية ثم الكلمة نفسها. الآية المختارة هي الدليل الأساسي المحفوظ مع الرابط؛ ويمكن إضافة أدلة أخرى وملاحظات.";
  const connectionMap=document.createElement("div");
  connectionMap.className="letter-connection-map";
  const cleanArabic=value=>(value||"").normalize("NFC").replace(/[\\u064B-\\u065F\\u0670\\u0640]/g,"");
  const rootLetters=[...new Set([...cleanArabic(item.root)])];
  const researchData=loadLetterResearch();
  rootLetters.forEach((letter,index)=>{
    const card=document.createElement("section");
    card.className="letter-connection-card research-letter-card";
    const node=document.createElement("div");
    node.className="letter-connection-node";
    node.textContent=letter;
    const caption=document.createElement("div");
    caption.className="letter-connection-caption";
    caption.textContent="الحرف "+(index+1)+" · "+letter;
    const controls=document.createElement("div");
    controls.className="research-evidence-controls";
    const surahLabel=document.createElement("label");
    surahLabel.className="research-field";
    surahLabel.textContent="السورة";
    const surahPicker=document.createElement("select");
    surahPicker.className="research-select";
    surahPicker.append(new Option("اختر السورة",""));
    const availableSurahs=[...new Set([...quranVersesByKey.values()].map(v=>v.surah))].sort((a,b)=>a-b);
    availableSurahs.forEach(number=>surahPicker.append(new Option(surahNames[number-1]||String(number),String(number))));
    surahLabel.append(surahPicker);
    const ayahLabel=document.createElement("label");
    ayahLabel.className="research-field";
    ayahLabel.textContent="الآية";
    const ayahPicker=document.createElement("select");
    ayahPicker.className="research-select";
    ayahPicker.disabled=true;
    ayahPicker.append(new Option("اختر الآية",""));
    ayahLabel.append(ayahPicker);
    const wordLabel=document.createElement("label");
    wordLabel.className="research-field";
    wordLabel.textContent="الكلمة من الآية";
    const wordPicker=document.createElement("select");
    wordPicker.className="research-select";
    wordPicker.disabled=true;
    wordPicker.append(new Option("اختر الكلمة",""));
    wordLabel.append(wordPicker);
    const extraLabel=document.createElement("label");
    extraLabel.className="research-field research-extra-field";
    extraLabel.textContent="أدلة إضافية / ملاحظات (اختياري)";
    const extraInput=document.createElement("textarea");
    extraInput.className="research-extra-input";
    extraInput.rows=2;
    extraInput.placeholder="أضف آيات أخرى أو ملاحظاتك البحثية...";
    extraLabel.append(extraInput);
    const addButton=document.createElement("button");
    addButton.type="button";
    addButton.className="research-add-button";
    addButton.textContent="إضافة الرابط وحفظ الدليل";
    addButton.disabled=true;
    surahPicker.addEventListener("change",()=>{
      ayahPicker.replaceChildren(new Option("اختر الآية",""));
      wordPicker.replaceChildren(new Option("اختر الكلمة",""));
      wordPicker.disabled=true; addButton.disabled=true;
      const surah=Number(surahPicker.value);
      const ayahs=[...quranVersesByKey.values()].filter(v=>v.surah===surah).sort((a,b)=>a.ayah-b.ayah);
      ayahs.forEach(v=>ayahPicker.append(new Option("الآية "+v.ayah,String(v.ayah))));
      ayahPicker.disabled=!surah||!ayahs.length;
    });
    ayahPicker.addEventListener("change",()=>{
      wordPicker.replaceChildren(new Option("اختر الكلمة",""));
      const verse=quranVersesByKey.get(surahPicker.value+":"+ayahPicker.value);
      if(verse) verse.words.forEach((w,i)=>{
        const option=new Option(w.form+" · "+(w.root?"الجذر "+toArabic(w.root):"بلا جذر مسجل"),String(i));
        wordPicker.append(option);
      });
      wordPicker.disabled=!verse||!verse.words.length;
      addButton.disabled=true;
    });
    wordPicker.addEventListener("change",()=>{addButton.disabled=wordPicker.value==="";});
    addButton.addEventListener("click",()=>{
      const verse=quranVersesByKey.get(surahPicker.value+":"+ayahPicker.value);
      const word=verse?.words[Number(wordPicker.value)];
      if(!word) return;
      const key=item.source_root+"|"+letter;
      const all=loadLetterResearch();
      if(!all[key]) all[key]=[];
      const duplicate=all[key].some(x=>x.surah===verse.surah&&x.ayah===verse.ayah&&x.wordNo===word.wordNo);
      if(duplicate){extraInput.value="";return;}
      all[key].push({surah:verse.surah,ayah:verse.ayah,wordNo:word.wordNo,word:word.form,sourceRoot:word.root||null,root:word.root?toArabic(word.root):null,extraEvidence:extraInput.value.trim()});
      saveLetterResearch(all);
      showRoot(item);
    });
    controls.append(surahLabel,ayahLabel,wordLabel,extraLabel,addButton);
    const entries=document.createElement("div");
    entries.className="research-saved-entries";
    const saved=(researchData[item.source_root+"|"+letter]||[]);
    if(!saved.length){
      const empty=document.createElement("small");
      empty.className="letter-connection-empty";
      empty.textContent="لم تضف كلمات لهذا الحرف بعد.";
      entries.append(empty);
    }
    saved.forEach((entry,entryIndex)=>{
      const row=document.createElement("div");
      row.className="research-saved-entry";
      const wordButton=document.createElement("button");
      wordButton.type="button";
      wordButton.className="letter-connected-word";
      const wordName=document.createElement("strong"); wordName.textContent=entry.word;
      const ref=document.createElement("small"); ref.textContent=(surahNames[entry.surah-1]||"السورة "+entry.surah)+" · "+entry.ayah;
      const rootName=document.createElement("small"); rootName.textContent="الجذر: "+(entry.root||"غير محدد");
      wordButton.append(wordName,ref,rootName);
      if(entry.sourceRoot) wordButton.addEventListener("click",()=>openRoot(entry.sourceRoot,{fromRoot:item.source_root,fromRootArabic:item.root,letter,word:entry.word,surah:entry.surah,ayah:entry.ayah}));
      const extra=document.createElement("p");
      extra.className="research-extra-display";
      extra.textContent=entry.extraEvidence||"";
      const remove=document.createElement("button");
      remove.type="button"; remove.className="research-remove-button"; remove.textContent="حذف";
      remove.addEventListener("click",()=>{
        const all=loadLetterResearch(); const k=item.source_root+"|"+letter;
        all[k]=(all[k]||[]).filter((_,i)=>i!==entryIndex); saveLetterResearch(all); showRoot(item);
      });
      row.append(wordButton,remove);
      if(entry.extraEvidence) row.append(extra);
      entries.append(row);
    });
    card.append(node,caption,controls,entries);
    connectionMap.append(card);
  });
  const heading=document.createElement("h3"); heading.textContent="الكلمات والصيغ الواردة";
  const forms=document.createElement("div"); forms.className="form-list";
  for (const form of item.forms||[]) {
    const row=document.createElement("div"); row.className="form-row";
    const word=document.createElement("strong"); word.textContent=form.form;
    const source=document.createElement("small"); source.textContent=form.source_form;
    const places=document.createElement("small"); places.textContent=(form.occurrences||[]).length.toLocaleString("ar")+" موضع";
    row.append(word,source,places); forms.append(row);
  }
  const versesHeading=document.createElement("h3"); versesHeading.className="occurrences-heading";
  versesHeading.textContent="الآيات التي ورد فيها الجذر";
  const versesList=document.createElement("div"); versesList.className="occurrence-verses";
  const verseKeys=[...new Set((item.occurrences||[]).map(key=>key.split(":").slice(0,2).join(":")))];
  for (const verseKey of verseKeys) {
    const verse=quranVersesByKey.get(verseKey);
    if (!verse) continue;
    const card=document.createElement("article"); card.className="occurrence-verse";
    const reference=document.createElement("div"); reference.className="occurrence-reference";
    reference.textContent="سورة "+(surahNames[verse.surah-1]||verse.surah)+" · الآية "+verse.ayah;
    const text=document.createElement("p"); text.className="occurrence-verse-text";
    for (const word of verse.words) {
      const part=document.createElement("span");
      part.className=word.root===item.source_root?"occurrence-word occurrence-word-match":"occurrence-word";
      part.textContent=word.form;
      text.append(part,document.createTextNode(" "));
    }
    card.append(reference,text); versesList.append(card);
  }
  const connectionBanner=document.createElement("p");
  connectionBanner.className="root-connection-banner";
  if(rootConnectionContext){
    connectionBanner.textContent="هذا الجذر ("+item.root+") تم الوصول إليه عبر الحرف "+rootConnectionContext.letter+" المشترك مع الجذر "+rootConnectionContext.fromRootArabic+" ("+rootConnectionContext.fromRoot+").";
  } else {
    connectionBanner.textContent="اختر كلمة من خريطة الحروف لعرض جذرها وبيان الحرف المشترك الذي أوصلك إليها.";
  }
  detail.append(root,raw,meta,connectionBanner,connectionHeading,connectionNote,connectionMap,researchPanel(item),heading,forms,versesHeading,versesList);
}
document.querySelectorAll(".tab").forEach(button=>button.addEventListener("click",()=>{
  activeBook=button.dataset.book; selectedRoot=null; rootConnectionContext=null;
  document.querySelectorAll(".tab").forEach(tab=>tab.classList.toggle("active",tab===button));
  scriptSection.hidden=false; search.value="";
  if(activeBook==="quran") {
    renderScript([...quranVersesByKey.values()], "quran");
  } else {
    scriptContainer.replaceChildren();
    const empty=document.createElement("p"); empty.className="empty-list";
    empty.textContent="لم تُضف بيانات الآيات لهذا النص بعد. ستعمل أداة التحديد والوسوم على آياته عند إضافة النص الأصلي.";
    scriptContainer.append(empty);
    scriptStatus.textContent="بانتظار إضافة النص الأصلي";
  }
  history.replaceState(null,"",location.pathname); render();
}));
search.addEventListener("input",render);
async function loadRootData() {
  try {
    const response=await fetch("https://raw.githubusercontent.com/bnjasim/quranic-corpus/master/quranic-corpus-morphology-0.4.txt");
    if (!response.ok) throw new Error("Quranic Arabic Corpus source unavailable ("+response.status+")");
    const parsed=parseQac(await response.text());
    books.quran.roots=parsed.roots; quranVersesByKey=new Map(parsed.verses.map(verse=>[verse.surah+":"+verse.ayah,verse])); renderScript(parsed.verses); populateSurahNavigation(parsed.verses);
    console.info("Loaded Quranic Arabic Corpus v0.4:",parsed.roots.length,"roots and",parsed.verses.length,"verses");
    const requestedRoot=new URLSearchParams(location.hash.slice(1)).get("root");
    if (requestedRoot) openRoot(requestedRoot);
  } catch(error) {
    console.error("Al-Kitab corpus load failed:",error);
    scriptStatus.textContent="تعذّر تحميل النص من المصدر حالياً";
    scriptContainer.textContent="تعذّر تحميل النص القرآني حالياً. أعد المحاولة لاحقاً.";
    const message=document.createElement("p"); message.className="empty-list";
    message.textContent="تعذّر تحميل مصدر الجذور حالياً. أعد المحاولة لاحقاً."; list.replaceChildren(message);
  }
  render();
}
hashtagInput.addEventListener("input", updateSelectionToolbar);
applyHashtagsButton.addEventListener("click", applyHashtagsToSelection);
clearVerseSelectionButton.addEventListener("click", () => {
  selectedVerseKeys.clear();
  scriptContainer.querySelectorAll(".verse-line").forEach(line => {
    line.classList.remove("verse-selected");
    const button = line.querySelector(".verse-select-button");
    if (button) { button.textContent = "+ تحديد"; button.setAttribute("aria-pressed", "false"); }
  });
  updateSelectionToolbar();
});
renderHashtagLibrary();
populateSurahNavigation([]); // Populate the surah menu immediately, independently of the remote corpus.
render(); loadRootData();
