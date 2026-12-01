const STORAGE_KEY = 'pm7_autosave_v1';
const RECOVERY_KEY = 'pm7_crash_recovery_v1';
const BACKUP_LIST_KEY = 'pm7_backups_v1';
const REMOTE_CHANGES_ALL_URL = 'changes/changes.all';
const FORMAT_VERSION = 2;

const state = {
  formatVersion: FORMAT_VERSION,
  projectName: 'Untitled-1',
  width: 595,
  height: 842,
  orientation: 'Tall',
  doubleSided: true,
  facingPages: false,
  pageNumStyle: 'arabic',
  marginInside: 72,
  marginOutside: 54,
  marginTop: 54,
  marginBottom: 54,
  gutter: 0,
  bleed: 0,
  safeArea: 0,
  showBleedSafe: false,
  rulerUnit: 'pt',
  uiMode: 'classic',
  autoSaveEnabled: true,
  smartGuides: true,
  aiPrivacyAllowSend: true,
  customDictionary: ['मराठी', 'प्रकाशक', 'जोडाक्षर', 'पानमांडणी', 'वंशावळ'],
  numeralMode: 'devanagari',
  printJobCard: { client: '', copies: 100, paper: '70 GSM Maplitho', binding: 'Perfect Binding', stage: 'Design', dueDate: '' },
  columns: 1,
  columnGap: 12,
  zeroX: 0,
  zeroY: 0,
  lockGuides: false,
  snapToGuides: true,
  hGuides: [],
  vGuides: [],
  autoflow: false,
  isMaster: false,
  activeMasterSide: 'L', // 'L' किंवा 'R'
  currentPage: 0,
  pages: [[]],
  pageMasterConfig: [{ L: false, R: false }],
  changeFolders: [],
  activeFolderIndex: -1,
  masterItems: [],
  masterItemsL: [],
  masterItemsR: [],
  layers: [{ name: 'Default', visible: true, locked: false }],
  activeLayer: 'Default',
  colors: ['#000000', '#ffffff', '#ff0000', '#008000', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#808080', '#c0c0c0', '#800000', '#000080'],
  activeStroke: '#000000',
  activeFill: '#ffffff',
  library: [],
  mediaLibrary: [],
  hyperlinks: [],
  linksLog: [],
  bookChapters: ['Chapter-1.pmd'],
  recentFiles: ['Untitled-1.pmd'],
  indexEntries: [],
  tabStops: [],
  styles: {
    'Body text': { font: "'Times New Roman', serif", size: 12, leading: 14.4, bold: false, italic: false, align: 'left' },
    'Headline': { font: "Tahoma, Arial, sans-serif", size: 24, leading: 28.8, bold: true, italic: false, align: 'left' },
    'Subhead 1': { font: "Tahoma, Arial, sans-serif", size: 18, leading: 21.6, bold: true, italic: false, align: 'left' },
    'Subhead 2': { font: "Tahoma, Arial, sans-serif", size: 14, leading: 16.8, bold: true, italic: true, align: 'left' },
    'Caption': { font: "Tahoma, Arial, sans-serif", size: 10, leading: 12, bold: false, italic: true, align: 'left' }
  }
};

function setSaveStatus(statusText, mode = 'saved') {
  const badge = document.getElementById('saveStatusBadge');
  if (!badge) return;
  badge.textContent = statusText;
  badge.className = 'save-status-badge ' + (
    mode === 'saving' ? 'status-saving' : mode === 'unsaved' ? 'status-unsaved' : 'status-saved'
  );
}

try {
  const cached = localStorage.getItem(STORAGE_KEY);
  if (cached) {
    const parsed = JSON.parse(cached);
    if (parsed && typeof parsed === 'object') {
      Object.assign(state, parsed);
    }
  }
} catch (err) {
  console.warn('Cache load error:', err);
}

// वेबसाइट उघडल्यावर नेहमी कोरे पांढरे पान दिसेल; changes.all मधील फोल्डर्स खाली शेजारी येतील
state.pages = [[]];
state.pageMasterConfig = [{ L: false, R: false }];
state.currentPage = 0;
state.isMaster = false;
state.activeFolderIndex = -1;
state.formatVersion = FORMAT_VERSION;
if (!Array.isArray(state.masterItemsL)) state.masterItemsL = Array.isArray(state.masterItems) ? [...state.masterItems] : [];
if (!Array.isArray(state.masterItemsR)) state.masterItemsR = [];

const MAX_UNDO_HISTORY = 60;
let undoStack = [];
let redoStack = [];
let savedSnapshot = JSON.stringify(state);
let safetyBaselineSnapshot = JSON.stringify(state);
let clipboardItem = null;
let currentTool = 'pointer';
let selectedIds = [];
let selectedEl = null;
let activeDockTab = 'colors';
let allPalettesHidden = false;
let storyMode = false;
let multiSelectTouch = false;
let savedTextRange = null; // सिलेक्ट केलेल्या अक्षर/शब्द/ओळींची रेंज
let pinnedContextMenuPos = null; // टूलबॉक्स एका जागी स्थिर ठेवण्यासाठी

/* =========================================================
   SPECIAL FONT FILE (SERIAL 1-45) + ALLFONT LOADER & FONT LOCK
   ========================================================= */
const SPECIAL_FONT_FILES_ORDERED = [
  'Arial Black.ttf',
  'Arial Regular.ttf',
  'Mangal Regular.ttf',
  'Nirmala Regular.ttf',
  'Times New Roman Regular.ttf',
  'Shreelipi_0706 (1).TTF',
  'Shreelipi_0708 (1).TTF',
  'Shreelipi_0711.TTF',
  'Shreelipi_0712.TTF',
  'Shreelipi_0714.TTF',
  'Shreelipi_0715.TTF',
  'Shreelipi_2446.TTF',
  'Shreelipi_4670.TTF',
  'Shreelipi_4671.TTF',
  'Shreelipi_4672.TTF',
  'Shreelipi_4673.TTF',
  'Shreelipi_4674.TTF',
  'Shreelipi_4676.TTF',
  'Shreelipi_4684.TTF',
  'Shreelipi_5032.TTF',
  'Shivaji01.ttf',
  'Shivaji02.ttf',
  'Shivaji05.ttf',
  'K011.TTF',
  'K012.TTF',
  'K014.TTF',
  'K016.TTF',
  'K017.TTF',
  'K050.ttf',
  'KRDEV010.ttf',
  'KRDEV011.ttf',
  'KRDEV016.TTF',
  'KRDEV040 BOLD.ttf',
  'KRDEV080.TTF',
  'KRDEV40.ttf',
  'Kruti Dev 016.ttf',
  'KF-Kiran Normal.ttf',
  'Priya Normal.ttf',
  'DVW-TTGanesh Normal.ttf',
  'DVW-TTYogesh Normal.ttf',
  'ARJUN_TH.TTF',
  'ARJUN_WD.TTF',
  'Marathi Sharada Normal.ttf',
  'Marathi-Kanak Normal.ttf',
  'Priya.ttf'
];

let specialFontToolEnabled = false;
let activeSpecialFontFamily = '';
let fontConverterEnabled = false;
let isApplyingFontConversion = false;
let isComposingText = false;
let suppressNextNewlineConversion = false;

const DIRECT_TTF_SOURCES = [
  { url: 'allfont/newlipi220709.TTF', groupId: 'zipGroup_newlipi', name: 'newlipi220709', legacy: true },
  { url: 'allfont/ARJUN_TH.TTF', groupId: 'zipGroup_newlipi', name: 'ARJUN_TH', legacy: true },
  { url: 'allfont/ARJUN_WD.TTF', groupId: 'zipGroup_newlipi', name: 'ARJUN_WD', legacy: true },
  { url: 'allfont/Marathi Sharada Normal.ttf', groupId: 'zipGroup_newlipi', name: 'Marathi Sharada Normal', legacy: true },
  { url: 'allfont/Marathi-Kanak Normal.ttf', groupId: 'zipGroup_newlipi', name: 'Marathi-Kanak Normal', legacy: true },
  { url: 'allfont/Priya.ttf', groupId: 'zipGroup_newlipi', name: 'Priya', legacy: true },
  { url: 'allfont/Shreelipi_0714.TTF', groupId: 'zipGroup_shreelipi', name: 'Font30714', legacy: true }
];

const ALLFONT_ZIP_SOURCES = [
  { url: 'allfont/shreelipi.ttf.zip', groupId: 'zipGroup_shreelipi' },
  { url: 'allfont/shivaji.ttf.zip', groupId: 'zipGroup_shivaji' },
  { url: 'allfont/krutidev.ttf.zip', groupId: 'zipGroup_krutidev' },
  { url: 'allfont/kiran.ttf.zip', groupId: 'zipGroup_kiran' },
  { url: 'allfont/dvbw.ttf.zip', groupId: 'zipGroup_dvbw' }
];

const registeredFontSet = new Set();
const loadedFontFaces = [];
const fontHealthReport = [];

function getEffectiveTypingFont(itemFont) {
  if (specialFontToolEnabled && activeSpecialFontFamily) {
    return activeSpecialFontFamily;
  }
  return itemFont || document.getElementById('fontFamily').value || "'Noto Sans Devanagari', Mangal, sans-serif";
}

function getCurrentActiveFontForConverter(el) {
  if (specialFontToolEnabled && activeSpecialFontFamily) {
    return activeSpecialFontFamily;
  }
  const resolved = resolveRenderedFontFamily(el, '');
  if (resolved) return resolved;
  const sel = document.getElementById('fontFamily');
  return (sel && sel.value) ? sel.value : "'Noto Sans Devanagari', Mangal, sans-serif";
}

function resolveRenderedFontFamily(el, fallbackFont) {
  if (!el) return fallbackFont || '';
  if (el.dataset && el.dataset.lockedFont) return el.dataset.lockedFont;
  const hostItem = el.closest ? el.closest('.item') : null;
  if (hostItem) {
    const id = parseFloat(hostItem.dataset.id);
    const obj = getActiveItems().find(i => i.id === id);
    if (obj && obj.font) return obj.font;
  }
  const inlineFont = el.style && el.style.fontFamily;
  if (inlineFont) return inlineFont;
  const compFont = window.getComputedStyle ? window.getComputedStyle(el).fontFamily : '';
  return compFont || fallbackFont || '';
}

function lockDomFontFamily(el, fontStr) {
  if (!el || !fontStr) return;
  el.dataset.lockedFont = fontStr;
  el.style.setProperty('font-family', fontStr, 'important');
}

function enforceAllLockedFonts() {
  document.querySelectorAll('[data-locked-font]').forEach(el => {
    const f = el.dataset.lockedFont;
    if (f) el.style.setProperty('font-family', f, 'important');
  });
}

function isLegacyNonUnicodeFont(fontFamilyStr) {
  if (!fontFamilyStr) return false;
  const f = String(fontFamilyStr).toLowerCase();
  return (
    f.includes('newlipi') ||
    f.includes('arjun') ||
    f.includes('sharada') ||
    f.includes('kanak') ||
    f.includes('priya') ||
    f.includes('30714') ||
    f.includes('shreelipi') ||
    f.includes('shivaji') ||
    f.includes('krutidev') ||
    f.includes('kiran') ||
    f.includes('dvbw') ||
    f.includes('k01') ||
    f.includes('k050') ||
    f.includes('krdev') ||
    f.includes('kruti') ||
    f.includes('dvw-')
  );
}

/* =========================================================
   RICH WORD DICTIONARY + ENGLISH -> MARATHI + LEGACY ENGINE
   ========================================================= */
const ROMAN_WORD_OVERRIDES = {
  'sujal': 'सुजल',
  'bhosle': 'भोसले',
  'bhosale': 'भोसले',
  'ghyave': 'घ्यावे',
  'dhyey': 'ध्येय',
  'dyave': 'द्यावे',
  'maharashtra': 'महाराष्ट्र',
  'marathi': 'मराठी',
  'beed': 'बीड',
  'pune': 'पुणे',
  'mumbai': 'मुंबई',
  'nagpur': 'नागपूर',
  'nashik': 'नाशिक',
  'sambhajinagar': 'संभाजीनगर',
  'chhatrapati': 'छत्रपती',
  'shivaji': 'शिवाजी',
  'maharaj': 'महाराज',
  'shree': 'श्री',
  'shri': 'श्री',
  'lipi': 'लिपी',
  'shreelipi': 'श्रीलिपी',
  'kiran': 'किरण',
  'ganesh': 'गणेश',
  'yogesh': 'योगेश',
  'arjun': 'अर्जुन',
  'priya': 'प्रिया',
  'sharada': 'शारदा',
  'kanak': 'कनक',
  'dnyandeo': 'ज्ञानदेव',
  'dnyaneshwar': 'ज्ञानेश्वर',
  'namdeo': 'नामदेव',
  'namdev': 'नामदेव',
  'surekha': 'सुरेखा',
  'ubale': 'उबाळे',
  'saurabh': 'सौरभ',
  'santosh': 'संतोष',
  'kotule': 'कोटुळे',
  'pagemaker': 'पेजमेकर',
  'india': 'इंडिया',
  'bharat': 'भारत',
  'namaskar': 'नमस्कार',
  'dhanyawad': 'धन्यवाद',
  'dhanyavad': 'धन्यवाद',
  'swatantrata': 'स्वातंत्र्य',
  'samvidhan': 'संविधान',
  'prashasan': 'प्रशासन',
  'karyalaya': 'कार्यालय',
  'pramanpatra': 'प्रमाणपत्र',
  'pratibha': 'प्रतिभा',
  'shaktishali': 'शक्तिशाली',
  'vyavastha': 'व्यवस्था',
  'vyavahar': 'व्यवहार',
  'adhyayan': 'अध्ययन',
  'adhyapak': 'प्राध्यापक',
  'vidyalay': 'विद्यालय',
  'mahavidyalaya': 'महाविद्यालय',
  'pariksha': 'परीक्षा',
  'shashan': 'शासन',
  'sarkar': 'सरकार',
  'nyayalaya': 'न्यायालय',
  'pratigya': 'प्रतिज्ञा',
  'patra': 'पत्र',
  'kagaz': 'कागद',
  'vanshaval': 'वंशावळ',
  'kutumb': 'कुटुंब',
  'parivar': 'परिवार',
  'granth': 'ग्रंथ',
  'pustak': 'पुस्तक',
  'prakashan': 'प्रकाशन',
  'jodakshar': 'जोडाक्षर',
  'panmandani': 'पानमांडणी',
  'satya': 'सत्य',
  'ahinsa': 'अहिंसा',
  'karmayogi': 'कर्मयोगी',
  'vishwas': 'विश्वास',
  'sahyog': 'सहयोग',
  'pragati': 'प्रगती',
  'unnati': 'उन्नती',
  'samaj': 'समाज',
  'seva': 'सेवा',
  'kartavya': 'कर्तव्य',
  'adhikar': 'अधिकार',
  'swachhta': 'स्वच्छता',
  'aarogya': 'आरोग्य',
  'paryavaran': 'पर्यावरण',
  'jal': 'जल',
  'bha': 'भा',
  'na': 'न',
  'bhan': 'भान'
};

const DEVANAGARI_WORD_OVERRIDES = {
  'सुजल': 'सुजल',
  'भोसले': 'भोसले',
  'घ्यावे': 'घ्यावे',
  'ध्येय': 'ध्येय',
  'द्यावे': 'द्यावे',
  'भान': 'भान',
  'ज्ञानेश्वर': 'ज्ञानेश्वर',
  'ज्ञानदेव': 'ज्ञानदेव',
  'महाराष्ट्र': 'महाराष्ट्र',
  'स्वातंत्र्य': 'स्वातंत्र्य',
  'संविधान': 'संविधान',
  'प्रतिज्ञा': 'प्रतिज्ञा',
  'जोडाक्षर': 'जोडाक्षर',
  'जोडाक्षरे': 'जोडाक्षरे',
  'वंशावळ': 'वंशावळ',
  'प्रमाणपत्र': 'प्रमाणपत्र',
  'महाविद्यालय': 'महाविद्यालय',
  'व्यावसायिक': 'व्यावसायिक',
  'व्यवस्थापन': 'व्यवस्थापन',
  'प्रशासकीय': 'प्रशासकीय',
  'सन्माननीय': 'सन्माननीय',
  'आदरणीय': 'आदरणीय',
  'उल्लेखनीय': 'उल्लेखनीय',
  'अविस्मरणीय': 'अविस्मरणीय'
};

const ROMAN_CONJUNCTS = [
  ['ksh', 'क्ष'], ['dny', 'ज्ञ'], ['gy', 'ज्ञ'], ['shr', 'श्र'],
  ['chh', 'छ'], ['shh', 'ष'], ['sh', 'श'], ['ch', 'च'],
  ['kh', 'ख'], ['gh', 'घ'], ['jh', 'झ'], ['th', 'थ'], ['dh', 'ध'],
  ['ph', 'फ'], ['bh', 'भ'], ['tr', 'त्र'], ['ny', 'ञ'], ['ng', 'ङ']
];

const ROMAN_VOWELS_INDEPENDENT = {
  'aa': 'आ', 'ee': 'ई', 'ii': 'ई', 'oo': 'ऊ', 'uu': 'ऊ',
  'ai': 'ऐ', 'au': 'औ', 'ou': 'औ', 'ri': 'ऋ', 'ru': 'ऋ',
  'a': 'अ', 'i': 'इ', 'u': 'उ', 'e': 'ए', 'o': 'ओ'
};

const ROMAN_MATRAS = {
  'aa': 'ा', 'ee': 'ी', 'ii': 'ी', 'oo': 'ू', 'uu': 'ू',
  'ai': 'ै', 'au': 'ौ', 'ou': 'ौ', 'ri': 'ृ', 'ru': 'ृ',
  'a': '', 'i': 'ि', 'u': 'ु', 'e': 'े', 'o': 'ो'
};

const ROMAN_CONSONANTS = {
  'k': 'क', 'g': 'ग', 'c': 'क', 'j': 'ज', 'z': 'झ',
  't': 'त', 'd': 'द', 'n': 'न', 'p': 'प', 'b': 'ब',
  'm': 'म', 'y': 'य', 'r': 'र', 'l': 'ल', 'v': 'व',
  'w': 'व', 's': 'स', 'h': 'ह', 'f': 'फ', 'q': 'क', 'x': 'क्स'
};

function romanWordToDevanagari(word) {
  if (!word) return '';
  const lower = word.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(ROMAN_WORD_OVERRIDES, lower)) {
    return ROMAN_WORD_OVERRIDES[lower];
  }

  let out = '';
  let i = 0;

  while (i < lower.length) {
    let cons = '';
    let consLen = 0;

    for (const [pat, dev] of ROMAN_CONJUNCTS) {
      if (lower.startsWith(pat, i)) {
        cons = dev;
        consLen = pat.length;
        break;
      }
    }

    if (!cons && Object.prototype.hasOwnProperty.call(ROMAN_CONSONANTS, lower[i])) {
      cons = ROMAN_CONSONANTS[lower[i]];
      consLen = 1;
    }

    if (cons) {
      i += consLen;
      if ((lower[i] === 'n' || lower[i] === 'm') && i + 1 < lower.length) {
        const afterN = lower[i + 1];
        const isNextVowel = ['a', 'e', 'i', 'o', 'u'].includes(afterN);
        if (!isNextVowel && afterN !== 'y' && afterN !== 'r' && afterN !== 'l' && afterN !== 'v' && afterN !== 'w') {
          out += cons + 'ं';
          i += 1;
          continue;
        }
      }

      let matra = '';
      let hasExplicitVowel = false;
      for (const mKey of ['aa', 'ee', 'ii', 'oo', 'uu', 'ai', 'au', 'ou', 'ri', 'ru', 'a', 'i', 'u', 'e', 'o']) {
        if (lower.startsWith(mKey, i)) {
          matra = ROMAN_MATRAS[mKey];
          i += mKey.length;
          hasExplicitVowel = true;
          break;
        }
      }

      if (!hasExplicitVowel) {
        const nextIsCons = i < lower.length && (
          ROMAN_CONJUNCTS.some(([p]) => lower.startsWith(p, i)) ||
          Object.prototype.hasOwnProperty.call(ROMAN_CONSONANTS, lower[i])
        );
        if (nextIsCons) {
          out += cons + '्';
        } else {
          out += cons;
        }
      } else {
        out += cons + matra;
      }
      continue;
    }

    let vowelMatched = false;
    for (const vKey of ['aa', 'ee', 'ii', 'oo', 'uu', 'ai', 'au', 'ou', 'ri', 'ru', 'a', 'i', 'u', 'e', 'o']) {
      if (lower.startsWith(vKey, i)) {
        out += ROMAN_VOWELS_INDEPENDENT[vKey];
        i += vKey.length;
        vowelMatched = true;
        break;
      }
    }
    if (vowelMatched) continue;

    out += word[i];
    i += 1;
  }

  return DEVANAGARI_WORD_OVERRIDES[out] || out;
}

const SHREELIPI_FULL_CONJUNCTS = [
  ['क्ष्ण', 'úU'], ['क्ष्म', 'ú‘'], ['क्ष्व', 'úd'], ['क्ष्य', 'ú¶'], ['क्ष्र', 'ú«'],
  ['क्ष', 'j'], ['ज्ञ', 'k'], ['त्र', 'Ì'], ['श्र', 'l'], ['द्य', 'Ú'], ['द्ध', 'Õ'],
  ['द्व', 'Û'], ['द्ब', 'Ü'], ['द्म', 'Ù'], ['द्र', 'Ð'], ['क्त', 'º$'], ['क्र', 'H$'],
  ['क्व', '³d'], ['क्ल', '³b'], ['क्य', '³¶'], ['ख्र', 'I«$'], ['ख्य', '»¶'],
  ['ग्र', 'J«'], ['ग्य', '½¶'], ['घ्य', '¿¶'], ['घ्र', 'L«'], ['च्र', 'M«'], ['च्य', 'À¶'],
  ['ज्र', 'O«'], ['ज्य', 'Á¶'], ['ज्व', 'Ád'], ['झ्र', 'P«'], ['झ्य', 'Â¶'],
  ['ट्ट', 'ÅQ>'], ['ट्ठ', 'ÅR>'], ['ट्र', 'Q>«'], ['ड्र', 'S>«'], ['ढ्र', 'T>«'],
  ['ण्य', 'Ê¶'], ['त्र्य', 'Ì¶'], ['त्य', 'Ë¶'], ['त्व', 'Ëd'], ['त्स', 'Ëg'],
  ['थ्य', 'Ï¶'], ['ध्र', 'Y«'], ['ध्य', 'Ü¶'], ['ध्व', 'Üd'],
  ['न्न', 'Þ'], ['न्य', 'Ý¶'], ['न्ह', 'Ýh'],
  ['प्र', 'à'], ['प्ल', 'ßb'], ['प्य', 'ß¶'], ['फ्फ', 'â\$'], ['फ्र', '\$«'],
  ['ब्र', '~«'], ['ब्य', '~¶'], ['भ्र', 'ä'], ['भ्य', 'ä¶'],
  ['म्र', '‘«'], ['म्य', 'å¶'], ['म्ह', 'åh'], ['य्य', 'æ¶'],
  ['ल्ल', 'ëb'], ['ल्य', 'ë¶'], ['ल्ह', 'ëh'],
  ['व्र', 'd«'], ['व्य', 'ì¶'], ['श्व', 'íd'], ['श्य', 'í¶'], ['श्च', 'íM'],
  ['ष्ठ', 'îR>'], ['ष्ट', 'îQ>'], ['ष्ण', 'îU'], ['ष्य', 'î¶'],
  ['स्र', 'g«'], ['स्य', 'ñ¶'], ['स्व', 'ñd'], ['स्त', 'ñV'], ['स्थ', 'ñW'], ['स्न', 'ñZ'], ['स्म', 'ñ‘'],
  ['ह्र', 'ø'], ['ह्य', '÷'], ['ह्व', 'ù'], ['ह्म', '÷‘'], ['ह्न', '÷Z']
];

const SHREELIPI_HALF_CONSONANTS = {
  'क्': '³', 'ख्': '»', 'ग्': '½', 'घ्': '¿', 'ङ्': 'L>',
  'च्': 'À', 'छ्': 'N>', 'ज्': 'Á', 'झ्': 'Â', 'ञ्': 'Ã',
  'ट्': 'Q>्', 'ठ्': 'R>्', 'ड्': 'S>्', 'ढ्': 'T>्', 'ण्': 'Ê',
  'त्': 'Ë', 'थ्': 'Ï', 'द्': 'X²', 'ध्': 'Ü', 'न्': 'Ý',
  'प्': 'ß', 'फ्': 'â', 'ब्': 'ã', 'भ्': 'ä', 'म्': 'å',
  'य्': 'æ', 'ल्': 'ë', 'व्': 'ì', 'श्': 'í', 'ष्': 'î',
  'स्': 'ñ', 'ह्': '÷', 'ळ्': 'ë>'
};

const SHREELIPI_FULL_CONSONANTS = {
  'क': 'H$', 'ख': 'I', 'ग': 'J', 'घ': 'K', 'ङ': 'L>',
  'च': 'M', 'छ': 'N', 'ज': 'O', 'झ': 'P', 'ञ': 'Ã',
  'ट': 'Q>', 'ठ': 'R>', 'ड': 'S>', 'ढ': 'T>', 'ण': 'U',
  'त': 'V', 'थ': 'W', 'द': 'X', 'ध': 'Y', 'न': 'Z',
  'प': 'n', 'फ': '\$', 'ब': '~', 'भ': '^', 'म': '‘',
  'य': '¶', 'र': 'a', 'ल': 'b', 'व': 'd', 'श': 'e',
  'ष': 'f', 'स': 'g', 'ह': 'h', 'ळ': 'i', 'क्ष': 'j', 'ज्ञ': 'k'
};

const SHREELIPI_INDEPENDENT_VOWELS = {
  'अ': 'A', 'आ': 'Am', 'इ': 'B', 'ई': 'B©', 'उ': 'C', 'ऊ': 'D',
  'ऋ': 'F$', 'ए': 'E', 'ऐ': 'Eo', 'ओ': 'Amo', 'औ': 'Am¡', 'अं': 'A§', 'अः': 'A:'
};

const SHREELIPI_MATRAS = {
  'ा': 'm', 'ी': 'r', 'ु': 'w', 'ू': 'y', 'ृ': '¥',
  'े': 'o', 'ै': '¡', 'ो': 'mo', 'ौ': 'm¡', 'ं': '§', 'ः': ':', 'ॅ': '°', 'ॉ': 'm°'
};

const KRUTI_FULL_CONJUNCTS = [
  ['क्ष', '{k'], ['ज्ञ', 'K'], ['त्र', '='], ['श्र', 'J'], ['द्य', '|'], ['द्ध', ')'],
  ['द्व', '}'], ['द्र', 'nz'], ['क्त', 'Dr'], ['क्र', 'Ø'], ['ग्र', 'xz'], ['प्र', 'iz'],
  ['भ्र', 'Hk'], ['ध्र', '/z'], ['ह्र', 'à'], ['्य', ';'], ['्र', 'z']
];

const KRUTI_HALF_CONSONANTS = {
  'क्': 'D', 'ख्': '[', 'ग्': 'X', 'घ्': '?', 'च्': 'P', 'ज्': 'T', 'झ्': '÷',
  'ण्': '.k', 'त्': 'R', 'थ्': 'F', 'द्': 'n~', 'ध्': '/', 'न्': 'U',
  'प्': 'I', 'फ्': '¶', 'ब्': 'C', 'भ्': 'H', 'म्': 'E',
  'य्': ';', 'ल्': 'Y', 'व्': 'O', 'श्': '’', 'ष्': '"', 'स्': 'L', 'ह्': 'à'
};

const KRUTI_FULL_CONSONANTS = {
  'क': 'd', 'ख': '[k', 'ग': 'x', 'घ': '?k', 'ङ': '³',
  'च': 'p', 'छ': 'N', 'ज': 't', 'झ': '>', 'ञ': '´',
  'ट': 'V', 'ठ': 'B', 'ड': 'M', 'ढ': '<', 'ण': '.k',
  'त': 'r', 'थ': 'Fk', 'द': 'n', 'ध': '/k', 'न': 'u',
  'प': 'i', 'फ': 'Q', 'ब': 'c', 'भ': 'Hk', 'म': 'e',
  'य': ';', 'र': 'j', 'ल': 'y', 'व': 'o', 'श': '’k',
  'ष': '"k', 'स': 'l', 'ह': 'g', 'ळ': 'G', 'क्ष': '{k', 'ज्ञ': 'K'
};

const KRUTI_INDEPENDENT_VOWELS = {
  'अ': 'v', 'आ': 'vk', 'इ': 'b', 'ई': 'bZ', 'उ': 'm', 'ऊ': 'Å',
  'ऋ': '_', 'ए': ',', 'ऐ': ',s', 'ओ': 'vks', 'औ': 'vkS', 'अं': 'va', 'अः': 'v%'
};

const KRUTI_MATRAS = {
  'ा': 'k', 'ी': 'h', 'ु': 'q', 'ू': 'w', 'ृ': '`',
  'े': 's', 'ै': 'S', 'ो': 'ks', 'ौ': 'kS', 'ं': 'a', 'ः': '%', 'ॅ': 'W', 'ॉ': 'kW'
};

const DEV_DIGITS_MAP = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };

function detectLegacyFamily(fontFamilyStr) {
  const f = String(fontFamilyStr || '').toLowerCase();
  if (
    f.includes('shreelipi') || f.includes('30714') || f.includes('newlipi') ||
    f.includes('arjun') || f.includes('sharada') || f.includes('kanak') || f.includes('priya')
  ) {
    return 'shreelipi';
  }
  if (
    f.includes('shivaji') || f.includes('krutidev') || f.includes('k01') ||
    f.includes('k050') || f.includes('krdev') || f.includes('kruti') ||
    f.includes('kiran') || f.includes('dvbw') || f.includes('dvw-')
  ) {
    return 'krutidev';
  }
  return 'unicode';
}

function devanagariToLegacyCode(devText, family) {
  if (!devText || family === 'unicode') return devText;
  const isShree = family === 'shreelipi';
  const conjuncts = isShree ? SHREELIPI_FULL_CONJUNCTS : KRUTI_FULL_CONJUNCTS;
  const halfMap = isShree ? SHREELIPI_HALF_CONSONANTS : KRUTI_HALF_CONSONANTS;
  const fullMap = isShree ? SHREELIPI_FULL_CONSONANTS : KRUTI_FULL_CONSONANTS;
  const vowelMap = isShree ? SHREELIPI_INDEPENDENT_VOWELS : KRUTI_INDEPENDENT_VOWELS;
  const matraMap = isShree ? SHREELIPI_MATRAS : KRUTI_MATRAS;
  const ikarChar = isShree ? '{’' : 'f';
  const rephChar = isShree ? '©' : 'Z';

  let src = devText
    .replace(/।/g, '.')
    .replace(/[०-९]/g, d => DEV_DIGITS_MAP[d] || d);

  src = src.replace(/((?:[क-हळक्षज्ञ]्)*[क-हळक्षज्ञ])ि/g, '\uE001$1');
  src = src.replace(/र्((?:[क-हळक्षज्ञ]्)*[क-हळक्षज्ञ][ाीुूृेैोौॉॅ]*)/g, '$1\uE002');

  let out = '';
  let i = 0;
  while (i < src.length) {
    if (src[i] === '\uE001') {
      out += ikarChar;
      i += 1;
      continue;
    }
    if (src[i] === '\uE002') {
      out += rephChar;
      i += 1;
      continue;
    }

    let matched = false;
    for (const [pat, code] of conjuncts) {
      if (src.startsWith(pat, i)) {
        out += code;
        i += pat.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    if (i + 1 < src.length && src[i + 1] === '्') {
      const pair = src.slice(i, i + 2);
      if (Object.prototype.hasOwnProperty.call(halfMap, pair)) {
        out += halfMap[pair];
        i += 2;
        continue;
      }
    }

    const ch = src[i];
    if (Object.prototype.hasOwnProperty.call(fullMap, ch)) {
      out += fullMap[ch];
      i += 1;
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(vowelMap, ch)) {
      out += vowelMap[ch];
      i += 1;
      continue;
    }
    if (Object.prototype.hasOwnProperty.call(matraMap, ch)) {
      out += matraMap[ch];
      i += 1;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function convertSegmentWithFontConverter(segment, fontFamilyStr) {
  if (!segment) return '';
  const withMarathi = segment.replace(/[A-Za-z]+/g, (w) => romanWordToDevanagari(w));
  const family = detectLegacyFamily(fontFamilyStr);
  if (family === 'unicode') return withMarathi;
  return devanagariToLegacyCode(withMarathi, family);
}

function autoConvertForSelectedFont(text, fontFamilyStr) {
  if (!text) return '';
  if (fontConverterEnabled) {
    return convertSegmentWithFontConverter(text, fontFamilyStr);
  }
  if (isLegacyNonUnicodeFont(fontFamilyStr)) return text;
  return text.replace(/[A-Za-z]+/g, (w) => romanWordToDevanagari(w));
}

function toggleFontConverterPanel(e) {
  if (e) e.stopPropagation();
  const panel = document.getElementById('fontConverterPanel');
  if (!panel) return;
  const isHidden = panel.style.display === 'none';
  panel.style.display = isHidden ? 'flex' : 'none';
  updateFontConverterUI();
}

function setFontConverterState(isOn) {
  fontConverterEnabled = !!isOn;
  updateFontConverterUI();
  const panel = document.getElementById('fontConverterPanel');
  if (panel) panel.style.display = 'none';
  const activeEditable = getEditableTargetForSelection();
  if (activeEditable && activeEditable.isContentEditable) {
    if (fontConverterEnabled) {
      applyFontConverterToEditable(activeEditable, true);
    } else {
      activeEditable.dataset.convDoneLen = String((activeEditable.textContent || '').length);
    }
  }
}

function updateFontConverterUI() {
  const toolBtn = document.getElementById('btnFontConverterTool');
  const onBtn = document.getElementById('btnFontConvOn');
  const offBtn = document.getElementById('btnFontConvOff');
  if (toolBtn) toolBtn.classList.toggle('active-on', fontConverterEnabled);
  if (onBtn) onBtn.classList.toggle('active', fontConverterEnabled);
  if (offBtn) offBtn.classList.toggle('active', !fontConverterEnabled);
}

// मराठी कीबोर्डचे जोड शब्द (हलंत `्` सह) पूर्ण होईपर्यंत थांबून, स्पेस/विरामचिन्ह किंवा blur वर अचूक रूपांतरण
function applyFontConverterToEditable(editableEl, flushAll = false) {
  if (!fontConverterEnabled || !editableEl || isApplyingFontConversion || isComposingText) return;
  if (suppressNextNewlineConversion) {
    suppressNextNewlineConversion = false;
    editableEl.dataset.convDoneLen = String((editableEl.textContent || '').length);
    syncHostFromEditable(editableEl);
    return;
  }

  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return;
  const range = sel.getRangeAt(0);
  if (!editableEl.contains(range.startContainer)) return;

  const fullText = editableEl.textContent || '';
  if (!fullText) {
    editableEl.dataset.convDoneLen = '0';
    return;
  }

  let doneLen = parseInt(editableEl.dataset.convDoneLen || '0', 10);
  if (isNaN(doneLen) || doneLen < 0) doneLen = 0;
  if (doneLen > fullText.length) {
    doneLen = fullText.length;
    editableEl.dataset.convDoneLen = String(doneLen);
    syncHostFromEditable(editableEl);
    return;
  }

  let caretOffset = 0;
  try {
    const preRange = document.createRange();
    preRange.selectNodeContents(editableEl);
    preRange.setEnd(range.startContainer, range.startOffset);
    caretOffset = preRange.toString().length;
  } catch {
    caretOffset = fullText.length;
  }

  if (caretOffset < doneLen) {
    return;
  }

  const activeSlice = fullText.slice(doneLen, caretOffset);
  const afterCaretSlice = fullText.slice(caretOffset);
  if (!activeSlice) return;

  if (/[\n\r]/.test(activeSlice)) {
    editableEl.dataset.convDoneLen = String(caretOffset);
    syncHostFromEditable(editableEl);
    return;
  }

  if (!flushAll) {
    const m = activeSlice.match(/^(.*[\s.,!?;:|।()\-\u200B])/);
    if (!m) return;
  }

  const targetNode = range.startContainer.nodeType === 3 ? range.startContainer : null;
  if (!targetNode) return;

  const nodeText = targetNode.nodeValue || '';
  const localEnd = Math.min(nodeText.length, range.startOffset);
  const beforeCaretInNode = nodeText.slice(0, localEnd);

  // जोड शब्द लिहिताना शेवटी हलंत (्) किंवा जोडाक्षर तयार होण्याची प्रक्रिया अपूर्ण असल्यास मध्येच कन्व्हर्ट करू नये
  if (!flushAll && /[\u0900-\u097F]्\s*$/.test(beforeCaretInNode)) {
    return;
  }

  const wordMatch = beforeCaretInNode.match(/([A-Za-z\u0900-\u097F]+)$/);
  if (!wordMatch) {
    editableEl.dataset.convDoneLen = String(caretOffset);
    syncHostFromEditable(editableEl);
    return;
  }

  const rawWord = wordMatch[1];
  if (!flushAll && rawWord.endsWith('्')) {
    return;
  }

  const activeFont = getCurrentActiveFontForConverter(editableEl);
  const convertedWord = convertSegmentWithFontConverter(rawWord, activeFont);
  if (!convertedWord || convertedWord === rawWord) {
    editableEl.dataset.convDoneLen = String(caretOffset);
    syncHostFromEditable(editableEl);
    return;
  }

  isApplyingFontConversion = true;
  lockDomFontFamily(editableEl, activeFont);

  const wordStartIdx = localEnd - rawWord.length;
  const nextNodeText = nodeText.slice(0, wordStartIdx) + convertedWord + nodeText.slice(localEnd);
  targetNode.nodeValue = nextNodeText;

  try {
    const nextCaretPos = wordStartIdx + convertedWord.length;
    const newRange = document.createRange();
    newRange.setStart(targetNode, Math.min(nextNodeText.length, nextCaretPos));
    newRange.collapse(true);
    sel.removeAllRanges();
    sel.addRange(newRange);
  } catch {}

  editableEl.dataset.convDoneLen = String((editableEl.textContent || '').length - afterCaretSlice.length);
  syncHostFromEditable(editableEl);
  isApplyingFontConversion = false;
}

function appendFontOptionToGroup(groupId, fontName, isLegacy = false) {
  const sel = document.getElementById('fontFamily');
  const grp = document.getElementById(groupId);
  if (!sel || !grp || !fontName) return;
  const key = `${groupId}::${fontName}`;
  if (registeredFontSet.has(key)) return;
  registeredFontSet.add(key);

  const opt = document.createElement('option');
  opt.value = isLegacy ? `'${fontName}'` : `'${fontName}', 'Tiro Devanagari Marathi', 'Mukta', 'Noto Sans Devanagari', serif`;
  opt.textContent = fontName;
  grp.appendChild(opt);
}

function extractCleanFontName(entryName) {
  const leaf = (entryName.split('/').pop() || '').replace(/\.(ttf|otf)$/i, '').trim();
  if (!leaf || leaf.startsWith('._')) return '';
  return leaf;
}

function buildFontCssValue(cleanName) {
  if (!cleanName) return "'Noto Sans Devanagari', Mangal, sans-serif";
  if (isLegacyNonUnicodeFont(cleanName)) {
    return `'${cleanName}'`;
  }
  return `'${cleanName}', 'Tiro Devanagari Marathi', 'Mukta', 'Noto Sans Devanagari', serif`;
}

async function registerExtractedFont(cleanName, arrayBuffer, groupId, isLegacy = false) {
  if (!cleanName) return;
  try {
    const face = new FontFace(cleanName, arrayBuffer);
    await face.load();
    document.fonts.add(face);
    loadedFontFaces.push(face);
    fontHealthReport.push({ name: cleanName, status: 'Loaded', legacy: !!isLegacy, bytes: arrayBuffer ? arrayBuffer.byteLength : 0 });
    if (groupId) appendFontOptionToGroup(groupId, cleanName, isLegacy);
    enforceAllLockedFonts();
  } catch {
    fontHealthReport.push({ name: cleanName, status: 'Fallback', legacy: !!isLegacy, bytes: arrayBuffer ? arrayBuffer.byteLength : 0 });
    if (groupId) appendFontOptionToGroup(groupId, cleanName, isLegacy);
  }
}

function renderSpecialFontListUI() {
  const listEl = document.getElementById('specialFontList');
  const toggleBtn = document.getElementById('btnSpecialFontToggle');
  const toolBtn = document.getElementById('btnFontTool');
  if (toggleBtn) {
    toggleBtn.classList.toggle('on', specialFontToolEnabled);
    toggleBtn.textContent = specialFontToolEnabled ? 'ON' : 'OFF';
  }
  if (toolBtn) {
    toolBtn.classList.toggle('active-on', specialFontToolEnabled);
  }
  if (!listEl) return;

  listEl.innerHTML = '';
  SPECIAL_FONT_FILES_ORDERED.forEach((fileName, idx) => {
    const cleanName = extractCleanFontName(fileName);
    const fontCss = buildFontCssValue(cleanName);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sfp-item' + (activeSpecialFontFamily === fontCss ? ' selected-sfp' : '');
    btn.onmousedown = (e) => e.preventDefault();
    btn.innerHTML = `<span class="sfp-num">${idx + 1}.</span><span>${cleanName}</span>`;
    btn.onclick = () => selectSpecialFontFromList(fontCss);
    listEl.appendChild(btn);
  });
}

function toggleSpecialFontPanel(e) {
  if (e) e.stopPropagation();
  const panel = document.getElementById('specialFontPanel');
  if (!panel) return;
  const isHidden = panel.style.display === 'none';
  panel.style.display = isHidden ? 'flex' : 'none';
  renderSpecialFontListUI();
}

function toggleSpecialFontMaster() {
  specialFontToolEnabled = !specialFontToolEnabled;
  if (specialFontToolEnabled && !activeSpecialFontFamily) {
    const firstClean = extractCleanFontName(SPECIAL_FONT_FILES_ORDERED[0]);
    activeSpecialFontFamily = buildFontCssValue(firstClean);
  }
  renderSpecialFontListUI();
  if (specialFontToolEnabled && activeSpecialFontFamily) {
    applySpecialFontToCurrentCursorOrSelection(activeSpecialFontFamily);
  } else if (!specialFontToolEnabled) {
    const panel = document.getElementById('specialFontPanel');
    if (panel) panel.style.display = 'none';
  }
}

function selectSpecialFontFromList(fontCss) {
  activeSpecialFontFamily = fontCss;
  specialFontToolEnabled = true;
  renderSpecialFontListUI();
  applySpecialFontToCurrentCursorOrSelection(fontCss);
  const panel = document.getElementById('specialFontPanel');
  if (panel) panel.style.display = 'none';
}

function applySpecialFontToCurrentCursorOrSelection(fontCss) {
  const editableEl = getEditableTargetForSelection();
  if (editableEl) {
    const applied = applyStyleToSelectedRange(editableEl, (span) => {
      lockDomFontFamily(span, fontCss);
    });
    if (!applied) {
      const hostDom = editableEl.closest('.item');
      const hostId = hostDom ? parseFloat(hostDom.dataset.id) : null;
      const hostObj = hostId ? getActiveItems().find(i => i.id === hostId) : null;
      if (hostObj) {
        pushUndo();
        hostObj.font = fontCss;
      }
      lockDomFontFamily(editableEl, fontCss);
      syncHostFromEditable(editableEl);
    }
    return;
  }
  if (selectedIds.length) {
    pushUndo();
    getActiveItems().forEach(it => {
      if (selectedIds.includes(it.id)) it.font = fontCss;
    });
    renderPage();
  }
}

async function loadSpecialFontFolderOrdered() {
  for (const fileName of SPECIAL_FONT_FILES_ORDERED) {
    const cleanName = extractCleanFontName(fileName);
    if (!cleanName) continue;
    try {
      const encodedUrl = encodeURI(`special font file/${fileName}`);
      const resp = await fetch(`${encodedUrl}?v=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) continue;
      const buf = await resp.arrayBuffer();
      await registerExtractedFont(cleanName, buf, null, isLegacyNonUnicodeFont(cleanName));
    } catch {}
  }
}

async function loadDirectTtfFonts() {
  for (const src of DIRECT_TTF_SOURCES) {
    try {
      const encodedUrl = encodeURI(src.url);
      const resp = await fetch(`${encodedUrl}?v=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) continue;
      const buf = await resp.arrayBuffer();
      const cleanName = src.name || extractCleanFontName(src.url);
      await registerExtractedFont(cleanName, buf, src.groupId, !!src.legacy);
    } catch {}
  }
}

async function loadSingleZipFonts(src) {
  try {
    const resp = await fetch(`${src.url}?v=${Date.now()}`, { cache: 'no-store' });
    if (!resp.ok) return;
    const buf = await resp.arrayBuffer();
    const zip = await JSZip.loadAsync(buf);
    const entries = Object.values(zip.files).filter(entry => {
      if (entry.dir) return false;
      if (entry.name.startsWith('__MACOSX/')) return false;
      return /\.(ttf|otf)$/i.test(entry.name);
    });

    const batchSize = 20;
    for (let i = 0; i < entries.length; i += batchSize) {
      const batch = entries.slice(i, i + batchSize);
      await Promise.all(batch.map(async (entry) => {
        const cleanName = extractCleanFontName(entry.name);
        if (!cleanName) return;
        const fontBuf = await entry.async('arraybuffer');
        await registerExtractedFont(cleanName, fontBuf, src.groupId, true);
      }));
    }
  } catch {}
}

async function loadFontsFromAllfontZips() {
  await loadSpecialFontFolderOrdered();
  await loadDirectTtfFonts();
  if (typeof JSZip !== 'undefined') {
    await Promise.all(ALLFONT_ZIP_SOURCES.map(src => loadSingleZipFonts(src)));
  }
  renderPage();
}

window.addEventListener('beforeprint', () => {
  loadedFontFaces.forEach(f => {
    try { document.fonts.add(f); } catch {}
  });
  enforceAllLockedFonts();
});

const page = document.getElementById('page');
const marginBox = document.getElementById('marginBox');
const pageNumBadge = document.getElementById('pageNumBadge');
const masterBanner = document.getElementById('masterBanner');

// सिलेक्ट केलेल्या मजकुराची रेंज सतत जतन ठेवणे (पुनः सिलेक्ट केल्यावरही अचूक अपडेट होईल)
document.addEventListener('selectionchange', () => {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0 || sel.isCollapsed) return;
  const range = sel.getRangeAt(0);
  const container = range.commonAncestorContainer.nodeType === 1
    ? range.commonAncestorContainer
    : range.commonAncestorContainer.parentElement;
  if (container && container.closest && (container.closest('[contenteditable="true"]') || container.closest('.pagemaker-textbox') || container.closest('.shape-inner-text'))) {
    savedTextRange = range.cloneRange();
  }
});

// Enter / ArrowDown दाबल्यावर कर्सरच्या आधीचा आणि खालच्या ओळीवर जाणारा मजकूर आहे त्याच स्टाईलमध्ये ठेवणे
document.addEventListener('keydown', (e) => {
  const active = document.activeElement;
  if (active && active.isContentEditable && (e.key === 'Enter' || e.key === 'ArrowDown')) {
    suppressNextNewlineConversion = true;
    active.dataset.convDoneLen = String((active.textContent || '').length);
  }
}, true);

// मोबाईल कीबोर्ड कंपोझिशन ट्रॅकिंग
document.addEventListener('compositionstart', () => {
  isComposingText = true;
}, true);

document.addEventListener('compositionend', (e) => {
  isComposingText = false;
  if (!fontConverterEnabled) return;
  const target = e.target;
  if (target && target.isContentEditable && target.closest && !target.closest('.special-font-panel, .font-converter-panel, #controlPalette, .touch-strip, .menubar, .modal')) {
    applyFontConverterToEditable(target, false);
  }
}, true);

// पानावर कुठेही कर्सर आल्यावर Special Font Tool किंवा Font Converter ON असल्यास सक्रिय फॉन्ट लागू करणे
document.addEventListener('focusin', (e) => {
  const target = e.target;
  if (!target || !target.closest) return;
  if (target.closest('.special-font-panel, .font-converter-panel, #controlPalette, .touch-strip, .menubar')) return;
  if (target.isContentEditable || target.classList.contains('text-item') || target.classList.contains('shape-inner-text')) {
    if (!target.dataset.convDoneLen) {
      target.dataset.convDoneLen = String((target.textContent || '').length);
    }
    const hostDom = target.closest('.item');
    const hostId = hostDom ? parseFloat(hostDom.dataset.id) : null;
    const hostObj = hostId ? getActiveItems().find(i => i.id === hostId) : null;
    const lockedFont = (hostObj && hostObj.font) || target.dataset.lockedFont || getCurrentActiveFontForConverter(target);
    if (specialFontToolEnabled && activeSpecialFontFamily && !hostObj?.font && !target.dataset.lockedFont) {
      if (hostObj) hostObj.font = activeSpecialFontFamily;
      lockDomFontFamily(target, activeSpecialFontFamily);
    } else if (lockedFont) {
      if (hostObj && !hostObj.font) hostObj.font = lockedFont;
      lockDomFontFamily(target, lockedFont);
    }
  }
});

function getEditableTargetForSelection() {
  if (document.activeElement && document.activeElement.isContentEditable) {
    return document.activeElement;
  }
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
    const r = sel.getRangeAt(0);
    const c = r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement;
    const box = c && c.closest ? c.closest('[contenteditable="true"], .shape-inner-text') : null;
    if (box && document.body.contains(box)) return box;
  }
  if (savedTextRange) {
    const c = savedTextRange.commonAncestorContainer.nodeType === 1
      ? savedTextRange.commonAncestorContainer
      : savedTextRange.commonAncestorContainer.parentElement;
    const ed = c && c.closest ? c.closest('[contenteditable="true"], .shape-inner-text') : null;
    if (ed && document.body.contains(ed)) return ed;
  }
  return null;
}

function getActiveSelectionRange(editableEl) {
  const sel = window.getSelection();
  if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
    const r = sel.getRangeAt(0);
    if (editableEl.contains(r.commonAncestorContainer)) return r.cloneRange();
  }
  if (savedTextRange && editableEl.contains(savedTextRange.commonAncestorContainer) && !savedTextRange.collapsed) {
    return savedTextRange.cloneRange();
  }
  return null;
}

function syncHostFromEditable(editableEl) {
  const hostItemDom = editableEl.closest('.item');
  const hostId = hostItemDom ? parseFloat(hostItemDom.dataset.id) : null;
  const hostObj = hostId ? getActiveItems().find(i => i.id === hostId) : null;
  if (hostObj) {
    hostObj.richHtml = editableEl.innerHTML;
    hostObj.text = editableEl.textContent;
    const lockedF = resolveRenderedFontFamily(editableEl, hostObj.font);
    if (lockedF) {
      hostObj.font = lockedF;
      lockDomFontFamily(editableEl, lockedF);
    }
    editableEl.dataset.convDoneLen = String((editableEl.textContent || '').length);
    persistLocal();
  }
}

function restoreSelectionOnElement(el) {
  const sel = window.getSelection();
  if (!sel || !el) return;
  sel.removeAllRanges();
  const r = document.createRange();
  r.selectNodeContents(el);
  sel.addRange(r);
  savedTextRange = r.cloneRange();
}

// आधी उमटलेल्या मजकुरावर Size, Bold, Italic, Underline, रंग बदलताना मूळ फॉन्ट स्टाईल व मजकूर लॉक ठेवणे
function applyStyleToSelectedRange(editableEl, applyFn) {
  const range = getActiveSelectionRange(editableEl);
  if (!range) return false;

  pushUndo();
  const baseFont = resolveRenderedFontFamily(editableEl, document.getElementById('fontFamily').value);
  const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
  const endEl = range.endContainer.nodeType === 1 ? range.endContainer : range.endContainer.parentElement;
  const startSpan = startEl && startEl.closest ? startEl.closest('.pm-sel-span') : null;
  const endSpan = endEl && endEl.closest ? endEl.closest('.pm-sel-span') : null;

  const selectedTextStr = range.toString();
  let targetSpan = null;

  if (startSpan && startSpan === endSpan && startSpan.textContent.trim() === selectedTextStr.trim()) {
    targetSpan = startSpan;
  } else {
    const span = document.createElement('span');
    span.className = 'pm-sel-span';
    const frag = range.extractContents();
    frag.querySelectorAll('.pm-sel-span').forEach(innerSp => {
      const innerFont = resolveRenderedFontFamily(innerSp, baseFont);
      const innerTextNode = document.createTextNode(innerSp.textContent);
      if (innerFont && innerFont !== baseFont) {
        const keepFontSp = document.createElement('span');
        keepFontSp.className = 'pm-sel-span';
        lockDomFontFamily(keepFontSp, innerFont);
        keepFontSp.appendChild(innerTextNode);
        innerSp.replaceWith(keepFontSp);
      } else {
        innerSp.replaceWith(innerTextNode);
      }
    });
    span.appendChild(frag);
    range.insertNode(span);
    targetSpan = span;
  }

  const existingSpanFont = resolveRenderedFontFamily(targetSpan, baseFont);
  if (existingSpanFont) lockDomFontFamily(targetSpan, existingSpanFont);
  applyFn(targetSpan);
  const finalLockedFont = resolveRenderedFontFamily(targetSpan, existingSpanFont || baseFont);
  if (finalLockedFont) {
    lockDomFontFamily(targetSpan, finalLockedFont);
  }
  restoreSelectionOnElement(targetSpan);
  syncHostFromEditable(editableEl);
  return true;
}

/* =========================================================
   + / − स्टेप बटणे व सिलेक्ट केलेल्या भागावर Lead / Word / Char
   ========================================================= */
function stepSpacing(kind, delta) {
  const inputId = kind === 'lead' ? 'lineLeading' : (kind === 'word' ? 'wordSpacingInput' : 'charSpacingInput');
  const inp = document.getElementById(inputId);
  if (!inp) return;
  const cur = parseFloat(inp.value) || 0;
  const nextVal = Math.round((cur + delta) * 100) / 100;
  inp.value = nextVal;
  applySelectionSpacing(kind, nextVal);
}

function applySelectionSpacing(kind, rawVal) {
  const num = parseFloat(rawVal);
  if (isNaN(num)) return;

  const editableEl = getEditableTargetForSelection();
  if (editableEl) {
    const applied = applyStyleToSelectedRange(editableEl, (span) => {
      if (kind === 'lead') {
        span.style.lineHeight = Math.max(4, num) + 'px';
      } else if (kind === 'word') {
        span.style.wordSpacing = num + 'px';
      } else if (kind === 'char') {
        span.style.letterSpacing = num + 'px';
      }
    });
    if (applied) return;
  }

  if (!selectedIds.length) return;
  pushUndo();
  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id)) return;
    if (kind === 'lead') it.leading = Math.max(4, num);
    else if (kind === 'word') it.wordSpacing = num;
    else if (kind === 'char') it.tracking = num;
  });
  renderPage();
}

function ensurePageMasterConfig(pageIdx) {
  if (!Array.isArray(state.pageMasterConfig)) state.pageMasterConfig = [];
  while (state.pageMasterConfig.length <= pageIdx) {
    state.pageMasterConfig.push({ L: false, R: false });
  }
  if (!state.pageMasterConfig[pageIdx]) {
    state.pageMasterConfig[pageIdx] = { L: false, R: false };
  }
  return state.pageMasterConfig[pageIdx];
}

function togglePageMaster(side) {
  if (state.isMaster) {
    alert('आधी खालील पान नंबर (उदा. 1) वर टच करा, मग त्या पानासाठी L किंवा R ON/OFF करा.');
    return;
  }
  const cfg = ensurePageMasterConfig(state.currentPage);
  cfg[side] = !cfg[side];
  persistLocal();
  renderPage();
}

/* =========================================================
   changes/changes.all फोल्डर्स बंडल, Export, Load व Clear Cache
   ========================================================= */
async function loadRemoteChangesAll() {
  try {
    const res = await fetch(`${REMOTE_CHANGES_ALL_URL}?v=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return;
    const text = await res.text();
    const data = JSON.parse(text || '{}');
    if (Array.isArray(data.changeFolders)) {
      state.changeFolders = data.changeFolders;
      if (Array.isArray(data.masterItemsL)) state.masterItemsL = data.masterItemsL;
      if (Array.isArray(data.masterItemsR)) state.masterItemsR = data.masterItemsR;
      state.pages = [[]];
      state.pageMasterConfig = [{ L: false, R: false }];
      state.currentPage = 0;
      state.activeFolderIndex = -1;
      persistLocal();
      renderPage();
    }
  } catch {}
}

function saveBundleToFolders() {
  const nonEmptyPages = [];
  const nonEmptyMasterCfg = [];
  state.pages.forEach((p, idx) => {
    if (Array.isArray(p) && p.length > 0) {
      nonEmptyPages.push(p);
      nonEmptyMasterCfg.push(ensurePageMasterConfig(idx));
    }
  });
  const pagesToStore = nonEmptyPages.length ? nonEmptyPages : [[]];
  const cfgToStore = nonEmptyMasterCfg.length ? nonEmptyMasterCfg : [ensurePageMasterConfig(0)];

  const nextIdx = state.changeFolders.length + 1;
  const folderObj = {
    id: 'folder_' + Date.now() + '_' + nextIdx,
    name: `File ${nextIdx}`,
    pageCount: pagesToStore.length,
    updatedAt: Date.now(),
    pages: JSON.parse(JSON.stringify(pagesToStore)),
    pageMasterConfig: JSON.parse(JSON.stringify(cfgToStore))
  };
  state.changeFolders.push(folderObj);
  state.pages = [[]];
  state.pageMasterConfig = [{ L: false, R: false }];
  state.currentPage = 0;
  state.activeFolderIndex = -1;
  selectedIds = [];
  selectedEl = null;
  persistLocal();
  renderPage();
}

function exportChangesAll() {
  const hasWorkOnCurrent = state.pages.some(p => Array.isArray(p) && p.length > 0);
  if (hasWorkOnCurrent) {
    saveBundleToFolders();
  }
  const payload = {
    version: 3,
    formatVersion: FORMAT_VERSION,
    fileName: 'changes.all',
    updatedAt: Date.now(),
    masterItemsL: state.masterItemsL,
    masterItemsR: state.masterItemsR,
    changeFolders: state.changeFolders
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'changes.all';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
  persistLocal();
  renderPage();
}

function loadChangesAllFromFile(e) {
  const f = e.target.files[0];
  if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const data = JSON.parse(r.result || '{}');
      if (Array.isArray(data.changeFolders)) {
        state.changeFolders = data.changeFolders;
        if (Array.isArray(data.masterItemsL)) state.masterItemsL = data.masterItemsL;
        if (Array.isArray(data.masterItemsR)) state.masterItemsR = data.masterItemsR;
        state.pages = [[]];
        state.pageMasterConfig = [{ L: false, R: false }];
        state.currentPage = 0;
        state.activeFolderIndex = -1;
        persistLocal();
        renderPage();
      } else {
        alert('या changes.all फाईलमध्ये वैध फोल्डर्स नाहीत.');
      }
    } catch {
      alert('changes.all फाईल वाचताना त्रुटी आली.');
    }
  };
  r.readAsText(f);
  e.target.value = '';
}

function openChangeFolder(folderIdx) {
  const folder = state.changeFolders[folderIdx];
  if (!folder || !Array.isArray(folder.pages) || !folder.pages.length) return;
  pushUndo();
  state.isMaster = false;
  state.activeFolderIndex = folderIdx;
  state.pages = JSON.parse(JSON.stringify(folder.pages));
  state.pageMasterConfig = Array.isArray(folder.pageMasterConfig)
    ? JSON.parse(JSON.stringify(folder.pageMasterConfig))
    : state.pages.map(() => ({ L: false, R: false }));
  state.currentPage = 0;
  selectedIds = [];
  selectedEl = null;
  renderPage();
}

function clearSavedCache() {
  if (!confirm('जुना Saved Cache साफ करायचा का?')) return;
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
  state.pages = [[]];
  state.pageMasterConfig = [{ L: false, R: false }];
  state.masterItems = [];
  state.masterItemsL = [];
  state.masterItemsR = [];
  state.changeFolders = [];
  state.currentPage = 0;
  state.activeFolderIndex = -1;
  state.isMaster = false;
  selectedIds = [];
  selectedEl = null;
  renderPage();
}

/* =========================================================
   मराठी फॉन्ट व झटपट साईज, Duplicate, PixelLab Position & 0.1/0.10 Nudge
   ========================================================= */
function setQuickFontSize(sz) {
  const inp = document.getElementById('fontSize');
  if (inp) inp.value = sz;
  applySizeToActiveStyle(sz);
}

function applySizeToActiveStyle(rawSize) {
  const sizeVal = Math.max(4, Math.min(300, parseFloat(rawSize) || 12));
  const editableEl = getEditableTargetForSelection();
  if (editableEl) {
    const applied = applyStyleToSelectedRange(editableEl, (span) => {
      span.style.fontSize = sizeVal + 'px';
    });
    if (applied) return;

    const hostDom = editableEl.closest('.item');
    const hostId = hostDom ? parseFloat(hostDom.dataset.id) : null;
    const hostObj = hostId ? getActiveItems().find(i => i.id === hostId) : null;
    if (hostObj) {
      pushUndo();
      hostObj.size = sizeVal;
      editableEl.style.fontSize = sizeVal + 'px';
      const lockedF = resolveRenderedFontFamily(editableEl, hostObj.font);
      if (lockedF) lockDomFontFamily(editableEl, lockedF);
      syncHostFromEditable(editableEl);
      return;
    }
  }

  if (!selectedIds.length) return;
  pushUndo();
  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id)) return;
    it.size = sizeVal;
  });
  renderPage();
}

function duplicateSelected() {
  if (!selectedIds.length) return alert('Duplicate करण्यासाठी आधी ऑब्जेक्ट निवडा.');
  pushUndo();
  const arr = getActiveItems();
  const nextSel = [];
  arr.forEach(it => {
    if (!selectedIds.includes(it.id)) return;
    const copy = JSON.parse(JSON.stringify(it));
    copy.id = Date.now() + Math.random();
    copy.x = Math.round(((copy.x || 0) + 18) * 100) / 100;
    copy.y = Math.round(((copy.y || 0) + 18) * 100) / 100;
    copy.locked = false;
    copy.z = arr.length + nextSel.length + 3;
    arr.push(copy);
    nextSel.push(copy.id);
  });
  selectedIds = nextSel;
  renderPage();
}

function togglePositionDrawer() {
  const drawer = document.getElementById('positionDrawer');
  const btn = document.getElementById('btnPositionBar');
  const show = drawer.style.display === 'none';
  drawer.style.display = show ? 'flex' : 'none';
  if (btn) btn.classList.toggle('active-mode', show);
  updatePosReadout();
}

function updatePosReadout() {
  const el = document.getElementById('posReadout');
  if (!el) return;
  if (selectedEl && selectedEl.item) {
    el.textContent = `X: ${Number(selectedEl.item.x || 0).toFixed(2)} | Y: ${Number(selectedEl.item.y || 0).toFixed(2)}`;
  } else {
    el.textContent = 'X: 0.00 | Y: 0.00';
  }
}

function getItemDimensions(it, dom) {
  const w = it.w || (dom ? dom.offsetWidth : 100);
  const h = it.h || (dom ? dom.offsetHeight : 30);
  return { w, h };
}

function centerSelectedOnPage() {
  if (!selectedIds.length) return alert('आधी पानावरील घटक निवडा.');
  pushUndo();
  const pW = state.orientation === 'Tall' ? state.width : state.height;
  const pH = state.orientation === 'Tall' ? state.height : state.width;
  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id) || it.locked) return;
    const dom = page.querySelector(`.item[data-id="${it.id}"]`);
    const { w, h } = getItemDimensions(it, dom);
    it.x = Math.round(((pW - w) / 2) * 100) / 100;
    it.y = Math.round(((pH - h) / 2) * 100) / 100;
  });
  renderPage();
}

function alignSelectedTo9Point(posKey) {
  if (!selectedIds.length) return alert('आधी पानावरील घटक निवडा.');
  pushUndo();
  const pW = state.orientation === 'Tall' ? state.width : state.height;
  const pH = state.orientation === 'Tall' ? state.height : state.width;
  const leftEdge = state.marginInside;
  const rightEdge = pW - state.marginOutside;
  const topEdge = state.marginTop;
  const botEdge = pH - state.marginBottom;

  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id) || it.locked) return;
    const dom = page.querySelector(`.item[data-id="${it.id}"]`);
    const { w, h } = getItemDimensions(it, dom);

    if (posKey.endsWith('left')) it.x = leftEdge;
    else if (posKey.endsWith('right')) it.x = Math.max(leftEdge, rightEdge - w);
    else it.x = Math.round(((pW - w) / 2) * 100) / 100;

    if (posKey.startsWith('top')) it.y = topEdge;
    else if (posKey.startsWith('bot')) it.y = Math.max(topEdge, botEdge - h);
    else it.y = Math.round(((pH - h) / 2) * 100) / 100;

    it.x = Math.round(it.x * 100) / 100;
    it.y = Math.round(it.y * 100) / 100;
  });
  renderPage();
}

function nudgeSelectedFine(dxSign, dySign) {
  if (!selectedIds.length) return alert('आधी पानावरील घटक निवडा.');
  const step = parseFloat(document.getElementById('nudgeStepSelect').value) || 0.1;
  pushUndo();
  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id) || it.locked) return;
    it.x = Math.round(((it.x || 0) + dxSign * step) * 100) / 100;
    it.y = Math.round(((it.y || 0) + dySign * step) * 100) / 100;
  });
  renderPage();
}

/* =========================================================
   A-TO-Z SHAPES LIBRARY (PageMaker 7.0 + MS Word + Symbols)
   ========================================================= */
const ALL_SHAPES_CATALOG = [
  { id: 'rect', name: 'Rectangle', cat: 'Basic', svg: '<rect x="6" y="14" width="88" height="72" />' },
  { id: 'roundRect', name: 'Rounded Box', cat: 'Basic', svg: '<rect x="6" y="14" width="88" height="72" rx="16" ry="16" />' },
  { id: 'oval', name: 'Oval / Circle', cat: 'Basic', svg: '<ellipse cx="50" cy="50" rx="44" ry="38" />' },
  { id: 'triangle', name: 'Triangle', cat: 'Basic', svg: '<polygon points="50,8 94,90 6,90" />' },
  { id: 'rightTriangle', name: 'Right Triangle', cat: 'Basic', svg: '<polygon points="10,10 10,90 92,90" />' },
  { id: 'diamond', name: 'Diamond', cat: 'Basic', svg: '<polygon points="50,6 94,50 50,94 6,50" />' },
  { id: 'pentagon', name: 'Pentagon', cat: 'Basic', svg: '<polygon points="50,6 95,38 78,92 22,92 5,38" />' },
  { id: 'hexagon', name: 'Hexagon', cat: 'Basic', svg: '<polygon points="26,8 74,8 96,50 74,92 26,92 4,50" />' },
  { id: 'heptagon', name: 'Heptagon', cat: 'Basic', svg: '<polygon points="50,6 86,23 95,62 70,93 30,93 5,62 14,23" />' },
  { id: 'octagon', name: 'Octagon', cat: 'Basic', svg: '<polygon points="30,6 70,6 94,30 94,70 70,94 30,94 6,70 6,30" />' },
  { id: 'parallelogram', name: 'Parallelogram', cat: 'Basic', svg: '<polygon points="24,14 94,14 76,86 6,86" />' },
  { id: 'trapezoid', name: 'Trapezoid', cat: 'Basic', svg: '<polygon points="24,14 76,14 94,86 6,86" />' },
  { id: 'cross', name: 'Cross (+)', cat: 'Basic', svg: '<polygon points="36,6 64,6 64,36 94,36 94,64 64,64 64,94 36,94 36,64 6,64 6,36 36,36" />' },
  { id: 'frame', name: 'Hollow Frame', cat: 'Basic', svg: '<path fill-rule="evenodd" d="M6,10 H94 V90 H6 Z M20,24 V76 H80 V24 Z" />' },
  { id: 'donut', name: 'Ring / Donut', cat: 'Basic', svg: '<path fill-rule="evenodd" d="M50,6 A44,44 0 1,0 50,94 A44,44 0 1,0 50,6 Z M50,24 A26,26 0 1,1 50,76 A26,26 0 1,1 50,24 Z" />' },
  { id: 'semicircle', name: 'Semi-Circle', cat: 'Basic', svg: '<path d="M6,72 A44,44 0 0,1 94,72 Z" />' },
  { id: 'crescent', name: 'Moon Crescent', cat: 'Basic', svg: '<path d="M66,10 A42,42 0 1,0 66,90 A32,38 0 1,1 66,10 Z" />' },
  { id: 'heart', name: 'Heart', cat: 'Basic', svg: '<path d="M50,88 C20,66 6,48 6,30 A20,20 0 0,1 50,24 A20,20 0 0,1 94,30 C94,48 80,66 50,88 Z" />' },
  { id: 'lightning', name: 'Lightning Bolt', cat: 'Basic', svg: '<polygon points="44,6 14,54 44,54 32,94 86,42 54,42 70,6" />' },
  { id: 'cloud', name: 'Cloud', cat: 'Basic', svg: '<path d="M26,78 H76 A18,18 0 0,0 78,42 A24,24 0 0,0 32,36 A20,20 0 0,0 26,78 Z" />' },
  { id: 'teardrop', name: 'Teardrop', cat: 'Basic', svg: '<path d="M50,8 C50,8 86,46 86,66 A36,30 0 1,1 14,66 C14,46 50,8 50,8 Z" />' },
  { id: 'shield', name: 'Shield Badge', cat: 'Basic', svg: '<path d="M12,10 H88 V46 C88,72 50,92 50,92 C50,92 12,72 12,46 Z" />' },
  { id: 'cylinder', name: 'Cylinder / DB', cat: 'Basic', svg: '<path d="M12,22 A38,12 0 1,0 88,22 A38,12 0 1,0 12,22 V78 A38,12 0 0,0 88,78 V22" />' },

  { id: 'arrowRight', name: 'Right Arrow', cat: 'Arrows', svg: '<polygon points="6,32 58,32 58,14 94,50 58,86 58,68 6,68" />' },
  { id: 'arrowLeft', name: 'Left Arrow', cat: 'Arrows', svg: '<polygon points="94,32 42,32 42,14 6,50 42,86 42,68 94,68" />' },
  { id: 'arrowUp', name: 'Up Arrow', cat: 'Arrows', svg: '<polygon points="32,94 32,42 14,42 50,6 86,42 68,42 68,94" />' },
  { id: 'arrowDown', name: 'Down Arrow', cat: 'Arrows', svg: '<polygon points="32,6 32,58 14,58 50,94 86,58 68,58 68,6" />' },
  { id: 'arrowLR', name: 'Left-Right Arrow', cat: 'Arrows', svg: '<polygon points="6,50 28,22 28,38 72,38 72,22 94,50 72,78 72,62 28,62 28,78" />' },
  { id: 'arrowUD', name: 'Up-Down Arrow', cat: 'Arrows', svg: '<polygon points="50,6 78,28 62,28 62,72 78,72 50,94 22,72 38,72 38,28 22,28" />' },
  { id: 'arrow4Way', name: '4-Way Arrow', cat: 'Arrows', svg: '<polygon points="50,4 66,20 57,20 57,43 80,43 80,34 96,50 80,66 80,57 57,57 57,80 66,80 50,96 34,80 43,80 43,57 20,57 20,66 4,50 20,34 20,43 43,43 43,20 34,20" />' },
  { id: 'chevronRight', name: 'Chevron Arrow', cat: 'Arrows', svg: '<polygon points="8,16 66,16 92,50 66,84 8,84 34,50" />' },
  { id: 'pentagonArrow', name: 'Home Plate Arrow', cat: 'Arrows', svg: '<polygon points="6,16 68,16 94,50 68,84 6,84" />' },
  { id: 'notchedArrow', name: 'Notched Arrow', cat: 'Arrows', svg: '<polygon points="6,30 60,30 60,14 94,50 60,86 60,70 6,70 20,50" />' },

  { id: 'star4', name: '4-Point Star', cat: 'Stars', svg: '<polygon points="50,4 62,38 96,50 62,62 50,96 38,62 4,50 38,38" />' },
  { id: 'star5', name: '5-Point Star', cat: 'Stars', svg: '<polygon points="50,6 61,36 94,36 67,56 77,90 50,70 23,90 33,56 6,36 39,36" />' },
  { id: 'star6', name: '6-Point Star', cat: 'Stars', svg: '<polygon points="50,4 63,28 90,28 76,50 90,72 63,72 50,96 37,72 10,72 24,50 10,28 37,28" />' },
  { id: 'star8', name: '8-Point Star', cat: 'Stars', svg: '<polygon points="50,4 61,24 83,17 76,39 96,50 76,61 83,83 61,76 50,96 39,76 17,83 24,61 4,50 24,39 17,17 39,24" />' },
  { id: 'starburst12', name: '12-Point Burst', cat: 'Stars', svg: '<polygon points="50,4 58,22 73,10 71,29 90,27 78,42 96,50 78,58 90,73 71,71 73,90 58,78 50,96 42,78 27,90 29,71 10,73 22,58 4,50 22,42 10,27 29,29 27,10 42,22" />' },
  { id: 'ribbonBanner', name: 'Ribbon Banner', cat: 'Stars', svg: '<polygon points="4,28 20,28 20,16 80,16 80,28 96,28 86,52 96,76 74,76 74,64 26,64 26,76 4,76 14,52" />' },
  { id: 'scrollBanner', name: 'Horizontal Scroll', cat: 'Stars', svg: '<path d="M16,14 H88 A8,8 0 0,1 88,30 H84 V78 A8,8 0 0,1 68,78 H12 A8,8 0 0,1 12,62 H16 Z" />' },
  { id: 'waveBanner', name: 'Wave Banner', cat: 'Stars', svg: '<path d="M6,24 Q28,8 50,24 T94,24 V76 Q72,92 50,76 T6,76 Z" />' },
  { id: 'crown', name: 'Crown', cat: 'Stars', svg: '<polygon points="8,82 8,28 30,52 50,18 70,52 92,28 92,82" />' },

  { id: 'calloutRect', name: 'Speech Box', cat: 'Callouts', svg: '<polygon points="6,10 94,10 94,68 44,68 24,90 28,68 6,68" />' },
  { id: 'calloutOval', name: 'Speech Oval', cat: 'Callouts', svg: '<path d="M50,10 A44,30 0 1,1 26,65 L14,88 L38,68 A44,30 0 0,1 50,10 Z" />' },
  { id: 'calloutCloud', name: 'Thought Bubble', cat: 'Callouts', svg: '<path d="M26,66 H76 A16,16 0 0,0 78,34 A22,22 0 0,0 34,28 A18,18 0 0,0 26,66 Z" /><circle cx="24" cy="78" r="5" /><circle cx="15" cy="88" r="3" />' },
  { id: 'checkMark', name: 'Check Mark (✔)', cat: 'Callouts', svg: '<polygon points="10,54 22,42 40,60 78,18 90,30 40,84" />' },
  { id: 'xMark', name: 'Cross Mark (✖)', cat: 'Callouts', svg: '<polygon points="18,10 50,42 82,10 90,18 58,50 90,82 82,90 50,58 18,90 10,82 42,50 10,18" />' },
  { id: 'locationPin', name: 'Location Pin', cat: 'Callouts', svg: '<path d="M50,6 A30,30 0 0,1 80,36 C80,58 50,94 50,94 C50,94 20,58 20,36 A30,30 0 0,1 50,6 Z" /><circle cx="50" cy="36" r="10" />' },
  { id: 'plusMath', name: 'Plus Sign (+)', cat: 'Callouts', svg: '<polygon points="40,12 60,12 60,40 88,40 88,60 60,60 60,88 40,88 40,60 12,60 12,40 40,40" />' },
  { id: 'minusMath', name: 'Minus Sign (−)', cat: 'Callouts', svg: '<rect x="12" y="40" width="76" height="20" />' }
];

const DECORATIVE_BORDERS = [
  { id: 'doubleClassic', name: 'Double Classic Line', svg: '<rect x="3" y="3" width="94" height="94" fill="none" stroke-width="2.5" /><rect x="8" y="8" width="84" height="84" fill="none" stroke-width="1" />' },
  { id: 'cornerOrnament', name: 'Wedding Corner Frame', svg: '<rect x="4" y="4" width="92" height="92" fill="none" stroke-width="1.5" /><path d="M4,20 H20 V4 M80,4 V20 H96 M4,80 H20 V96 M80,96 V80 H96" fill="none" stroke-width="2.2" />' },
  { id: 'dashedRoyal', name: 'Dashed Certificate', svg: '<rect x="4" y="4" width="92" height="92" fill="none" stroke-width="2" stroke-dasharray="6,3" /><rect x="9" y="9" width="82" height="82" fill="none" stroke-width="1" />' },
  { id: 'thickTriple', name: 'Thick & Thin Triple', svg: '<rect x="2" y="2" width="96" height="96" fill="none" stroke-width="3" /><rect x="7" y="7" width="86" height="86" fill="none" stroke-width="1" /><rect x="11" y="11" width="78" height="78" fill="none" stroke-width="1" />' }
];

function syncMasterButtons() {
  const lBtn = document.getElementById('btnMasterL');
  const rBtn = document.getElementById('btnMasterR');
  if (lBtn) lBtn.classList.toggle('active', !!state.isMaster && state.activeMasterSide === 'L');
  if (rBtn) rBtn.classList.toggle('active', !!state.isMaster && state.activeMasterSide === 'R');

  const cfg = ensurePageMasterConfig(state.currentPage);
  const tL = document.getElementById('btnToggleMasterL');
  const tR = document.getElementById('btnToggleMasterR');
  if (tL) {
    tL.classList.toggle('on', !state.isMaster && !!cfg.L);
    tL.textContent = cfg.L ? 'L: ON' : 'L: OFF';
  }
  if (tR) {
    tR.classList.toggle('on', !state.isMaster && !!cfg.R);
    tR.textContent = cfg.R ? 'R: ON' : 'R: OFF';
  }
}

function switchActiveTool(toolName) {
  currentTool = toolName;
  document.querySelectorAll('.tool-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tool === toolName);
  });
}

function toggleMenuDropdown(e, btn) {
  e.stopPropagation();
  const group = btn.parentElement;
  const wasOpen = group.classList.contains('open');
  document.querySelectorAll('.menu-group.open').forEach(g => g.classList.remove('open'));
  if (!wasOpen) group.classList.add('open');
}
document.addEventListener('click', () => {
  document.querySelectorAll('.menu-group.open').forEach(g => g.classList.remove('open'));
});

function toggleMultiSelectMode() {
  multiSelectTouch = !multiSelectTouch;
  document.getElementById('btnMultiTouch').classList.toggle('active-mode', multiSelectTouch);
}

function enterTextEditModeOnDom(el, item) {
  if (!el || !item) return;
  selectedIds = [item.id];
  selectedEl = { el, item };
  updateSelectionVisuals();
  el.classList.add('editing-text');
  el.contentEditable = 'true';
  if (specialFontToolEnabled && activeSpecialFontFamily) {
    item.font = activeSpecialFontFamily;
    lockDomFontFamily(el, activeSpecialFontFamily);
  } else if (fontConverterEnabled) {
    const f = getCurrentActiveFontForConverter(el);
    item.font = f;
    lockDomFontFamily(el, f);
  }
  el.dataset.convDoneLen = String((el.textContent || '').length);
  el.focus();
}

function editSelectedTextNow() {
  if (!selectedEl) return;
  if (selectedEl.item.type === 'customShape' || selectedEl.item.type === 'borderFrame') {
    editShapeTextNow();
    return;
  }
  const isTextOrFrame = selectedEl.item.type === 'text' || selectedEl.item.type.endsWith('Frame') || selectedEl.item.isFrame;
  if (!isTextOrFrame) return;
  enterTextEditModeOnDom(selectedEl.el, selectedEl.item);
}

// मार्जिनच्या उजव्या-डाव्या आणि वर-खाली पूर्ण चौकोनात थेट लिहिण्यासाठी टेक्स्ट बॉक्स
function startDirectMarginTextBox() {
  pushUndo();
  const box = getEffectivePageBox();
  const existing = getActiveItems().find(i => i.type === 'text');
  let targetObj = existing;

  if (!targetObj) {
    targetObj = {
      id: Date.now() + Math.random(),
      type: 'text',
      text: '',
      align: 'left',
      x: box.x,
      y: box.y,
      w: box.w,
      h: box.h,
      font: getEffectiveTypingFont(document.getElementById('fontFamily').value),
      size: parseFloat(document.getElementById('fontSize').value) || 14,
      leading: parseFloat(document.getElementById('lineLeading').value) || 18,
      tracking: parseFloat(document.getElementById('charSpacingInput').value) || 0,
      wordSpacing: parseFloat(document.getElementById('wordSpacingInput').value) || 0,
      z: getActiveItems().length + 3,
      layer: state.activeLayer
    };
    getActiveItems().push(targetObj);
  } else if (!targetObj.locked) {
    targetObj.x = box.x;
    targetObj.y = box.y;
    targetObj.w = box.w;
    targetObj.h = box.h;
  }

  selectedIds = [targetObj.id];
  switchActiveTool('pointer');
  renderPage();

  const dom = page.querySelector(`.item[data-id="${targetObj.id}"]`);
  if (dom) {
    enterTextEditModeOnDom(dom, targetObj);
  }
}

function editShapeTextNow() {
  if (!selectedEl) return;
  const inner = selectedEl.el.querySelector('.shape-inner-text');
  if (!inner) return;
  selectedEl.el.classList.add('editing-text');
  inner.contentEditable = 'true';
  if (specialFontToolEnabled && activeSpecialFontFamily) {
    selectedEl.item.font = activeSpecialFontFamily;
    lockDomFontFamily(inner, activeSpecialFontFamily);
  } else if (fontConverterEnabled) {
    const f = getCurrentActiveFontForConverter(inner);
    selectedEl.item.font = f;
    lockDomFontFamily(inner, f);
  }
  inner.dataset.convDoneLen = String((inner.textContent || '').length);
  inner.focus();
}

function saveCrashRecovery() {
  try {
    const rec = {
      savedAt: Date.now(),
      projectName: state.projectName,
      pages: state.pages,
      pageMasterConfig: state.pageMasterConfig,
      masterItemsL: state.masterItemsL,
      masterItemsR: state.masterItemsR
    };
    localStorage.setItem(RECOVERY_KEY, JSON.stringify(rec));
  } catch {}
}

function persistLocal() {
  setSaveStatus('Saving...', 'saving');
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    saveCrashRecovery();
    const dirty = JSON.stringify(state) !== savedSnapshot;
    setSaveStatus(dirty ? 'Unsaved*' : 'Saved', dirty ? 'unsaved' : 'saved');
  } catch (err) {
    setSaveStatus('Storage Err', 'unsaved');
  }
}

function formatPageNumber(num) {
  if (state.pageNumStyle === 'roman') {
    const map = [[10,'x'],[9,'ix'],[5,'v'],[4,'iv'],[1,'i']];
    let n = num, out = '';
    for (const [v, s] of map) { while (n >= v) { out += s; n -= v; } }
    return out || 'i';
  }
  if (state.pageNumStyle === 'alpha') return String.fromCharCode(96 + ((num - 1) % 26) + 1);
  return String(num);
}

function formatRulerLabel(ptVal) {
  const unit = state.rulerUnit || 'pt';
  if (unit === 'in') return (ptVal / 72).toFixed(1).replace(/\.0$/, '');
  if (unit === 'mm') return Math.round(ptVal * 0.352778);
  if (unit === 'px') return Math.round(ptVal);
  return String(Math.round(ptVal / 72));
}

/* Precision Rulers */
function drawPrecisionRulers() {
  const topCanvas = document.getElementById('topRulerCanvas');
  const leftCanvas = document.getElementById('leftRulerCanvas');
  if (!topCanvas || !leftCanvas) return;
  const pageRect = page.getBoundingClientRect();
  const topRect = topCanvas.getBoundingClientRect();
  const leftRect = leftCanvas.getBoundingClientRect();

  topCanvas.width = Math.max(100, topCanvas.parentElement.clientWidth - 20);
  topCanvas.height = 20;
  leftCanvas.width = 20;
  leftCanvas.height = Math.max(100, leftCanvas.parentElement.clientHeight);

  const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
  const subPx = (72 * zoom) / 16;

  const tCtx = topCanvas.getContext('2d');
  tCtx.clearRect(0, 0, topCanvas.width, 20);
  tCtx.fillStyle = '#000'; tCtx.strokeStyle = '#000'; tCtx.font = '9px Tahoma, Arial';

  const startX = (pageRect.left - topRect.left) + state.zeroX * zoom;
  const minX = Math.floor(-startX / subPx);
  const maxX = Math.ceil((topCanvas.width - startX) / subPx);

  for (let i = minX; i <= maxX; i++) {
    const x = Math.round(startX + i * subPx) + 0.5;
    const mod = ((i % 16) + 16) % 16;
    const h = mod === 0 ? 18 : mod === 8 ? 12 : (mod === 4 || mod === 12) ? 9 : mod % 2 === 0 ? 6 : 4;
    tCtx.beginPath(); tCtx.moveTo(x, 20); tCtx.lineTo(x, 20 - h); tCtx.stroke();
    if (mod === 0) tCtx.fillText(formatRulerLabel(Math.round(i / 16) * 72), x + 2, 10);
  }

  const lCtx = leftCanvas.getContext('2d');
  lCtx.clearRect(0, 0, 20, leftCanvas.height);
  lCtx.fillStyle = '#000'; lCtx.strokeStyle = '#000'; lCtx.font = '9px Tahoma, Arial';

  const startY = (pageRect.top - leftRect.top) + state.zeroY * zoom;
  const minY = Math.floor(-startY / subPx);
  const maxY = Math.ceil((leftCanvas.height - startY) / subPx);

  for (let i = minY; i <= maxY; i++) {
    const y = Math.round(startY + i * subPx) + 0.5;
    const mod = ((i % 16) + 16) % 16;
    const w = mod === 0 ? 18 : mod === 8 ? 12 : (mod === 4 || mod === 12) ? 9 : mod % 2 === 0 ? 6 : 4;
    lCtx.beginPath(); lCtx.moveTo(20, y); lCtx.lineTo(20 - w, y); lCtx.stroke();
    if (mod === 0) lCtx.fillText(formatRulerLabel(Math.round(i / 16) * 72), 2, y + 9);
  }
}

/* Draggable Zero Point (+) */
(function initZeroPointDrag() {
  const zc = document.getElementById('zeroCorner');
  let moved = false;
  zc.addEventListener('pointerdown', (e) => {
    moved = false;
    const sx = e.clientX, sy = e.clientY;
    const rect = page.getBoundingClientRect();
    const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
    function onMove(ev) {
      if (Math.abs(ev.clientX - sx) > 4 || Math.abs(ev.clientY - sy) > 4) moved = true;
    }
    function onUp(ev) {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (moved) {
        state.zeroX = Math.round((ev.clientX - rect.left) / zoom);
        state.zeroY = Math.round((ev.clientY - rect.top) / zoom);
      } else {
        state.zeroX = 0; state.zeroY = 0;
      }
      drawPrecisionRulers();
    }
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  });
})();

document.getElementById('pasteboard').addEventListener('scroll', drawPrecisionRulers);
window.addEventListener('resize', drawPrecisionRulers);

/* Draggable Toolbox */
(function initDraggableToolbox() {
  const box = document.getElementById('toolPalette');
  const grip = document.getElementById('toolGrip');
  grip.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const sx = e.clientX, sy = e.clientY, ox = box.offsetLeft, oy = box.offsetTop;
    function move(ev) {
      box.style.left = Math.max(20, ox + (ev.clientX - sx)) + 'px';
      box.style.top = Math.max(0, oy + (ev.clientY - sy)) + 'px';
    }
    function up() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });
})();

/* Draggable Floating Object Toolbox (Drag to Pin at Any Position) */
(function initDraggableContextMenu() {
  const cm = document.getElementById('contextMenu');
  const grip = document.getElementById('cmDragGrip');
  if (!cm || !grip) return;
  grip.addEventListener('pointerdown', (e) => {
    if (e.target && e.target.closest('.cm-close')) return;
    e.preventDefault();
    e.stopPropagation();
    const sx = e.clientX, sy = e.clientY;
    const ox = cm.offsetLeft, oy = cm.offsetTop;
    function move(ev) {
      ev.preventDefault();
      const nx = Math.min(window.innerWidth - cm.offsetWidth - 4, Math.max(4, ox + (ev.clientX - sx)));
      const ny = Math.min(window.innerHeight - cm.offsetHeight - 4, Math.max(4, oy + (ev.clientY - sy)));
      cm.style.left = nx + 'px';
      cm.style.top = ny + 'px';
      pinnedContextMenuPos = { x: nx, y: ny };
    }
    function up() {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    }
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up);
  });
})();

/* Drag Ruler Guides */
document.getElementById('topRulerCanvas').addEventListener('pointerdown', (e) => {
  if (state.lockGuides) return;
  e.preventDefault();
  const rect = page.getBoundingClientRect();
  const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
  function drop(ev) {
    const y = Math.round((ev.clientY - rect.top) / zoom);
    if (y >= 0 && y <= page.offsetHeight) { state.hGuides.push(y); renderPage(); }
    window.removeEventListener('pointerup', drop);
  }
  window.addEventListener('pointerup', drop);
});

document.getElementById('leftRulerCanvas').addEventListener('pointerdown', (e) => {
  if (state.lockGuides) return;
  e.preventDefault();
  const rect = page.getBoundingClientRect();
  const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
  function drop(ev) {
    const x = Math.round((ev.clientX - rect.left) / zoom);
    if (x >= 0 && x <= page.offsetWidth) { state.vGuides.push(x); renderPage(); }
    window.removeEventListener('pointerup', drop);
  }
  window.addEventListener('pointerup', drop);
});

function snapCoord(val, targets) {
  if (!state.snapToGuides) return val;
  for (const t of targets) { if (Math.abs(val - t) <= 6) return t; }
  return val;
}

function showSmartGuides(xVal, yVal, pW, pH) {
  page.querySelectorAll('.smart-guide-line').forEach(n => n.remove());
  if (!state.smartGuides) return;
  const centerX = Math.round(pW / 2);
  const centerY = Math.round(pH / 2);
  if (Math.abs(xVal - centerX) <= 5) {
    const vl = document.createElement('div');
    vl.className = 'smart-guide-line';
    vl.style.left = centerX + 'px'; vl.style.top = '0'; vl.style.bottom = '0'; vl.style.width = '1px';
    page.appendChild(vl);
  }
  if (Math.abs(yVal - centerY) <= 5) {
    const hl = document.createElement('div');
    hl.className = 'smart-guide-line';
    hl.style.top = centerY + 'px'; hl.style.left = '0'; hl.style.right = '0'; hl.style.height = '1px';
    page.appendChild(hl);
  }
}

function pushUndo() {
  undoStack.push(JSON.stringify({
    pages: state.pages,
    masterItemsL: state.masterItemsL,
    masterItemsR: state.masterItemsR,
    layers: state.layers,
    pageMasterConfig: state.pageMasterConfig
  }));
  if (undoStack.length > MAX_UNDO_HISTORY) undoStack.shift();
  redoStack = [];
}
function undoAction() {
  if (!undoStack.length) return;
  redoStack.push(JSON.stringify({
    pages: state.pages,
    masterItemsL: state.masterItemsL,
    masterItemsR: state.masterItemsR,
    layers: state.layers,
    pageMasterConfig: state.pageMasterConfig
  }));
  const prev = JSON.parse(undoStack.pop());
  state.pages = prev.pages;
  state.masterItemsL = prev.masterItemsL || [];
  state.masterItemsR = prev.masterItemsR || [];
  if (Array.isArray(prev.layers)) state.layers = prev.layers;
  if (Array.isArray(prev.pageMasterConfig)) state.pageMasterConfig = prev.pageMasterConfig;
  selectedIds = []; selectedEl = null; renderPage();
}
function redoAction() {
  if (!redoStack.length) return;
  undoStack.push(JSON.stringify({
    pages: state.pages,
    masterItemsL: state.masterItemsL,
    masterItemsR: state.masterItemsR,
    layers: state.layers,
    pageMasterConfig: state.pageMasterConfig
  }));
  const next = JSON.parse(redoStack.pop());
  state.pages = next.pages;
  state.masterItemsL = next.masterItemsL || [];
  state.masterItemsR = next.masterItemsR || [];
  if (Array.isArray(next.layers)) state.layers = next.layers;
  if (Array.isArray(next.pageMasterConfig)) state.pageMasterConfig = next.pageMasterConfig;
  selectedIds = []; selectedEl = null; renderPage();
}

function getActiveItems() {
  if (state.isMaster) {
    return state.activeMasterSide === 'R' ? state.masterItemsR : state.masterItemsL;
  }
  return state.pages[state.currentPage];
}

function makePolygonClip(sides = 6, inset = 0) {
  const pts = [], total = sides * 2;
  for (let i = 0; i < total; i++) {
    const r = (i % 2 === 0) ? 50 : 50 * (1 - inset / 100);
    const angle = (Math.PI * 2 * i) / total - Math.PI / 2;
    pts.push(`${(50 + r * Math.cos(angle)).toFixed(1)}% ${(50 + r * Math.sin(angle)).toFixed(1)}%`);
  }
  return `polygon(${pts.join(', ')})`;
}

/* =========================================================
   SHAPES GALLERY (A to Z) & DECORATIVE BORDERS MODALS
   ========================================================= */
let activeShapeCat = 'All';

function openShapesGallery(cat = 'All') {
  activeShapeCat = cat;
  const cats = ['All', 'Basic', 'Arrows', 'Stars', 'Callouts'];
  const filtered = cat === 'All' ? ALL_SHAPES_CATALOG : ALL_SHAPES_CATALOG.filter(s => s.cat === cat);

  const catButtons = cats.map(c =>
    `<button class="${c === cat ? 'active' : ''}" onclick="openShapesGallery('${c}')">${c}</button>`
  ).join('');

  const cardsHtml = filtered.map(sh => `
    <div class="shape-card" onclick="insertCustomShape('${sh.id}')">
      <svg viewBox="0 0 100 100" fill="#ffffff" stroke="#000000" stroke-width="4">${sh.svg}</svg>
      <span>${sh.name}</span>
    </div>
  `).join('');

  showModal(`
    <h3>Shapes Gallery (A to Z — टच करा)</h3>
    <div class="cat-tabs">${catButtons}</div>
    <div class="shapes-grid">${cardsHtml}</div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
}

function insertCustomShape(shapeId) {
  const def = ALL_SHAPES_CATALOG.find(s => s.id === shapeId);
  if (!def) return;
  pushUndo();
  const obj = {
    id: Date.now() + Math.random(),
    type: 'customShape',
    shapeId: def.id,
    svgMarkup: def.svg,
    text: '',
    x: state.marginInside + 40,
    y: state.marginTop + 40,
    w: 140,
    h: 110,
    stroke: state.activeStroke || '#000000',
    fill: state.activeFill || '#ffffff',
    strokeWidth: 2,
    z: getActiveItems().length + 3,
    layer: state.activeLayer
  };
  getActiveItems().push(obj);
  selectedIds = [obj.id];
  switchActiveTool('pointer');
  closeModal();
  renderPage();
}

function openBorderFramesModal() {
  const cardsHtml = DECORATIVE_BORDERS.map(b => `
    <div class="shape-card" onclick="insertPageBorderFrame('${b.id}')">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" stroke="#000000">${b.svg}</svg>
      <span>${b.name}</span>
    </div>
  `).join('');

  showModal(`
    <h3>Decorative Page Borders & Frames</h3>
    <p style="margin:0 0 6px;font-size:11px;color:#444;">बॉर्डर निवडताच ती गुलाबी मार्जिनमध्ये फिट होईल व मजकुराच्या मागे राहील.</p>
    <div class="shapes-grid">${cardsHtml}</div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
}

function insertPageBorderFrame(borderId) {
  const def = DECORATIVE_BORDERS.find(b => b.id === borderId);
  if (!def) return;
  pushUndo();
  const box = getEffectivePageBox();
  const obj = {
    id: Date.now() + Math.random(),
    type: 'borderFrame',
    borderId: def.id,
    svgMarkup: def.svg,
    text: '',
    x: box.x,
    y: box.y,
    w: box.w,
    h: box.h,
    stroke: state.activeStroke || '#000000',
    fill: 'none',
    strokeWidth: 2,
    z: 2,
    layer: state.activeLayer
  };
  getActiveItems().push(obj);
  selectedIds = [obj.id];
  switchActiveTool('pointer');
  closeModal();
  renderPage();
}

/* =========================================================
   वंशावळ (FAMILY TREE / BRANCHING CONNECTOR) BUILDER & LOGIC
   ========================================================= */
function clampLineThickness(val) {
  const n = parseFloat(val);
  if (isNaN(n)) return 2;
  return Math.max(0.1, Math.min(15, Math.round(n * 10) / 10));
}

function openTreeBuilderModal(isEditing = false) {
  const existing = (isEditing && selectedEl && selectedEl.item.type === 'familyTree') ? selectedEl.item : null;
  const topVal = existing ? existing.topBranches : 1;
  const botVal = existing ? existing.botBranches : 2;
  const stubVal = existing ? existing.stubHeight : 34;
  const thickVal = existing ? (existing.strokeWidth ?? 2) : 2;

  showModal(`
    <h3>🌳 वंशावळ (Family Tree) Connector</h3>
    <div class="modal-row">
      <span>वर किती टोके / उभ्या रेषा (Top):</span>
      <input id="ftTopCount" type="number" min="0" max="10" value="${topVal}" style="width:65px">
    </div>
    <div class="modal-row">
      <span>खाली किती टोके / उभ्या रेषा (Bottom):</span>
      <input id="ftBotCount" type="number" min="1" max="12" value="${botVal}" style="width:65px">
    </div>
    <div class="modal-row">
      <span>वरच्या व खालच्या टोकांची उंची (Stub Height):</span>
      <input id="ftStubH" type="number" min="3" max="140" value="${stubVal}" style="width:65px">
    </div>
    <div class="modal-row">
      <span>रेषेची जाडी (0.1 ते 15):</span>
      <input id="ftThick" type="number" min="0.1" max="15" step="0.1" value="${thickVal}" style="width:65px">
    </div>
    <div class="modal-actions">
      <button onclick="closeModal()">Cancel</button>
      <button onclick="saveFamilyTreeConnector(${existing ? 'true' : 'false'})">${existing ? 'Update वंशावळ' : 'Insert वंशावळ'}</button>
    </div>
  `);
}

function saveFamilyTreeConnector(isUpdate) {
  const topBranches = Math.max(0, Math.min(10, parseInt(document.getElementById('ftTopCount').value, 10) || 0));
  const botBranches = Math.max(1, Math.min(12, parseInt(document.getElementById('ftBotCount').value, 10) || 2));
  const stubHeight = Math.max(3, Math.min(140, parseInt(document.getElementById('ftStubH').value, 10) || 12));
  const strokeWidth = clampLineThickness(document.getElementById('ftThick').value);

  pushUndo();
  if (isUpdate && selectedEl && selectedEl.item.type === 'familyTree') {
    const it = selectedEl.item;
    it.topBranches = topBranches;
    it.botBranches = botBranches;
    it.stubHeight = stubHeight;
    it.strokeWidth = strokeWidth;
    it.h = Math.max(it.h, stubHeight * 2 + 4);
  } else {
    const defaultW = Math.max(220, Math.max(topBranches, botBranches) * 90);
    const obj = {
      id: Date.now() + Math.random(),
      type: 'familyTree',
      topBranches,
      botBranches,
      stubHeight,
      strokeWidth,
      x: state.marginInside + 40,
      y: state.marginTop + 70,
      w: defaultW,
      h: stubHeight * 2 + 4,
      stroke: '#000000',
      z: getActiveItems().length + 4,
      layer: state.activeLayer
    };
    getActiveItems().push(obj);
    selectedIds = [obj.id];
  }
  switchActiveTool('pointer');
  closeModal();
  renderPage();
}

function computeBranchXPositions(count, totalW) {
  if (count <= 0) return [];
  if (count === 1) return [Math.round(totalW / 2)];
  const pad = 16;
  const usable = Math.max(20, totalW - pad * 2);
  const step = usable / (count - 1);
  const arr = [];
  for (let i = 0; i < count; i++) {
    arr.push(Math.round(pad + i * step));
  }
  return arr;
}

function addTextAtTreeTip(treeItem, tipXOnPage, tipYOnPage, isTop) {
  pushUndo();
  const boxW = 110;
  const boxH = 38;
  const x = Math.max(4, Math.min(page.offsetWidth - boxW - 4, Math.round(tipXOnPage - boxW / 2)));
  const y = isTop
    ? Math.max(4, Math.round(tipYOnPage - boxH - 4))
    : Math.min(page.offsetHeight - boxH - 4, Math.round(tipYOnPage + 4));

  const txtObj = {
    id: Date.now() + Math.random(),
    type: 'text',
    text: '',
    align: 'center',
    x,
    y,
    w: boxW,
    h: boxH,
    font: getEffectiveTypingFont(document.getElementById('fontFamily').value),
    size: 11,
    leading: 13.5,
    z: getActiveItems().length + 5,
    layer: state.activeLayer
  };
  getActiveItems().push(txtObj);
  selectedIds = [txtObj.id];
  renderPage();

  const dom = page.querySelector(`.item[data-id="${txtObj.id}"]`);
  if (dom) {
    enterTextEditModeOnDom(dom, txtObj);
  }
}

/* Floating Toolbox (Long-Press to Open, Drag to Pin at Any Position) */
function hideContextMenu() { document.getElementById('contextMenu').style.display = 'none'; }

function showContextMenuAt(x, y) {
  const cm = document.getElementById('contextMenu');
  const treeBtn = document.getElementById('cmTreeConfigBtn');
  const shapeTxtBtn = document.getElementById('cmEditShapeTextBtn');

  if (selectedEl && selectedEl.item) {
    const curW = selectedEl.item.w || selectedEl.el.offsetWidth || 150;
    const curH = selectedEl.item.h || selectedEl.el.offsetHeight || 48;
    document.getElementById('cmWidthInput').value = curW;
    document.getElementById('cmHeightInput').value = curH;

    if (treeBtn) treeBtn.style.display = selectedEl.item.type === 'familyTree' ? 'flex' : 'none';
    if (shapeTxtBtn) {
      const isShape = selectedEl.item.type === 'customShape' || selectedEl.item.type === 'borderFrame';
      shapeTxtBtn.style.display = isShape ? 'flex' : 'none';
    }
  }
  cm.style.display = 'flex';
  const targetX = pinnedContextMenuPos ? pinnedContextMenuPos.x : Math.min(window.innerWidth - 256, Math.max(8, x));
  const targetY = pinnedContextMenuPos ? pinnedContextMenuPos.y : Math.min(window.innerHeight - 420, Math.max(8, y));
  cm.style.left = targetX + 'px';
  cm.style.top = targetY + 'px';
}

function nudgeBoxSize(dim, delta) {
  if (!selectedEl || selectedEl.item.locked) return;
  pushUndo();
  const it = selectedEl.item;
  const curW = it.w || selectedEl.el.offsetWidth || 150;
  const curH = it.h || selectedEl.el.offsetHeight || 48;
  if (dim === 'w') {
    it.w = Math.max(40, curW + delta);
    document.getElementById('cmWidthInput').value = it.w;
  } else {
    it.h = Math.max(10, curH + delta);
    if (it.type === 'familyTree') {
      it.stubHeight = Math.max(3, Math.round((it.h - 4) / 2));
    }
    document.getElementById('cmHeightInput').value = it.h;
  }
  renderPage();
}

function setBoxSizeDirect(dim, rawVal) {
  if (!selectedEl || selectedEl.item.locked) return;
  const val = parseInt(rawVal, 10);
  if (isNaN(val) || val < 10) return;
  pushUndo();
  const it = selectedEl.item;
  if (dim === 'w') {
    it.w = Math.max(40, val);
  } else {
    it.h = val;
    if (it.type === 'familyTree') {
      it.stubHeight = Math.max(3, Math.round((it.h - 4) / 2));
    }
  }
  renderPage();
}

function getEffectivePageBox() {
  const pW = state.orientation === 'Tall' ? state.width : state.height;
  const pH = state.orientation === 'Tall' ? state.height : state.width;
  const g = state.gutter || 0;
  return {
    x: state.marginInside + g,
    y: state.marginTop,
    w: Math.max(40, pW - state.marginInside - state.marginOutside - g),
    h: Math.max(40, pH - state.marginTop - state.marginBottom),
    pW,
    pH
  };
}

function fitUnlockedItemsToCurrentPageMargin() {
  const box = getEffectivePageBox();
  const allLists = [...state.pages, state.masterItemsL, state.masterItemsR];
  allLists.forEach(list => {
    if (!Array.isArray(list)) return;
    list.forEach(it => {
      if (!it || it.locked) return;
      it.x = box.x;
      it.y = box.y;
      it.w = box.w;
      it.h = box.h;
    });
  });
}

function fitBoxToPageMargin() {
  if (!selectedEl || selectedEl.item.locked) return alert('आधी टेक्स्ट बॉक्स किंवा ऑब्जेक्ट निवडा (किंवा Position Locked असल्यास Unlock करा).');
  pushUndo();
  const box = getEffectivePageBox();
  selectedEl.item.x = box.x;
  selectedEl.item.y = box.y;
  selectedEl.item.w = box.w;
  selectedEl.item.h = box.h;
  renderPage();
}

function fitBoxToColumnMargin() {
  if (!selectedEl || selectedEl.item.locked) return alert('आधी टेक्स्ट बॉक्स किंवा ऑब्जेक्ट निवडा (किंवा Position Locked असल्यास Unlock करा).');
  pushUndo();
  const { pW, pH } = getEffectivePageBox();
  const cols = Math.max(1, state.columns || 1);
  const usableW = pW - state.marginInside - state.marginOutside;
  const colW = Math.round((usableW - state.columnGap * (cols - 1)) / cols);

  const itemCenter = selectedEl.item.x + ((selectedEl.item.w || 100) / 2);
  let targetCol = 0;
  for (let i = 0; i < cols; i++) {
    const cStart = state.marginInside + i * (colW + state.columnGap);
    if (itemCenter >= cStart - state.columnGap / 2) targetCol = i;
  }

  selectedEl.item.x = Math.round(state.marginInside + targetCol * (colW + state.columnGap));
  selectedEl.item.y = state.marginTop;
  selectedEl.item.w = Math.max(30, colW);
  selectedEl.item.h = Math.max(40, pH - state.marginTop - state.marginBottom);
  renderPage();
}

page.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

function selectProxyDot(el) {
  document.querySelectorAll('.proxy-dot').forEach(d => d.classList.remove('active'));
  el.classList.add('active');
}

function renderPage() {
  const w = state.orientation === 'Tall' ? state.width : state.height;
  const h = state.orientation === 'Tall' ? state.height : state.width;
  page.style.width = w + 'px';
  page.style.height = h + 'px';

  const leftFacing = document.getElementById('facingLeftPage');
  const leftBadge = document.getElementById('leftPageNumBadge');
  if (leftBadge) { leftBadge.textContent = ''; leftBadge.style.display = 'none'; }

  if (state.facingPages && !state.isMaster && state.currentPage > 0) {
    leftFacing.style.display = 'block';
    leftFacing.style.width = w + 'px'; leftFacing.style.height = h + 'px';
    const lm = document.getElementById('leftMarginBox');
    lm.style.top = state.marginTop + 'px'; lm.style.bottom = state.marginBottom + 'px';
    lm.style.left = state.marginOutside + 'px'; lm.style.right = (state.marginInside + (state.gutter || 0)) + 'px';
  } else {
    leftFacing.style.display = 'none';
  }

  marginBox.style.top = state.marginTop + 'px';
  marginBox.style.bottom = state.marginBottom + 'px';
  marginBox.style.left = (state.marginInside + (state.gutter || 0)) + 'px';
  marginBox.style.right = state.marginOutside + 'px';

  page.querySelectorAll('.column-guide, .ruler-guide-h, .ruler-guide-v, .bleed-box, .safe-box, .smart-guide-line').forEach(g => g.remove());

  if (state.showBleedSafe) {
    const bl = Math.max(0, state.bleed || 9);
    const bBox = document.createElement('div');
    bBox.className = 'bleed-box';
    bBox.style.left = (-bl) + 'px'; bBox.style.top = (-bl) + 'px';
    bBox.style.right = (-bl) + 'px'; bBox.style.bottom = (-bl) + 'px';
    page.appendChild(bBox);

    const sf = Math.max(6, state.safeArea || 18);
    const sBox = document.createElement('div');
    sBox.className = 'safe-box';
    sBox.style.left = (state.marginInside + sf) + 'px';
    sBox.style.top = (state.marginTop + sf) + 'px';
    sBox.style.right = (state.marginOutside + sf) + 'px';
    sBox.style.bottom = (state.marginBottom + sf) + 'px';
    page.appendChild(sBox);
  }

  if (state.columns > 1) {
    const usableW = w - state.marginInside - state.marginOutside;
    const colW = (usableW - state.columnGap * (state.columns - 1)) / state.columns;
    for (let i = 0; i < state.columns; i++) {
      const leftPos = state.marginInside + i * (colW + state.columnGap);
      if (i > 0) { const g1 = document.createElement('div'); g1.className = 'column-guide'; g1.style.left = leftPos + 'px'; page.appendChild(g1); }
      if (i < state.columns - 1) { const g2 = document.createElement('div'); g2.className = 'column-guide'; g2.style.left = (leftPos + colW) + 'px'; page.appendChild(g2); }
    }
  }

  state.hGuides.forEach(yPos => { const hg = document.createElement('div'); hg.className = 'ruler-guide-h'; hg.style.top = yPos + 'px'; page.appendChild(hg); });
  state.vGuides.forEach(xPos => { const vg = document.createElement('div'); vg.className = 'ruler-guide-v'; vg.style.left = xPos + 'px'; page.appendChild(vg); });

  masterBanner.style.display = state.isMaster ? 'block' : 'none';
  if (state.isMaster) {
    masterBanner.textContent = state.activeMasterSide === 'R' ? 'MASTER PAGE — R (Right)' : 'MASTER PAGE — L (Left)';
  }
  pageNumBadge.textContent = '';
  pageNumBadge.style.display = 'none';

  page.querySelectorAll('.item').forEach(n => n.remove());
  selectedEl = null;

  const visibleLayers = new Set(state.layers.filter(l => l.visible).map(l => l.name));
  const lockedLayers = new Set(state.layers.filter(l => l.locked).map(l => l.name));

  if (!state.isMaster) {
    const cfg = ensurePageMasterConfig(state.currentPage);
    if (cfg.L && Array.isArray(state.masterItemsL)) {
      state.masterItemsL.forEach(item => {
        if (!visibleLayers.has(item.layer || 'Default')) return;
        page.appendChild(createDomItem(item, true, false));
      });
    }
    if (cfg.R && Array.isArray(state.masterItemsR)) {
      state.masterItemsR.forEach(item => {
        if (!visibleLayers.has(item.layer || 'Default')) return;
        page.appendChild(createDomItem(item, true, false));
      });
    }
  }

  getActiveItems().forEach(item => {
    const lName = item.layer || 'Default';
    if (!visibleLayers.has(lName)) return;
    const dom = createDomItem(item, false, lockedLayers.has(lName));
    if (selectedIds.includes(item.id)) {
      dom.classList.add('selected');
      selectedEl = { el: dom, item };
    }
    page.appendChild(dom);
  });

  if (selectedEl && selectedEl.item) {
    document.getElementById('objX').value = selectedEl.item.x;
    document.getElementById('objY').value = selectedEl.item.y;
    document.getElementById('objW').value = selectedEl.item.w || selectedEl.el.offsetWidth;
    document.getElementById('objH').value = selectedEl.item.h || selectedEl.el.offsetHeight;
    if (selectedEl.item.size) document.getElementById('fontSize').value = selectedEl.item.size;
    if (selectedEl.item.leading) document.getElementById('lineLeading').value = selectedEl.item.leading;
    document.getElementById('wordSpacingInput').value = selectedEl.item.wordSpacing ?? 0;
    document.getElementById('charSpacingInput').value = selectedEl.item.tracking ?? 0;
  }
  updatePosReadout();

  syncMasterButtons();
  updateSelectionVisuals();
  enforceAllLockedFonts();

  const zoomPct = Math.round((parseFloat(document.getElementById('zoomSelect').value) || 1) * 100);
  document.getElementById('statusBar').textContent =
    `${state.isMaster ? 'Master Page (' + state.activeMasterSide + ')' : 'Page ' + formatPageNumber(state.currentPage + 1) + ' of ' + state.pages.length} | ${zoomPct}%`;

  renderPageTabs();
  renderDock();
  persistLocal();
  requestAnimationFrame(drawPrecisionRulers);
}

function updateSelectionVisuals() {
  page.querySelectorAll('.item').forEach(dom => {
    const id = parseFloat(dom.dataset.id);
    const active = selectedIds.includes(id);
    const item = getActiveItems().find(i => i.id === id);
    dom.classList.toggle('selected', active);
    dom.querySelectorAll('.sel-handle, .windowshade-top, .windowshade-bot, .tree-span-handle, .tree-stub-handle').forEach(h => h.remove());
    if (active && item) {
      if (!item.locked) {
        ['nw','n','ne','e','se','s','sw','w'].forEach(dir => {
          const h = document.createElement('div');
          h.className = `sel-handle h-${dir}`;
          h.dataset.dir = dir;
          attach8HandleResize(h, dom, item);
          dom.appendChild(h);
        });

        if (item.type === 'familyTree') {
          const stubH = item.stubHeight || 12;
          const leftH = document.createElement('div');
          leftH.className = 'tree-span-handle';
          leftH.style.left = '-8px';
          leftH.style.top = (stubH - 7) + 'px';
          leftH.title = 'डावीकडे पूर्ण रचना ओढा (उजवे टोक स्थिर)';
          attachTreeSpanDrag(leftH, dom, item, 'left');
          dom.appendChild(leftH);

          const rightH = document.createElement('div');
          rightH.className = 'tree-span-handle';
          rightH.style.right = '-8px';
          rightH.style.top = (stubH - 7) + 'px';
          rightH.title = 'उजवीकडे पूर्ण रचना ओढा (डावे टोक स्थिर)';
          attachTreeSpanDrag(rightH, dom, item, 'right');
          dom.appendChild(rightH);

          const stubCtrl = document.createElement('div');
          stubCtrl.className = 'tree-stub-handle';
          stubCtrl.style.bottom = '-14px';
          stubCtrl.textContent = '↕';
          stubCtrl.title = 'वरच्या व खालच्या टोकांची उंची एकत्र कमी-जास्त करा';
          attachTreeStubDrag(stubCtrl, dom, item);
          dom.appendChild(stubCtrl);
        }
      }

      if (item.type === 'text' || item.type.endsWith('Frame') || item.isFrame) {
        const ws1 = document.createElement('div'); ws1.className = 'windowshade-top'; dom.appendChild(ws1);
        const ws2 = document.createElement('div'); ws2.className = 'windowshade-bot';
        if (dom.scrollHeight > dom.clientHeight + 2) {
          ws2.classList.add('overflow');
          ws2.textContent = '▼';
          ws2.title = 'Text Overflow — Click to Thread';
          ws2.onclick = (e) => { e.stopPropagation(); threadNextTextBlock(item); };
        }
        dom.appendChild(ws2);
      }
    }
  });
}

function attachTreeSpanDrag(handle, el, item, side) {
  handle.addEventListener('pointerdown', (e) => {
    if (!item || item.locked) return;
    e.stopPropagation();
    e.preventDefault();
    pushUndo();
    const sx = e.clientX;
    const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
    const origX = item.x;
    const origW = item.w || 220;
    const fixedRightEdge = origX + origW;

    function onMove(ev) {
      ev.preventDefault();
      const dx = Math.round((ev.clientX - sx) / zoom);
      if (side === 'right') {
        item.x = origX;
        item.w = Math.max(40, origW + dx);
      } else {
        const nextX = Math.min(fixedRightEdge - 40, origX + dx);
        item.x = nextX;
        item.w = Math.max(40, fixedRightEdge - nextX);
      }
      renderPage();
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      persistLocal();
    }
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
  });
}

function attachTreeStubDrag(handle, el, item) {
  handle.addEventListener('pointerdown', (e) => {
    if (!item || item.locked) return;
    e.stopPropagation();
    e.preventDefault();
    pushUndo();
    const sy = e.clientY;
    const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
    const origStub = item.stubHeight || 12;

    function onMove(ev) {
      ev.preventDefault();
      const dy = Math.round((ev.clientY - sy) / zoom);
      const nextStub = Math.max(3, Math.min(140, origStub + Math.round(dy / 2)));
      item.stubHeight = nextStub;
      item.h = nextStub * 2 + 4;
      renderPage();
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      persistLocal();
    }
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
  });
}

function threadNextTextBlock(sourceItem) {
  const src = sourceItem || (selectedEl && selectedEl.item);
  if (!src || !src.text) return alert('Threaded flow साठी मजकूर असलेला Text Block निवडा.');
  const half = Math.ceil(src.text.length / 2);
  const overflowPart = src.text.slice(half);
  src.text = src.text.slice(0, half);
  src.richHtml = null;
  pushUndo();
  const nextX = Math.min(page.offsetWidth - 180, src.x + (src.w || 180) + 16);
  const nextObj = {
    id: Date.now() + Math.random(), type: 'text', text: overflowPart,
    x: nextX, y: src.y, w: src.w || 180, h: src.h,
    font: src.font, size: src.size, leading: src.leading,
    z: getActiveItems().length + 3, layer: state.activeLayer
  };
  getActiveItems().push(nextObj);
  selectedIds = [nextObj.id];
  renderPage();
}

function attach8HandleResize(handle, el, item) {
  handle.addEventListener('pointerdown', (e) => {
    if (!item || item.locked) return;
    e.stopPropagation();
    e.preventDefault();
    pushUndo();
    const dir = handle.dataset.dir;
    const sx = e.clientX, sy = e.clientY;
    const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
    const origX = item.x, origY = item.y;
    const origW = item.w || el.offsetWidth;
    const origH = item.h || el.offsetHeight;

    function onMove(ev) {
      ev.preventDefault();
      const dx = Math.round((ev.clientX - sx) / zoom);
      const dy = Math.round((ev.clientY - sy) / zoom);
      if (dir.includes('e')) item.w = Math.max(24, origW + dx);
      if (dir.includes('s')) {
        item.h = Math.max(10, origH + dy);
        if (item.type === 'familyTree') item.stubHeight = Math.max(3, Math.round((item.h - 4) / 2));
      }
      if (dir.includes('w')) { item.w = Math.max(24, origW - dx); item.x = origX + dx; }
      if (dir.includes('n')) {
        item.h = Math.max(10, origH - dy); item.y = origY + dy;
        if (item.type === 'familyTree') item.stubHeight = Math.max(3, Math.round((item.h - 4) / 2));
      }
      if (item.type === 'familyTree') {
        renderPage();
        return;
      }
      el.style.left = item.x + 'px'; el.style.top = item.y + 'px';
      el.style.width = item.w + 'px'; el.style.height = item.h + 'px';
      document.getElementById('objX').value = item.x;
      document.getElementById('objY').value = item.y;
      document.getElementById('objW').value = item.w;
      document.getElementById('objH').value = item.h;
      updatePosReadout();
    }
    function onUp() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      persistLocal();
      updateSelectionVisuals();
    }
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
  });
}

function createDomItem(item, isMasterGhost, layerLocked) {
  const el = document.createElement(item.type === 'image' ? 'img' : 'div');
  const isFrame = item.type.endsWith('Frame') || item.isFrame;
  const isPosLocked = item.locked || layerLocked;
  const isTextBox = item.type === 'text' || isFrame;
  el.className = `item ${item.type}-item` +
    (isTextBox ? ' pagemaker-textbox' : '') +
    (isFrame ? ' frame-item' : '') +
    (isPosLocked ? ' locked' : '') +
    (item.nonprinting ? ' nonprinting' : '') +
    (item.textWrap ? ' text-wrap' : '') +
    (item.masked ? ' masked' : '');

  el.dataset.id = item.id;
  if (item.name) el.title = item.name;
  el.style.left = item.x + 'px';
  el.style.top = item.y + 'px';
  if (item.w) el.style.width = item.w + 'px';
  if (item.h) el.style.height = item.h + 'px';
  if (typeof item.opacity === 'number' && item.opacity >= 0 && item.opacity <= 1) {
    el.style.opacity = String(item.opacity);
  }
  if (item.shadow) {
    el.style.filter = 'drop-shadow(2px 3px 4px rgba(0,0,0,0.35))';
  }

  const transforms = [];
  if (item.rotate) transforms.push(`rotate(${item.rotate}deg)`);
  if (item.skew) transforms.push(`skewX(${item.skew}deg)`);
  if (item.flipH) transforms.push('scaleX(-1)');
  if (item.flipV) transforms.push('scaleY(-1)');
  if (item.hScale && item.hScale !== 100) transforms.push(`scaleX(${item.hScale / 100})`);
  if (transforms.length) el.style.transform = transforms.join(' ');
  el.style.zIndex = item.z || 3;

  if (isMasterGhost) { el.style.pointerEvents = 'none'; el.style.opacity = '0.92'; }

  if (item.type === 'image') {
    el.src = item.src;
    if (item.imageFit) el.style.objectFit = item.imageFit;
  } else if (item.type === 'customShape' || item.type === 'borderFrame') {
    const strokeCol = item.stroke || '#000000';
    const fillCol = item.type === 'borderFrame' ? 'none' : (item.fill || '#ffffff');
    const sw = clampLineThickness(item.strokeWidth ?? 2);
    el.innerHTML = `
      <svg class="shape-svg" viewBox="0 0 100 100" preserveAspectRatio="none" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${sw}" vector-effect="non-scaling-stroke">
        ${item.svgMarkup}
      </svg>
      <div class="shape-inner-text">${item.text || ''}</div>
    `;
    const inner = el.querySelector('.shape-inner-text');
    if (item.richHtml) inner.innerHTML = item.richHtml;
    const shapeFont = item.font || document.getElementById('fontFamily').value || "'Noto Sans Devanagari', Mangal, sans-serif";
    if (!item.font) item.font = shapeFont;
    inner.style.color = strokeCol;
    lockDomFontFamily(inner, shapeFont);
    inner.querySelectorAll('[data-locked-font]').forEach(sp => {
      sp.style.setProperty('font-family', sp.dataset.lockedFont, 'important');
    });
    inner.style.fontSize = (item.size || 12) + 'px';
    inner.style.fontWeight = item.bold ? 'bold' : 'normal';
    inner.dataset.convDoneLen = String((inner.textContent || '').length);
    if (!isMasterGhost) {
      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        el.classList.add('editing-text');
        inner.contentEditable = 'true';
        if (specialFontToolEnabled && activeSpecialFontFamily) {
          item.font = activeSpecialFontFamily;
          lockDomFontFamily(inner, activeSpecialFontFamily);
        } else if (fontConverterEnabled) {
          const f = getCurrentActiveFontForConverter(inner);
          item.font = f;
          lockDomFontFamily(inner, f);
        }
        inner.dataset.convDoneLen = String((inner.textContent || '').length);
        inner.focus();
      });
      inner.addEventListener('pointerdown', (e) => {
        if (inner.isContentEditable) e.stopPropagation();
      });
      inner.addEventListener('input', () => {
        if (fontConverterEnabled && !isApplyingFontConversion && !isComposingText) {
          applyFontConverterToEditable(inner, false);
        }
        item.text = inner.textContent;
        item.richHtml = inner.innerHTML;
        persistLocal();
      });
      inner.addEventListener('blur', (ev) => {
        const nextFocus = ev.relatedTarget;
        if (nextFocus && nextFocus.closest && nextFocus.closest('#controlPalette, .touch-strip, .menubar, .special-font-panel, .font-converter-panel')) return;
        if (fontConverterEnabled) {
          applyFontConverterToEditable(inner, true);
        }
        inner.contentEditable = 'false';
        el.classList.remove('editing-text');
        lockDomFontFamily(inner, item.font || shapeFont);
        item.text = inner.textContent;
        item.richHtml = inner.innerHTML;
        persistLocal();
      });
    }
  } else if (item.type === 'familyTree') {
    const totalW = Math.max(40, item.w || 220);
    item.w = totalW;
    el.style.width = totalW + 'px';

    const stubH = Math.max(3, item.stubHeight || 12);
    const barY = stubH + 2;
    const totalH = stubH * 2 + 4;
    item.h = totalH;
    el.style.height = totalH + 'px';

    const sw = clampLineThickness(item.strokeWidth ?? 2);
    const strokeCol = item.stroke || '#000000';
    const topCount = item.topBranches ?? 1;
    const botCount = item.botBranches ?? 2;

    const topXs = computeBranchXPositions(topCount, totalW);
    const botXs = computeBranchXPositions(botCount, totalW);

    const allXs = [...topXs, ...botXs];
    const minBarX = allXs.length ? Math.min(...allXs) : 16;
    const maxBarX = allXs.length ? Math.max(...allXs) : totalW - 16;

    let linesSvg = '';
    if (maxBarX > minBarX) {
      linesSvg += `<line x1="${minBarX}" y1="${barY}" x2="${maxBarX}" y2="${barY}" stroke="${strokeCol}" stroke-width="${sw}" stroke-linecap="square" />`;
    }
    topXs.forEach(tx => {
      linesSvg += `<line x1="${tx}" y1="2" x2="${tx}" y2="${barY}" stroke="${strokeCol}" stroke-width="${sw}" stroke-linecap="square" />`;
    });
    botXs.forEach(bx => {
      linesSvg += `<line x1="${bx}" y1="${barY}" x2="${bx}" y2="${totalH - 2}" stroke="${strokeCol}" stroke-width="${sw}" stroke-linecap="square" />`;
    });

    el.innerHTML = `<svg class="tree-svg" viewBox="0 0 ${totalW} ${totalH}">${linesSvg}</svg>`;

    if (!isMasterGhost) {
      topXs.forEach(tx => {
        const plus = document.createElement('div');
        plus.className = 'tree-tip-plus';
        plus.textContent = '+';
        plus.style.left = tx + 'px';
        plus.style.top = '0px';
        plus.title = 'येथे मजकूर लिहा';
        plus.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation();
          addTextAtTreeTip(item, item.x + tx, item.y, true);
        });
        el.appendChild(plus);
      });

      botXs.forEach(bx => {
        const plus = document.createElement('div');
        plus.className = 'tree-tip-plus';
        plus.textContent = '+';
        plus.style.left = bx + 'px';
        plus.style.top = totalH + 'px';
        plus.title = 'येथे मजकूर लिहा';
        plus.addEventListener('pointerdown', (ev) => {
          ev.stopPropagation();
          addTextAtTreeTip(item, item.x + bx, item.y + totalH, false);
        });
        el.appendChild(plus);
      });
    }
  } else if (item.type === 'table') {
    let html = '<table>';
    for (let r = 0; r < (item.rows || 3); r++) {
      html += '<tr>';
      for (let c = 0; c < (item.cols || 3); c++) html += `<td contenteditable="true">R${r + 1}C${c + 1}</td>`;
      html += '</tr>';
    }
    html += '</table>';
    el.innerHTML = html;
  } else if (isTextBox) {
    const activeFontName = item.font || document.getElementById('fontFamily').value || "'Noto Sans Devanagari', Mangal, sans-serif";
    if (!item.font) item.font = activeFontName;
    if (item.richHtml && !isMasterGhost) {
      el.innerHTML = item.richHtml;
    } else {
      let displayTxt = item.text || (isFrame ? 'Frame' : 'मजकूर येथे लिहा');
      if (isMasterGhost) displayTxt = displayTxt.replace(/LM|RM/g, formatPageNumber(state.currentPage + 1));
      if (!isMasterGhost) {
        displayTxt = autoConvertForSelectedFont(displayTxt, activeFontName);
      }
      el.textContent = displayTxt;
    }
    el.dataset.convDoneLen = String((el.textContent || '').length);
    el.style.color = item.reverse ? '#ffffff' : (item.stroke || '#000000');
    if (item.reverse) el.style.background = '#000000';
    lockDomFontFamily(el, activeFontName);
    el.querySelectorAll('[data-locked-font]').forEach(sp => {
      sp.style.setProperty('font-family', sp.dataset.lockedFont, 'important');
    });
    el.style.fontSize = (item.size || 12) + 'px';
    el.style.lineHeight = (item.leading || 14.4) + 'px';
    el.style.letterSpacing = (item.tracking || 0) + 'px';
    el.style.wordSpacing = (item.wordSpacing || 0) + 'px';
    el.style.fontWeight = item.bold ? 'bold' : 'normal';
    el.style.fontStyle = item.italic ? 'italic' : 'normal';
    el.style.textDecoration = [item.underline ? 'underline' : '', item.strike ? 'line-through' : ''].filter(Boolean).join(' ') || 'none';
    el.style.textTransform = item.allcaps ? 'uppercase' : 'none';
    el.style.fontVariant = item.smallcaps ? 'small-caps' : 'normal';
    el.style.verticalAlign = item.superscript ? 'super' : item.subscript ? 'sub' : 'baseline';
    el.style.textAlign = item.align === 'force' ? 'justify' : (item.align || 'left');
    if (item.leftIndent) el.style.paddingLeft = item.leftIndent + 'px';
    if (item.rightIndent) el.style.paddingRight = item.rightIndent + 'px';
    if (item.firstIndent) el.style.textIndent = item.firstIndent + 'px';
    if (item.spaceBefore) el.style.marginTop = item.spaceBefore + 'px';
    if (item.spaceAfter) el.style.marginBottom = item.spaceAfter + 'px';
    if (item.ruleTop) el.style.borderTop = `${item.ruleTop}px solid ${item.stroke || '#000'}`;
    if (item.ruleBottom) el.style.borderBottom = `${item.ruleBottom}px solid ${item.stroke || '#000'}`;
    if (item.radius) el.style.borderRadius = item.radius + 'px';
  } else if (item.type === 'line' || item.type === 'cline') {
    el.style.background = item.stroke || '#000000';
  } else {
    el.style.border = `${clampLineThickness(item.strokeWidth ?? 1.5)}px ${item.borderStyle || 'solid'} ${item.stroke || '#000000'}`;
    el.style.background = item.gradient || (item.fill || '#ffffff');
    if (item.radius) el.style.borderRadius = item.radius + 'px';
    if (item.type === 'polygon' || item.type === 'polygonFrame') {
      el.style.clipPath = makePolygonClip(item.sides || 6, item.inset || 0);
    }
  }

  if (!isMasterGhost) {
    if (isTextBox) {
      el.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        enterTextEditModeOnDom(el, item);
      });
      el.addEventListener('input', () => {
        if (fontConverterEnabled && !isApplyingFontConversion && !isComposingText) {
          applyFontConverterToEditable(el, false);
        }
        item.text = el.textContent;
        item.richHtml = el.innerHTML;
        persistLocal();
      });
      el.addEventListener('blur', (ev) => {
        const nextFocus = ev.relatedTarget;
        if (nextFocus && nextFocus.closest && nextFocus.closest('#controlPalette, .touch-strip, .menubar, .special-font-panel, .font-converter-panel')) {
          return;
        }
        if (fontConverterEnabled) {
          applyFontConverterToEditable(el, true);
        }
        el.contentEditable = 'false';
        el.classList.remove('editing-text');
        const lockedFont = resolveRenderedFontFamily(el, item.font || document.getElementById('fontFamily').value || "'Noto Sans Devanagari', Mangal, sans-serif");
        item.font = lockedFont;
        lockDomFontFamily(el, lockedFont);
        el.querySelectorAll('[data-locked-font]').forEach(sp => {
          sp.style.setProperty('font-family', sp.dataset.lockedFont, 'important');
        });
        item.text = el.textContent;
        item.richHtml = el.innerHTML;
        switchActiveTool('pointer');
        persistLocal();
      });
    }

    el.addEventListener('pointerdown', (e) => {
      if (el.isContentEditable || e.target.isContentEditable) {
        e.stopPropagation();
        return;
      }
      if (e.target.classList && (
        e.target.classList.contains('sel-handle') ||
        e.target.classList.contains('tree-tip-plus') ||
        e.target.classList.contains('tree-span-handle') ||
        e.target.classList.contains('tree-stub-handle')
      )) return;
      if (!e.isPrimary) return;

      if (e.shiftKey || multiSelectTouch) {
        selectedIds = selectedIds.includes(item.id) ? selectedIds.filter(id => id !== item.id) : [...selectedIds, item.id];
      } else if (item.groupId) {
        selectedIds = getActiveItems().filter(i => i.groupId === item.groupId).map(i => i.id);
      } else if (!selectedIds.includes(item.id)) {
        selectedIds = [item.id];
      }

      selectedEl = { el, item };
      updateSelectionVisuals();
      updatePosReadout();
      document.getElementById('objX').value = item.x;
      document.getElementById('objY').value = item.y;
      document.getElementById('objW').value = item.w || el.offsetWidth;
      document.getElementById('objH').value = item.h || el.offsetHeight;
      document.getElementById('rotateDeg').value = item.rotate || 0;
      document.getElementById('skewDeg').value = item.skew || 0;
      if (item.size) document.getElementById('fontSize').value = item.size;
      if (item.leading) document.getElementById('lineLeading').value = item.leading;
      document.getElementById('wordSpacingInput').value = item.wordSpacing ?? 0;
      document.getElementById('charSpacingInput').value = item.tracking ?? 0;

      const lpTimer = setTimeout(() => { showContextMenuAt(e.clientX, e.clientY); }, 550);
      const cancelLp = () => clearTimeout(lpTimer);
      window.addEventListener('pointermove', cancelLp, { once: true });
      window.addEventListener('pointerup', cancelLp, { once: true });

      if (isPosLocked) {
        e.stopPropagation();
        return;
      }

      e.stopPropagation();
      pushUndo();

      const sx = e.clientX, sy = e.clientY;
      const origRot = item.rotate || 0;
      const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
      const movingItems = getActiveItems().filter(i => selectedIds.includes(i.id)).map(i => ({
        item: i, origX: i.x, origY: i.y, dom: page.querySelector(`.item[data-id="${i.id}"]`)
      }));

      const xSnaps = [state.marginInside, page.offsetWidth - state.marginOutside, ...state.vGuides];
      const ySnaps = [state.marginTop, page.offsetHeight - state.marginBottom, ...state.hGuides];

      function onMove(ev) {
        if (!ev.isPrimary) { clearTimeout(lpTimer); return; }
        if (Math.abs(ev.clientX - sx) > 5 || Math.abs(ev.clientY - sy) > 5) clearTimeout(lpTimer);
        if (currentTool === 'rotate') {
          item.rotate = Math.round(origRot + (ev.clientX - sx));
          el.style.transform = `rotate(${item.rotate}deg)`;
          document.getElementById('rotateDeg').value = item.rotate;
        } else if (currentTool === 'crop') {
          item.w = Math.max(24, Math.round((item.w || 150) + (ev.clientX - sx) / zoom));
          item.h = Math.max(20, Math.round((item.h || 95) + (ev.clientY - sy) / zoom));
          el.style.overflow = 'hidden';
          el.style.width = item.w + 'px'; el.style.height = item.h + 'px';
        } else {
          const dx = Math.round((ev.clientX - sx) / zoom);
          const dy = Math.round((ev.clientY - sy) / zoom);
          movingItems.forEach(m => {
            m.item.x = snapCoord(m.origX + dx, xSnaps);
            m.item.y = snapCoord(m.origY + dy, ySnaps);
            if (m.dom) { m.dom.style.left = m.item.x + 'px'; m.dom.style.top = m.item.y + 'px'; }
          });
          showSmartGuides(item.x, item.y, page.offsetWidth, page.offsetHeight);
          document.getElementById('objX').value = item.x;
          document.getElementById('objY').value = item.y;
          updatePosReadout();
        }
      }
      function onUp() {
        clearTimeout(lpTimer);
        page.querySelectorAll('.smart-guide-line').forEach(n => n.remove());
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        persistLocal();
      }
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
    });
  }

  return el;
}

document.querySelectorAll('.tool-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const t = btn.dataset.tool;
    if (t === 'shapesGallery' || t === 'familyTree' || t === 'fontTool' || t === 'fontConverter') return;
    switchActiveTool(t);
  });
});

/* Single-Box Creation & Deselect on Empty Page Tap */
page.addEventListener('pointerdown', (e) => {
  if (!e.isPrimary) return;
  if (e.target !== page && e.target !== marginBox && e.target !== pageNumBadge) return;

  if (document.activeElement && document.activeElement.isContentEditable) {
    document.activeElement.blur();
  }

  if (currentTool === 'pointer' || currentTool === 'hand' || currentTool === 'rotate' || currentTool === 'crop' || currentTool === 'shapesGallery' || currentTool === 'familyTree' || currentTool === 'fontTool' || currentTool === 'fontConverter') {
    selectedIds = [];
    selectedEl = null;
    updateSelectionVisuals();
    updatePosReadout();
    return;
  }
  if (currentTool === 'zoom') { zoomStep(0.25); return; }

  pushUndo();
  const rect = page.getBoundingClientRect();
  const zoom = parseFloat(document.getElementById('zoomSelect').value) || 1;
  const x = Math.round((e.clientX - rect.left) / zoom);
  const y = Math.round((e.clientY - rect.top) / zoom);
  const createdType = currentTool;

  const newItem = {
    id: Date.now() + Math.random(),
    type: createdType,
    x, y,
    w: createdType === 'cline' ? 200 : createdType === 'text' ? 220 : undefined,
    h: createdType === 'cline' ? 3 : createdType === 'text' ? 48 : undefined,
    z: getActiveItems().length + 3,
    layer: state.activeLayer,
    stroke: state.activeStroke,
    fill: state.activeFill,
    font: getEffectiveTypingFont(document.getElementById('fontFamily').value),
    size: parseFloat(document.getElementById('fontSize').value) || 12,
    leading: parseFloat(document.getElementById('lineLeading').value) || 14.4,
    tracking: parseFloat(document.getElementById('charSpacingInput').value) || 0,
    wordSpacing: parseFloat(document.getElementById('wordSpacingInput').value) || 0,
    rotate: parseInt(document.getElementById('rotateDeg').value, 10) || 0,
    skew: parseInt(document.getElementById('skewDeg').value, 10) || 0,
    sides: 6,
    inset: 0,
    text: createdType === 'text' ? '' : 'Frame'
  };

  getActiveItems().push(newItem);
  selectedIds = [newItem.id];
  switchActiveTool('pointer');
  renderPage();

  if (createdType === 'text') {
    const dom = page.querySelector(`.item[data-id="${newItem.id}"]`);
    if (dom) { enterTextEditModeOnDom(dom, newItem); }
  }
});

/* Control Palette & Typography Functions (Selection-Aware & Active Style Locked) */
function switchCpView(mode) {
  document.getElementById('btnCharView').classList.toggle('active', mode === 'char');
  document.getElementById('btnParaView').classList.toggle('active', mode === 'para');
  document.getElementById('cpCharView').style.display = mode === 'char' ? 'flex' : 'none';
  document.getElementById('cpParaView').style.display = mode === 'para' ? 'flex' : 'none';
}

function applyFormat() {
  const fontVal = document.getElementById('fontFamily').value;
  const sizeVal = parseFloat(document.getElementById('fontSize').value) || 12;
  const leadVal = parseFloat(document.getElementById('lineLeading').value) || 14.4;
  const rotVal = parseInt(document.getElementById('rotateDeg').value, 10) || 0;
  const skewVal = parseInt(document.getElementById('skewDeg').value, 10) || 0;

  const editableEl = getEditableTargetForSelection();
  if (editableEl) {
    const applied = applyStyleToSelectedRange(editableEl, (span) => {
      span.style.fontSize = sizeVal + 'px';
      span.style.lineHeight = leadVal + 'px';
      if (!resolveRenderedFontFamily(span, '')) {
        lockDomFontFamily(span, fontVal);
      }
    });
    if (applied) return;
  }

  if (!selectedIds.length) return;
  pushUndo();
  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id)) return;
    if (!it.font) it.font = fontVal;
    it.size = sizeVal;
    it.leading = leadVal;
    if (!it.locked) {
      it.rotate = rotVal;
      it.skew = skewVal;
    }
  });
  renderPage();
}

function applyParaProps() {
  if (!selectedIds.length) return;
  pushUndo();
  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id)) return;
    it.leftIndent = +document.getElementById('pLeftInd').value || 0;
    it.firstIndent = +document.getElementById('pFirstInd').value || 0;
    it.spaceBefore = +document.getElementById('pSpaceBefore').value || 0;
  });
  renderPage();
}

function applyTracking() {
  const tr = parseFloat(document.getElementById('trackPreset').value) || 0;
  const charInp = document.getElementById('charSpacingInput');
  if (charInp) charInp.value = tr;
  applySelectionSpacing('char', tr);
}

function applyPos() {
  if (!selectedEl || selectedEl.item.locked) return;
  pushUndo();
  selectedEl.item.x = parseFloat(document.getElementById('objX').value) || 0;
  selectedEl.item.y = parseFloat(document.getElementById('objY').value) || 0;
  renderPage();
}

function applyDimensions() {
  if (!selectedEl || selectedEl.item.locked) return;
  pushUndo();
  const wVal = parseInt(document.getElementById('objW').value, 10);
  const hVal = parseInt(document.getElementById('objH').value, 10);
  if (wVal > 0) selectedEl.item.w = Math.max(40, wVal);
  if (hVal > 0) {
    selectedEl.item.h = hVal;
    if (selectedEl.item.type === 'familyTree') {
      selectedEl.item.stubHeight = Math.max(3, Math.round((hVal - 4) / 2));
    }
  }
  renderPage();
}

function toggleProp(prop) {
  const editableEl = getEditableTargetForSelection();
  if (editableEl) {
    const applied = applyStyleToSelectedRange(editableEl, (span) => {
      if (prop === 'bold') {
        const cur = span.style.fontWeight === 'bold';
        span.style.fontWeight = cur ? 'normal' : 'bold';
      } else if (prop === 'italic') {
        const cur = span.style.fontStyle === 'italic';
        span.style.fontStyle = cur ? 'normal' : 'italic';
      } else if (prop === 'underline') {
        const hasU = span.style.textDecoration.includes('underline');
        span.style.textDecoration = hasU ? 'none' : 'underline';
      } else if (prop === 'strike') {
        const hasS = span.style.textDecoration.includes('line-through');
        span.style.textDecoration = hasS ? 'none' : 'line-through';
      } else if (prop === 'reverse') {
        const isRev = span.style.backgroundColor === 'rgb(0, 0, 0)' || span.style.backgroundColor === '#000000';
        span.style.backgroundColor = isRev ? 'transparent' : '#000000';
        span.style.color = isRev ? 'inherit' : '#ffffff';
      }
    });
    if (applied) return;
  }

  if (!selectedIds.length) return;
  pushUndo();
  getActiveItems().forEach(it => { if (selectedIds.includes(it.id)) it[prop] = !it[prop]; });
  renderPage();
}

function setAlign(al) {
  const editableEl = getEditableTargetForSelection();
  if (editableEl) {
    const hostDom = editableEl.closest('.item');
    const hostId = hostDom ? parseFloat(hostDom.dataset.id) : null;
    const hostObj = hostId ? getActiveItems().find(i => i.id === hostId) : null;
    if (hostObj) {
      pushUndo();
      hostObj.align = al;
      renderPage();
      return;
    }
  }
  if (!selectedIds.length) return;
  pushUndo();
  getActiveItems().forEach(it => { if (selectedIds.includes(it.id)) it.align = al; });
  renderPage();
}

function applyParagraphStyle(name) {
  const st = state.styles[name];
  if (!st || !selectedIds.length) return;
  pushUndo();
  getActiveItems().forEach(it => { if (selectedIds.includes(it.id)) Object.assign(it, st); });
  renderPage();
}

function buildBooklet() {
  state.facingPages = true;
  alert(`Booklet Layout तयार झाले आहे (Total Pages: ${state.pages.length}, Facing Spreads Active).`);
  renderPage();
}

function saveForServiceProvider() {
  const report = [
    'ADOBE PAGEMAKER 7.0 - SERVICE PROVIDER REPORT',
    `Project: ${state.projectName || 'Untitled-1'} | FormatVersion: ${state.formatVersion}`,
    `Pages: ${state.pages.length} | Dimensions: ${state.width}x${state.height} pt | Bleed: ${state.bleed || 0} pt`,
    `Active Layers: ${state.layers.map(l => l.name).join(', ')}`,
    `Linked Files: ${state.linksLog.length ? state.linksLog.map(l => l.name).join(', ') : 'None'}`
  ].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([report], { type: 'text/plain' }));
  a.download = 'ServiceProvider_Report.txt'; a.click();
}

function arrangeItem(dir) {
  if (!selectedIds.length) return;
  pushUndo();
  const zVals = getActiveItems().map(i => i.z || 3);
  getActiveItems().forEach(it => {
    if (!selectedIds.includes(it.id)) return;
    if (dir === 'front') it.z = Math.max(3, ...zVals) + 1;
    else if (dir === 'back') it.z = 2;
    else if (dir === 'forward') it.z = (it.z || 3) + 1;
    else if (dir === 'backward') it.z = Math.max(2, (it.z || 3) - 1);
  });
  renderPage();
}

function toggleLock() { getActiveItems().forEach(it => { if (selectedIds.includes(it.id)) it.locked = !it.locked; }); renderPage(); }
function toggleNonPrinting() { getActiveItems().forEach(it => { if (selectedIds.includes(it.id)) it.nonprinting = !it.nonprinting; }); renderPage(); }

function groupSelected() {
  if (selectedIds.length < 2) return alert('+ Multi दाबून किमान २ ऑब्जेक्ट्स निवडा.');
  pushUndo();
  const gid = 'grp_' + Date.now();
  getActiveItems().forEach(it => { if (selectedIds.includes(it.id)) it.groupId = gid; });
  renderPage();
}
function ungroupSelected() {
  pushUndo();
  getActiveItems().forEach(it => { if (selectedIds.includes(it.id)) it.groupId = null; });
  renderPage();
}

function cutItem() { copyItem(); deleteSelected(); }
function copyItem() { if (selectedEl) clipboardItem = JSON.parse(JSON.stringify(selectedEl.item)); }
function pasteItem() {
  if (!clipboardItem) return;
  pushUndo();
  const c = JSON.parse(JSON.stringify(clipboardItem));
  c.id = Date.now() + Math.random(); c.x += 18; c.y += 18; c.locked = false;
  getActiveItems().push(c); selectedIds = [c.id]; renderPage();
}
function selectAllItems() { selectedIds = getActiveItems().map(i => i.id); updateSelectionVisuals(); }
function deselectAllItems() { selectedIds = []; selectedEl = null; updateSelectionVisuals(); }
function deleteSelected() {
  if (!selectedIds.length) return;
  pushUndo();
  const arr = getActiveItems();
  for (let i = arr.length - 1; i >= 0; i--) { if (selectedIds.includes(arr[i].id)) arr.splice(i, 1); }
  selectedIds = []; selectedEl = null; renderPage();
}

function placeExternalFile(e) {
  const file = e.target.files[0];
  if (!file) return;
  state.linksLog.push({ name: file.name, type: file.type || 'Text/RTF', page: state.currentPage + 1 });
  const reader = new FileReader();
  if (file.type.startsWith('image/')) {
    reader.onload = () => {
      pushUndo();
      state.mediaLibrary.push({ name: file.name, src: reader.result, addedAt: Date.now() });
      const obj = { id: Date.now() + Math.random(), type: 'image', name: file.name, src: reader.result, x: state.marginInside + 10, y: state.marginTop + 10, w: 180, h: 130, z: getActiveItems().length + 3, layer: state.activeLayer };
      getActiveItems().push(obj); selectedIds = [obj.id]; renderPage();
    };
    reader.readAsDataURL(file);
  } else {
    reader.onload = () => {
      pushUndo();
      const obj = { id: Date.now() + Math.random(), type: 'text', name: file.name, text: reader.result.slice(0, 3000), x: state.marginInside + 10, y: state.marginTop + 10, w: 380, z: getActiveItems().length + 3, layer: state.activeLayer };
      getActiveItems().push(obj); selectedIds = [obj.id]; renderPage();
    };
    reader.readAsText(file);
  }
  e.target.value = '';
}

function clearGuides() { if (!state.lockGuides) { state.hGuides = []; state.vGuides = []; renderPage(); } }
function copyMasterGuides() { alert('Master Page गाईड्स लागू केले आहेत.'); renderPage(); }
function toggleLockGuides() { state.lockGuides = !state.lockGuides; document.getElementById('lockGuidesLabel').textContent = state.lockGuides ? 'ON' : 'OFF'; }
function toggleSnap() { state.snapToGuides = !state.snapToGuides; document.getElementById('snapLabel').textContent = state.snapToGuides ? 'ON' : 'OFF'; }
function toggleSmartGuides() {
  state.smartGuides = !state.smartGuides;
  const lbl = document.getElementById('smartGuidesLabel');
  if (lbl) lbl.textContent = state.smartGuides ? 'ON' : 'OFF';
}
function cycleRulerUnit() {
  const order = ['pt', 'in', 'mm', 'px'];
  const idx = order.indexOf(state.rulerUnit || 'pt');
  state.rulerUnit = order[(idx + 1) % order.length];
  const lbl = document.getElementById('rulerUnitLabel');
  if (lbl) lbl.textContent = state.rulerUnit;
  drawPrecisionRulers();
}
function toggleClassicModernMode() {
  state.uiMode = state.uiMode === 'modern' ? 'classic' : 'modern';
  document.body.classList.toggle('modern-ui', state.uiMode === 'modern');
  const badge = document.getElementById('uiModeBadge');
  if (badge) badge.textContent = state.uiMode === 'modern' ? 'Modern UI' : 'Classic UI';
  persistLocal();
}
function toggleAutoSave() {
  state.autoSaveEnabled = !state.autoSaveEnabled;
  const lbl = document.getElementById('autoSaveLabel');
  if (lbl) lbl.textContent = state.autoSaveEnabled ? 'ON' : 'OFF';
  persistLocal();
}

function newPublication() {
  if (confirm('नवीन Publication तयार करायचे का?')) {
    state.pages = [[]]; state.pageMasterConfig = [{ L: false, R: false }];
    state.masterItemsL = []; state.masterItemsR = [];
    state.currentPage = 0; state.isMaster = false; state.activeFolderIndex = -1; selectedIds = [];
    openDocSetup();
  }
}
function addPage() {
  state.pages.push([]);
  state.pageMasterConfig.push({ L: false, R: false });
  state.currentPage = state.pages.length - 1;
  state.isMaster = false;
  renderPage();
}
function duplicateCurrentPage() {
  if (state.isMaster) return alert('Master Page साठी Duplicate वापरू नका.');
  pushUndo();
  const cloneItems = JSON.parse(JSON.stringify(state.pages[state.currentPage] || [])).map(it => ({
    ...it,
    id: Date.now() + Math.random()
  }));
  const cfg = JSON.parse(JSON.stringify(ensurePageMasterConfig(state.currentPage)));
  state.pages.splice(state.currentPage + 1, 0, cloneItems);
  state.pageMasterConfig.splice(state.currentPage + 1, 0, cfg);
  state.currentPage++;
  renderPage();
}
function removeCurrentPage() {
  if (state.isMaster || state.pages.length <= 1) return;
  state.pages.splice(state.currentPage, 1);
  state.pageMasterConfig.splice(state.currentPage, 1);
  state.currentPage = Math.max(0, state.currentPage - 1);
  renderPage();
}
function prevPage() { if (state.currentPage > 0) { state.currentPage--; renderPage(); } }
function nextPage() { if (state.currentPage < state.pages.length - 1) { state.currentPage++; renderPage(); } }
function goToPagePrompt() {
  const p = +prompt(`Go to Page (1 to ${state.pages.length}):`, state.currentPage + 1);
  if (p >= 1 && p <= state.pages.length) { state.isMaster = false; state.currentPage = p - 1; renderPage(); }
}
function switchToMaster(side) {
  const targetSide = side || state.activeMasterSide || 'L';
  if (state.isMaster && state.activeMasterSide === targetSide) {
    state.isMaster = false;
  } else {
    state.isMaster = true;
    state.activeMasterSide = targetSide;
  }
  selectedIds = [];
  selectedEl = null;
  syncMasterButtons();
  renderPage();
}
function toggleAutoflow() {
  state.autoflow = !state.autoflow;
  document.getElementById('autoflowLabel').textContent = state.autoflow ? 'ON' : 'OFF';
}

function renderPageTabs() {
  const wrap = document.getElementById('pageTabs');
  wrap.innerHTML = '';
  state.pages.forEach((_, i) => {
    const b = document.createElement('button');
    b.className = 'pm-page-icon' + (!state.isMaster && state.currentPage === i ? ' active' : '');
    b.textContent = formatPageNumber(i + 1);
    b.onclick = () => {
      state.isMaster = false;
      syncMasterButtons();
      state.currentPage = i;
      renderPage();
    };
    wrap.appendChild(b);
  });

  const folderBar = document.getElementById('changeFoldersBar');
  if (!folderBar) return;
  folderBar.innerHTML = '';
  (state.changeFolders || []).forEach((fld, idx) => {
    const pCount = Array.isArray(fld.pages) ? fld.pages.length : (fld.pageCount || 1);
    const fBtn = document.createElement('button');
    fBtn.className = 'pm-folder-tab' + (state.activeFolderIndex === idx ? ' active' : '');
    fBtn.textContent = `📁 ${fld.name || ('File ' + (idx + 1))} (${pCount}p)`;
    fBtn.title = `${fld.name || ('File ' + (idx + 1))} — ${pCount} पेजेस उघडण्यासाठी टच करा`;
    fBtn.onclick = () => openChangeFolder(idx);
    folderBar.appendChild(fBtn);
  });
}

function setZoom(val) {
  const z = Math.min(4, Math.max(0.25, parseFloat(val) || 1));
  const sel = document.getElementById('zoomSelect');
  if (Array.from(sel.options).some(o => parseFloat(o.value) === z)) {
    sel.value = String(z);
  }
  document.getElementById('pageStage').style.transform = `scale(${z})`;
  renderPage();
}
function zoomStep(delta) {
  const cur = parseFloat(document.getElementById('zoomSelect').value) || 1;
  setZoom(cur + delta);
}

/* Dialog Modals */
function showModal(html) {
  document.getElementById('modalContent').innerHTML = html;
  document.getElementById('universalModal').style.display = 'flex';
}
function closeModal() { document.getElementById('universalModal').style.display = 'none'; }

const PAGE_SIZE_PRESETS = {
  a4:        { label: 'A4 (595 x 842)',        w: 595, h: 842 },
  letter:    { label: 'Letter (612 x 792)',    w: 612, h: 792 },
  legal:     { label: 'Legal (612 x 1008)',    w: 612, h: 1008 },
  tabloid:   { label: 'Tabloid (792 x 1224)',  w: 792, h: 1224 },
  a3:        { label: 'A3 (842 x 1191)',        w: 842, h: 1191 },
  a5:        { label: 'A5 (420 x 595)',        w: 420, h: 595 },
  a6:        { label: 'A6 (298 x 420)',        w: 298, h: 420 },
  executive: { label: 'Executive (522 x 756)', w: 522, h: 756 },
  b4:        { label: 'B4 (JIS) (729 x 1032)', w: 729, h: 1032 },
  b5:        { label: 'B5 (JIS) (516 x 729)',  w: 516, h: 729 },
  statement: { label: 'Statement (396 x 612)', w: 396, h: 612 }
};

function applyPresetSize(key) {
  const p = PAGE_SIZE_PRESETS[key];
  if (!p) return;
  document.getElementById('mW').value = p.w;
  document.getElementById('mH').value = p.h;
}

function openDocSetup() {
  const matchedKey = Object.keys(PAGE_SIZE_PRESETS).find(
    k => PAGE_SIZE_PRESETS[k].w === state.width && PAGE_SIZE_PRESETS[k].h === state.height
  ) || '';
  const optionsHtml = Object.entries(PAGE_SIZE_PRESETS)
    .map(([key, p]) => `<option value="${key}" ${matchedKey === key ? 'selected' : ''}>${p.label}</option>`)
    .join('');

  showModal(`
    <h3>Document Setup</h3>
    <div class="modal-row"><span>Page Size:</span>
      <select id="mPreset" onchange="applyPresetSize(this.value)">
        <option value="" ${!matchedKey ? 'selected' : ''}>Custom</option>
        ${optionsHtml}
      </select>
    </div>
    <div class="modal-row"><span>Dimensions:</span><span><input id="mW" type="number" value="${state.width}" style="width:65px"> x <input id="mH" type="number" value="${state.height}" style="width:65px"></span></div>
    <div class="modal-row"><span>Orientation:</span>
      <select id="mOrient"><option value="Tall" ${state.orientation==='Tall'?'selected':''}>Tall</option><option value="Wide" ${state.orientation==='Wide'?'selected':''}>Wide</option></select>
    </div>
    <div class="modal-row"><span>Facing Pages:</span><input id="mFacing" type="checkbox" ${state.facingPages?'checked':''}></div>
    <div class="modal-row"><span>Page # Style:</span>
      <select id="mNumStyle">
        <option value="arabic" ${state.pageNumStyle==='arabic'?'selected':''}>1, 2, 3</option>
        <option value="roman" ${state.pageNumStyle==='roman'?'selected':''}>i, ii, iii</option>
        <option value="alpha" ${state.pageNumStyle==='alpha'?'selected':''}>a, b, c</option>
      </select>
    </div>
    <div class="modal-row"><span>Inside / Outside Margin:</span><span><input id="mIn" type="number" value="${state.marginInside}" style="width:55px"> / <input id="mOut" type="number" value="${state.marginOutside}" style="width:55px"></span></div>
    <div class="modal-row"><span>Top / Bottom Margin:</span><span><input id="mTop" type="number" value="${state.marginTop}" style="width:55px"> / <input id="mBot" type="number" value="${state.marginBottom}" style="width:55px"></span></div>
    <div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="saveDocSetup()">OK</button></div>
  `);
}

function saveDocSetup() {
  pushUndo();
  state.width = +document.getElementById('mW').value || 595;
  state.height = +document.getElementById('mH').value || 842;
  state.orientation = document.getElementById('mOrient').value;
  state.facingPages = document.getElementById('mFacing').checked;
  state.pageNumStyle = document.getElementById('mNumStyle').value;
  state.marginInside = +document.getElementById('mIn').value || 72;
  state.marginOutside = +document.getElementById('mOut').value || 54;
  state.marginTop = +document.getElementById('mTop').value || 54;
  state.marginBottom = +document.getElementById('mBot').value || 54;
  fitUnlockedItemsToCurrentPageMargin();
  closeModal();
  renderPage();
}

function openBleedSafeModal() {
  showModal(`
    <h3>Bleed, Safe Area & Gutter</h3>
    <div class="modal-row"><span>Gutter (pt):</span><input id="bsGutter" type="number" min="0" max="60" value="${state.gutter || 0}" style="width:65px"></div>
    <div class="modal-row"><span>Bleed (pt):</span><input id="bsBleed" type="number" min="0" max="36" value="${state.bleed || 9}" style="width:65px"></div>
    <div class="modal-row"><span>Safe Area Inset (pt):</span><input id="bsSafe" type="number" min="6" max="60" value="${state.safeArea || 18}" style="width:65px"></div>
    <div class="modal-row"><span>Show Bleed & Safe Guides:</span><input id="bsShow" type="checkbox" ${state.showBleedSafe ? 'checked' : ''}></div>
    <div class="modal-actions">
      <button onclick="closeModal()">Cancel</button>
      <button onclick="state.gutter=+document.getElementById('bsGutter').value||0;state.bleed=+document.getElementById('bsBleed').value||0;state.safeArea=+document.getElementById('bsSafe').value||18;state.showBleedSafe=document.getElementById('bsShow').checked;closeModal();renderPage();">Apply</button>
    </div>
  `);
}

function openSortPagesModal() {
  showModal(`
    <h3>Sort Pages (ओढून क्रम बदला)</h3>
    <div class="sort-thumb-grid" id="sortGrid">
      ${state.pages.map((_, idx) => `<div class="sort-thumb" draggable="true" data-idx="${idx}">Page ${formatPageNumber(idx + 1)}</div>`).join('')}
    </div>
    <div class="modal-actions"><button onclick="closeModal();renderPage();">Done</button></div>
  `);
  let dragFrom = null;
  document.querySelectorAll('.sort-thumb').forEach(el => {
    el.ondragstart = () => { dragFrom = +el.dataset.idx; };
    el.ondragover = (e) => e.preventDefault();
    el.ondrop = () => {
      const dragTo = +el.dataset.idx;
      if (dragFrom !== null && dragFrom !== dragTo) {
        const moved = state.pages.splice(dragFrom, 1)[0];
        state.pages.splice(dragTo, 0, moved);
        const movedCfg = state.pageMasterConfig.splice(dragFrom, 1)[0];
        state.pageMasterConfig.splice(dragTo, 0, movedCfg);
        openSortPagesModal();
      }
    };
  });
}

function openPageThumbnailsModal() {
  const rows = state.pages.map((pItems, i) => {
    const previewTxt = pItems.filter(x => x.text).map(x => x.text.trim()).join(' ').slice(0, 45) || '(Blank Page)';
    return `<div class="list-row">
      <span><b>Page ${formatPageNumber(i + 1)}</b> (${pItems.length} items) — <small>${escapeHtmlText(previewTxt)}</small></span>
      <button onclick="state.isMaster=false;state.currentPage=${i};closeModal();renderPage();">Open</button>
    </div>`;
  }).join('');
  showModal(`<h3>Page Thumbnails (${state.pages.length} Pages)</h3>${rows}<div class="modal-actions"><button onclick="addPage();openPageThumbnailsModal();">+ Add Page</button><button onclick="closeModal()">Close</button></div>`);
}

function openBookModal() {
  showModal(`
    <h3>Book Publication List</h3>
    ${state.bookChapters.map((c, idx) => `<div class="list-row"><span>${idx + 1}. ${c}</span></div>`).join('')}
    <div class="modal-row"><input id="bkName" type="text" placeholder="Chapter-2.pmd"><button onclick="const n=document.getElementById('bkName').value.trim();if(n){state.bookChapters.push(n);openBookModal();}">Insert</button></div>
    <div class="modal-actions"><button onclick="closeModal()">OK</button></div>
  `);
}

function openParagraphRulesModal() {
  if (!selectedEl) return;
  showModal(`
    <h3>Paragraph Rules</h3>
    <div class="modal-row"><span>Rule Above (px):</span><input id="prTop" type="number" min="0" max="12" value="${selectedEl.item.ruleTop||0}" style="width:60px"></div>
    <div class="modal-row"><span>Rule Below (px):</span><input id="prBot" type="number" min="0" max="12" value="${selectedEl.item.ruleBottom||0}" style="width:60px"></div>
    <div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="selectedEl.item.ruleTop=+document.getElementById('prTop').value||0;selectedEl.item.ruleBottom=+document.getElementById('prBot').value||0;closeModal();renderPage();">OK</button></div>
  `);
}

function openIndentsModal() {
  showModal(`
    <h3>Indents / Tabs (Ctrl+I)</h3>
    <div class="modal-row"><span>Tab Alignment:</span>
      <select id="tabAlign"><option value="L">Left</option><option value="C">Center</option><option value="R">Right</option><option value="D">Decimal</option></select>
      <span>Leader:</span>
      <select id="tabLeader"><option value="none">None</option><option value="....">....</option><option value="----">----</option><option value="____">____</option></select>
    </div>
    <div class="tab-ruler-bar" id="tabRulerBar">
      ${state.tabStops.map(t => `<div class="tab-stop-pin" style="left:${t.pos}%">${t.type}</div>`).join('')}
    </div>
    <div class="modal-actions">
      <button onclick="state.tabStops=[];openIndentsModal();">Reset Tabs</button>
      <button onclick="if(selectedEl&&selectedEl.item.text){const ld=document.getElementById('tabLeader').value;selectedEl.item.text+=(ld==='none'?'    ':ld);}closeModal();renderPage();">Insert Tab</button>
      <button onclick="closeModal()">Close</button>
    </div>
  `);
  document.getElementById('tabRulerBar').onclick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const pct = Math.round(((e.clientX - r.left) / r.width) * 100);
    state.tabStops.push({ pos: pct, type: document.getElementById('tabAlign').value });
    openIndentsModal();
  };
}

function openDefineColorsModal() {
  showModal(`
    <h3>Define Colors</h3>
    <div class="modal-row"><span>Color Name:</span><input id="dcName" type="text" value="Spot Blue"></div>
    <div class="modal-row"><span>Pick Color:</span><input id="dcHex" type="color" value="#0055ff"></div>
    <div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="const c=document.getElementById('dcHex').value;state.colors.push(c);applySwatch(c,'fill');closeModal();openFloatingDock('colors');">Save Color</button></div>
  `);
}

function openRecentModal() {
  showModal(`<h3>Recent Publications</h3>${state.recentFiles.map(f => `<div class="list-row"><span>${f}</span><button onclick="closeModal()">Open</button></div>`).join('')}<div class="modal-actions"><button onclick="closeModal()">Close</button></div>`);
}

function openDefineStylesModal() {
  showModal(`
    <h3>Define Styles</h3>
    ${Object.keys(state.styles).map(s => `<div class="list-row"><span>${s}</span><button onclick="applyParagraphStyle('${s}');closeModal();">Apply</button></div>`).join('')}
    <hr>
    <div class="modal-row"><span>New Style Name:</span><input id="nsName" type="text" placeholder="My Style"></div>
    <div class="modal-row"><span>Font Size:</span><input id="nsSize" type="number" value="16" style="width:60px"></div>
    <div class="modal-actions">
      <button onclick="closeModal()">Close</button>
      <button onclick="const n=document.getElementById('nsName').value.trim();if(n){state.styles[n]={font:'Tahoma, Arial, sans-serif',size:+document.getElementById('nsSize').value||16,leading:20,bold:true,italic:false,align:'left'};openDefineStylesModal();}">+ New Style</button>
    </div>
  `);
}

function openTOCModal() {
  showModal(`
    <h3>Create Table of Contents</h3>
    <div class="modal-row"><span>Title:</span><input id="tocTitle" type="text" value="Contents"></div>
    <div class="modal-row"><span>Format:</span><select id="tocFmt"><option value="after">Page number after entry</option><option value="before">Page number before entry</option><option value="none">No page number</option></select></div>
    <div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="runCreateTOC()">OK</button></div>
  `);
}
function runCreateTOC() {
  const title = document.getElementById('tocTitle').value || 'Contents';
  const fmt = document.getElementById('tocFmt').value;
  const lines = [];
  state.pages.forEach((p, idx) => p.filter(i => i.type === 'text').forEach(i => {
    const head = (i.text || '').split('\n')[0].slice(0, 32);
    if (!head) return;
    const pg = formatPageNumber(idx + 1);
    lines.push(fmt === 'before' ? `${pg} .... ${head}` : fmt === 'none' ? head : `${head} .... ${pg}`);
  }));
  pushUndo();
  getActiveItems().push({ id: Date.now() + Math.random(), type: 'text', text: `${title}\n${lines.join('\n') || 'Empty'}`, x: state.marginInside, y: state.marginTop, z: getActiveItems().length + 3, layer: state.activeLayer });
  closeModal(); renderPage();
}

function openIndexEntryModal() {
  const sel = selectedEl && selectedEl.item.text ? selectedEl.item.text.trim().slice(0, 30) : '';
  showModal(`<h3>Index Entry</h3><div class="modal-row"><span>Topic:</span><input id="idxTopic" type="text" value="${sel}"></div><div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="const t=document.getElementById('idxTopic').value.trim();if(t)state.indexEntries.push({topic:t,page:state.currentPage+1});closeModal();">Add</button></div>`);
}
function createIndexBlock() {
  if (!state.indexEntries.length) return alert('आधी Add Index Entry... वापरून topics जोडा.');
  const map = {};
  state.indexEntries.forEach(e => { map[e.topic] = map[e.topic] || []; map[e.topic].push(e.page); });
  const text = 'Index\n' + Object.keys(map).sort().map(k => `${k}  ${map[k].join(', ')}`).join('\n');
  pushUndo();
  getActiveItems().push({ id: Date.now() + Math.random(), type: 'text', text, x: state.marginInside, y: state.marginTop + 120, z: getActiveItems().length + 3, layer: state.activeLayer });
  renderPage();
}

function openInsertPagesModal() {
  showModal(`<h3>Insert Pages</h3><div class="modal-row"><span>Insert:</span><input id="insCount" type="number" value="1" min="1" max="50" style="width:60px"><span>pages</span></div><div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="const n=+document.getElementById('insCount').value||1;for(let i=0;i<n;i++){state.pages.splice(state.currentPage+1,0,[]);state.pageMasterConfig.splice(state.currentPage+1,0,{L:false,R:false});}closeModal();renderPage();">Insert</button></div>`);
}
function openRemovePagesModal() {
  showModal(`<h3>Remove Pages</h3><div class="modal-row"><span>From page:</span><input id="rmFrom" type="number" value="${state.currentPage+1}" style="width:60px"><span>Through:</span><input id="rmTo" type="number" value="${state.currentPage+1}" style="width:60px"></div><div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="const f=+document.getElementById('rmFrom').value-1,t=+document.getElementById('rmTo').value-1;if(state.pages.length>(t-f+1)&&f>=0&&t>=f){state.pages.splice(f,t-f+1);state.pageMasterConfig.splice(f,t-f+1);state.currentPage=0;}closeModal();renderPage();">Remove</button></div>`);
}
function openColumnGuide() {
  showModal(`<h3>Column Guides</h3><div class="modal-row"><span>Number of columns:</span><input id="colNum" type="number" value="${state.columns}" min="1" max="8" style="width:60px"></div><div class="modal-row"><span>Space between columns:</span><input id="colGap" type="number" value="${state.columnGap}" min="0" max="60" style="width:60px"></div><div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="state.columns=+document.getElementById('colNum').value||1;state.columnGap=+document.getElementById('colGap').value||0;closeModal();renderPage();">OK</button></div>`);
}
function openFillStrokeModal() {
  if (!selectedEl) return alert('आधी ऑब्जेक्ट निवडा.');
  const curSw = clampLineThickness(selectedEl.item.strokeWidth ?? 2);
  showModal(`
    <h3>Fill & Stroke</h3>
    <div class="modal-row"><span>Fill:</span><select id="fsFill"><option value="none">None</option><option value="#ffffff">Paper (#ffffff)</option><option value="#000000">Black (#000000)</option><option value="#ff0000">Red</option><option value="#008000">Green</option><option value="#0000ff">Blue</option><option value="#ffff00">Yellow</option></select></div>
    <div class="modal-row"><span>Stroke:</span><select id="fsStroke"><option value="#000000">Black</option><option value="#ffffff">White</option><option value="#ff0000">Red</option><option value="#0000ff">Blue</option><option value="none">None</option></select></div>
    <div class="modal-row"><span>Line Thickness (0.1 ते 15):</span><input id="fsWeight" type="number" min="0.1" max="15" step="0.1" value="${curSw}" style="width:65px"></div>
    <div class="modal-row"><span>Opacity (0.1 ते 1.0):</span><input id="fsOpacity" type="number" min="0.1" max="1" step="0.1" value="${selectedEl.item.opacity ?? 1}" style="width:65px"></div>
    <div class="modal-row"><span>Drop Shadow:</span><input id="fsShadow" type="checkbox" ${selectedEl.item.shadow ? 'checked' : ''}></div>
    <div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="pushUndo();selectedEl.item.fill=document.getElementById('fsFill').value;selectedEl.item.stroke=document.getElementById('fsStroke').value;selectedEl.item.strokeWidth=clampLineThickness(document.getElementById('fsWeight').value);selectedEl.item.opacity=Math.max(0.1,Math.min(1,parseFloat(document.getElementById('fsOpacity').value)||1));selectedEl.item.shadow=document.getElementById('fsShadow').checked;closeModal();renderPage();">OK</button></div>
  `);
}
function openObjectInspectorModal() {
  if (!selectedEl) return alert('आधी ऑब्जेक्ट निवडा.');
  showModal(`
    <h3>Object Properties & Name</h3>
    <div class="modal-row"><span>Object Name:</span><input id="oiName" type="text" value="${selectedEl.item.name || ''}"></div>
    <div class="modal-row"><span>Layer:</span><select id="oiLayer">${state.layers.map(l => `<option value="${l.name}" ${(selectedEl.item.layer||'Default')===l.name?'selected':''}>${l.name}</option>`).join('')}</select></div>
    <div class="modal-row"><span>Flip Horizontal:</span><input id="oiFlipH" type="checkbox" ${selectedEl.item.flipH ? 'checked' : ''}></div>
    <div class="modal-row"><span>Flip Vertical:</span><input id="oiFlipV" type="checkbox" ${selectedEl.item.flipV ? 'checked' : ''}></div>
    <div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="pushUndo();selectedEl.item.name=document.getElementById('oiName').value.trim();selectedEl.item.layer=document.getElementById('oiLayer').value;selectedEl.item.flipH=document.getElementById('oiFlipH').checked;selectedEl.item.flipV=document.getElementById('oiFlipV').checked;closeModal();renderPage();">Apply</button></div>
  `);
}
function openAlignObjectsModal() {
  if (selectedIds.length < 2) return alert('+ Multi दाबून किमान २ ऑब्जेक्ट्स निवडा.');
  showModal(`
    <h3>Align & Distribute Objects</h3>
    <div class="modal-actions" style="justify-content:flex-start;">
      <button onclick="alignSelectedGroup('left')">Align Left</button>
      <button onclick="alignSelectedGroup('hcenter')">Align Center H</button>
      <button onclick="alignSelectedGroup('right')">Align Right</button>
      <button onclick="alignSelectedGroup('top')">Align Top</button>
      <button onclick="alignSelectedGroup('vcenter')">Align Center V</button>
      <button onclick="alignSelectedGroup('bottom')">Align Bottom</button>
      <button onclick="distributeSelectedGroup('h')">Distribute H</button>
      <button onclick="distributeSelectedGroup('v')">Distribute V</button>
    </div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
}
function alignSelectedGroup(mode) {
  const list = getActiveItems().filter(i => selectedIds.includes(i.id));
  if (list.length < 2) return;
  pushUndo();
  const minX = Math.min(...list.map(i => i.x || 0));
  const maxX = Math.max(...list.map(i => (i.x || 0) + (i.w || 100)));
  const minY = Math.min(...list.map(i => i.y || 0));
  const maxY = Math.max(...list.map(i => (i.y || 0) + (i.h || 40)));
  list.forEach(it => {
    if (mode === 'left') it.x = minX;
    else if (mode === 'right') it.x = maxX - (it.w || 100);
    else if (mode === 'hcenter') it.x = Math.round(((minX + maxX) / 2) - ((it.w || 100) / 2));
    else if (mode === 'top') it.y = minY;
    else if (mode === 'bottom') it.y = maxY - (it.h || 40);
    else if (mode === 'vcenter') it.y = Math.round(((minY + maxY) / 2) - ((it.h || 40) / 2));
  });
  renderPage();
}
function distributeSelectedGroup(axis) {
  const list = getActiveItems().filter(i => selectedIds.includes(i.id)).sort((a, b) => axis === 'h' ? a.x - b.x : a.y - b.y);
  if (list.length < 3) return alert('Distribute साठी किमान ३ ऑब्जेक्ट्स निवडा.');
  pushUndo();
  if (axis === 'h') {
    const first = list[0].x, last = list[list.length - 1].x;
    const step = (last - first) / (list.length - 1);
    list.forEach((it, idx) => { it.x = Math.round(first + idx * step); });
  } else {
    const first = list[0].y, last = list[list.length - 1].y;
    const step = (last - first) / (list.length - 1);
    list.forEach((it, idx) => { it.y = Math.round(first + idx * step); });
  }
  renderPage();
}

function insertTableModal() {
  showModal(`<h3>Insert Table</h3><div class="modal-row"><span>Number of rows:</span><input id="tblR" type="number" value="3" min="1" max="20" style="width:60px"></div><div class="modal-row"><span>Number of columns:</span><input id="tblC" type="number" value="3" min="1" max="12" style="width:60px"></div><div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="pushUndo();getActiveItems().push({id:Date.now()+Math.random(),type:'table',rows:+document.getElementById('tblR').value||3,cols:+document.getElementById('tblC').value||3,x:state.marginInside+20,y:state.marginTop+20,w:240,h:120,z:getActiveItems().length+3,layer:state.activeLayer});closeModal();renderPage();">Create</button></div>`);
}
function openPolygonModal() {
  const curSides = selectedEl ? (selectedEl.item.sides || 6) : 6;
  const curInset = selectedEl ? (selectedEl.item.inset || 0) : 0;
  showModal(`<h3>Polygon Settings</h3><div class="modal-row"><span>Number of sides:</span><input id="polySides" type="number" value="${curSides}" min="3" max="24" style="width:60px"></div><div class="modal-row"><span>Star inset %:</span><input id="polyInset" type="number" value="${curInset}" min="0" max="80" style="width:60px"></div><div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="const s=+document.getElementById('polySides').value||6,ins=+document.getElementById('polyInset').value||0;if(selectedEl){pushUndo();selectedEl.item.sides=s;selectedEl.item.inset=ins;}closeModal();renderPage();">OK</button></div>`);
}
function openRoundedModal() {
  const curR = selectedEl ? (selectedEl.item.radius || 12) : 12;
  showModal(`<h3>Rounded Corners</h3><div class="modal-row"><span>Corner radius (px):</span><input id="rndRad" type="number" value="${curR}" min="0" max="100" style="width:60px"></div><div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="const r=+document.getElementById('rndRad').value||0;if(selectedEl){pushUndo();selectedEl.item.radius=r;}closeModal();renderPage();">OK</button></div>`);
}

function openFindChangeModal() {
  showModal(`
    <h3>Find / Change (Ctrl+F)</h3>
    <div class="modal-row"><span>Find what:</span><input id="fcFind" type="text" placeholder="शब्द शोधा"></div>
    <div class="modal-row"><span>Change to:</span><input id="fcRepl" type="text" placeholder="नवीन शब्द"></div>
    <div class="modal-row"><span>Scope:</span><select id="fcScope"><option value="page">Current Page</option><option value="all">All Pages</option></select></div>
    <div class="modal-actions">
      <button onclick="closeModal()">Close</button>
      <button onclick="runFindChange(false)">Change</button>
      <button onclick="runFindChange(true)">Change All</button>
    </div>
  `);
}
function runFindChange(all) {
  const f = document.getElementById('fcFind').value;
  const r = document.getElementById('fcRepl').value;
  const scope = document.getElementById('fcScope').value;
  if (!f) return;
  pushUndo();
  let count = 0;
  const targets = scope === 'all' ? state.pages.flat() : getActiveItems();
  for (const it of targets) {
    if (typeof it.text === 'string' && it.text.includes(f)) {
      it.text = all ? it.text.split(f).join(r) : it.text.replace(f, r);
      if (typeof it.richHtml === 'string') {
        it.richHtml = all ? it.richHtml.split(f).join(r) : it.richHtml.replace(f, r);
      }
      count++;
      if (!all) break;
    }
  }
  alert(`${count} ठिकाणी बदल केला.`);
  closeModal();
  renderPage();
}

function runWordCounter() {
  let words = 0, chars = 0, totalItems = 0;
  state.pages.forEach(p => {
    totalItems += p.length;
    p.forEach(i => {
      if (i.text) {
        chars += i.text.length;
        words += i.text.trim().split(/\s+/).filter(Boolean).length;
      }
    });
  });
  showModal(`<h3>Story & Document Counter</h3><p>Pages: <b>${state.pages.length}</b><br>Total Objects: <b>${totalItems}</b><br>Words: <b>${words}</b><br>Characters: <b>${chars}</b></p><div class="modal-actions"><button onclick="closeModal()">OK</button></div>`);
}

function openLinksManager() {
  const list = state.linksLog.length ? state.linksLog.map((l, i) => `<div class="list-row"><span>${i + 1}. ${l.name} (Page ${l.page})</span></div>`).join('') : '<p>कोणतीही बाह्य लिंक जोडलेली नाही.</p>';
  showModal(`<h3>Links Manager</h3>${list}<div class="modal-actions"><button onclick="document.getElementById('placeFileInput').click();closeModal();">Place File...</button><button onclick="closeModal()">Close</button></div>`);
}
function openPreferences() {
  showModal(`
    <h3>Preferences & Presets</h3>
    <div class="modal-row"><span>Project Name:</span><input id="prefProjName" type="text" value="${escapeHtmlText(state.projectName || 'Untitled-1')}"></div>
    <div class="modal-row"><span>Auto Save Enabled:</span><input id="prefAutoSave" type="checkbox" ${state.autoSaveEnabled ? 'checked' : ''}></div>
    <div class="modal-row"><span>Smart Center Guides:</span><input id="prefSmartGuides" type="checkbox" ${state.smartGuides ? 'checked' : ''}></div>
    <div class="modal-row"><span>Ruler Unit:</span>
      <select id="prefUnit">
        <option value="pt" ${state.rulerUnit==='pt'?'selected':''}>Points (pt)</option>
        <option value="in" ${state.rulerUnit==='in'?'selected':''}>Inches (in)</option>
        <option value="mm" ${state.rulerUnit==='mm'?'selected':''}>Millimeters (mm)</option>
        <option value="px" ${state.rulerUnit==='px'?'selected':''}>Pixels (px)</option>
      </select>
    </div>
    <div class="modal-actions">
      <button onclick="closeModal()">Cancel</button>
      <button onclick="state.projectName=document.getElementById('prefProjName').value.trim()||'Untitled-1';state.autoSaveEnabled=document.getElementById('prefAutoSave').checked;state.smartGuides=document.getElementById('prefSmartGuides').checked;state.rulerUnit=document.getElementById('prefUnit').value;document.getElementById('docTitleText').textContent='Adobe PageMaker 7.0 - ['+state.projectName+'.pmd]';document.getElementById('autoSaveLabel').textContent=state.autoSaveEnabled?'ON':'OFF';document.getElementById('smartGuidesLabel').textContent=state.smartGuides?'ON':'OFF';document.getElementById('rulerUnitLabel').textContent=state.rulerUnit;closeModal();renderPage();">Save</button>
    </div>
  `);
}

function openPrintModal() {
  showModal(`
    <h3>Print / Clean Preview</h3>
    <div class="modal-row"><span>Pages:</span><select id="prRange"><option value="all">All Pages (${state.pages.length})</option><option value="cur">Current Page (${state.currentPage + 1})</option></select></div>
    <div class="modal-row"><span>Copies:</span><input id="prCopies" type="number" value="${state.printJobCard?.copies || 1}" min="1" max="999" style="width:60px"></div>
    <div class="modal-actions"><button onclick="closeModal()">Cancel</button><button onclick="closeModal();setTimeout(()=>window.print(),120);">Print</button></div>
  `);
}

function openPDFExportModal() {
  showModal(`
    <h3>Export PDF (Print Studio)</h3>
    <div class="modal-row"><span>Quality Preset:</span>
      <select id="pdfPreset">
        <option value="press">High Quality Print (300 DPI / Bleed)</option>
        <option value="standard">Standard Publishing</option>
        <option value="screen">Screen / Digital Sharing</option>
      </select>
    </div>
    <div class="modal-row"><span>Include Crop & Bleed Marks:</span><input id="pdfBleedOpt" type="checkbox" ${state.showBleedSafe ? 'checked' : ''}></div>
    <div class="modal-note">मराठी फॉन्ट्स व Locked फॉन्ट्स लॉक ठेवून ब्राउझर PDF प्रिंटरद्वारे स्वच्छ PDF तयार होतो.</div>
    <div class="modal-actions">
      <button onclick="closeModal()">Cancel</button>
      <button onclick="state.showBleedSafe=document.getElementById('pdfBleedOpt').checked;closeModal();renderPage();setTimeout(()=>window.print(),140);">Export PDF</button>
    </div>
  `);
}

function saveProjectFileDirect() {
  const payload = JSON.parse(JSON.stringify(state));
  payload.savedAt = Date.now();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${state.projectName || 'Untitled-1'}.pmd.json`;
  a.click();
  savedSnapshot = JSON.stringify(state);
  setSaveStatus('Saved', 'saved');
}

function saveProjectFileAsDirect() {
  const chosen = prompt('प्रोजेक्टचे नाव लिहा:', state.projectName || 'Untitled-1');
  if (!chosen) return;
  state.projectName = chosen.trim();
  document.getElementById('docTitleText').textContent = `Adobe PageMaker 7.0 - [${state.projectName}.pmd]`;
  saveProjectFileDirect();
}

function saveSafetyBaseline() {
  safetyBaselineSnapshot = JSON.stringify(state);
  alert('Safety Baseline Snapshot सुरक्षित झाला आहे.');
}

function restoreSafetyBaseline() {
  if (!safetyBaselineSnapshot) return alert('Safety Baseline उपलब्ध नाही.');
  if (!confirm('Safety Baseline वर परत जायचे का?')) return;
  pushUndo();
  const parsed = JSON.parse(safetyBaselineSnapshot);
  Object.assign(state, parsed);
  selectedIds = [];
  selectedEl = null;
  renderPage();
}

function openRecoveryBackupModal() {
  let recHtml = '<p>कोणताही Crash Recovery डेटा आढळला नाही.</p>';
  try {
    const raw = localStorage.getItem(RECOVERY_KEY);
    if (raw) {
      const rec = JSON.parse(raw);
      recHtml = `<div class="list-row"><span><b>${escapeHtmlText(rec.projectName || 'Untitled-1')}</b> (${new Date(rec.savedAt || Date.now()).toLocaleString()})</span><button onclick="restoreFromCrashRecovery()">Restore</button></div>`;
    }
  } catch {}
  showModal(`<h3>Crash Recovery & Backups</h3>${recHtml}<div class="modal-actions"><button onclick="createNamedBackup()">+ Create Snapshot Backup</button><button onclick="closeModal()">Close</button></div>`);
}

function restoreFromCrashRecovery() {
  try {
    const raw = localStorage.getItem(RECOVERY_KEY);
    if (!raw) return;
    const rec = JSON.parse(raw);
    pushUndo();
    if (Array.isArray(rec.pages)) state.pages = rec.pages;
    if (Array.isArray(rec.pageMasterConfig)) state.pageMasterConfig = rec.pageMasterConfig;
    if (Array.isArray(rec.masterItemsL)) state.masterItemsL = rec.masterItemsL;
    if (Array.isArray(rec.masterItemsR)) state.masterItemsR = rec.masterItemsR;
    closeModal();
    renderPage();
  } catch {}
}

function createNamedBackup() {
  try {
    const existing = JSON.parse(localStorage.getItem(BACKUP_LIST_KEY) || '[]');
    existing.unshift({ id: Date.now(), name: `${state.projectName || 'Untitled-1'}_backup`, time: new Date().toLocaleTimeString(), snap: JSON.stringify(state) });
    localStorage.setItem(BACKUP_LIST_KEY, JSON.stringify(existing.slice(0, 10)));
    alert('Backup Snapshot तयार झाला.');
  } catch {}
}

function openHistoryViewerModal() {
  showModal(`
    <h3>Undo / Redo History Timeline</h3>
    <p>Undo Steps Available: <b>${undoStack.length}</b><br>Redo Steps Available: <b>${redoStack.length}</b></p>
    <div class="modal-actions">
      <button onclick="undoAction();openHistoryViewerModal();">↶ Undo Step</button>
      <button onclick="redoAction();openHistoryViewerModal();">↷ Redo Step</button>
      <button onclick="closeModal()">Close</button>
    </div>
  `);
}

function openProjectDashboard() {
  const presets = [
    { key: 'book', title: 'पुस्तक पान (Book Page — A5)', w: 420, h: 595, cols: 1 },
    { key: 'news', title: 'बातमी / मासिक पान (Magazine — A4 2-Col)', w: 595, h: 842, cols: 2 },
    { key: 'invite', title: 'निमंत्रण / पत्रिका (Invitation — A5)', w: 420, h: 595, cols: 1 },
    { key: 'poster', title: 'जाहिरात / ब्रोशर (Letter)', w: 612, h: 792, cols: 2 }
  ];
  showModal(`
    <h3>Project Dashboard & Quick Templates</h3>
    <div class="modal-note">प्रोजेक्ट: <b>${escapeHtmlText(state.projectName)}</b> | Pages: <b>${state.pages.length}</b> | Folders: <b>${state.changeFolders.length}</b></div>
    ${presets.map(p => `<div class="list-row"><span><b>${p.title}</b></span><button onclick="applyQuickTemplate('${p.key}',${p.w},${p.h},${p.cols})">Use Template</button></div>`).join('')}
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
}

function applyQuickTemplate(key, w, h, cols) {
  pushUndo();
  state.width = w;
  state.height = h;
  state.columns = cols;
  const heading = key === 'book' ? 'प्रकरण १: प्रस्तावना' : key === 'news' ? 'प्रमुख बातमी' : key === 'invite' ? 'स्नेह निमंत्रण' : 'विशेष जाहिरात';
  getActiveItems().push({
    id: Date.now() + Math.random(),
    type: 'text',
    text: `${heading}\nयेथे तुमचा मराठी मजकूर संपादित करा.`,
    x: state.marginInside + 10,
    y: state.marginTop + 10,
    w: Math.max(200, w - state.marginInside - state.marginOutside - 20),
    h: 110,
    font: "'Noto Sans Devanagari', Mangal, sans-serif",
    size: 16,
    leading: 24,
    z: getActiveItems().length + 3,
    layer: state.activeLayer
  });
  closeModal();
  renderPage();
}

function openImageLibraryModal() {
  const imgs = state.mediaLibrary || [];
  const listHtml = imgs.length
    ? imgs.map((m, idx) => `<div class="list-row"><span>${idx + 1}. ${escapeHtmlText(m.name || 'Image')}</span><button onclick="placeMediaFromLibrary(${idx})">Place</button></div>`).join('')
    : '<p>अजून कोणतीही इमेज लायब्ररीत नाही.</p>';
  showModal(`<h3>Image & Media Library</h3>${listHtml}<div class="modal-actions"><button onclick="document.getElementById('quickImageInput').click();closeModal();">+ Upload Photo</button><button onclick="closeModal()">Close</button></div>`);
}

function placeMediaFromLibrary(idx) {
  const m = (state.mediaLibrary || [])[idx];
  if (!m) return;
  pushUndo();
  const obj = { id: Date.now() + Math.random(), type: 'image', name: m.name, src: m.src, x: state.marginInside + 20, y: state.marginTop + 20, w: 180, h: 130, z: getActiveItems().length + 3, layer: state.activeLayer };
  getActiveItems().push(obj);
  selectedIds = [obj.id];
  closeModal();
  renderPage();
}

/* =========================================================
   AI STUDIO, MARATHI PROOF-CHECK, PRINT JOB CARD & PUBLISHING
   ========================================================= */
function escapeHtmlText(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function escapeRegExp(str) {
  return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function openAIWordStyleModal() {
  const defWord = selectedEl && selectedEl.item && selectedEl.item.text
    ? selectedEl.item.text.trim().split(/\s+/)[0] || ''
    : '';
  showModal(`
    <h3>✨ Word / Phrase Color & Size AI</h3>
    <div class="modal-note">मजकुरातील विशिष्ट शब्द किंवा वाक्य शोधून त्याचा रंग, साईज, Bold/Underline किंवा स्पेसिंग आपोआप बदला.</div>
    <div class="modal-row"><span>शब्द / वाक्य (Word / Phrase):</span><input id="aiTargetWord" type="text" value="${escapeHtmlText(defWord)}" placeholder="उदा. महाराष्ट्र किंवा महत्वाचे"></div>
    <div class="modal-row"><span>नवीन रंग (Color):</span><input id="aiWordColor" type="color" value="#dc2626"></div>
    <div class="modal-row"><span>नवीन साईज (px):</span><input id="aiWordSize" type="number" min="8" max="120" value="18" style="width:70px"></div>
    <div class="modal-row"><span>Bold करा:</span><input id="aiWordBold" type="checkbox" checked></div>
    <div class="modal-row"><span>व्याप्ती (Scope):</span>
      <select id="aiWordScope">
        <option value="current">Current Page</option>
        <option value="all">All Pages</option>
      </select>
    </div>
    <div class="modal-actions">
      <button onclick="closeModal()">Cancel</button>
      <button onclick="applyAIWordStyle()">✨ लागू करा (Apply AI Style)</button>
    </div>
  `);
}

function applyAIWordStyle() {
  const word = (document.getElementById('aiTargetWord').value || '').trim();
  if (!word) return alert('कृपया बदलण्यासाठी शब्द किंवा वाक्य लिहा.');
  const color = document.getElementById('aiWordColor').value || '#dc2626';
  const size = Math.max(8, Math.min(120, parseFloat(document.getElementById('aiWordSize').value) || 18));
  const bold = document.getElementById('aiWordBold').checked;
  const scope = document.getElementById('aiWordScope').value;

  pushUndo();
  const re = new RegExp(`(${escapeRegExp(word)})`, 'g');
  const targets = scope === 'all' ? state.pages.flat() : getActiveItems();
  let matchedCount = 0;

  targets.forEach(it => {
    if (it.type !== 'text' && it.type !== 'customShape' && it.type !== 'borderFrame') return;
    const baseHtml = it.richHtml || escapeHtmlText(it.text || '');
    if (!baseHtml || !it.text || !it.text.includes(word)) return;

    const tmp = document.createElement('div');
    tmp.innerHTML = baseHtml;
    const walker = document.createTreeWalker(tmp, NodeFilter.SHOW_TEXT);
    const textNodes = [];
    let n;
    while ((n = walker.nextNode())) {
      if (n.parentElement && n.parentElement.closest('.pm-sel-span')) continue;
      if (n.nodeValue && n.nodeValue.includes(word)) textNodes.push(n);
    }

    textNodes.forEach(tn => {
      const parts = tn.nodeValue.split(re);
      if (parts.length <= 1) return;
      const frag = document.createDocumentFragment();
      parts.forEach(part => {
        if (!part) return;
        if (part === word) {
          const sp = document.createElement('span');
          sp.className = 'pm-sel-span';
          sp.style.color = color;
          sp.style.fontSize = size + 'px';
          if (bold) sp.style.fontWeight = 'bold';
          if (it.font) lockDomFontFamily(sp, it.font);
          sp.textContent = part;
          frag.appendChild(sp);
          matchedCount++;
        } else {
          frag.appendChild(document.createTextNode(part));
        }
      });
      tn.parentNode.replaceChild(frag, tn);
    });

    it.richHtml = tmp.innerHTML;
    it.text = tmp.textContent;
  });

  closeModal();
  renderPage();
  alert(`AI स्टाइल पूर्ण: "${word}" या शब्दावर ${matchedCount} ठिकाणी बदल केला.`);
}

function openAIPromptLayoutModal() {
  showModal(`
    <h3>🤖 Marathi Design Prompt AI</h3>
    <div class="modal-note">तुमची गरज मराठीत लिहा — उदा. "२ कॉलम मासिक पान बनवा", "पुस्तक प्रकरण शीर्षक व मजकूर", "वंशावळ रचना व शीर्षक".</div>
    <div class="modal-row"><span>सूचना (Prompt):</span><input id="aiPromptInp" type="text" placeholder="उदा. पुस्तक प्रकरण पान बनवा"></div>
    <div class="modal-actions">
      <button onclick="closeModal()">Close</button>
      <button onclick="runAIPromptLayout()">Generate Layout</button>
    </div>
  `);
}

function runAIPromptLayout() {
  const promptTxt = (document.getElementById('aiPromptInp').value || '').trim();
  pushUndo();
  const box = getEffectivePageBox();
  if (promptTxt.includes('कॉलम') || promptTxt.includes('मासिक')) {
    state.columns = 2;
  }
  const titleObj = {
    id: Date.now() + Math.random(),
    type: 'text',
    text: promptTxt ? `शीर्षक: ${promptTxt}` : 'प्रमुख शीर्षक',
    x: box.x,
    y: box.y,
    w: box.w,
    h: 44,
    font: "'Noto Sans Devanagari', Mangal, sans-serif",
    size: 20,
    bold: true,
    z: getActiveItems().length + 3,
    layer: state.activeLayer
  };
  const bodyObj = {
    id: Date.now() + Math.random() + 1,
    type: 'text',
    text: 'येथे सविस्तर मराठी मजकूर लिहा. AI सहाय्याने तुम्ही विशिष्ट शब्दांचा रंग किंवा साईज सहज बदलू शकता.',
    x: box.x,
    y: box.y + 56,
    w: box.w,
    h: 140,
    font: "'Noto Sans Devanagari', Mangal, sans-serif",
    size: 13,
    leading: 20,
    z: getActiveItems().length + 4,
    layer: state.activeLayer
  };
  getActiveItems().push(titleObj, bodyObj);
  closeModal();
  renderPage();
}

function openAIMultiLayoutModal() {
  showModal(`
    <h3>📐 Multi-Layout Variations</h3>
    <p>सध्याच्या पानावरील घटकांसाठी ३ वेगवेगळ्या मांडण्या तपासा:</p>
    <div class="list-row"><span>1. Classic Editorial (1 Column)</span><button onclick="applyLayoutPresetMode('editorial');closeModal();">Apply</button></div>
    <div class="list-row"><span>2. Newspaper / Magazine Grid (2 Columns)</span><button onclick="applyLayoutPresetMode('grid2');closeModal();">Apply</button></div>
    <div class="list-row"><span>3. Centered Highlight Layout</span><button onclick="applyLayoutPresetMode('center');closeModal();">Apply</button></div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
}

function applyLayoutPresetMode(mode) {
  pushUndo();
  const box = getEffectivePageBox();
  if (mode === 'editorial') {
    state.columns = 1;
  } else if (mode === 'grid2') {
    state.columns = 2;
  } else if (mode === 'center') {
    getActiveItems().forEach(it => {
      if (it.locked) return;
      it.x = Math.round(box.x + (box.w - (it.w || 160)) / 2);
      if (it.type === 'text') it.align = 'center';
    });
  }
  renderPage();
}

function openAITextAssistantModal() {
  const sample = selectedEl && selectedEl.item && selectedEl.item.text ? selectedEl.item.text : '';
  showModal(`
    <h3>✍️ Text Rewrite, Trim & Headlines</h3>
    <textarea id="aiTxtArea" style="width:100%;height:90px;">${escapeHtmlText(sample)}</textarea>
    <div class="modal-actions" style="justify-content:flex-start;">
      <button onclick="aiTransformTextarea('cleanSpaces')">Clean Extra Spaces</button>
      <button onclick="aiTransformTextarea('trim120')">Trim to 120 Chars</button>
      <button onclick="aiTransformTextarea('headline')">Make Headline</button>
    </div>
    <div class="modal-actions">
      <button onclick="closeModal()">Cancel</button>
      <button onclick="saveAITextareaToSelected()">Apply to Selected Box</button>
    </div>
  `);
}

function aiTransformTextarea(mode) {
  const ta = document.getElementById('aiTxtArea');
  if (!ta) return;
  let v = ta.value || '';
  if (mode === 'cleanSpaces') v = v.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  else if (mode === 'trim120') v = v.slice(0, 120);
  else if (mode === 'headline') v = '★ ' + v.split('\n')[0];
  ta.value = v;
}

function saveAITextareaToSelected() {
  const ta = document.getElementById('aiTxtArea');
  if (!ta) return;
  pushUndo();
  if (selectedEl && selectedEl.item) {
    selectedEl.item.text = ta.value;
    selectedEl.item.richHtml = null;
  } else {
    getActiveItems().push({
      id: Date.now() + Math.random(),
      type: 'text',
      text: ta.value,
      x: state.marginInside + 10,
      y: state.marginTop + 10,
      w: 320,
      z: getActiveItems().length + 3,
      layer: state.activeLayer
    });
  }
  closeModal();
  renderPage();
}

function openMarathiProofModal() {
  const allTxt = getActiveItems().map(i => i.text || '').join('\n');
  const doubleSpaces = (allTxt.match(/ {2,}/g) || []).length;
  const doublePunct = (allTxt.match(/([।!?.,])\1+/g) || []).length;
  const words = allTxt.trim() ? allTxt.trim().split(/\s+/).length : 0;

  showModal(`
    <h3>🔍 Marathi Proof-Check & Quality</h3>
    <div class="panel-box">
      <h4>पानावरील भाषा अहवाल</h4>
      <p>एकूण शब्द: <b>${words}</b><br>
      अतिरिक्त जागा (Double Spaces): <b>${doubleSpaces}</b><br>
      दुहेरी विरामचिन्हे: <b>${doublePunct}</b></p>
    </div>
    <div class="modal-row"><span>Custom Dictionary शब्द जोडा:</span><input id="dictWordInp" type="text" placeholder="नवीन शब्द"><button onclick="const w=document.getElementById('dictWordInp').value.trim();if(w&&!state.customDictionary.includes(w)){state.customDictionary.push(w);openMarathiProofModal();}">Add</button></div>
    <div class="modal-note">शब्दकोश: ${state.customDictionary.join(', ')}</div>
    <div class="modal-actions">
      <button onclick="runFindChange(true);closeModal();">Fix Double Spaces</button>
      <button onclick="closeModal()">Close</button>
    </div>
  `);
}

function openPreflightModal() {
  const totalItems = state.pages.reduce((acc, p) => acc + p.length, 0);
  const loadedFontsCount = loadedFontFaces.length;
  const score = Math.min(100, Math.max(55, 85 + Math.min(10, loadedFontsCount) - (totalItems > 120 ? 10 : 0)));
  showModal(`
    <h3>🩺 Pre-Flight & Health Score</h3>
    <div class="panel-box">
      <h4>Document Health Score: ${score} / 100</h4>
      <p>Pages: <b>${state.pages.length}</b> | Total Objects: <b>${totalItems}</b><br>
      Loaded Custom Fonts: <b>${loadedFontsCount}</b> | Format v<b>${state.formatVersion}</b></p>
    </div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
}

function openPrintJobCardModal() {
  const jc = state.printJobCard || {};
  showModal(`
    <h3>🖨️ Print Job Card & Cost</h3>
    <div class="modal-row"><span>Client / Publication:</span><input id="jcClient" type="text" value="${escapeHtmlText(jc.client || '')}"></div>
    <div class="modal-row"><span>Copies:</span><input id="jcCopies" type="number" min="1" value="${jc.copies || 100}" style="width:75px"></div>
    <div class="modal-row"><span>Paper Stock:</span><input id="jcPaper" type="text" value="${escapeHtmlText(jc.paper || '70 GSM Maplitho')}"></div>
    <div class="modal-row"><span>Binding:</span><input id="jcBind" type="text" value="${escapeHtmlText(jc.binding || 'Perfect Binding')}"></div>
    <div class="modal-row"><span>Production Stage:</span>
      <select id="jcStage">
        <option ${jc.stage==='Design'?'selected':''}>Design</option>
        <option ${jc.stage==='Proofing'?'selected':''}>Proofing</option>
        <option ${jc.stage==='Plate / Imposition'?'selected':''}>Plate / Imposition</option>
        <option ${jc.stage==='Printing'?'selected':''}>Printing</option>
        <option ${jc.stage==='Dispatch'?'selected':''}>Dispatch</option>
      </select>
    </div>
    <div class="modal-actions">
      <button onclick="closeModal()">Cancel</button>
      <button onclick="state.printJobCard={client:document.getElementById('jcClient').value,copies:+document.getElementById('jcCopies').value||100,paper:document.getElementById('jcPaper').value,binding:document.getElementById('jcBind').value,stage:document.getElementById('jcStage').value};closeModal();renderPage();">Save Job Card</button>
    </div>
  `);
}

function openPublishingExportModal() {
  showModal(`
    <h3>📱 eBook / Web / QR / Archive</h3>
    <p>तुमच्या प्रकाशनासाठी झटपट डिजिटल व संग्रह पर्याय:</p>
    <div class="list-row"><span>1. Export EPUB-Ready HTML</span><button onclick="exportEpubReadyHtml()">Download .html</button></div>
    <div class="list-row"><span>2. Export changes.all Bundle</span><button onclick="exportChangesAll()">Export .all</button></div>
    <div class="list-row"><span>3. Save Full Project (.pmd.json)</span><button onclick="saveProjectFileDirect()">Save Project</button></div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
}

function exportEpubReadyHtml() {
  const bodySections = state.pages.map((pItems, idx) => {
    const txt = pItems.filter(i => i.text).map(i => `<p>${escapeHtmlText(i.text).replace(/\n/g, '<br>')}</p>`).join('\n');
    return `<section><h2>Page ${idx + 1}</h2>${txt || '<p>(Empty)</p>'}</section>`;
  }).join('\n<hr/>\n');
  const html = `<!DOCTYPE html><html lang="mr"><head><meta charset="UTF-8"><title>${escapeHtmlText(state.projectName)}</title></head><body><h1>${escapeHtmlText(state.projectName)}</h1>${bodySections}</body></html>`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  a.download = `${state.projectName || 'publication'}.html`;
  a.click();
}

function openGlobalSearchModal() {
  showModal(`
    <h3>Smart Search & Tags</h3>
    <div class="modal-row"><span>Search Text / Object:</span><input id="gsQuery" type="text" placeholder="शब्द किंवा नाव टाका" oninput="runSmartSearchList(this.value)"></div>
    <div id="gsResults" class="cmd-list"></div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
  runSmartSearchList('');
}

function runSmartSearchList(q) {
  const box = document.getElementById('gsResults');
  if (!box) return;
  const term = (q || '').trim().toLowerCase();
  const hits = [];
  state.pages.forEach((pItems, pIdx) => {
    pItems.forEach(it => {
      const hay = `${it.name || ''} ${it.text || ''} ${it.type || ''}`.toLowerCase();
      if (!term || hay.includes(term)) {
        hits.push({ pIdx, label: `Page ${pIdx + 1} [${it.type}]: ${(it.text || it.name || '').slice(0, 42)}` });
      }
    });
  });
  box.innerHTML = hits.length
    ? hits.slice(0, 25).map(h => `<button class="cmd-item-btn" onclick="state.isMaster=false;state.currentPage=${h.pIdx};closeModal();renderPage();"><span>${escapeHtmlText(h.label)}</span><span>Go →</span></button>`).join('')
    : '<div class="modal-note">कोणताही जुळणारा घटक आढळला नाही.</div>';
}

function openFontManagerModal() {
  const rows = fontHealthReport.length
    ? fontHealthReport.slice(0, 40).map(f => `<div class="list-row"><span><b>${escapeHtmlText(f.name)}</b> (${f.legacy ? 'Legacy' : 'Unicode'})</span><span>${f.status}</span></div>`).join('')
    : '<p>फॉन्ट अहवाल तयार होत आहे...</p>';
  showModal(`<h3>Font Manager & Missing Font Check</h3>${rows}<div class="modal-actions"><button onclick="closeModal()">Close</button></div>`);
}

function openLegacyConverterModal() {
  showModal(`
    <h3>Legacy ↔ Unicode Lab</h3>
    <div class="modal-note">इंग्रजी/फोनेटिक अक्षरे (उदा. marathi, maharashtra, shubham) देवनागरीत रूपांतरित करून पहा:</div>
    <input id="convInput" type="text" placeholder="उदा. maharashtra" style="width:100%;margin-bottom:6px;" oninput="document.getElementById('convOut').value=romanWordToDevanagari(this.value)">
    <input id="convOut" type="text" readonly style="width:100%;background:#f8fafc;">
    <div class="modal-actions">
      <button onclick="const v=document.getElementById('convOut').value;if(v&&selectedEl){pushUndo();selectedEl.item.text=(selectedEl.item.text?selectedEl.item.text+' ':'')+v;selectedEl.item.richHtml=null;}closeModal();renderPage();">Insert into Selected</button>
      <button onclick="closeModal()">Close</button>
    </div>
  `);
}

function convertNumeralsInDoc() {
  const devDigits = ['०','१','२','३','४','५','६','७','८','९'];
  pushUndo();
  state.pages.flat().forEach(it => {
    if (typeof it.text === 'string') {
      it.text = it.text.replace(/[0-9]/g, d => devDigits[+d]);
      if (typeof it.richHtml === 'string') {
        it.richHtml = it.richHtml.replace(/[0-9]/g, d => devDigits[+d]);
      }
    }
  });
  renderPage();
}

function speakSelectedMarathi() {
  if (!('speechSynthesis' in window)) return alert('या ब्राउझरमध्ये Speech Synthesis उपलब्ध नाही.');
  const txt = selectedEl && selectedEl.item && selectedEl.item.text
    ? selectedEl.item.text
    : getActiveItems().map(i => i.text || '').join(' ').trim();
  if (!txt) return alert('वाचण्यासाठी मजकूर नाही.');
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(txt);
  utter.lang = 'mr-IN';
  window.speechSynthesis.speak(utter);
}

function autoLayoutCurrentPage() {
  pushUndo();
  const box = getEffectivePageBox();
  const items = getActiveItems().filter(i => !i.locked);
  let curY = box.y;
  items.forEach(it => {
    it.x = box.x;
    it.y = curY;
    it.w = Math.min(box.w, it.w || box.w);
    curY += (it.h || 50) + 12;
  });
  renderPage();
}

function openCommandPalette() {
  const commands = [
    { label: '✨ Word / Phrase Color & Size AI', action: openAIWordStyleModal },
    { label: '🤖 Marathi Design Prompt AI', action: openAIPromptLayoutModal },
    { label: '🔍 Marathi Proof-Check', action: openMarathiProofModal },
    { label: '🩺 Pre-Flight & Health Score', action: openPreflightModal },
    { label: '🖨️ Print Job Card', action: openPrintJobCardModal },
    { label: '💾 Save Project (.pmd.json)', action: saveProjectFileDirect },
    { label: '⬇ Export changes.all', action: exportChangesAll },
    { label: '➕ Add New Page', action: addPage },
    { label: '✚ Center Selected on Page', action: centerSelectedOnPage },
    { label: '↶ Undo', action: undoAction },
    { label: '↷ Redo', action: redoAction }
  ];
  showModal(`
    <h3>Quick Command Search (Ctrl+K)</h3>
    <input id="cmdFilterInp" type="text" placeholder="कमांड शोधा..." style="width:100%;" oninput="filterCmdList(this.value)">
    <div id="cmdListBox" class="cmd-list"></div>
    <div class="modal-actions"><button onclick="closeModal()">Close</button></div>
  `);
  window._pmCommands = commands;
  filterCmdList('');
}

function filterCmdList(q) {
  const box = document.getElementById('cmdListBox');
  if (!box || !window._pmCommands) return;
  const term = (q || '').trim().toLowerCase();
  const matches = window._pmCommands.filter(c => !term || c.label.toLowerCase().includes(term));
  box.innerHTML = matches.map((c, idx) => `<button class="cmd-item-btn" onclick="closeModal();window._pmCommands[${idx}].action();"><span>${escapeHtmlText(c.label)}</span><span>Run</span></button>`).join('');
}

/* Floating Dock */
function openFloatingDock(tab) {
  if (tab) activeDockTab = tab;
  document.getElementById('floatingDock').style.display = 'flex';
  renderDock();
}
function renderDock() {
  const dock = document.getElementById('floatingDock');
  if (dock.style.display === 'none') return;
  const body = document.getElementById('dockBody');
  document.getElementById('dockTitle').textContent = activeDockTab.toUpperCase();

  if (activeDockTab === 'colors') {
    body.innerHTML = `<div class="panel-box"><h4>Color Swatches</h4><p>Stroke: <b>${state.activeStroke}</b> | Fill: <b>${state.activeFill}</b></p><div class="swatch-grid">${state.colors.map(c => `<div class="swatch" style="background:${c}" onclick="applySwatch('${c}','both')"></div>`).join('')}</div><button onclick="openDefineColorsModal()">Define Colors...</button></div>`;
  } else if (activeDockTab === 'styles') {
    body.innerHTML = `<div class="panel-box"><h4>Paragraph Styles</h4>${Object.keys(state.styles).map(s => `<div class="list-row"><span>${s}</span><button onclick="applyParagraphStyle('${s}')">Apply</button></div>`).join('')}<button onclick="openDefineStylesModal()">Define Styles...</button></div>`;
  } else if (activeDockTab === 'layers') {
    body.innerHTML = `<div class="panel-box"><h4>Layers</h4>${state.layers.map((l, idx) => `<div class="list-row"><input type="radio" name="actL" ${state.activeLayer===l.name?'checked':''} onchange="state.activeLayer='${l.name}';renderPage();"><span>${l.name}</span><button onclick="state.layers[${idx}].visible=!state.layers[${idx}].visible;renderPage();">${l.visible?'👁':'🚫'}</button><button onclick="state.layers[${idx}].locked=!state.layers[${idx}].locked;renderPage();">${l.locked?'🔒':'🔓'}</button></div>`).join('')}<div class="modal-row"><input id="newLayerName" type="text" placeholder="Layer name"><button onclick="const n=document.getElementById('newLayerName').value.trim();if(n&&!state.layers.some(x=>x.name===n)){state.layers.push({name:n,visible:true,locked:false});state.activeLayer=n;renderPage();}">+ Layer</button></div></div>`;
  } else if (activeDockTab === 'library') {
    body.innerHTML = `<div class="panel-box"><h4>Library</h4><button onclick="if(selectedEl){state.library.push({name:'Item '+(state.library.length+1),data:JSON.parse(JSON.stringify(selectedEl.item))});renderDock();}">+ Add Selected</button><hr>${state.library.map((lib, idx) => `<div class="list-row"><span>${lib.name}</span><button onclick="pushUndo();const c=JSON.parse(JSON.stringify(state.library[${idx}].data));c.id=Date.now()+Math.random();c.x+=20;c.y+=20;getActiveItems().push(c);renderPage();">Place</button></div>`).join('')}</div>`;
  } else if (activeDockTab === 'ai') {
    body.innerHTML = `<div class="panel-box"><h4>AI & Proofing Quick Actions</h4>
      <button style="width:100%;margin-bottom:4px;" onclick="openAIWordStyleModal()">✨ Word Color & Size AI</button>
      <button style="width:100%;margin-bottom:4px;" onclick="openAIPromptLayoutModal()">🤖 Marathi Prompt Layout</button>
      <button style="width:100%;margin-bottom:4px;" onclick="openMarathiProofModal()">🔍 Marathi Proof-Check</button>
      <button style="width:100%;" onclick="openPreflightModal()">🩺 Pre-Flight Score</button>
    </div>`;
  }
}

function applySwatch(col, target) {
  const editableEl = getEditableTargetForSelection();
  if (editableEl) {
    const applied = applyStyleToSelectedRange(editableEl, (span) => {
      if (target === 'stroke' || target === 'both') span.style.color = col;
      if (target === 'fill') span.style.backgroundColor = col;
    });
    if (applied) return;
  }

  if (target === 'stroke' || target === 'both') state.activeStroke = col;
  if (target === 'fill' || target === 'both') state.activeFill = col;
  if (selectedIds.length) {
    pushUndo();
    getActiveItems().forEach(it => {
      if (!selectedIds.includes(it.id)) return;
      if (target === 'stroke' || target === 'both') it.stroke = col;
      if (target === 'fill' || target === 'both') it.fill = col;
    });
  }
  renderPage();
}

function togglePalette(id) { const el = document.getElementById(id); el.style.display = el.style.display === 'none' ? (id === 'toolPalette' ? 'grid' : 'flex') : 'none'; }
function toggleStoryView() {
  storyMode = !storyMode;
  document.getElementById('storyEditor').style.display = storyMode ? 'flex' : 'none';
  if (storyMode) {
    document.getElementById('storyTextarea').value = getActiveItems().filter(i => i.text).map(i => i.text).join('\n\n---\n\n');
  } else {
    const parts = document.getElementById('storyTextarea').value.split('\n\n---\n\n');
    let idx = 0;
    pushUndo();
    getActiveItems().forEach(i => {
      if (i.text !== undefined && parts[idx] !== undefined) {
        i.text = parts[idx++];
        i.richHtml = null;
      }
    });
    renderPage();
  }
}

function saveJSON() {
  openPDFExportModal();
}
function exportProjectBackup() {
  saveProjectFileDirect();
}
function revertPublication() {
  if (confirm('शेवटच्या सेव्ह केलेल्या स्थितीवर परत जायचे का?')) {
    try {
      const parsed = JSON.parse(savedSnapshot);
      Object.assign(state, parsed);
      selectedIds = [];
      selectedEl = null;
      renderPage();
    } catch {
      location.reload();
    }
  }
}
function closePublication() { if (confirm('प्रोजेक्ट बंद करायचा का?')) { state.pages = [[]]; state.pageMasterConfig = [{ L: false, R: false }]; state.currentPage = 0; state.activeFolderIndex = -1; renderPage(); } }
function loadJSON(e) {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      pushUndo();
      const d = JSON.parse(r.result);
      Object.assign(state, d);
      if (!Array.isArray(state.pages) || !state.pages.length) state.pages = [[]];
      if (!Array.isArray(state.pageMasterConfig)) state.pageMasterConfig = state.pages.map(() => ({ L: false, R: false }));
      if (!Array.isArray(state.masterItemsL)) state.masterItemsL = Array.isArray(state.masterItems) ? [...state.masterItems] : [];
      if (!Array.isArray(state.masterItemsR)) state.masterItemsR = [];
      state.currentPage = 0;
      state.isMaster = false;
      state.activeFolderIndex = -1;
      savedSnapshot = JSON.stringify(state);
      selectedIds = [];
      selectedEl = null;
      renderPage();
    } catch {
      alert('वैध प्रोजेक्ट फाइल लोड करता आली नाही.');
    }
  };
  r.readAsText(f);
  e.target.value = '';
}

/* Keyboard Shortcuts (Including 0.1 / 0.10 px Fine Arrow Nudge & Ctrl+K Command Palette) */
document.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) || document.activeElement.isContentEditable) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCommandPalette(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); saveProjectFileDirect(); return; }
  if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'z') { e.preventDefault(); redoAction(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undoAction(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') { e.preventDefault(); copyItem(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') { e.preventDefault(); pasteItem(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') { e.preventDefault(); selectAllItems(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') { e.preventDefault(); toggleStoryView(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); openFindChangeModal(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); duplicateSelected(); return; }
  if (e.key === 'Delete' || e.key === 'Backspace') { deleteSelected(); return; }
  if (selectedIds.length) {
    const step = parseFloat(document.getElementById('nudgeStepSelect')?.value) || 0.1;
    let moved = false;
    if (e.key === 'ArrowLeft') { nudgeSelectedFine(-1, 0); moved = true; }
    if (e.key === 'ArrowRight') { nudgeSelectedFine(1, 0); moved = true; }
    if (e.key === 'ArrowUp') { nudgeSelectedFine(0, -1); moved = true; }
    if (e.key === 'ArrowDown') { nudgeSelectedFine(0, 1); moved = true; }
    if (moved) {
      e.preventDefault();
      if (step >= 1) renderPage();
    }
  }
});

if (state.uiMode === 'modern') {
  document.body.classList.add('modern-ui');
  const ub = document.getElementById('uiModeBadge');
  if (ub) ub.textContent = 'Modern UI';
}
const autoLbl = document.getElementById('autoSaveLabel');
if (autoLbl) autoLbl.textContent = state.autoSaveEnabled ? 'ON' : 'OFF';
const sgLbl = document.getElementById('smartGuidesLabel');
if (sgLbl) sgLbl.textContent = state.smartGuides ? 'ON' : 'OFF';
const ruLbl = document.getElementById('rulerUnitLabel');
if (ruLbl) ruLbl.textContent = state.rulerUnit || 'pt';

renderSpecialFontListUI();
updateFontConverterUI();
renderPage();
loadRemoteChangesAll();
loadFontsFromAllfontZips();
