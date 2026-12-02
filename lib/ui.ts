import type { LangCode } from "./langs";

type Strings = {
  appName: string;
  conversationMode: string;
  liveMode: string;
  tagline: string;
  sub: string;
  newCall: string;
  haveCode: string;
  yourName: string;
  yourLanguage: string;
  start: string;
  join: string;
  codeLabel: string;
  codePlaceholder: string;
  copy: string;
  copied: string;
  hold: string;
  speaking: string;
  sending: string;
  waiting: string;
  nobodyYet: string;
  endCall: string;
  recapTitle: string;
  recapWorking: string;
  micDenied: string;
  people: string;
  copyRecap: string;
  recapCopied: string;
  recapFor: string;
  speakingSuffix: string;
  reviewTitle: string;
  reviewHint: string;
  tapReveal: string;
  knew: string;
  notYet: string;
  reviewScore: string;
  reviewAgain: string;
  saveVocabulary: string;
  vocabularySaved: string;
  vocabularyError: string;
  savedVocabulary: string;
  closeVocabulary: string;
  emptyVocabulary: string;
  clearVocabulary: string;
  confirmClearVocabulary: string;
  backToCall: string;
  topicLabel: string;
  topicPlaceholder: string;
  topics: readonly string[];
  joinInvitation: string;
  copyInvite: string;
  inviteCopied: string;
  inviteLink: string;
  prepLabel: string;
  prepNote: string;
  listen: string;
};

export const UI: Record<LangCode, Strings> = {
  en: {
    appName: "Call Bridge",
    conversationMode: "Conversation",
    liveMode: "Live Captions",
    tagline: "Everyone speaks their own language. Everyone understands.",
    sub: "No app. No account. Share a link or room code.",
    newCall: "Start a new call",
    haveCode: "Or join with a code",
    yourName: "Your name",
    yourLanguage: "Your language",
    start: "Start a call",
    join: "Join",
    codeLabel: "Call code",
    codePlaceholder: "K4M2",
    copy: "Copy link",
    copied: "Copied",
    hold: "Hold to speak",
    speaking: "Speaking — release when done",
    sending: "Translating…",
    waiting: "Waiting for others to join",
    nobodyYet: "Hold the button and speak.",
    endCall: "End call & get recap",
    recapTitle: "Recap of the call",
    recapWorking: "Writing the recap…",
    micDenied: "Microphone blocked. Allow it in browser settings and reload.",
    people: "In this call",
    copyRecap: "Copy",
    recapCopied: "Copied",
    recapFor: "Keep this or send it on",
    speakingSuffix: "is speaking",
    reviewTitle: "Words from this call",
    reviewHint: "Tap a card to see what it means.",
    tapReveal: "Tap to see the meaning",
    knew: "I knew this",
    notYet: "Not yet",
    reviewScore: "You knew {n} of {total}",
    reviewAgain: "Review again",
    saveVocabulary: "Save words for later",
    vocabularySaved: "Words saved in this browser.",
    vocabularyError: "Could not access saved vocabulary in this browser.",
    savedVocabulary: "Saved vocabulary",
    closeVocabulary: "Hide saved vocabulary",
    emptyVocabulary: "Save words from a call to review them here.",
    clearVocabulary: "Clear saved words",
    confirmClearVocabulary: "Clear the saved words for this language?",
    backToCall: "Back to the call",
    topicLabel: "What is the call about? (optional)",
    topicPlaceholder: "e.g. weekend plans, or type your own topic",
    topics: [
      "Getting to know each other",
      "Weekend plans",
      "Travel",
      "Work",
      "Family catch-up",
      "University advising",
      "Financial aid",
      "Course registration",
      "Academic standing",
      "Graduation requirements",
    ],
    joinInvitation: "Join an invited call",
    copyInvite: "Copy invite link",
    inviteCopied: "Invite link copied",
    inviteLink: "Invite link",
    prepLabel: "Before the call",
    prepNote: "Suggested vocabulary for this topic. The conversation may use different words.",
    listen: "Listen",
  },
  ru: {
    appName: "Call Bridge",
    conversationMode: "Разговор",
    liveMode: "Субтитры в прямом эфире",
    tagline: "Каждый говорит на своём языке. Все понимают друг друга.",
    sub: "Без приложений и регистрации. Поделитесь ссылкой или кодом комнаты.",
    newCall: "Новый разговор",
    haveCode: "Или войдите по коду",
    yourName: "Ваше имя",
    yourLanguage: "Ваш язык",
    start: "Начать разговор",
    join: "Войти",
    codeLabel: "Код разговора",
    codePlaceholder: "K4M2",
    copy: "Скопировать ссылку",
    copied: "Скопировано",
    hold: "Нажмите и говорите",
    speaking: "Говорите — отпустите, когда закончите",
    sending: "Перевожу…",
    waiting: "Ждём остальных участников",
    nobodyYet: "Нажмите кнопку и говорите.",
    endCall: "Завершить и получить итог",
    recapTitle: "Итог разговора",
    recapWorking: "Готовлю итог…",
    micDenied: "Микрофон заблокирован. Разрешите доступ в настройках и обновите страницу.",
    people: "Участники",
    copyRecap: "Скопировать",
    recapCopied: "Скопировано",
    recapFor: "Сохраните или перешлите",
    speakingSuffix: "говорит",
    reviewTitle: "Слова из этого разговора",
    reviewHint: "Нажмите на карточку, чтобы увидеть значение.",
    tapReveal: "Нажмите, чтобы увидеть значение",
    knew: "Знаю",
    notYet: "Ещё нет",
    reviewScore: "Вы знали {n} из {total}",
    reviewAgain: "Повторить",
    saveVocabulary: "Сохранить слова на потом",
    vocabularySaved: "Слова сохранены в этом браузере.",
    vocabularyError: "Не удалось открыть хранилище слов в этом браузере.",
    savedVocabulary: "Сохранённые слова",
    closeVocabulary: "Скрыть сохранённые слова",
    emptyVocabulary: "Сохраните слова из разговора, чтобы повторить их здесь.",
    clearVocabulary: "Удалить сохранённые слова",
    confirmClearVocabulary: "Удалить сохранённые слова для этого языка?",
    backToCall: "Вернуться к разговору",
    topicLabel: "О чём будет разговор? (по желанию)",
    topicPlaceholder: "Например, планы на выходные. Можно ввести свою тему",
    topics: [
      "Знакомство",
      "Планы на выходные",
      "Путешествия",
      "Работа",
      "Семейный разговор",
      "Учебная консультация",
      "Финансовая помощь",
      "Регистрация на курсы",
      "Академическая успеваемость",
      "Требования к выпуску",
    ],
    joinInvitation: "Присоединиться по приглашению",
    copyInvite: "Копировать ссылку",
    inviteCopied: "Ссылка скопирована",
    inviteLink: "Ссылка-приглашение",
    prepLabel: "Перед разговором",
    prepNote: "Подборка слов по теме. В разговоре могут встретиться другие слова.",
    listen: "Слушать",
  },
  uz: {
    appName: "Call Bridge",
    conversationMode: "Suhbat",
    liveMode: "Jonli subtitrlar",
    tagline: "Har kim o\u02bbz tilida gapiradi. Hamma bir-birini tushunadi.",
    sub: "Ilova va roʻyxatdan oʻtish shart emas. Havola yoki xona kodini ulashing.",
    newCall: "Yangi suhbat",
    haveCode: "Yoki kod bilan qo\u02bbshiling",
    yourName: "Ismingiz",
    yourLanguage: "Tilingiz",
    start: "Suhbatni boshlash",
    join: "Qo\u02bbshilish",
    codeLabel: "Suhbat kodi",
    codePlaceholder: "K4M2",
    copy: "Havolani nusxalash",
    copied: "Nusxalandi",
    hold: "Bosib turing va gapiring",
    speaking: "Gapiring — tugatgach qo\u02bbyib yuboring",
    sending: "Tarjima qilinmoqda…",
    waiting: "Boshqalar qo\u02bbshilishini kutyapmiz",
    nobodyYet: "Tugmani bosib turing va gapiring.",
    endCall: "Yakunlash va xulosa olish",
    recapTitle: "Suhbat xulosasi",
    recapWorking: "Xulosa tayyorlanmoqda…",
    micDenied: "Mikrofon bloklangan. Brauzer sozlamalarida ruxsat bering va sahifani yangilang.",
    people: "Ishtirokchilar",
    copyRecap: "Nusxalash",
    recapCopied: "Nusxalandi",
    recapFor: "Saqlab qo\u02bbyish yoki yuborish uchun",
    speakingSuffix: "gapirmoqda",
    reviewTitle: "Suhbatdagi so\u02bblar",
    reviewHint: "Ma\u02bcnosini ko\u02bbrish uchun kartani bosing.",
    tapReveal: "Ma\u02bcnosini ko\u02bbrish uchun bosing",
    knew: "Bilaman",
    notYet: "Hali yo\u02bbq",
    reviewScore: "Siz {total} tadan {n} tasini bildingiz",
    reviewAgain: "Qayta ko\u02bbrib chiqish",
    saveVocabulary: "Soʻzlarni keyin uchun saqlash",
    vocabularySaved: "Soʻzlar shu brauzerda saqlandi.",
    vocabularyError: "Bu brauzerda saqlangan soʻzlarga kirib boʻlmadi.",
    savedVocabulary: "Saqlangan soʻzlar",
    closeVocabulary: "Saqlangan soʻzlarni yashirish",
    emptyVocabulary: "Suhbatdagi soʻzlarni shu yerda takrorlash uchun saqlang.",
    clearVocabulary: "Saqlangan soʻzlarni oʻchirish",
    confirmClearVocabulary: "Shu til uchun saqlangan soʻzlar oʻchirilsinmi?",
    backToCall: "Suhbatga qaytish",
    topicLabel: "Suhbat nima haqida? (ixtiyoriy)",
    topicPlaceholder: "Masalan, dam olish kunlari rejalari yoki oʻz mavzuingiz",
    topics: [
      "Tanishuv",
      "Dam olish kunlari rejalari",
      "Sayohat",
      "Ish",
      "Oilaviy suhbat",
      "Oʻqish boʻyicha maslahat",
      "Moliyaviy yordam",
      "Kurslarga yozilish",
      "Akademik holat",
      "Bitirish talablari",
    ],
    joinInvitation: "Taklif orqali qoʻshilish",
    copyInvite: "Taklif havolasini nusxalash",
    inviteCopied: "Taklif havolasi nusxalandi",
    inviteLink: "Taklif havolasi",
    prepLabel: "Suhbatdan oldin",
    prepNote: "Mavzuga oid soʻzlar. Suhbatda boshqa soʻzlar ham ishlatilishi mumkin.",
    listen: "Tinglash",
  },
};
