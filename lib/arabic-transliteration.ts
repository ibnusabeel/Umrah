/**
 * Arabic -> Thai phonetic reading (transliteration) for du'a recitation aids.
 *
 * Produces an invariant Thai pronunciation aid (`transliterationTH`) — it is never
 * a translation and never replaces the Arabic script. Handles standard Qur'anic
 * and du'a diacritics (harakat, shadda, sukun, tanween, dagger alif), the definite
 * article with sun/moon-letter assimilation, common attached particles, and ﷺ.
 */
const SUN = new Set(["ت", "ث", "د", "ذ", "ر", "ز", "س", "ش", "ص", "ض", "ط", "ظ", "ل", "ن"]);

const CONS: Record<string, string> = {
  ب: "บ", ت: "ต", ث: "ษ", ج: "ญ", ح: "ฮ", خ: "ค",
  د: "ด", ذ: "ซ", ر: "ร", ز: "ซ", س: "ส", ش: "ช",
  ص: "ศ", ض: "ฎ", ط: "ฏ", ظ: "ซ", ع: "อ", غ: "ฆ",
  ف: "ฟ", ق: "ก", ك: "ก", ل: "ล", م: "ม", ن: "น", ه: "ฮ",
};

const DIAC = new Set(["\u064B", "\u064C", "\u064D", "\u064E", "\u064F", "\u0650", "\u0651", "\u0652", "\u0670"]);
const SHADDA = "\u0651";
const FATHA = "\u064E";
const DAMMA = "\u064F";
const KASRA = "\u0650";
const SUKUN = "\u0652";
const FATHATAN = "\u064B";
const DAMMATAN = "\u064C";
const KASRATAN = "\u064D";
const DAGGER = "\u0670";

const PREFIX_CONS: Record<string, string> = { و: "ว", ف: "ฟ", ب: "บ", ك: "ก", ل: "ล" };
const PREFIX_VOWEL: Record<string, string> = { و: "ะ", ف: "ะ", ب: "ิ", ك: "ะ", ل: "ิ" };

/** Common Qur'anic and du'a words for natural Thai-Islamic readings. */
const LEXICON: Record<string, string> = {
  بسم: "บิสมิ",
  الله: "อัลลอฮ์",
  اللهم: "อัลลอฮุมมะ",
  لله: "ลิลลาฮิ",
  والله: "วัลลอฮิ",
  بالله: "บิลลาฮิ",
  الرحمن: "อัรเราะห์มาน",
  الرحيم: "อัรเราะหีม",
  الحمد: "อัลฮัมดุ",
  رب: "รับบ์",
  ربنا: "รับบะนา",
  ربي: "รับบี",
  ربك: "รับบิกะ",
  العالمين: "อัลอาละมีน",
  مالك: "มาลิก",
  يوم: "เยาม",
  الدين: "อัดดีน",
  إياك: "อิยยากะ",
  نعبد: "นะอ์บุดุ",
  نستعين: "นัสตะอีน",
  اهدنا: "อิฮ์ดินา",
  الصراط: "อัศศิรอฏ",
  المستقيم: "อัลมุสตะกีม",
  صراط: "ศิรอฏ",
  الذين: "อัลละซีนะ",
  أنعمت: "อันอัมตะ",
  عليهم: "อะลัยฮิม",
  غير: "ฆ็อยริ",
  المغضوب: "อัลมัฆฎูบี",
  ولا: "วะลา",
  الضالين: "อัฎฎอลลีน",
  آمين: "อามีน",
  هذا: "ฮาซา",
  هذه: "ฮาซิฮี",
  ذلك: "ซาลิกะ",
  الذي: "อัลละซี",
  التي: "อัลละตี",
  إن: "อิน",
  أن: "อัน",
  أنت: "อันตะ",
  إني: "อินนี",
  إنا: "อินนา",
  من: "มิน",
  ما: "มา",
  في: "ฟี",
  على: "อะลา",
  علي: "อะลัยยะ",
  إلى: "อิลา",
  إلا: "อิลลา",
  لا: "ลา",
  إله: "อิลาฮะ",
  هو: "ฮุวะ",
  هي: "ฮิยะ",
  كان: "กานะ",
  كانوا: "กานู",
  يكون: "ยะกูนุ",
  قال: "กอลา",
  قالوا: "กอลู",
  قل: "กุล",
  يا: "ยา",
  أيها: "อัยยุฮา",
  آمنوا: "อามะนู",
  الصالحات: "อัศศอลิฮาต",
  الصالحين: "อัศศอลิฮีน",
  الصلاة: "อัศศอลาฮ์",
  الزكاة: "อัซซะกาฮ์",
  الجنة: "อัลญันนะฮ์",
  النار: "อันนาร",
  الناس: "อันนาส",
  الإنسان: "อัลอินสาน",
  الإسلام: "อัลอิสลาม",
  الإيمان: "อัลอีมาน",
  المؤمنين: "อัลมุอ์มินีน",
  المتقين: "อัลมุตตะกีน",
  الكافرين: "อัลกาฟิรีน",
  الظالمين: "อัซซอลิมีน",
  السماوات: "อัสสะมาวาต",
  الأرض: "อัลอัรฎ",
  الدنيا: "อัดดุนยา",
  الآخرة: "อัลอาคิเราะฮ์",
  عذاب: "อะซาบ",
  الغفور: "อัลฆอฟูร",
  التواب: "อัตเตาบะฮ์",
  الكريم: "อัลกะรีม",
  العليم: "อัลอะลีม",
  الحكيم: "อัลฮะกีม",
  السميع: "อัสสะมีอ์",
  البصير: "อัลบะศีร",
  الحي: "อัลหัยยฺ",
  القيوم: "อัลก็อยยูม",
  العظيم: "อัลอะซีม",
  ربهم: "รับบิฮิม",
  ربكم: "รับบุกุม",
  نفسي: "นัฟซี",
  نفس: "นัฟส์",
  النفس: "อันนัฟส์",
  قلب: "ก็อลบ์",
  القلب: "อัลก็อลบ์",
  القلوب: "อัลกุลูบ",
  قلوب: "กุลูบ",
  قلوبنا: "กุลูบะนา",
  قلبي: "ก็อลบี",
  قلبنا: "ก็อลบุนา",
  الصبر: "อัศศ็อบร์",
  صبر: "ศ็อบร์",
  أجر: "อัจร์",
  الأجر: "อัลอัจร์",
  الخير: "อัลฆ็อยร์",
  الشر: "อัชชัร",
  خير: "ฆ็อยร์",
  شر: "ชัร",
  عبد: "อับด์",
  عبدك: "อับดุกะ",
  عباد: "อิบาด",
  العباد: "อัลอิบาด",
  عبادة: "อิบาดะฮ์",
  العلم: "อัลอิลม์",
  علم: "อิลม์",
  العقل: "อัลอักล์",
  الشكر: "อัชชุกร",
  الشيطان: "อัชชัยฏอน",
  الشياطين: "อัชชายาฏีน",
  السلام: "อัสสะลาม",
  سلام: "สะลาม",
  المؤمن: "อัลมุอ์มิน",
  المؤمنون: "อัลมุอ์มินูน",
  الكافرون: "อัลกาฟิรูน",
  المشركين: "อัลมุชริกีน",
  المحسنين: "อัลมุห์สินีน",
  المخلصين: "อัลมุคลิศีน",
  الرزق: "อัรริซก์",
  رزق: "ริซก์",
  رزقا: "ริซกัน",
  رزقنا: "ริซกะนา",
  رزقي: "ริซกี",
  الموت: "อัลเมาต์",
  الحياة: "อัลหะยาฮ์",
  الحق: "อัลฮักก์",
  الباطل: "อัลบาฏิล",
  الهدى: "อัลฮุดา",
  هدى: "ฮุดา",
  الهداية: "อัลฮิดายะฮ์",
  النور: "อันนูร",
  نور: "นูร",
  نورا: "นูรัน",
  الظلمات: "อัซซุลุมาต",
  العفو: "อัลอัฟว์",
  عفو: "อัฟว์",
  عفوا: "อัฟวัน",
  الرحمة: "อัรเราะห์มะฮ์",
  رحمة: "เราะห์มะฮ์",
  بركة: "บะเราะกะฮ์",
  البركة: "อัลบะเราะกะฮ์",
  توبة: "เตาบะฮ์",
  التوبة: "อัตเตาบะฮ์",
  القرآن: "อัลกุรอาน",
  قرآن: "กุรอาน",
  الكتاب: "อัลกิตาบ",
  كتاب: "กิตาบ",
  المسلمين: "อัลมุสลิมีน",
  مسلم: "มุสลิม",
  مسلما: "มุสลิมัน",
  أمة: "อุมมะฮ์",
  السماء: "อัสสะมา",
  الشمس: "อัชชัมส์",
  القمر: "อัลเกาะมัร",
  الليل: "อัลลัยล์",
  النهار: "อันนะฮาร",
  الصباح: "อัศศอบาห์",
  المساء: "อัลมะสาอ์",
  المغرب: "อัลมัฆริบ",
  المشرق: "อัลมัชริก",
  الشرق: "อัชชัรก์",
  الغرب: "อัลฆ็อร์บ",
  الشمال: "อัชชะมาล",
  الجنوب: "อัลญะนูบ",
};

type Token = { base: string; marks: string[] };

function normalizeArabic(input: string): string {
  return input
    .replace(/[\u0640\u200B-\u200F\u202A-\u202E]/g, "")
    .replace(/ﷺ/g, " صل ى الله عليه وسلم ")
    .replace(/۞/g, " | ")
    .replace(/[،؛؟.,()]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(word: string): Token[] {
  const tokens: Token[] = [];
  for (const ch of word) {
    if (DIAC.has(ch)) {
      if (tokens.length) tokens[tokens.length - 1].marks.push(ch);
    } else if (/[\u0600-\u06FF]/.test(ch)) {
      tokens.push({ base: ch, marks: [] });
    }
  }
  return tokens;
}

function isVowel(marks: string[]): boolean {
  return marks.includes(FATHA) || marks.includes(DAMMA) || marks.includes(KASRA) ||
    marks.includes(FATHATAN) || marks.includes(DAMMATAN) || marks.includes(KASRATAN) ||
    marks.includes(DAGGER);
}

function syllableClosedAfter(i: number, tokens: Token[]): boolean {
  const tok = tokens[i];
  const marks = tok.marks;
  const next = tokens[i + 1];
  if (marks.includes(SUKUN)) return true;
  if (!next) return !isVowel(marks);
  if (next.base === "ا" || next.base === "ى") return false;
  if (next.base === "و" || next.base === "ي") {
    if (next.marks.includes(SUKUN)) return true;
    return false;
  }
  if (next.marks.includes(SUKUN) || next.marks.includes(SHADDA)) return true;
  if (isVowel(next.marks)) return false;
  return true;
}

function vowelFor(tok: Token, i: number, tokens: Token[]): string {
  const marks = tok.marks;
  const next = tokens[i + 1];
  const nextMarks = next ? next.marks : [];

  if (marks.includes(DAGGER)) return "า";
  if (marks.includes(FATHATAN)) return syllableClosedAfter(i, tokens) ? "ัน" : "ะ";
  if (marks.includes(DAMMATAN)) return "ุน";
  if (marks.includes(KASRATAN)) return "ิน";

  if (marks.includes(FATHA)) {
    if (next && (next.base === "و" || next.base === "ي") && nextMarks.includes(SUKUN)) {
      return next.base === "و" ? "เ-า" : "ัย";
    }
    if (next && (next.base === "ا" || next.base === "ى")) return "า";
    if (syllableClosedAfter(i, tokens)) return "ั";
    return "ะ";
  }
  if (marks.includes(DAMMA)) {
    if (next && next.base === "و" && !nextMarks.includes(SUKUN) && !isVowel(nextMarks)) return "ู";
    return "ุ";
  }
  if (marks.includes(KASRA)) {
    if (next && next.base === "ي" && !nextMarks.includes(SUKUN) && !isVowel(nextMarks)) return "ี";
    return "ิ";
  }
  if (marks.includes(SUKUN)) return "";
  return "";
}

function applyVowel(cons: string, vowel: string): string {
  if (vowel === "") return cons;
  if (vowel === "เ-า") return `เ${cons}า`;
  return cons + vowel;
}

function endingForAllah(tokens: Token[]): string {
  const last = tokens[tokens.length - 1];
  const pm = last ? last.marks : [];
  if (pm.includes(DAMMA) || pm.includes(DAMMATAN)) return "ุ";
  if (pm.includes(KASRA) || pm.includes(KASRATAN)) return "ิ";
  if (pm.includes(FATHA) || pm.includes(FATHATAN)) return "ะ";
  return "์";
}

function translitWord(rawWord: string): string {
  const word = rawWord.trim();
  if (!word) return "";
  if (word === "|") return "|";

  const tokens = tokenize(word);
  if (!tokens.length) return "";

  const plain = tokens.map((t) => t.base).join("");
  if (LEXICON[plain]) return LEXICON[plain];

  let i = 0;
  let out = "";

  // Attached particle (و/ف/ب/ك/ل) before a definite article.
  let prefix = "";
  if (tokens[0] && PREFIX_CONS[tokens[0].base] && tokens.length > 1) {
    prefix = tokens[0].base;
    const pm = tokens[0].marks;
    let pv = PREFIX_VOWEL[prefix];
    if (pm.includes(FATHA)) pv = "ะ";
    i = 1;
    if (tokens[i] && tokens[i].base === "ا" && tokens[i + 1] && tokens[i + 1].base === "ل") {
      const afterLam = tokens[i + 2];
      const pC = PREFIX_CONS[prefix];
      if (afterLam && afterLam.base === "ل" && tokens[i + 3] && tokens[i + 3].base === "ه") {
        const ending = endingForAllah(tokens);
        return pC + (prefix === "و" ? "ั" : "ิ") + "ลลอฮ" + ending;
      }
      if (afterLam && SUN.has(afterLam.base)) {
        out += pC + "ั";
        i += 2;
        if (!tokens[i].marks.includes(SHADDA)) tokens[i].marks.push(SHADDA);
      } else {
        out += pC + "ัล";
        i += 2;
      }
    } else {
      out += PREFIX_CONS[prefix] + pv;
    }
  }

  // Definite article.
  if (tokens[i] && tokens[i].base === "ا" && tokens[i + 1] && tokens[i + 1].base === "ل") {
    const afterLam = tokens[i + 2];
    if (afterLam && afterLam.base === "ل" && tokens[i + 3] && tokens[i + 3].base === "ه") {
      return out + "อัลลอฮ" + endingForAllah(tokens);
    }
    if (afterLam && SUN.has(afterLam.base)) {
      out += "อั";
      i += 2;
      if (!tokens[i].marks.includes(SHADDA)) tokens[i].marks.push(SHADDA);
    } else {
      out += "อัล";
      i += 2;
    }
  }

  if (
    tokens[i] && tokens[i].base === "ا" && tokens[i + 1] && tokens[i + 1].base === "ل" &&
    tokens[i + 2] && tokens[i + 2].base === "ل" && tokens[i + 3] && tokens[i + 3].base === "ه"
  ) {
    return out + "ลลอฮ" + endingForAllah(tokens);
  }

  for (; i < tokens.length; i += 1) {
    const tok = tokens[i];
    const base = tok.base;
    const marks = tok.marks;
    const shadda = marks.includes(SHADDA);

    if (base === "ا" || base === "ى") continue;
    if (base === "آ") {
      out += "อา";
      continue;
    }
    if (base === "ة") {
      if (marks.includes(FATHA)) { out += "ตะ"; continue; }
      if (marks.includes(DAMMA)) { out += "ตุ"; continue; }
      if (marks.includes(KASRA)) { out += "ติ"; continue; }
      if (marks.includes(FATHATAN)) { out += "ตัน"; continue; }
      if (marks.includes(DAMMATAN)) { out += "ตุน"; continue; }
      if (marks.includes(KASRATAN)) { out += "ติน"; continue; }
      out += "ะฮ์";
      continue;
    }
    if (base === "أ" || base === "إ" || base === "ؤ" || base === "ئ" || base === "ء") {
      if (marks.includes(SUKUN)) { out += "อ์"; continue; }
      if (base === "ؤ" && !isVowel(marks)) { out += "อู"; continue; }
      if (base === "ئ" && !isVowel(marks)) { out += "อี"; continue; }
      out += applyVowel("อ", vowelFor(tok, i, tokens));
      continue;
    }
    if (base === "و" || base === "ي") {
      const prev = tokens[i - 1];
      const pm = prev ? prev.marks : [];
      if (!isVowel(marks) && !marks.includes(SUKUN) && !shadda) {
        if (pm.includes(DAMMA) || pm.includes(KASRA) || pm.includes(FATHA)) continue;
        out += base === "و" ? "ว" : "ย";
        continue;
      }
      if (marks.includes(SUKUN)) {
        if (pm.includes(FATHA)) continue;
        out += base === "و" ? "ว" : "ย";
        continue;
      }
      const c = base === "و" ? "ว" : "ย";
      if (shadda) out += c;
      out += applyVowel(c, vowelFor(tok, i, tokens));
      continue;
    }

    const c = CONS[base];
    if (!c) continue;

    if (marks.includes(SUKUN)) {
      if (base === "ع") { out += "อ์"; continue; }
      out += c;
      continue;
    }
    if (shadda) out += c;
    out += applyVowel(c, vowelFor(tok, i, tokens));
  }

  return out;
}

/** Arabic script -> invariant Thai phonetic reading. */
export function transliterateArabicToThai(rawInput: string): string {
  const input = normalizeArabic(rawInput);
  if (!input) return "";
  let out = input
    .split(" ")
    .map((word) => translitWord(word))
    .filter(Boolean)
    .join(" ");
  out = out
    .replace(/ศ็อล อี อัลลอฮิ อะลัยฮิ วะซัลลัม/g, "ศ็อลลัลลอฮุอะลัยฮิวะซัลลัม")
    .replace(/อัลลอฮิ\s+อะลัยฮิ/g, "อัลลอฮุอะลัยฮิ")
    .replace(/\s+/g, " ")
    .trim();
  return out;
}
