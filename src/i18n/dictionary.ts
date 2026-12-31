import type {
  ApiErrorCode,
  ConfidenceLevel,
  DataSource,
  EvaluationVerdict,
  Lang,
  ParserErrorCode,
  UserGeminiModel,
} from "@/types";

export interface Dictionary {
  appName: string;
  tagline: string;
  tabs: {
    movieCheck: string;
    tasteProfile: string;
    history: string;
  };
  dataMenu: string;
  updateExport: string;
  updateExportMenu: string;
  clearData: string;
  confirmClear: string;
  cancel: string;
  switchToLight: string;
  switchToDark: string;
  privacyBadge: string;
  tmdbAttribution: string;
  footer: {
    developedBy: string;
    toolsHeading: string;
    subtitleStudioName: string;
    subtitleStudioDesc: string;
    cineHarvestName: string;
    cineHarvestDesc: string;
    githubLabel: string;
  };
  onboarding: {
    eyebrow: string;
    title: string;
    subtitle: string;
    dropTitle: string;
    dropSubtitle: string;
    browseButton: string;
    maxSizeNote: string;
    acceptedFormats: string;
    guideToggle: string;
    guideSteps: {
      title: string;
      description: string;
    }[];
    guideSources: Record<
      DataSource,
      {
        label: string;
        steps: {
          title: string;
          description: string;
        }[];
      }
    >;
    parsingStatus: string;
    analyzingStatus: string;
    analyzingSubtitle: string;
    backToDashboard: string;
    retryProfile: string;
    parsedPreview: string;
    watchedLabel: string;
    ratedLabel: string;
    reviewsLabel: string;
    thumbsUpLabel: string;
    thumbsDownLabel: string;
    sourcesLabel: string;
    previewEyebrow: string;
    previewTitle: string;
    previewVerdict: string;
    previewHeadline: string;
    previewMatch: string;
    previewRisk: string;
  };
  search: {
    heading: string;
    subheading: string;
    placeholder: string;
    placeholderCompact: string;
    searching: string;
    noResults: string;
    evaluating: string;
    evaluatingHint: string;
    evaluatingSteps: string[];
    alreadyWatched: string;
    ratedAs: string;
    onWatchlist: string;
    clearSearch: string;
    tmdbRating: string;
    evaluateNow: string;
  };
  verdict: {
    compatibilityScore: string;
    whyItMatches: string;
    potentialDealbreakers: string;
    historyComparisons: string;
    bestMoodToWatch: string;
    copyVerdict: string;
    copied: string;
    director: string;
    writers: string;
    cast: string;
    genres: string;
    languages: string;
    countries: string;
    noDealbreakersNote: string;
    noComparisonsNote: string;
    verdictLabels: Record<EvaluationVerdict, string>;
    verdictLabelForCopy: string;
  };
  profile: {
    heading: string;
    tabDna: string;
    tabStats: string;
    summaryTitle: string;
    confidenceLabel: string;
    confidenceLevels: Record<ConfidenceLevel, string>;
    corePreferences: string;
    dealbreakers: string;
    emotionalDrivers: string;
    signatureFilms: string;
    signatureHigh: string;
    signatureLow: string;
    regenerateInLang: string;
    regenerating: string;
    languageMismatchNotice: string;
    stats: {
      totalWatched: string;
      totalRated: string;
      averageRating: string;
      reviews: string;
      rewatches: string;
      watchlist: string;
      likes: string;
      ratingDistribution: string;
      decadeBreakdown: string;
      filmsCount: string;
      avgShort: string;
      noRatingsChart: string;
      noDecadeData: string;
      sourceLabel: string;
      sources: Record<DataSource, string>;
      thumbsUp: string;
      thumbsDown: string;
      binaryFeedbackTitle: string;
      binaryOnlyNote: string;
    };
  };
  history: {
    heading: string;
    empty: string;
    clearItem: string;
    clearAll: string;
  };
  parserErrors: Record<ParserErrorCode, string>;
  apiErrors: Record<ApiErrorCode, string>;
  byok: {
    buttonLabel: string;
    activeShort: string;
    title: string;
    subtitle: string;
    limitReachedTitle: string;
    limitReachedBody: string;
    dailyQuotaTitle: string;
    analyzeQuotaLabel: string;
    evaluateQuotaLabel: string;
    resetsDailyNote: string;
    activeStatusTitle: string;
    activeStatusNote: string;
    inputLabel: string;
    inputPlaceholder: string;
    showKey: string;
    hideKey: string;
    saveButton: string;
    removeButton: string;
    closeButton: string;
    privacyNote: string;
    getFreeKeyLink: string;
    modelSectionLabel: string;
    modelSectionHint: string;
    tierFree: string;
    tierFreeOrPaid: string;
    tierPaid: string;
    models: Record<
      UserGeminiModel,
      {
        label: string;
        description: string;
        tier: "free" | "free_or_paid" | "paid";
      }
    >;
  };
}

const en: Dictionary = {
  appName: "Raccorda",
  tagline: "Editorial Cinematic Taste Evaluator",
  tabs: {
    movieCheck: "Movie Check",
    tasteProfile: "Taste Profile",
    history: "History",
  },
  dataMenu: "Data & Export",
  updateExport: "Update Export",
  updateExportMenu: "Update Export (.zip/.csv)",
  clearData: "Clear Data",
  confirmClear: "Confirm clear?",
  cancel: "Cancel",
  switchToLight: "Switch to light mode",
  switchToDark: "Switch to dark mode",
  privacyBadge: "Parsed 100% locally in your browser — raw ZIP files never leave your device.",
  tmdbAttribution: "This product uses the TMDB API but is not endorsed or certified by TMDB.",
  footer: {
    developedBy: "Developed by",
    toolsHeading: "Cinema Tools",
    subtitleStudioName: "Subtitle Studio",
    subtitleStudioDesc:
      "Translate movie and TV subtitle files with deep understanding of story and dialogue.",
    cineHarvestName: "CineHarvest",
    cineHarvestDesc:
      "Automate extracting movie and TV series titles from public and private Google Collections.",
    githubLabel: "GitHub",
  },
  onboarding: {
    eyebrow: "Local-First Film Analysis",
    title: "Decode your film taste before your next watch",
    subtitle:
      "Import your Letterboxd, IMDb, or Google Takeout export to build an objective taste profile, then evaluate any movie for fit, friction points, and history matches.",
    dropTitle: "Drop your Letterboxd, IMDb, or Google Takeout export here",
    dropSubtitle: "Supports .zip, .csv (Letterboxd / IMDb), or .json (Google Takeout — multi-select enabled).",
    browseButton: "Choose Files",
    maxSizeNote: "Max total file size: 5 MB",
    acceptedFormats: "Auto-detects Letterboxd, IMDb & Google Takeout • Whitelisted local parsing only",
    guideToggle: "How to export your data (Letterboxd · IMDb · Google Takeout)",
    guideSteps: [
      {
        title: "Open Letterboxd Settings",
        description: "Sign in on letterboxd.com, hover over your profile name, and open Settings.",
      },
      {
        title: "Go to Data",
        description: "Select the Data tab, then click Export Your Data to generate your archive.",
      },
      {
        title: "Upload the .zip file",
        description: "Download the zip file and drop it straight into the zone above—no unzipping needed.",
      },
    ],
    guideSources: {
      letterboxd: {
        label: "Letterboxd",
        steps: [
          {
            title: "Open Letterboxd Settings",
            description: "Sign in on letterboxd.com and open Settings from your profile menu.",
          },
          {
            title: "Export Your Data",
            description: "Go to Settings → Data → Export Your Data to download your .zip archive.",
          },
          {
            title: "Upload the .zip or .csv",
            description: "Drop the .zip directly above (or upload ratings.csv / watched.csv).",
          },
        ],
      },
      imdb: {
        label: "IMDb",
        steps: [
          {
            title: "Open Your IMDb Ratings",
            description: "Sign in on imdb.com and open Your Ratings (and optionally Your Watchlist).",
          },
          {
            title: "Export CSV",
            description: "Click the Export button to download ratings.csv (1–10 scale is auto-converted).",
          },
          {
            title: "Upload the .csv file",
            description: "Drop ratings.csv here—TV series are filtered out automatically when movies exist.",
          },
        ],
      },
      google_takeout: {
        label: "Google Takeout",
        steps: [
          {
            title: "Open Google Takeout",
            description: "Visit takeout.google.com and deselect all products first.",
          },
          {
            title: "Select Google Search / Media Activity",
            description: "Export your Media / Watchlist activity JSON files (Thumbs Ratings & Watched).",
          },
          {
            title: "Upload the .json files together",
            description: "Select both the ratings and watched .json files together (or drop the .zip).",
          },
        ],
      },
    },
    parsingStatus: "Reading export locally...",
    analyzingStatus: "Building your Cinematic Taste Profile...",
    analyzingSubtitle:
      "Analyzing your favorites, high/low ratings, rewatches, and review patterns.",
    backToDashboard: "Back to dashboard",
    retryProfile: "Retry analysis",
    parsedPreview: "Export summary ready locally",
    watchedLabel: "Watched",
    ratedLabel: "Rated",
    reviewsLabel: "Reviews",
    thumbsUpLabel: "Thumbs Up",
    thumbsDownLabel: "Thumbs Down",
    sourcesLabel: "Supported exports",
    previewEyebrow: "Sample Verdict",
    previewTitle: "Prisoners",
    previewVerdict: "Strong Match",
    previewHeadline:
      "Tightly wound moral thriller that matches your preference for high-stakes character tension.",
    previewMatch:
      "Relentless pacing & moral ambiguity aligned with your top-rated thrillers.",
    previewRisk: "153m runtime and bleak atmosphere require full focus.",
  },
  search: {
    heading: "Check a Movie",
    subheading: "Search any film via TMDB to evaluate fit, friction points, and history matches.",
    placeholder: "Search movie title (e.g., Dune: Part Two, Parasite)...",
    placeholderCompact: "Search another movie...",
    searching: "Searching TMDB...",
    noResults: "No matching movies found.",
    evaluating: "Evaluating compatibility against your taste...",
    evaluatingHint: "Checking director, tone, pacing, keywords, and your lowest-rated triggers.",
    evaluatingSteps: [
      "Inspecting director, tone & pacing...",
      "Cross-referencing your highest-rated favorites...",
      "Checking dealbreakers against your lowest ratings...",
      "Drafting your compatibility verdict...",
    ],
    alreadyWatched: "Already watched",
    ratedAs: "Rated",
    onWatchlist: "On your watchlist",
    clearSearch: "Clear search",
    tmdbRating: "TMDB",
    evaluateNow: "Evaluate",
  },
  verdict: {
    compatibilityScore: "Compatibility Score",
    whyItMatches: "Why It Matches",
    potentialDealbreakers: "Potential Dealbreakers",
    historyComparisons: "Compared to Your History",
    bestMoodToWatch: "Best Mood & Context",
    copyVerdict: "Copy Verdict",
    copied: "Copied",
    director: "Director",
    writers: "Writers",
    cast: "Top Cast",
    genres: "Genres",
    languages: "Language",
    countries: "Country",
    noDealbreakersNote: "No strong dealbreakers flagged from your rating history.",
    noComparisonsNote: "No direct anchor comparisons returned for this film.",
    verdictLabels: {
      strong_match: "Strong Match",
      worth_watching: "Worth Watching",
      mixed_risk: "Mixed Risk",
      likely_skip: "Likely Skip",
    },
    verdictLabelForCopy: "Verdict",
  },
  profile: {
    heading: "Taste Profile",
    tabDna: "Cinematic DNA",
    tabStats: "Library Stats",
    summaryTitle: "Profile Summary",
    confidenceLabel: "Confidence",
    confidenceLevels: {
      high: "High",
      medium: "Medium",
      low: "Low",
    },
    corePreferences: "Core Preferences",
    dealbreakers: "Known Dealbreakers",
    emotionalDrivers: "Emotional Drivers",
    signatureFilms: "Signature Anchor Films",
    signatureHigh: "High Anchor",
    signatureLow: "Low Anchor",
    regenerateInLang: "Generate English Profile",
    regenerating: "Generating profile...",
    languageMismatchNotice:
      "Your current profile was generated in Arabic. Generate an English version for native phrasing.",
    stats: {
      totalWatched: "Total Watched",
      totalRated: "Total Rated",
      averageRating: "Average Rating",
      reviews: "Reviews",
      rewatches: "Rewatches",
      watchlist: "Watchlist",
      likes: "Liked Films",
      ratingDistribution: "Rating Distribution (0.5 – 5.0)",
      decadeBreakdown: "Decade Breakdown",
      filmsCount: "films",
      avgShort: "avg",
      noRatingsChart: "No numerical ratings found in this export.",
      noDecadeData: "No release year data available.",
      sourceLabel: "Source file",
      sources: {
        letterboxd: "Letterboxd",
        imdb: "IMDb",
        google_takeout: "Google Takeout",
      },
      thumbsUp: "Thumbs Up",
      thumbsDown: "Thumbs Down",
      binaryFeedbackTitle: "Binary Feedback (Thumbs Up vs. Thumbs Down)",
      binaryOnlyNote:
        "Google Takeout provides binary likes/dislikes instead of a 0.5–5.0 star scale, and omits release years.",
    },
  },
  history: {
    heading: "Recent Evaluations",
    empty: "Movies you evaluate will be saved locally here for instant recall.",
    clearItem: "Remove",
    clearAll: "Clear history",
  },
  parserErrors: {
    FILE_TOO_LARGE: "File exceeds the 5 MB limit. Please upload a smaller Letterboxd export or a single CSV.",
    UNSUPPORTED_FILE_TYPE: "Unsupported file type. Please upload a .zip, .csv, or .json file.",
    CORRUPTED_ZIP: "Could not read this .zip archive. Try re-exporting from Letterboxd.",
    INVALID_CSV_FORMAT: "This CSV does not match expected Letterboxd or IMDb columns.",
    INVALID_JSON_FORMAT:
      "This JSON file is invalid or does not contain Google Takeout media entries (Search Query / Thumbs Rating).",
    NO_WATCHED_OR_RATINGS:
      "No usable ratings, watched titles, or thumbs feedback were found. Check your export file and try again.",
    ZIP_BOMB_LIMIT:
      "The extracted CSV data exceeded safe browser memory limits. Please upload ratings.csv directly.",
  },
  apiErrors: {
    MISSING_GEMINI_KEY:
      "GEMINI_API_KEY is missing on the server. Add it to .env.local (or Vercel Environment Variables) and restart.",
    MISSING_TMDB_KEY:
      "TMDB_API_KEY is missing on the server. Add it to .env.local (or Vercel Environment Variables) and restart.",
    RATE_LIMITED: "API rate limit reached. Wait a few seconds and try again.",
    DAILY_LIMIT_REACHED:
      "You've used your free daily allowance. Add your own free Gemini API key to keep going without limits.",
    INVALID_USER_GEMINI_KEY:
      "Your personal Gemini API key was rejected. Double-check it or remove it to use the free daily allowance.",
    AI_PARSE_ERROR: "The AI returned an incomplete or malformed response. Please retry.",
    BAD_REQUEST: "The request payload was invalid. Please try again.",
    TMDB_ERROR: "Could not fetch movie data from TMDB right now. Please try again.",
    INTERNAL_ERROR: "Something went wrong on the server. Please retry.",
  },
  byok: {
    buttonLabel: "API Key & Daily Quota",
    activeShort: "Key Active",
    title: "Gemini API Key",
    subtitle: "Use the free daily allowance or add your own free Gemini API key for unlimited evaluations.",
    limitReachedTitle: "Free daily limit reached",
    limitReachedBody:
      "You've used today's free allowance. You can continue right away with unlimited checks by adding your own free Gemini API key below.",
    dailyQuotaTitle: "Free daily allowance",
    analyzeQuotaLabel: "Taste profile analyses",
    evaluateQuotaLabel: "Movie evaluations",
    resetsDailyNote: "Resets automatically every day at 00:00 UTC.",
    activeStatusTitle: "Using your personal Gemini API key",
    activeStatusNote: "Daily limits are bypassed while your key is active.",
    inputLabel: "Your Gemini API key",
    inputPlaceholder: "AIzaSy...",
    showKey: "Show key",
    hideKey: "Hide key",
    saveButton: "Save key",
    removeButton: "Remove key",
    closeButton: "Close",
    privacyNote:
      "Stored only in your browser (localStorage). Sent only with your request and never saved or logged on our server.",
    getFreeKeyLink: "Get a free key from Google AI Studio",
    modelSectionLabel: "Model Selection",
    modelSectionHint: "Applies when using your personal Gemini API key.",
    tierFree: "Free",
    tierFreeOrPaid: "Free / Paid",
    tierPaid: "Paid",
    models: {
      "gemini-3.1-flash-lite": {
        label: "Gemini 3.1 Flash-Lite",
        description: "Fastest response with the highest free daily quota.",
        tier: "free",
      },
      "gemini-helium": {
        label: "Gemini Helium",
        description: "Balanced speed and sharper taste analysis on the free tier.",
        tier: "free",
      },
      "gemini-4-hydrogen": {
        label: "Gemini 4 Hydrogen",
        description: "Deeper multi-step reasoning for nuanced compatibility calls.",
        tier: "free_or_paid",
      },
      "gemini-4-neon": {
        label: "Gemini 4 Neon",
        description: "Highest analytical precision (requires billing in AI Studio).",
        tier: "paid",
      },
    },
  },
};

const ar: Dictionary = {
  appName: "Raccorda",
  tagline: "تحليل ذوقك السينمائي وتقييم توافق الأفلام",
  tabs: {
    movieCheck: "فحص فيلم",
    tasteProfile: "ملف ذوقي",
    history: "سجل التقييمات",
  },
  dataMenu: "البيانات والملف",
  updateExport: "تحديث الملف",
  updateExportMenu: "تحديث الملف (.zip/.csv)",
  clearData: "مسح البيانات",
  confirmClear: "تأكيد المسح؟",
  cancel: "إلغاء",
  switchToLight: "التبديل إلى الوضع الفاتح",
  switchToDark: "التبديل إلى الوضع الداكن",
  privacyBadge: "تتم معالجة الملف محلياً بالكامل داخل متصفحك — لا يتم رفع ملف ZIP إلى أي خادم.",
  tmdbAttribution: "يستخدم هذا المنتج واجهة TMDB API، ولكنه غير معتمد أو مصدّق عليه من قِبل TMDB.",
  footer: {
    developedBy: "تطوير",
    toolsHeading: "أدوات سينمائية مفيدة",
    subtitleStudioName: "Subtitle Studio",
    subtitleStudioDesc:
      "ترجم ملفات ترجمة الأفلام والمسلسلات بفهم عميق للقصة والحوار.",
    cineHarvestName: "CineHarvest",
    cineHarvestDesc:
      "أداة لاستخراج عناوين الأفلام والمسلسلات تلقائياً من قوائم Google Collections وقوائم المشاهدة.",
    githubLabel: "GitHub",
  },
  onboarding: {
    eyebrow: "تحليل سينمائي محلي وآمن",
    title: "اكتشف ذوقك السينمائي قبل اختيار فيلمك القادم",
    subtitle:
      "استورد بياناتك من Letterboxd أو IMDb أو Google Takeout لبناء ملف ذوق موضوعي، ثم قيّم أي فيلم لمعرفة مدى توافقه ونقاط التلاقي والمخاطر المحتملة.",
    dropTitle: "اسحب ملف Letterboxd أو IMDb أو Google Takeout هنا",
    dropSubtitle: "يدعم .zip و .csv (من Letterboxd أو IMDb) و .json (من Google Takeout — يمكن اختيار عدة ملفات معاً).",
    browseButton: "اختيار الملفات",
    maxSizeNote: "الحد الأقصى لإجمالي الحجم: 5 MB",
    acceptedFormats: "يكتشف المصدر تلقائياً • تحليل محلي آمن داخل المتصفح فقط",
    guideToggle: "طريقة تصدير بياناتك (Letterboxd · IMDb · Google Takeout)",
    guideSteps: [
      {
        title: "افتح إعدادات Letterboxd",
        description: "سجل الدخول إلى letterboxd.com، ثم افتح قائمة Settings من حسابك.",
      },
      {
        title: "انتقل إلى قسم Data",
        description: "اختر تبويب Data، ثم اضغط على Export Your Data لتحميل الأرشيف.",
      },
      {
        title: "ارفع ملف .zip مباشرة",
        description: "حمّل الملف المضغوط وأفلته هنا مباشرة دون الحاجة لفك الضغط.",
      },
    ],
    guideSources: {
      letterboxd: {
        label: "Letterboxd",
        steps: [
          {
            title: "افتح إعدادات Letterboxd",
            description: "سجّل الدخول إلى letterboxd.com ثم افتح Settings من حسابك.",
          },
          {
            title: "صدّر بياناتك",
            description: "انتقل إلى Data ثم Export Your Data لتحميل أرشيف .zip.",
          },
          {
            title: "ارفع ملف .zip أو .csv",
            description: "أفلت الأرشيف مباشرة دون فك الضغط (أو ارفع ratings.csv).",
          },
        ],
      },
      imdb: {
        label: "IMDb",
        steps: [
          {
            title: "افتح تقييماتك في IMDb",
            description: "سجّل الدخول إلى imdb.com وانتقل إلى صفحة Your Ratings (أو Watchlist).",
          },
          {
            title: "صدّر ملف CSV",
            description: "اضغط زر Export لتحميل ratings.csv (سيتم تحويل مقياس 1–10 تلقائياً إلى 0.5–5.0).",
          },
          {
            title: "ارفع ملف .csv هنا",
            description: "تُستبعد المسلسلات تلقائياً عند وجود أفلام للحفاظ على دقة تحليل الذوق السينمائي.",
          },
        ],
      },
      google_takeout: {
        label: "Google Takeout",
        steps: [
          {
            title: "افتح Google Takeout",
            description: "انتقل إلى takeout.google.com ثم ألغِ تحديد جميع الخدمات أولاً.",
          },
          {
            title: "اختر سجل الوسائط والبحث",
            description: "صدّر ملفات JSON الخاصة بسجل المشاهدات والتقييمات (Thumbs Ratings & Watched).",
          },
          {
            title: "ارفع ملفات .json معاً",
            description: "اختر ملفي المشاهدات والتقييمات دفعة واحدة (أو أرشيف .zip).",
          },
        ],
      },
    },
    parsingStatus: "جاري قراءة الملف محلياً...",
    analyzingStatus: "جاري بناء ملف ذوقك السينمائي...",
    analyzingSubtitle:
      "يتم تحليل أفلامك المفضلة، التقييمات العالية والمنخفضة، إعادة المشاهدة، وأنماط المراجعات.",
    backToDashboard: "العودة للوحة التحكم",
    retryProfile: "إعادة المحاولة",
    parsedPreview: "تم تجهيز ملخص بياناتك محلياً",
    watchedLabel: "مشاهَد",
    ratedLabel: "مُقيَّم",
    reviewsLabel: "مراجعة",
    thumbsUpLabel: "إعجاب",
    thumbsDownLabel: "عدم إعجاب",
    sourcesLabel: "المصادر المدعومة",
    previewEyebrow: "معاينة نتيجة التقييم",
    previewTitle: "Prisoners",
    previewVerdict: "توافق قوي",
    previewHeadline:
      "إثارة نفسية محكمة ذات ثقل أخلاقي تتطابق مع تفضيلك للتوتر الشخصي عالي المخاطر.",
    previewMatch:
      "إيقاع متصاعد وغموض أخلاقي يتماشى مع أعلى أفلام الإثارة تقييماً لديك.",
    previewRisk: "مدة 153 دقيقة وأجواء قاتمة تتطلب تركيزاً كاملاً.",
  },
  search: {
    heading: "افحص فيلماً",
    subheading: "ابحث عن أي فيلم عبر TMDB لمعرفة مدى ملاءمته لذوقك ومقارنته بتاريخ مشاهداتك.",
    placeholder: "ابحث باسم الفيلم (مثال: Dune: Part Two، Parasite)...",
    placeholderCompact: "ابحث عن فيلم آخر...",
    searching: "جاري البحث في TMDB...",
    noResults: "لم يتم العثور على أفلام مطابقة.",
    evaluating: "جاري تقييم التوافق مع ذوقك...",
    evaluatingHint: "يتم فحص المخرج، النبرة، الإيقاع، الكلمات المفتاحية، ومسببات النفور في تقييماتك المنخفضة.",
    evaluatingSteps: [
      "فحص أسلوب المخرج والنبرة والإيقاع...",
      "مقارنة الفيلم مع أعمالك الأعلى تقييماً...",
      "التحقق من نقاط النفور في تقييماتك المنخفضة...",
      "صياغة درجة التوافق والحكم النهائي...",
    ],
    alreadyWatched: "شاهدته مسبقاً",
    ratedAs: "تقييمك",
    onWatchlist: "في قائمة المشاهدة",
    clearSearch: "مسح البحث",
    tmdbRating: "TMDB",
    evaluateNow: "تقييم",
  },
  verdict: {
    compatibilityScore: "درجة التوافق",
    whyItMatches: "لماذا قد يناسبك",
    potentialDealbreakers: "مخاطر ونقاط نفور محتملة",
    historyComparisons: "مقارنة بتاريخك السينمائي",
    bestMoodToWatch: "أنسب مزاج وسياق للمشاهدة",
    copyVerdict: "نسخ التقييم",
    copied: "تم النسخ",
    director: "الإخراج",
    writers: "الكتابة",
    cast: "أبرز الأبطال",
    genres: "التصنيفات",
    languages: "اللغة",
    countries: "الدولة",
    noDealbreakersNote: "لم تظهر نقاط نفور واضحة مقارنة بتاريخ تقييماتك.",
    noComparisonsNote: "لم تُرجع مقارنات مباشرة من سجل أفلامك لهذا العنوان.",
    verdictLabels: {
      strong_match: "توافق قوي",
      worth_watching: "يستحق المشاهدة",
      mixed_risk: "مخاطرة متوسطة",
      likely_skip: "الأرجح تخطيه",
    },
    verdictLabelForCopy: "الحكم",
  },
  profile: {
    heading: "ملف الذوق السينمائي",
    tabDna: "الحمض السينمائي",
    tabStats: "إحصائيات المكتبة",
    summaryTitle: "ملخص الهوية السينمائية",
    confidenceLabel: "مستوى الثقة",
    confidenceLevels: {
      high: "مرتفع",
      medium: "متوسط",
      low: "منخفض",
    },
    corePreferences: "التفضيلات الأساسية",
    dealbreakers: "مسببات النفور المؤكدة",
    emotionalDrivers: "المحركات العاطفية والفنية",
    signatureFilms: "أفلام مرجعية تحدد ذوقك",
    signatureHigh: "مرجع إيجابي",
    signatureLow: "مرجع سلبي",
    regenerateInLang: "إنشاء نسخة عربية للملف",
    regenerating: "جاري الإنشاء...",
    languageMismatchNotice:
      "تم إنشاء هذا الملف باللغة الإنجليزية. يمكنك إنشاء نسخة عربية لصياغة أكثر طبيعية.",
    stats: {
      totalWatched: "إجمالي المشاهدات",
      totalRated: "الأفلام المُقيَّمة",
      averageRating: "متوسط التقييم",
      reviews: "المراجعات",
      rewatches: "إعادة المشاهدة",
      watchlist: "قائمة المشاهدة",
      likes: "الأفلام المعجب بها",
      ratingDistribution: "توزيع التقييمات (0.5 – 5.0)",
      decadeBreakdown: "التوزيع حسب العقود",
      filmsCount: "فيلم",
      avgShort: "متوسط",
      noRatingsChart: "لا توجد تقييمات رقمية في هذا الملف.",
      noDecadeData: "لا توجد بيانات كافية لسنوات الإصدار.",
      sourceLabel: "الملف المصدر",
      sources: {
        letterboxd: "Letterboxd",
        imdb: "IMDb",
        google_takeout: "Google Takeout",
      },
      thumbsUp: "أعجبني",
      thumbsDown: "لم يعجبني",
      binaryFeedbackTitle: "التقييمات الثنائية (أعجبني مقابل لم يعجبني)",
      binaryOnlyNote:
        "بيانات Google Takeout توفر إعجاب/عدم إعجاب ثنائي بدون مقياس 0.5–5.0 وبدون سنوات الإصدار.",
    },
  },
  history: {
    heading: "التقييمات السابقة",
    empty: "الأفلام التي تفحصها تُحفظ محلياً هنا للعودة إليها فوراً.",
    clearItem: "حذف",
    clearAll: "مسح السجل",
  },
  parserErrors: {
    FILE_TOO_LARGE: "حجم الملف يتجاوز الحد المسموح (5 MB). يرجى رفع ملف أصغر أو ملف CSV مفرد.",
    UNSUPPORTED_FILE_TYPE: "نوع ملف غير مدعوم. يرجى رفع ملف .zip أو .csv أو .json.",
    CORRUPTED_ZIP: "تعذرت قراءة ملف .zip. حاول إعادة تصديره من Letterboxd.",
    INVALID_CSV_FORMAT: "ملف CSV لا يطابق أعمدة Letterboxd أو IMDb المتوقعة.",
    INVALID_JSON_FORMAT:
      "ملف JSON غير صالح أو لا يحتوي على بيانات وسائط Google Takeout (Search Query / Thumbs Rating).",
    NO_WATCHED_OR_RATINGS:
      "لم يتم العثور على تقييمات أو مشاهدات صالحة في الملف المرفوع. يرجى التحقق والمحاولة مجدداً.",
    ZIP_BOMB_LIMIT:
      "تجاوز حجم الملفات المستخرجة الحد الآمن للذاكرة. يرجى رفع ملف ratings.csv مباشرة.",
  },
  apiErrors: {
    MISSING_GEMINI_KEY:
      "مفتاح GEMINI_API_KEY غير مضبوط على الخادم. أضفه إلى .env.local (أو إعدادات Vercel) وأعد التشغيل.",
    MISSING_TMDB_KEY:
      "مفتاح TMDB_API_KEY غير مضبوط على الخادم. أضفه إلى .env.local (أو إعدادات Vercel) وأعد التشغيل.",
    RATE_LIMITED: "تم الوصول إلى حد الطلبات المؤقت. انتظر قليلاً ثم حاول مجدداً.",
    DAILY_LIMIT_REACHED:
      "استهلكت تجربتك المجانية اليوم. يمكنك المتابعة بلا حدود بإدخال مفتاح Gemini المجاني الخاص بك.",
    INVALID_USER_GEMINI_KEY:
      "تم رفض مفتاح Gemini الشخصي الذي أدخلته. تحقق من صحته أو احذفه للعودة إلى الحصة المجانية.",
    AI_PARSE_ERROR: "أرجع نموذج الذكاء الاصطناعي استجابة غير مكتملة. يرجى إعادة المحاولة.",
    BAD_REQUEST: "الطلب غير صالح. يرجى المحاولة مرة أخرى.",
    TMDB_ERROR: "تعذر جلب بيانات الفيلم من TMDB حالياً. يرجى المحاولة لاحقاً.",
    INTERNAL_ERROR: "حدث خطأ غير متوقع في الخادم. يرجى إعادة المحاولة.",
  },
  byok: {
    buttonLabel: "مفتاح API والحصة اليومية",
    activeShort: "مفتاحك فعّال",
    title: "مفتاح Gemini API",
    subtitle: "يمكنك استخدام الحصة المجانية اليومية أو إضافة مفتاح Gemini المجاني الخاص بك للمتابعة بلا حدود.",
    limitReachedTitle: "انتهت حصتك المجانية لليوم",
    limitReachedBody:
      "استهلكت تجربتك المجانية اليوم — يمكنك المتابعة بلا حدود بإدخال مفتاح Gemini المجاني الخاص بك (يُحفظ في متصفحك فقط ولا يُخزّن على الخادم).",
    dailyQuotaTitle: "الحصة المجانية المتبقية اليوم",
    analyzeQuotaLabel: "تحليل ملف الذوق",
    evaluateQuotaLabel: "تقييمات الأفلام",
    resetsDailyNote: "تُجدَّد الحصة تلقائياً كل يوم الساعة 00:00 بتوقيت UTC.",
    activeStatusTitle: "تستخدم حالياً مفتاح Gemini الخاص بك",
    activeStatusNote: "الحد اليومي معطّل طالما أن مفتاحك فعّال.",
    inputLabel: "مفتاح Gemini API الخاص بك",
    inputPlaceholder: "AIzaSy...",
    showKey: "إظهار المفتاح",
    hideKey: "إخفاء المفتاح",
    saveButton: "حفظ المفتاح",
    removeButton: "حذف المفتاح",
    closeButton: "إغلاق",
    privacyNote:
      "يُحفظ في متصفحك فقط (localStorage). يُرسل مع طلبك فقط ولا يُخزَّن أو يُسجَّل على الخادم أبداً.",
    getFreeKeyLink: "احصل على مفتاح مجاني من Google AI Studio",
    modelSectionLabel: "اختيار النموذج",
    modelSectionHint: "يُطبَّق فقط عند استخدام مفتاح Gemini API الشخصي.",
    tierFree: "مجاني",
    tierFreeOrPaid: "مجاني / مدفوع",
    tierPaid: "مدفوع",
    models: {
      "gemini-3.1-flash-lite": {
        label: "Gemini 3.1 Flash-Lite",
        description: "الأسرع استجابة والأكثر توفيراً للحصة المجانية اليومية.",
        tier: "free",
      },
      "gemini-helium": {
        label: "Gemini Helium",
        description: "متوازن بين السرعة ودقة التحليل على الطبقة المجانية.",
        tier: "free",
      },
      "gemini-4-hydrogen": {
        label: "Gemini 4 Hydrogen",
        description: "استنتاج أعمق وربط منطقي أفضل لتقييم التوافق بدقة.",
        tier: "free_or_paid",
      },
      "gemini-4-neon": {
        label: "Gemini 4 Neon",
        description: "أعلى دقة تحليلية ونقدية (يتطلب تفعيل الفوترة في AI Studio).",
        tier: "paid",
      },
    },
  },
};

export function getDictionary(lang: Lang): Dictionary {
  return lang === "ar" ? ar : en;
}
