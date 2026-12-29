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
function renderScript(verses) {
  scriptContainer.replaceChildren();
  const fragment=document.createDocumentFragment();
  let currentSurah=0;
  for (const verse of verses) {
    if (verse.surah!==currentSurah) {
      currentSurah=verse.surah;
      const heading=document.createElement("h3");
      heading.className="surah-heading"; heading.textContent="سورة "+(surahNames[currentSurah-1]||""); fragment.append(heading);
    }
    const line=document.createElement("p"); line.className="verse-line"; line.id="verse-"+verse.surah+"-"+verse.ayah; line.dataset.surah=String(verse.surah); line.dataset.ayah=String(verse.ayah);
    for (const word of verse.words) {
      if (word.root) {
        const link=document.createElement("a");
        link.className="script-word"; link.href="#root="+encodeURIComponent(word.root);
        link.dataset.root=word.root; link.textContent=word.form; link.title="افتح الجذر "+toArabic(word.root);
        link.addEventListener("click",event=>{event.preventDefault();openRoot(word.root);});
        line.append(link,document.createTextNode(" "));
      } else line.append(document.createTextNode(word.form+" "));
    }
    const marker=document.createElement("span"); marker.className="verse-marker"; marker.textContent="۞ "+verse.ayah;
    line.append(marker); fragment.append(line);
  }
  scriptContainer.append(fragment);
  scriptStatus.textContent=verses.length.toLocaleString("ar")+" آية · اضغط على الكلمات المرتبطة بجذر";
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
function populateSurahNavigation(verses) {
  const counts=new Map();
  for (const verse of verses) counts.set(verse.surah,Math.max(counts.get(verse.surah)||0,verse.ayah));
  surahSelect.replaceChildren(new Option("اختر السورة",""));
  for (let number=1;number<=114;number++) {
    const option=new Option("سورة "+surahNames[number-1],String(number));
    if (!counts.has(number)) option.disabled=true;
    surahSelect.append(option);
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
function showRoot(item) {
  detail.className=""; detail.replaceChildren();
  const root=document.createElement("div"); root.className="detail-root"; root.textContent=item.root;
  const raw=document.createElement("p"); raw.className="detail-meta"; raw.textContent="رمز الجذر في المصدر: "+item.source_root;
  const meta=document.createElement("p"); meta.className="detail-meta"; meta.textContent="عدد مواضع الكلمات: "+item.occurrence_count.toLocaleString("ar");
  const connectionHeading=document.createElement("h3");
  connectionHeading.className="letter-connections-heading";
  connectionHeading.textContent="خريطة الحروف والجذور والكلمات";
  const connectionNote=document.createElement("p");
  connectionNote.className="letter-connections-note";
  connectionNote.textContent="كل حرف يعرض كلمات من جذور أخرى تشترك معه في الحرف نفسه. اضغط على أي كلمة لفتح جذرها ورؤية صلة الاشتراك.";
  const connectionMap=document.createElement("div");
  connectionMap.className="letter-connection-map";
  const cleanArabic=value=>(value||"").normalize("NFC").replace(/[\\u064B-\\u065F\\u0670\\u0640]/g,"");
  const rootLetters=[...new Set([...cleanArabic(item.root)])];
  rootLetters.forEach((letter,index)=>{
    const card=document.createElement("section");
    card.className="letter-connection-card";
    const node=document.createElement("div");
    node.className="letter-connection-node";
    node.textContent=letter;
    const connector=document.createElement("div");
    connector.className="letter-connection-stem";
    const words=document.createElement("div");
    words.className="letter-connection-words";
    // Find other lexical roots whose root spelling contains this exact letter.
    const connectedRoots=(books.quran.roots||[])
      .filter(candidate=>candidate.source_root!==item.source_root && [...cleanArabic(candidate.root)].includes(letter))
      .sort((a,b)=>a.root.localeCompare(b.root,"ar"))
      .slice(0,3);
    connectedRoots.forEach(candidate=>{
      const representativeForms=(candidate.forms||[]).slice(0,3);
      representativeForms.forEach(form=>{
        const word=document.createElement("button");
        word.type="button";
        word.className="letter-connected-word";
        word.title="افتح الجذر "+candidate.root;
        const label=document.createElement("strong");
        label.textContent=form.form;
        const rootLabel=document.createElement("small");
        rootLabel.textContent="الجذر: "+candidate.root;
        const places=document.createElement("small");
        places.textContent=(form.occurrences||[]).length.toLocaleString("ar")+" موضع";
        word.append(label,rootLabel,places);
        word.addEventListener("click",()=>openRoot(candidate.source_root,{
          fromRoot:item.source_root,fromRootArabic:item.root,letter
        }));
        words.append(word);
      });
    });
    if(!connectedRoots.length){
      const none=document.createElement("small");
      none.className="letter-connection-empty";
      none.textContent="لا توجد جذور أخرى تشترك بهذا الحرف في البيانات الحالية";
      words.append(none);
    }
    const caption=document.createElement("div");
    caption.className="letter-connection-caption";
    caption.textContent="الحرف "+(index+1)+" · جذور تشترك في "+letter;
    card.append(node,connector,words,caption);
    connectionMap.append(card);
  });
  const connectionProof=document.createElement("p");
  connectionProof.className="letter-connections-note";
  connectionProof.textContent="المعيار هنا هو وجود الحرف نفسه في كتابة الجذر؛ لا يعني ذلك وحده وجود صلة اشتقاقية أو دلالية.";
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
  detail.append(root,raw,meta,connectionBanner,connectionHeading,connectionNote,connectionMap,connectionProof,heading,forms,versesHeading,versesList);
}
document.querySelectorAll(".tab").forEach(button=>button.addEventListener("click",()=>{
  activeBook=button.dataset.book; selectedRoot=null; rootConnectionContext=null;
  document.querySelectorAll(".tab").forEach(tab=>tab.classList.toggle("active",tab===button));
  scriptSection.hidden=activeBook!=="quran"; search.value="";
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
render(); loadRootData();
