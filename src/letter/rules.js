// What each funder says about the letter, read on the pages in `src` on the date in SEEN.
// ai: "no" (forbidden), "avoid" (strongly discouraged), "say" (allowed, but must be declared), "" (no rule found).
// tr: false when even language help is forbidden, so no translation is offered. Where ai is "no" or "avoid", a translation is only for private notes.
// Add a scholarship here only after reading its official page. Everything else gets the general plan.
export const SEEN = "2026-12-28";
const LETTER = [
  { k: "open", q: ["course", "spark"] }, { k: "studies", q: ["study"] }, { k: "exp", q: ["did", "hard"] }, { k: "fit", q: ["why", "gain"] }, { k: "future", q: ["goal"] },
];
export const RULES = {
  chevening: {
    ai: "no", src: ["https://www.chevening.org/resource-hub/guidance/online-application-system/"],
    ask: ["Four answers in English instead of one letter: leadership, building relationships, your courses and your career plan. The form shows the word limit.", "به جای یک نامه، چهار جواب به انگلیسی: رهبری، ساختن روابط، رشته‌های شما و پلان کاری شما. حد کلمات در فورم نوشته است."],
    aiText: ["Chevening does not allow answers written by AI. It uses tools to find them, and copied applications are disqualified.", "چیوننگ جواب‌های نوشته‌شده با هوش مصنوعی را قبول نمی‌کند. با ابزار خاص آنها را پیدا می‌کند و درخواست کاپی‌شده رد می‌شود."],
    parts: [{ k: "lead", q: ["lead", "hard"] }, { k: "net", q: ["net"] }, { k: "courses", q: ["course", "study", "gain"] }, { k: "future", q: ["goal"] }],
  },
  schwarzman: {
    ai: "no", src: ["https://www.schwarzmanscholars.org/admissions/application-instructions/"],
    ask: ["Two essays: leadership (750 words) and statement of purpose (500 words). There are also two short answers of 100 words. The limits are strict.", "دو مقاله: رهبری (۷۵۰ کلمه) و هدف تحصیلی (۵۰۰ کلمه). دو جواب کوتاه ۱۰۰ کلمه‌ای هم دارد. حد کلمات جدی است."],
    aiText: ["You must sign that you wrote everything yourself and used no AI.", "باید امضا کنید که همه را خودتان نوشته‌اید و از هوش مصنوعی استفاده نکرده‌اید."],
    parts: [{ k: "lead", q: ["lead", "hard", "did"], max: 750 }, { k: "purpose", q: ["study", "why", "goal"], max: 500 }],
  },
  "gates-cambridge": {
    ai: "no", tr: false, src: ["https://www.gatescambridge.org/apply/how-to-apply/", "https://www.postgraduate.study.cam.ac.uk/apply/how/ai-postgraduate-applications"],
    ask: ["Four short answers: academic excellence, why this course, helping others, and leadership. Each has a limit in characters (letters and spaces).", "چهار جواب کوتاه: موفقیت درسی، چرا این رشته، کمک به دیگران و رهبری. هر کدام حد حروف (با فاصله‌ها) دارد."],
    aiText: ["Cambridge does not allow AI in personal statements, not even to correct your English.", "کمبریج استفاده از هوش مصنوعی را در انگیزه‌نامه اجازه نمی‌دهد، حتی برای اصلاح انگلیسی."],
    parts: [{ k: "excel", q: ["study"], chars: 1400 }, { k: "courses", q: ["course", "gain"], chars: 1400 }, { k: "others", q: ["help"], chars: 2100 }, { k: "lead", q: ["lead", "goal"], chars: 2100 }],
  },
  "rotary-peace": {
    ai: "avoid", src: ["https://my.rotary.org/en/peace-fellowship-application", "https://my-cms.rotary.org/en/document/candidate-application-overview-rotary-peace-fellowships"], min: 300, max: 500,
    ask: ["Essays of 300 to 500 words each. The questions are in the form.", "مقاله‌های ۳۰۰ تا ۵۰۰ کلمه‌ای. سوال‌ها در فورم است."],
    aiText: ["Rotary wants your own words and strongly advises against AI text. Copied text is disqualified.", "روتاری نوشته خود شما را می‌خواهد و متن هوش مصنوعی را توصیه نمی‌کند. متن کاپی‌شده رد می‌شود."],
  },
  "daad-epos": {
    ai: "say", src: ["https://www.daad.de/en/studying-in-germany/scholarships/information-for-scholarship-applicants/", "https://www2.daad.de/medien/deutschland/stipendien/formulare/epos_faq_en.pdf"], pages: 2,
    ask: ["A signed letter of up to 2 pages. Write about your present job, the development problem you want to work on, and why you put your courses in this order. One letter for all your courses.", "یک نامه امضاشده، تا ۲ صفحه. درباره کار فعلی، مشکلی که می‌خواهید برای رشد کشور حل کنید و دلیل ترتیب رشته‌ها بنویسید. یک نامه برای همه رشته‌ها."],
    aiText: ["DAAD allows AI help if you say so in the letter: “Produced with the aid of (tool used)”.", "DAAD کمک هوش مصنوعی را اجازه می‌دهد، به شرطی که در نامه بنویسید: “Produced with the aid of (tool used)”."],
  },
  ...Object.fromEntries(["daad-helmut-schmidt", "daad-study"].map((id) => [id, {
    ai: "say", src: ["https://www.daad.de/en/studying-in-germany/scholarships/information-for-scholarship-applicants/"],
    ask: ["A signed letter in English or German about your studies, your work, why you chose this course, and your plans. The call shows the length.", "یک نامه امضاشده به انگلیسی یا آلمانی درباره تحصیل، کار، دلیل انتخاب این رشته و پلان شما. اندازه آن در اعلان نوشته است."],
    aiText: ["DAAD allows AI help if you say so in the letter: “Produced with the aid of (tool used)”.", "DAAD کمک هوش مصنوعی را اجازه می‌دهد، به شرطی که در نامه بنویسید: “Produced with the aid of (tool used)”."],
  }])),
  "stipendium-hungaricum": {
    ai: "", src: ["https://apply.stipendiumhungaricum.hu/contents/content/18-call-applications---babsc-mamsc"], min: 400,
    ask: ["At least 1 full page in Times New Roman 12, in English for a course taught in English. Some universities give their own limit in the form.", "کم از کم ۱ صفحه کامل با Times New Roman 12؛ برای رشته‌های انگلیسی به زبان انگلیسی. بعضی پوهنتون‌ها در فورم حد خود را می‌نویسند."],
  },
  "gks-graduate": {
    ai: "", src: ["https://isa.ewha.ac.kr/sites/oisa/contents/images/2026/02/20260206_093911434_42654.pdf"], chars: 17000,
    ask: ["A personal statement in English, up to 17,000 characters: why you apply, your education, important experiences, people or events that shaped you, and awards. The study plan is a separate form.", "یک معرفی‌نامه به انگلیسی، تا ۱۷۰۰۰ حرف: چرا درخواست می‌دهید، تحصیل، تجربه‌های مهم، اشخاص یا رویدادهای مؤثر و جوایز. پلان تحصیل فورم جدا دارد."],
  },
  kaust: {
    ai: "", src: ["https://www.kaust.edu.sa/en/study/admissions-faqs"], min: 600, max: 800,
    ask: ["A statement of purpose of about 750 words: your past studies, how you prepared for this field, your study plan at KAUST and your career goals.", "یک هدف‌نامه حدود ۷۵۰ کلمه: تحصیل گذشته، آمادگی برای این رشته، پلان درسی در KAUST و هدف کاری."],
  },
  "epfl-excellence": {
    ai: "", src: ["https://www.epfl.ch/education/admission/admission-2/master-admission-criteria-application/online-application/"], max: 1000,
    ask: ["A statement of purpose of up to 1,000 words: your studies, your career plan and exactly what you want to reach at EPFL.", "یک هدف‌نامه تا ۱۰۰۰ کلمه: تحصیل، پلان کاری و هدف دقیق شما در EPFL."],
  },
  "turkiye-burslari": {
    ai: "", src: ["https://www.turkiyeburslari.gov.tr/evaluationandselectionprocess"],
    ask: ["A letter of intent. The committee looks at your study interests, your career goals and whether your chosen programmes fit together. The form shows the limit.", "یک نامه هدف. کمیته به علاقه درسی، هدف کاری و هماهنگی رشته‌های انتخابی شما نگاه می‌کند. حد حروف در فورم نوشته است."],
  },
};
export const rule = (id) => RULES[id] || null;
export const parts = (id) => RULES[id]?.parts || LETTER;
export const isEssays = (id) => !!RULES[id]?.parts;

// Where each AI service is NOT offered, from the companies' own country lists (read on SEEN).
export const AI = [
  { name: "ChatGPT", url: "https://chatgpt.com/", not: "IR CN HK MO RU BY KP SY CU" },
  { name: "Claude", url: "https://claude.ai/", not: "AF IR CN HK MO RU BY KP SY CU MM YE", adult: true },
  { name: "Gemini", url: "https://gemini.google.com/", not: "AF IR CN HK MO RU BY KP SY CU" },
];
export const aiIn = (c) => AI.filter((x) => !x.not.split(" ").includes(c));
