/* BriefReady brief engine — deterministic, no network, runs in browser AND Node.
 * Rule: CODE decides status. Nothing becomes "Confirmed" unless a verbatim quote
 * from the original request backs it (the Assumption Firewall / grounding gate).
 * Any AI suggestion must pass gate() before it can touch the brief.            */
(function (root) {
  'use strict';

  // ---------- decision slots (what a buildable brief must settle) ----------
  const SLOTS = [
    { id: 'type',      label: 'Project type',           pri: 1, w: 8,  q: 'What exactly are we building — a website, a mobile app, an online store, something else?' },
    { id: 'scope',     label: 'Pages / screens',        pri: 1, w: 12, q: 'How many pages or screens are needed, and what are they called (e.g. Home, About, Contact)?' },
    { id: 'features',  label: 'Features',               pri: 1, w: 12, q: 'Which features must work on day one (e.g. contact form, booking, payments, login)?' },
    { id: 'deadline',  label: 'Deadline',               pri: 1, w: 12, q: 'What is the exact delivery date, and is it a hard launch date or a target?' },
    { id: 'content',   label: 'Content owner',          pri: 1, w: 10, q: 'Who will provide the text, photos and logo — you, or should we create them?' },
    { id: 'done',      label: 'Definition of done',     pri: 1, w: 10, q: 'How will we both know the project is finished — who approves it and against what checklist?' },
    { id: 'budget',    label: 'Budget',                 pri: 1, w: 9,  q: 'What budget range have you set for this project?' },
    { id: 'platform',  label: 'Platforms / devices',    pri: 2, w: 6,  q: 'Which devices must it work on — phones, desktops, iOS, Android?' },
    { id: 'design',    label: 'Design & branding',      pri: 2, w: 6,  q: 'Do you have brand colours, a logo or reference designs we must follow?' },
    { id: 'tech',      label: 'Hosting / domain / tech',pri: 2, w: 5,  q: 'Do you already have a domain and hosting, or a platform you want (WordPress, Shopify, custom)?' },
    { id: 'audience',  label: 'Audience',               pri: 2, w: 4,  q: 'Who is the main audience, and what should they do on it?' },
    { id: 'approver',  label: 'Decision maker',         pri: 2, w: 3,  q: 'Who gives final approval on design and launch?' },
    { id: 'revisions', label: 'Revisions',              pri: 3, w: 2,  q: 'How many rounds of revisions are included?' },
    { id: 'support',   label: 'Support after launch',   pri: 3, w: 1,  q: 'Do you need maintenance or support after launch, and for how long?' }
  ];
  const SLOT = Object.fromEntries(SLOTS.map(s => [s.id, s]));

  // ---------- vague-term dictionary (term → why it is unclear + what to ask) ----------
  const V = (terms, slot, why, q) => ({ terms, slot, why, q });
  const VAGUE = [
    V(['modern', 'contemporary', 'trendy', 'fresh look', 'latest', 'आधुनिक', 'मॉडर्न', 'ट्रेंडी', 'नया लुक', 'फ्रेश', 'स्टाइलिश', 'स्टायलिश', 'नई तरह की', 'नवीन पद्धतीची', 'நவீன', 'நவீனமான', 'மாடர்ன்', 'আধুনিক', 'মডার্ন', 'আধুনিক ডিজাইনের', 'આધુનિક', 'મોર્ડન', 'મોડર્ન'], 'design', 'Means different things to different people.', 'Can you share 2–3 websites whose look you like, and what exactly you like about each?'),
    V(['simple', 'basic', 'minimal', 'minimalist', 'clean', 'simple sa', 'सिंपल', 'साधारण', 'सरल', 'बेसिक', 'साधा', 'साधं', 'सिंपल सा', 'साफ़-सुथरा', 'साफ सुथरा', 'क्लीन', 'सिंपल सी', 'सादा', 'सीधा-सादा', 'बेसिक सा', 'मिनिमल', 'साधी', 'साधे', 'சிம்பிள்', 'எளிய', 'எளிமையான', 'সিম্পল', 'সাধারণ', 'সাদামাটা', 'સિમ્પલ', 'સરળ', 'સાદી', 'સાદું'], 'scope', 'Does not fix the number of pages or features.', 'When you say "simple", how many pages and which features does that mean?'),
    V(['sleek', 'beautiful', 'attractive', 'nice', 'pretty', 'eye-catching', 'stunning', 'cool', 'fancy', 'premium', 'classy', 'sundar', 'accha', 'mast', 'badhiya', 'सुंदर', 'अच्छा', 'अच्छी', 'अच्छे', 'बढ़िया', 'बढिया', 'शानदार', 'आकर्षक', 'फैंसी', 'प्रीमियम', 'मस्त', 'छान', 'झकास', 'खूबसूरत', 'सुन्दर', 'झक्कास', 'धांसू', 'कमाल का', 'लाजवाब', 'अट्रैक्टिव', 'सुरेख', 'देखणी', 'देखणं', 'அழகான', 'அழகாக', 'கவர்ச்சிகரமான', 'நல்ல', 'சூப்பர்', 'সুন্দর', 'ভালো', 'আকর্ষণীয়', 'দারুণ', 'চমৎকার', 'સુંદર', 'સારી', 'સારું', 'આકર્ષક', 'મસ્ત', 'જોરદાર'], 'design', 'A taste word, not a checkable requirement.', 'What would make you say the design is right — a reference, colours, or a style to avoid?'),
    V(['professional', 'world-class', 'best', 'high quality', 'high-quality', 'top notch', 'top-notch', 'प्रोफेशनल', 'प्रोफ़ेशनल', 'बेहतरीन', 'सबसे अच्छा', 'वर्ल्ड क्लास', 'उत्तम', 'हाई क्वालिटी', 'टॉप क्लास', 'परफेक्ट', 'एकदम परफेक्ट', 'दर्जेदार', 'உயர்தர', 'சிறந்த', 'தரமான', 'ப்ரொபஷனல்', 'প্রফেশনাল', 'সেরা', 'উন্নত মানের', 'પ્રોફેશનલ', 'શ્રેષ્ઠ', 'ઉત્તમ'], 'done', 'Cannot be tested on delivery.', 'What specific standard should the finished work meet for you to approve it?'),
    V(['asap', 'quickly', 'quick', 'fast delivery', 'urgent', 'urgently', 'soon', 'right away', 'immediately', 'jaldi', 'jald', 'at the earliest', 'as soon as possible', 'जल्दी', 'जल्द', 'जल्द से जल्द', 'जितनी जल्दी हो सके', 'तुरंत', 'फ़ौरन', 'फौरन', 'लवकर', 'लगेच', 'अर्जेंट', 'लवकरात लवकर', 'फटाफट', 'झटपट', 'अर्जेंटली', 'जल्दी से जल्दी', 'तातडीने', 'ताबडतोब', 'लगेचच', 'சீக்கிரம்', 'விரைவில்', 'உடனே', 'அவசரமாக', 'তাড়াতাড়ি', 'শীঘ্রই', 'দ্রুত', 'এখনই', 'জরুরি', 'જલ્દી', 'ઝડપથી', 'તરત', 'તાત્કાલિક', 'અર્જન્ટ'], 'deadline', 'No date is stated.', 'What is the latest date this must be live, and why that date?'),
    V(['fast', 'speedy', 'lightning fast', 'blazing', 'तेज़', 'फास्ट', 'वेगवान', 'வேகமான', 'ઝડપી'], 'done', 'Performance target not measurable as written.', 'Is there a measurable speed target, e.g. page loads under 2 seconds on 4G?'),
    V(['user-friendly', 'user friendly', 'easy to use', 'intuitive', 'easy', 'आसान', 'यूज़र फ्रेंडली', 'यूजर फ्रेंडली', 'सोपे', 'सोपं', 'सोपी', 'चलाने में आसान', 'इस्तेमाल में आसान', 'वापरायला सोपी', 'सोप्पी', 'எளிதான', 'பயன்படுத்த எளிதான', 'সহজ', 'ব্যবহারবান্ধব', 'સહેલું', 'સહેલી'], 'done', 'Usability goal without a test.', 'Who must be able to do what, in how many steps, for it to count as easy to use?'),
    V(['cheap', 'affordable', 'low budget', 'low-budget', 'reasonable', 'budget-friendly', 'sasta', 'not too expensive', 'thoda kam', 'budget kam', 'kam budget', 'kam paise', 'tight budget', 'budget tight', 'limited budget', 'small budget', 'सस्ता', 'सस्ती', 'सस्ते', 'कम बजट', 'कम खर्च', 'कम पैसे', 'किफायती', 'किफ़ायती', 'स्वस्त', 'कमी बजेट', 'कमी खर्च', 'बजट कम', 'बजट थोड़ा कम', 'बजेट कमी', 'कम दाम', 'कम कीमत', 'कम पैसों में', 'सस्ते में', 'बजट फ्रेंडली', 'कमी पैशात', 'स्वस्तात', 'மலிவான', 'மலிவாக', 'குறைந்த பட்ஜெட்', 'குறைந்த செலவில்', 'সস্তা', 'সস্তায়', 'কম বাজেট', 'কম খরচে', 'સસ્તી', 'સસ્તું', 'ઓછું બજેટ', 'ઓછા ખર્ચે'], 'budget', 'No amount is stated.', 'What is the maximum you can spend, in rupees or dollars?'),
    V(['some', 'a few', 'few', 'several', 'many', 'a lot of', 'lots of', 'multiple', 'various', 'कुछ', 'थोड़े', 'कई', 'बहुत सारे', 'बहुत से', 'काही', 'बरेच', 'कई सारे', 'ढेर सारे', 'काफ़ी सारे', 'थोडे', 'अनेक', 'சில', 'பல', 'நிறைய', 'কিছু', 'অনেক', 'কয়েকটা', 'થોડા', 'ઘણા', 'કેટલાક'], 'scope', 'Quantity not specified.', 'Exactly how many do you need?'),
    V(['etc', 'and so on', 'and more', 'stuff like that', 'things like that', 'whatever', 'everything', 'all features', 'all the features', 'and all', 'वगैरह', 'वगैरा', 'आदि', 'इत्यादि', 'सब कुछ', 'सगळं', 'वगैरे', 'और भी बहुत कुछ', 'बाकी सब', 'सगळं काही', 'इत्यादी', 'போன்றவை', 'முதலியன', 'எல்லாம்', 'ইত্যাদি', 'সবকিছু', 'વગેરે', 'બધું જ'], 'features', 'Open-ended list — scope can grow without limit.', 'Please list every item you expect; anything not listed will be quoted separately.'),
    V(['make it pop', 'site pop', 'it pop', 'go viral', 'viral', 'wow factor', 'work your magic', 'your magic', 'like a movie', 'add more stuff', 'more stuff', 'धमाकेदार', 'वायरल', 'जलवा'], 'design', 'An effect, not a requirement — it cannot be checked on delivery.', 'What should a visitor feel or do in the first 10 seconds? Please share 2–3 examples you like.'),
    V(["know it when i see it", "know it when I see", "i dont know what i want", "i don't know what i want", 'not sure what i want', 'देखकर बताऊंगा', 'देख के बताऊंगा', 'देखकर बताएंगे', 'बघून सांगतो', 'देख कर बता देंगे', 'पाहून सांगतो', 'பார்த்து சொல்கிறேன்', 'দেখে বলব', 'જોઈને કહીશ'], 'done', 'Approval has no criteria — the project cannot be finished on a checklist.', 'Before we start, which 3 things must the finished work do for you to approve it?'),
    V(['budget not an issue', 'budget is not an issue', 'money is not an issue', 'discuss price later', 'price later', 'same budget as last time', 'same budget', 'बजट की चिंता नहीं', 'पैसे की चिंता नहीं', 'पैसों की कोई दिक्कत नहीं', 'पैसे बाद में', 'बजेटची काळजी नाही', 'पैसे की कोई दिक्कत नहीं', 'पैसे की दिक्कत नहीं', 'पैसों की चिंता नहीं', 'बजट की कोई चिंता नहीं', 'बजेटची चिंता नाही', 'budget flexible', 'flexible budget', 'budget is flexible', 'पैसा कोई मुद्दा नहीं', 'पैशांची अडचण नाही', 'பட்ஜெட் பிரச்சனை இல்லை', 'বাজেট কোনো সমস্যা নয়', 'বাজেটের চিন্তা নেই', 'બજેટની ચિંતા નથી'], 'budget', 'No number is stated.', 'What budget range should I plan for, as a number?'),
    V(['timeline flexible', 'flexible timeline', 'no rush', 'whenever', 'कोई जल्दी नहीं', 'जब भी हो', 'घाई नाही', 'आराम से', 'कोई हड़बड़ी नहीं', 'आरामात करा', 'அவசரம் இல்லை', 'তাড়া নেই', 'કોઈ ઉતાવળ નથી'], 'deadline', 'No date is stated.', 'Is there any date it must be live by, even a rough one?'),
    V(['standard', 'normal', 'usual', 'typical', 'regular', 'नॉर्मल', 'सामान्य', 'स्टैंडर्ड', 'नॉर्मल सा', 'சாதாரண', 'સામાન્ય'], 'features', 'Assumes a shared default that may not exist.', 'What do you consider "standard" here — please list it.'),
    V(['scalable', 'secure', 'robust', 'future-proof', 'flexible', 'dynamic', 'सुरक्षित', 'स्केलेबल', 'मजबूत', 'பாதுகாப்பான', 'নিরাপদ', 'સુરક્ષિત'], 'tech', 'Technical goal without a measurable target.', 'What scale or security requirement should we design for (users, data, compliance)?'),
    V(['engaging', 'interactive', 'unique', 'creative', 'innovative', 'pop', 'wow', 'stand out', 'अनोखा', 'अनोखी', 'यूनिक', 'क्रिएटिव', 'क्रिएटिव्ह', 'इंटरैक्टिव', 'हटके', 'जबरदस्त', 'ज़बरदस्त', 'अलग हटके', 'कुछ अलग', 'वेगळं', 'தனித்துவமான', 'கிரியேட்டிவ்', 'ইউনিক', 'ক্রিয়েটিভ', 'યુનિક', 'ક્રિએટિવ', 'હટકે'], 'design', 'An outcome feeling, not a feature.', 'What specific interaction or element would make it feel that way to you?'),
    V(['seo friendly', 'seo-friendly', 'good seo', 'rank on google'], 'features', 'SEO scope undefined.', 'Is SEO limited to on-page basics, or do you expect keyword research and ongoing work?'),
    V(['like amazon', 'like apple', 'like airbnb', 'like flipkart', 'like zomato', 'like swiggy', 'like uber', 'like netflix', 'like instagram', 'ज़ोमैटो जैसा', 'ज़ोमैटो जैसी', 'जोमैटो जैसा', 'जोमैटो जैसी', 'अमेज़न जैसा', 'अमेज़न जैसी', 'अमेजन जैसी', 'फ्लिपकार्ट जैसा', 'फ्लिपकार्ट जैसी', 'उबर जैसा', 'स्विगी जैसा', 'झोमॅटो सारखं', 'ॲमेझॉन सारखी', 'அமேசான் போல', 'சொமேட்டோ போல', 'অ্যামাজনের মতো', 'জোমাটোর মতো', 'એમેઝોન જેવી', 'ઝોમેટો જેવી'], 'scope', 'Reference to a huge product — only some parts are realistic.', 'Which specific parts of that product do you actually need?')
  ];
  const HEDGES = ['maybe', 'might', 'possibly', 'perhaps', 'probably', 'could also', 'would be nice', 'nice to have', 'if possible', 'optional', 'not sure', 'i think', 'ideally', 'or something', 'kind of', 'sort of', 'shayad', 'dekh lena', 'tbd', 'later we can', 'around', 'approx', 'approx.', 'approximately', 'roughly', 'lagbhag', 'ish', 'शायद', 'लगभग', 'करीब', 'क़रीब', 'अंदाज़न', 'अंदाजन', 'देख लेना', 'हो सके तो', 'अगर हो सके', 'सोचेंगे', 'बाद में देखेंगे', 'कदाचित', 'जवळपास', 'अंदाजे', 'बघू', 'साधारण', 'हो सकता है', 'पक्का नहीं', 'बहुतेक', 'नक्की नाही', 'ஒருவேளை', 'சுமார்', 'கிட்டத்தட்ட', 'হয়তো', 'প্রায়', 'মোটামুটি', 'કદાચ', 'લગભગ', 'આશરે'];

  const PROJECT_TYPES = [
    ['e-commerce store', /\b(e-?commerce|online (store|shop)|webshop|shopify store|sell (products|online))\b/i, 80],
    ['mobile app', /\b(mobile app|android app|ios app|iphone app|app for (android|ios)|play ?store|app ?store)\b/i, 140],
    ['landing page', /\b(landing page|one[- ]page(r)?|single[- ]page (site|website))\b/i, 14],
    ['dashboard / web app', /\b(dashboard|admin panel|web app|portal|saas|crm)\b/i, 90],
    ['logo / branding', /\b(logo|brand identity|branding kit)\b/i, 12],
    ['video', /\b(video|reel|animation|explainer)\b/i, 24],
    ['blog', /\bblog\b/i, 24],
    ['website', /\b(web ?site|site|webpage|web page)\b/i, 32],
    ['app (platform not stated)', /\b(app|application)\b/i, 120]
  ];
  const PAGE_NAMES = ['home', 'homepage', 'about', 'about us', 'contact', 'contact us', 'services', 'pricing', 'blog', 'gallery', 'portfolio', 'faq', 'shop', 'store', 'checkout', 'cart', 'careers', 'team', 'testimonials', 'menu', 'products', 'product page', 'login', 'signup', 'dashboard', 'privacy policy', 'terms'];
  const FEATURES = [
    ['contact form', /\b(contact|enquiry|inquiry|lead) form\b/i, 3], ['online ordering', /\b(online orders?|order online|ordering|order food)\b/i, 14], ['booking / appointments', /\b(bookings?|book (?:a |an |your )?(?:table|appointment|slot|session|class|room|ticket|demo|consultation)s?|appointments?|reservations?|scheduling)\b/i, 14],
    ['online payments', /\b(payments?(?!\s+(?:after|on|upon|in|terms|will|once|when|is|of|by|before|\d))|razorpay|stripe|paypal|upi|checkout)\b/i, 14], ['user login / accounts', /\b(log ?in|sign ?up|sign ?in|accounts?|registration|otp)\b/i, 12],
    ['search', /\bsearch\b/i, 6], ['live chat / WhatsApp', /\b(live chat|chatbot|whatsapp)\b/i, 5], ['newsletter', /\b(newsletter|mailing list|subscribe)\b/i, 3],
    ['photo gallery', /\bgallery\b/i, 4], ['map / location', /\b(google maps?|map|location)\b/i, 2], ['blog / CMS', /\b(blog|cms|edit (the )?content)\b/i, 8],
    ['admin panel', /\badmin\b/i, 16], ['analytics', /\b(analytics|google analytics|tracking)\b/i, 2], ['multilingual', /\b(multilingual|hindi and english|english and hindi|multiple languages|translation)\b/i, 10],
    ['notifications', /\b(notifications?|sms alerts?|email alerts?)\b/i, 6], ['shopping cart', /\bcart\b/i, 10], ['reviews / testimonials', /\b(reviews?|testimonials?|ratings?)\b/i, 4],
    ['social media links', /\b(instagram|facebook|linkedin|social (media|links))\b/i, 1], ['dark mode', /\bdark mode\b/i, 4], ['file upload', /\bupload\b/i, 5],
    ['invoices / billing', /\b(invoice|billing)\b/i, 10], ['inventory', /\b(inventory|stock)\b/i, 12], ['video embed', /\b(youtube|video embed)\b/i, 1]
  ];
  const NUMWORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, ek: 1, do: 2, teen: 3, char: 4, paanch: 5 };
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  // ---------- Tamil / Bengali / Gujarati packs (Indian scripts beyond Devanagari) ----------
  const SCRIPT_PACKS = {
    ta: { letters: '஀-௥௰-௿',
      type: [['e-commerce store', 'ஆன்லைன்\\s*(?:கடை|ஸ்டோர்|ஷாப்)'], ['mobile app', 'மொபைல்\\s*(?:ஆப்|செயலி)'], ['landing page', 'லேண்டிங்\\s*பேஜ்'], ['website', 'இணையதளம்|இணையதள|இணையத்தளம்|வலைத்தளம்|வெப்சைட்'], ['app (platform not stated)', 'ஆப்|செயலி|அப்ளிகேஷன்']],
      pages: 'பக்கங்கள்|பக்கம்|பேஜ்', items: 'பொருட்கள்|பொருள்கள்|தயாரிப்புகள்|ப்ராடக்ட்', features: [['contact form', 'தொடர்பு\\s*படிவம்|காண்டாக்ட்\\s*ஃபார்ம்'], ['booking / appointments', 'முன்பதிவு|புக்கிங்|அப்பாயின்ட்மென்ட்'], ['online payments', 'ஆன்லைன்\\s*பேமென்ட்|பணம்\\s*செலுத்த|யுபிஐ|பேமென்ட்'], ['user login / accounts', 'லாகின்|உள்நுழைவு'], ['live chat / WhatsApp', 'வாட்ஸ்அப்|வாட்ஸ்ஆப்'], ['photo gallery', 'கேலரி|படத்தொகுப்பு'], ['online ordering', 'ஆர்டர்'], ['map / location', 'வரைபடம்|மேப்']],
      months: { 'ஜனவரி': 0, 'பிப்ரவரி': 1, 'மார்ச்': 2, 'ஏப்ரல்': 3, 'மே': 4, 'ஜூன்': 5, 'ஜூலை': 6, 'ஆகஸ்ட்': 7, 'செப்டம்பர்': 8, 'அக்டோபர்': 9, 'நவம்பர்': 10, 'டிசம்பர்': 11 },
      until: 'க்குள்|குள்|வரை|முன்|தேவை|வேண்டும்', relative: '(?:அடுத்த|இந்த)\\s*(?:வாரம்|வாரத்திற்குள்|மாதம்|மாதத்திற்குள்|வெள்ளிக்கிழமை)[\\u0B80-\\u0BE5]*|\\d+\\s*(?:நாட்களில்|நாளில்|வாரங்களில்|வாரத்தில்|மாதத்தில்)',
      units: [['ஆயிர(?:ம்|த்)', 1e3], ['லட்ச(?:ம்|த்)', 1e5]], currency: 'ரூபாய்', budget: 'பட்ஜெட்|செலவு', contentWords: 'புகைப்படங்கள்|படங்கள்|உள்ளடக்கம்|டெக்ஸ்ட்|லோகோ|விவரங்கள்', we: 'நாங்கள்|நான்', give: 'தருவோம்|தருகிறோம்|அனுப்புவோம்|தருவேன்|கொடுப்போம்',
      devices: { 'மொபைல்': 'mobile', 'ஆண்ட்ராய்டு': 'Android', 'ஐபோன்': 'iPhone (iOS)', 'கணினி': 'desktop', 'டெஸ்க்டாப்': 'desktop' } },
    bn: { letters: 'ঀ-৥ৰ-৿',
      type: [['e-commerce store', 'অনলাইন\\s*(?:দোকান|স্টোর|শপ)'], ['mobile app', 'মোবাইল\\s*অ্যাপ'], ['landing page', 'ল্যান্ডিং\\s*পেজ'], ['website', 'ওয়েবসাইট|ওয়েব\\s*সাইট|সাইট'], ['app (platform not stated)', 'অ্যাপ|অ্যাপ্লিকেশন']],
      pages: 'পেজ|পাতা|পৃষ্ঠা', items: 'প্রোডাক্ট|পণ্য|আইটেম', features: [['contact form', 'যোগাযোগ\\s*ফর্ম|কন্টাক্ট\\s*ফর্ম'], ['booking / appointments', 'বুকিং|অ্যাপয়েন্টমেন্ট'], ['online payments', 'অনলাইন\\s*পেমেন্ট|ইউপিআই|পেমেন্ট'], ['user login / accounts', 'লগইন|লগ\\s*ইন'], ['live chat / WhatsApp', 'হোয়াটসঅ্যাপ'], ['photo gallery', 'গ্যালারি'], ['online ordering', 'অর্ডার'], ['map / location', 'ম্যাপ|মানচিত্র']],
      months: { 'জানুয়ারি': 0, 'ফেব্রুয়ারি': 1, 'মার্চ': 2, 'এপ্রিল': 3, 'মে': 4, 'জুন': 5, 'জুলাই': 6, 'আগস্ট': 7, 'সেপ্টেম্বর': 8, 'অক্টোবর': 9, 'নভেম্বর': 10, 'ডিসেম্বর': 11 },
      until: 'মধ্যে|পর্যন্ত|আগে|লাগবে|চাই', relative: '(?:আগামী|পরের)\\s*(?:সপ্তাহ|মাস|শুক্রবার)[\\u0980-\\u09E5]*(?:\\s*(?:মধ্যে|পর্যন্ত))?|\\d+\\s*(?:দিনের|সপ্তাহের|মাসের)\\s*মধ্যে',
      units: [['হাজার', 1e3], ['লাখ', 1e5]], currency: 'টাকা|রুপি', budget: 'বাজেট|খরচ', contentWords: 'ছবি|কনটেন্ট|লেখা|লোগো|তথ্য', we: 'আমরা|আমি', give: 'দেব|দেবো|দিব|পাঠাব|পাঠাবো|দিয়ে\\s*দেব',
      devices: { 'মোবাইল': 'mobile', 'অ্যান্ড্রয়েড': 'Android', 'আইফোন': 'iPhone (iOS)', 'কম্পিউটার': 'desktop', 'ডেস্কটপ': 'desktop' } },
    gu: { letters: '઀-૥૰-૿',
      type: [['e-commerce store', 'ઓનલાઇન\\s*(?:સ્ટોર|દુકાન|શોપ)'], ['mobile app', 'મોબાઇલ\\s*એપ'], ['landing page', 'લેન્ડિંગ\\s*પેજ'], ['website', 'વેબસાઇટ|વેબસાઈટ|સાઇટ'], ['app (platform not stated)', 'એપ|એપ્લિકેશન']],
      pages: 'પેજ|પાના', items: 'પ્રોડક્ટ|પ્રોડક્ટ્સ|વસ્તુઓ|આઇટમ', features: [['contact form', 'સંપર્ક\\s*ફોર્મ|કોન્ટેક્ટ\\s*ફોર્મ'], ['booking / appointments', 'બુકિંગ|એપોઇન્ટમેન્ટ'], ['online payments', 'ઓનલાઇન\\s*પેમેન્ટ|યુપીઆઈ|પેમેન્ટ'], ['user login / accounts', 'લોગિન|લોગ\\s*ઇન'], ['live chat / WhatsApp', 'વોટ્સએપ|વૉટ્સએપ|વોટ્સઅપ'], ['photo gallery', 'ગેલેરી'], ['online ordering', 'ઓર્ડર'], ['map / location', 'મેપ|નકશો']],
      months: { 'જાન્યુઆરી': 0, 'ફેબ્રુઆરી': 1, 'માર્ચ': 2, 'એપ્રિલ': 3, 'મે': 4, 'જૂન': 5, 'જુલાઈ': 6, 'ઓગસ્ટ': 7, 'સપ્ટેમ્બર': 8, 'ઓક્ટોબર': 9, 'નવેમ્બર': 10, 'ડિસેમ્બર': 11 },
      until: 'સુધી|પહેલાં|પહેલા|જોઈએ', relative: '(?:આવતા|આવતી|આગામી)\\s*(?:અઠવાડિયા|મહિના|શુક્રવાર)[\\u0A80-\\u0AE5]*(?:\\s*સુધી)?|\\d+\\s*(?:દિવસ|અઠવાડિયા|મહિના)(?:માં|ની\\s*અંદર)',
      units: [['હજાર', 1e3], ['લાખ', 1e5]], currency: 'રૂપિયા|રૂ\\.?', budget: 'બજેટ|ખર્ચ', contentWords: 'ફોટા|ફોટો|કન્ટેન્ટ|લખાણ|લોગો|માહિતી', we: 'અમે|હું', give: 'આપીશું|મોકલીશું|આપીશ|મોકલીશ',
      devices: { 'મોબાઇલ': 'mobile', 'એન્ડ્રોઇડ': 'Android', 'આઇફોન': 'iPhone (iOS)', 'કમ્પ્યુટર': 'desktop', 'ડેસ્કટોપ': 'desktop' } }
  };
  // ---------- helpers ----------
  // digits in Indian scripts (०-९, ০-৯, ૦-૯, ௦-௯ ...) read as 0-9; each is one character, so positions do not move
  const DIG0 = [0x966, 0x9E6, 0xA66, 0xAE6, 0xB66, 0xBE6, 0xC66, 0xCE6, 0xD66, 0x660, 0x6F0];
  function normDigits(s) { return s.replace(/[\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0B66-\u0B6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F\u0660-\u0669\u06F0-\u06F9]/g, c => { const k = c.charCodeAt(0); for (const b of DIG0) if (k >= b && k <= b + 9) return String(k - b); return c; }); }
  // which language the client wrote in: Hindi and Marathi (Devanagari) are understood; other Indian scripts are detected and named
  const SCRIPTS = [['deva', /[\u0900-\u097F]/g, 'Devanagari'], ['bn', /[\u0980-\u09FF]/g, 'Bengali'], ['pa', /[\u0A00-\u0A7F]/g, 'Punjabi (Gurmukhi)'], ['gu', /[\u0A80-\u0AFF]/g, 'Gujarati'], ['or', /[\u0B00-\u0B7F]/g, 'Odia'], ['ta', /[\u0B80-\u0BFF]/g, 'Tamil'], ['te', /[\u0C00-\u0C7F]/g, 'Telugu'], ['kn', /[\u0C80-\u0CFF]/g, 'Kannada'], ['ml', /[\u0D00-\u0D7F]/g, 'Malayalam'], ['ur', /[\u0600-\u06FF]/g, 'Urdu']];
  function detectLang(t) {
    let best = null; for (const [id, re, name] of SCRIPTS) { const n = (t.match(re) || []).length; if (n && (!best || n > best.n)) best = { id, n, name }; }
    const latin = (t.match(/[a-z]/gi) || []).length;
    if (!best || best.n < 6) return { code: 'en', name: 'English', understood: true };
    const mixed = latin > best.n * 0.5;
    if (best.id === 'deva') { const mr = (t.match(/(आहे|आम्ही|पाहिजे|हवी|हवे|हवं|लवकर|आणि|पर्यंत|साठी|आमच्या|आमचा|मला|तुम्ही|करायची|करायचं|नाही)/g) || []).length, hi = (t.match(/(है|हैं|चाहिए|हम|मुझे|और|के लिए|तक|करना|आप|नहीं|में)/g) || []).length;
      return mr > hi ? { code: 'mr', name: 'Marathi', understood: true, mixed } : { code: 'hi', name: 'Hindi', understood: true, mixed }; }
    return { code: best.id, name: best.name, understood: !!SCRIPT_PACKS[best.id], mixed };
  }
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function sentences(text) {
    const out = []; const re = /[^.!?\n।॥]+[.!?।॥]*\n?/g; let m;
    while ((m = re.exec(text))) { const s = m[0].trim(); if (s) out.push({ start: m.index + m[0].indexOf(s), end: m.index + m[0].indexOf(s) + s.length, text: s }); }
    return out;
  }
  // the clause around position i: hedges like "maybe" only cover their own clause (split at , ; and "but"), never the next item
  function clauseAt(text, sent, i) { const s = sent.text, off = i - sent.start; let a = 0, b = s.length; const re = /[,;+]|\bbut\b/gi; let m; while ((m = re.exec(s))) { if (m.index < off) a = m.index + m[0].length; else { b = m.index; break; } } return s.slice(a, b); }
  function sentenceAt(sents, i) { return sents.find(s => i >= s.start && i < s.end) || { start: i, end: i, text: '' }; }
  function quote(text, start, end) { return { start, end, text: text.slice(start, end) }; }
  const NB = 'a-z0-9\u0900-\u0963\u0971-\u097F\u0980-\u09E5\u09F0-\u09FF\u0A80-\u0AE5\u0AF0-\u0AFF\u0B80-\u0BE5\u0BF0-\u0BFF'; function hedged(t) { const l = t.toLowerCase(); return HEDGES.find(h => new RegExp('(^|[^' + NB + '])' + esc(h) + '([^' + NB + ']|$)').test(l)); }
  function findAll(text, re) { const r = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'); const out = []; let m; while ((m = r.exec(text))) { out.push(m); if (m[0] === '') r.lastIndex++; } return out; }

  const MON_IN = [[/जनवरी|जानेवारी/g, 'jan'], [/फ़रवरी|फरवरी|फेब्रुवारी/g, 'feb'], [/मार्च/g, 'mar'], [/अप्रैल|एप्रिल/g, 'apr'], [/मई|मे(?![\u0900-\u0963])/g, 'may'], [/जून/g, 'jun'], [/जुलाई|जुलै/g, 'jul'], [/अगस्त|ऑगस्ट/g, 'aug'], [/सितंबर|सितम्बर|सप्टेंबर/g, 'sep'], [/अक्टूबर|ऑक्टोबर/g, 'oct'], [/नवंबर|नवम्बर|नोव्हेंबर/g, 'nov'], [/दिसंबर|दिसम्बर|डिसेंबर/g, 'dec']];
  function parseDate(str, now) {
    let s = normDigits(String(str)).toLowerCase(); for (const [re, en] of MON_IN) s = s.replace(re, en); now = now || new Date();
    let m = s.match(/(\d{4})-(\d{2})-(\d{2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = s.match(/(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?([a-z]{3})[a-z]*\.?,?\s*(\d{4})?/);
    if (m && MONTHS.includes(m[2])) return roll(new Date(m[3] ? +m[3] : now.getFullYear(), MONTHS.indexOf(m[2]), +m[1]), !m[3], now);
    m = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})?/);
    if (m && MONTHS.includes(m[1])) return roll(new Date(m[3] ? +m[3] : now.getFullYear(), MONTHS.indexOf(m[1]), +m[2]), !m[3], now);
    m = s.match(/(\d{1,2})[\/.](\d{1,2})[\/.](\d{2,4})/); if (m) return new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]);
    return null;
  }
  function roll(d, noYear, now) { if (noYear && d < new Date(now.getFullYear(), now.getMonth(), now.getDate())) d.setFullYear(d.getFullYear() + 1); return d; }
  function ymd(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function workingDays(from, to, holidays) {
    const hs = new Set(holidays || []); let n = 0; const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    while (d < to) { d.setDate(d.getDate() + 1); const w = d.getDay(); if (w && w !== 6 && !hs.has(ymd(d))) n++; }
    return n;
  }

  // ---------- core analysis ----------
  function analyze(text, opts) {
    opts = opts || {}; const now = opts.now ? new Date(opts.now) : new Date();
    const orig = String(text || '').replace(/\r/g, ''); text = normDigits(orig); const lang = detectLang(orig);
    const sents = sentences(text); const items = []; const vague = []; let uid = 0;
    const add = (slot, value, q, status, reason, extra) => {
      const cl = clauseAt(text, sentenceAt(sents, q.start), q.start); const st = status === 'confirmed' && hedged(cl) ? 'unclear' : status;
      items.push(Object.assign({ id: 'i' + (++uid), slot, label: SLOT[slot].label, value, status: st, quote: q, reason: st !== status ? 'Hedged wording ("' + hedged(cl) + '") — not a commitment yet.' : reason, source: 'rules' }, extra || {}));
    };

    // vague terms
    for (const [v, term] of VAGUE.flatMap(v => v.terms.map(t => [v, t])).sort((a, b) => b[1].length - a[1].length)) {
      for (const m of findAll(text, new RegExp('(^|[^a-z\u0900-\u0963\u0971-\u097F\u0980-\u09E5\u09F0-\u09FF\u0A80-\u0AE5\u0AF0-\u0AFF\u0B80-\u0BE5\u0BF0-\u0BFF])(' + esc(term) + ')(?![a-z\u0900-\u0963\u0971-\u097F\u0980-\u09E5\u09F0-\u09FF\u0A80-\u0AE5\u0AF0-\u0AFF\u0B80-\u0BE5\u0BF0-\u0BFF])', 'gi'))) {
        const s = m.index + m[1].length, e = s + m[2].length;
        if (vague.some(x => s < x.end && e > x.start)) continue;
        if (/^(best|अच्छा|अच्छी|बढ़िया|छान|ভালো|સારું|સારી|நல்ல)$/i.test(m[2]) && /(?:^|\s)(to|toh|तो|तर|হলে|তো|તો|என்றால்)\s*$/i.test(text.slice(Math.max(0, s - 9), s))) continue;   // "…ho jaye to best" = would be nice, not a requirement
        if (/^(साधारण|around)$/i.test(m[2]) && /^\s*\d/.test(text.slice(e, e + 3))) continue;   // "साधारण 40" = about 40
        vague.push({ term: m[2], start: s, end: e, slot: v.slot, why: v.why, q: v.q, g: VAGUE.indexOf(v) });
      }
    }
    vague.sort((a, b) => a.start - b.start);

    // project type
    let ptype = null;
    { let best = null; for (const [name, re, hrs] of PROJECT_TYPES) { const m = text.match(re); if (m && (!best || m.index < best.m.index)) best = { name, hrs, m }; }
      if (best) { ptype = { name: best.name, hrs: best.hrs }; add('type', best.name, quote(text, best.m.index, best.m.index + best.m[0].length), 'confirmed', 'Stated in the request.'); } }

    // pages / scope
    let pageCount = null;
    const pc = text.match(new RegExp('(?<![\\d,.])\\b(\\d{1,3}|' + Object.keys(NUMWORDS).join('|') + ')[ \\t]*(?:-[ \\t]*)?(pages?|screens?|sections?|panne?)\\b', 'i'));
    if (pc) { pageCount = /\d/.test(pc[1]) ? +pc[1] : NUMWORDS[pc[1].toLowerCase()]; add('scope', pageCount + ' ' + pc[2].toLowerCase().replace(/s$/, '') + (pageCount > 1 ? 's' : ''), quote(text, pc.index, pc.index + pc[0].length), 'confirmed', 'Explicit count.'); }
    // a labelled list ("Pages: Home, Classes, Trainers and Contact") names every page, even names we have never seen
    const pl = text.match(/\b(?:pages?|screens?)[ \t]*[:\-–][ \t]*([^\n.;]{3,160})/i) || text.match(/\b(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[ \t-]*(?:pages?|screens?)\b[^(\n.]{0,24}\(([^)\n]{3,160})\)/i); let listed = null;
    if (pl) { const names = pl[1].replace(/\b(pages?|screens?|sections?)\b/gi, '').split(/,|\band\b|&|\/|\+/).map(x => x.trim()).filter(x => x && x.length <= 30 && x.split(/\s+/).length <= 3 && !/\d/.test(x));
      if (names.length >= 2) { const st = pl.index + pl[0].indexOf(pl[1]); listed = names; add('scope', 'Named pages: ' + names.map(n => n.replace(/^\w/, c => c.toUpperCase())).join(', '), quote(text, st, st + pl[1].replace(/\s+$/, '').length), hedged(sentenceAt(sentences(text), st).text) ? 'unclear' : 'confirmed', 'Pages listed by name.'); if (!pageCount) pageCount = names.length; } }
    const named = [];
    for (const p of PAGE_NAMES) { for (const m of text.matchAll(new RegExp('\\b' + esc(p) + '(\\s+(page|section|screen))?\\b(?!\\s+(form|forms|details|number|no\\.?|info|information|email|button|delivery|made|based|us form|site|website|web site|app))' + (p === 'about' ? '(?!\\s+(\\d|(a|an|the|our|my|your|it|this|that|how|what|which|who|when|why|\\w+ing)\\b))' : ''), 'gi'))) if (!named.some(n => n.q.start <= m.index && n.q.end >= m.index + m[0].length)) named.push({ p, q: quote(text, m.index, m.index + m[0].length) }); }
    for (let k = named.length - 1; k >= 0; k--) if (named.some(o => o !== named[k] && o.q.start <= named[k].q.start && o.q.end >= named[k].q.end && (o.q.end - o.q.start) > (named[k].q.end - named[k].q.start))) named.splice(k, 1);
    const isReal = n => !(['login', 'signup', 'checkout', 'cart', 'blog', 'dashboard', 'store', 'shop', 'menu', 'products'].includes(n.p) && !/page|section|screen/i.test(n.q.text));
    const core = named.filter(isReal);
    // a word like "store" or "checkout" only counts as a page when it sits inside the client's own list of pages ("Home, Shop, About and Contact")
    const inList = (n, c) => { const [x, y] = n.q.start < c.q.start ? [n, c] : [c, n]; const gap = text.slice(x.q.end, y.q.start); return gap.length < 25 && /^[\s,&\/]*(and|aur|&)?[\s,]*$/i.test(gap.replace(/\b(pages?|sections?|screens?)\b/gi, '')); };
    const realNamed = named.filter(n => isReal(n) || core.some(c => inList(n, c))).sort((x, y) => x.q.start - y.q.start).filter((n, k, arr) => arr.findIndex(o => o.p === n.p) === k);
    if (realNamed.length && !listed) {
      const first = Math.min(...realNamed.map(n => n.q.start)), last = Math.max(...realNamed.map(n => n.q.end));
      const span = last - first < 140 ? quote(text, first, last) : realNamed[0].q;
      add('scope', 'Named pages: ' + realNamed.map(n => n.p.replace(/^\w/, c => c.toUpperCase())).join(', '), span, pageCount || (realNamed.length >= 2 && /\b(pages|screens|sections)\b/i.test(text.slice(first, Math.min(text.length, last + 12)))) ? 'confirmed' : 'unclear', pageCount ? 'Pages named and counted.' : realNamed.length >= 2 && /\b(pages|screens|sections)\b/i.test(text.slice(first, Math.min(text.length, last + 12))) ? 'Pages listed by name.' : 'Pages named, but the full list is not confirmed as complete.', { pages: realNamed.map(n => n.p) });
      if (!pageCount && realNamed.length) pageCount = realNamed.length;
    }

    // features
    const feats = [];
    for (const [name, re, hrs] of FEATURES) {
      const m = text.match(re); if (!m) continue;
      if (name === 'map / location' && /\blocation\b/i.test(m[0]) && !/map|address|directions/i.test(sentenceAt(sents, m.index).text)) continue;
      if (name === 'blog / CMS' && ptype && ptype.name === 'blog') continue;
      if (name === 'shopping cart' && !ptype) continue;
      feats.push({ name, hrs });
      add('features', name, quote(text, m.index, m.index + m[0].length), 'confirmed', 'Feature named in the request.', { hrs });
    }

    // deadline
    const dateRe = /\b(\d{4}-\d{2}-\d{2}|\d{1,2}(?:st|nd|rd|th)?\s+(?:of\s+)?(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?(?:,?\s*\d{4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b\.?\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s*\d{4})?|\d{1,2}[\/.]\d{1,2}[\/.]\d{2,4})\b/i;
    const dm = text.match(dateRe); let deadline = null;
    if (dm) {
      const d = parseDate(dm[0], now); const ctx = sentenceAt(sents, dm.index).text;
      const isDeadline = /\b(by|before|deadline|due|launch|live|deliver|ready|until|till|on|ends?|complete)\b/i.test(ctx);
      if (d) { deadline = d; add('deadline', ymd(d) + ' (' + d.toDateString().slice(0, 3) + ')', quote(text, dm.index, dm.index + dm[0].length), isDeadline ? 'confirmed' : 'unclear', isDeadline ? 'Absolute date given.' : 'A date appears, but it is not clear it is the delivery date.', { date: ymd(d) }); }
    } else {
      const rel = text.match(/\b(by|before|within|in)\s+(next\s+(week|month)|(\d+|one|two|three|four|a)\s+(days?|weeks?|months?)|(this|next)\s+(monday|tuesday|wednesday|thursday|friday|saturday|sunday)|end of (the )?(month|week|year)|diwali|holi|christmas|new year)\b/i);
      const rel2 = rel || text.match(/\b(tomorrow|today|tonight|this week|next week|kal tak|parso tak|\d+\s*(?:din|days?|hafte|hafton|haftay|mahine|weeks?)\s*(?:me|mein|main|ke andar)|end of (?:jan(?:uary)?|feb(?:ruary)?|march|april|may|june|july|august|sept(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)|by next \w+|(?:next|this|agle|is)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|hafte|mahine)(?:\s+(?:tak|se pehle|ke andar))?|(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+tak)\b/i);
      if (rel2) add('deadline', rel2[0], quote(text, rel2.index, rel2.index + rel2[0].length), 'unclear', 'Relative timeframe — the exact date depends on when work starts.');
    }

    // budget
    let bm = text.match(/(₹|rs\.?|inr|\$|usd|€|eur|£|gbp)\s?\d[\d,]*(\.\d+)?\s?(k|lakh|lakhs|lac|crore|thousand)?|\b\d[\d,]*(\.\d+)?\s?(k|lakh|lakhs|lac|thousand)?\s?(₹|rupees|rs\.?|inr|usd|dollars|euros?|pounds)\b/i);
    let bRange = false;
    if (!bm) { const br = text.match(/\b(budget|cost|price|pay|spend|kharcha)\b[^.?!\d\n]{0,25}?(\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lac)?\s?(?:-|–|to)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lac|crore|thousand)?)/i);
      if (br) { const st = br.index + br[0].length - br[2].length; bm = [br[2]]; bm.index = st; bRange = true; } }
    if (!bm) { const bw = text.match(/\b(budget|cost|price|pay|spend|kharcha)\b[^.?!\d\n]{0,25}?(\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lac|crore|thousand)\b|\d{4,}[\d,]*)/i);
      if (bw) { const st = bw.index + bw[0].length - bw[2].length; bm = [bw[2]]; bm.index = st; } }
    if (!bm) { const bh = text.match(/\b\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lac)\b(?=\s*(?:budget|me|mein|main|tak|chalega|ka budget|max|total)\b)/i);   // "10k budget", "15k me ho jaye"
      if (bh) { bm = [bh[0]]; bm.index = bh.index; } }
    if (bm) { const ctx = sentenceAt(sents, bm.index).text; const range = /\b(to|-|–|around|approx|about|upto|up to|max|maximum)\b/i.test(ctx); add('budget', bm[0].trim(), quote(text, bm.index, bm.index + bm[0].length), bRange ? 'unclear' : 'confirmed', bRange ? 'A range, not a fixed amount — agree the final figure.' : range ? 'Amount given (check whether it is a cap or an estimate).' : 'Amount given.', { amount: parseMoney(bm[0]) }); }

    // responsibilities
    const respRe = /\b(i|we|i'll|we'll|our team|my team|client)\s*(will|shall|can|'ll)?\s*(provide|send|share|give|supply|write|handle|arrange)\s+([^.,;\n]{2,60})/gi;
    for (const m of findAll(text, respRe)) {
      const what = m[4].trim(); const slot = /\b(text|content|copy|photos?|images?|pictures?|logo|videos?)\b/i.test(what) ? 'content' : /\b(domain|hosting|server)\b/i.test(what) ? 'tech' : /\b(design|mockup|figma|brand)\b/i.test(what) ? 'design' : 'content';
      add(slot, 'Client provides: ' + what, quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — client side.', { owner: 'client' });
    }
    for (const m of findAll(text, /\b(you|your team)\s*(will|should|need to|must|can|'ll)?\s*(write|create|design|provide|handle|take care of|make|source)\s+([^.,;\n]{2,60})/gi)) {
      const what = m[4].trim(); const slot = /\b(text|content|copy|photos?|images?|logo)\b/i.test(what) ? 'content' : /\b(domain|hosting)\b/i.test(what) ? 'tech' : 'content';
      add(slot, 'Builder provides: ' + what, quote(text, m.index, m.index + m[0].length), /\bcan\b/i.test(m[2] || '') ? 'unclear' : 'confirmed', 'Responsibility stated — builder side.', { owner: 'builder' });
    }

    for (const m of findAll(text, /\b(?:(content|photos?|images?|pictures?|text|copy|logo|videos?)\s+(?:we|i)\s*(?:will|'ll|shall)?\s*(?:provide|give|send|share|supply|have)|(?:my|our) own (?:photos?|images?|pictures?|content|text|videos?|logo))\b/gi)) {
      if (items.some(i => i.slot === 'content' && i.quote.start <= m.index && i.quote.end >= m.index)) continue;
      add('content', 'Client provides: ' + m[0].replace(/\s+(we|i)\s.*$/i, '').replace(/^(my|our) own /i, ''), quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — client side.', { owner: 'client' });
    }
    // Hinglish: "content hum baad me denge", "photos main bhejunga", "hum logo denge"
    for (const m of findAll(text, /\b(?:(content|photos?|images?|pics?|pictures?|text|copy|logo|videos?)\s+(?:hum|main|mai|me|hamare|apne)\s+(?:\w+\s+){0,2}?|(?:hum|main|mai)\s+(?:\w+\s+){0,2}?(content|photos?|images?|pics?|pictures?|text|copy|logo|videos?)\s+(?:\w+\s+){0,1}?)(denge|dunga|dungi|bhejenge|bhejunga|bhejungi|de denge|bhej denge|provide karenge)\b/gi)) {
      if (items.some(i => i.slot === 'content' && i.quote.start <= m.index && i.quote.end >= m.index)) continue;
      const what = (m[1] || m[2]).toLowerCase(); const later = /\b(baad|later|phir)\b/i.test(m[0]);
      add('content', 'Client provides: ' + what + (later ? ' later' : ''), quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — client side.', { owner: 'client' });
    }
    // products / items to list (a count is scope; a range or "maybe" stays unclear)
    const prod = text.match(/\b(\d{1,4})(?:\s*(?:-|–|to)\s*(\d{1,4}))?\s+(products|items|listings|skus|dishes)\b/i);
    if (prod) add('scope', (prod[2] ? prod[1] + '–' + prod[2] : prod[1]) + ' ' + prod[3].toLowerCase(), quote(text, prod.index, prod.index + prod[0].length), prod[2] ? 'unclear' : 'confirmed', prod[2] ? 'A range — the final number changes the effort.' : 'Item count stated.');
    // platforms
    // every device the client names (e.g. "Android aur iPhone dono", "mobile and desktop"), quoted from first to last mention
    const pre = /\b(mobile[- ]friendly|responsive|works? on (phones?|mobile)|android|ios|iphone|ipad|desktop|laptop|tablet|mobile)\b/gi; const pm = [...text.matchAll(pre)];
    const later = m => /^\s*(later|in (the )?future|next phase|phase 2|baad me|baad mein|afterwards)\b/i.test(text.slice(m.index + m[0].length, m.index + m[0].length + 22));
    const laterN = pm.filter(later).map(m => m[0]); if (laterN.length) { for (let k = pm.length - 1; k >= 0; k--) if (later(pm[k])) pm.splice(k, 1); }
    if (pm.length) { const a0 = pm[0].index, last = pm.filter(m => m.index - a0 < 80); const b0 = last[last.length - 1].index + last[last.length - 1][0].length;
      const names = [...new Set(last.map(m => m[0].toLowerCase().replace(/^works? on /, '').replace('iphone', 'iPhone (iOS)').replace(/^ios$/, 'iOS').replace(/^android$/, 'Android')))];
      add('platform', names.join(', ') + (laterN.length ? ' (later: ' + laterN.join(', ') + ')' : ''), quote(text, a0, b0), 'confirmed', laterN.length ? 'Devices for now named; others are for a later phase.' : 'Target devices named.');
      const ty = items.find(i => i.slot === 'type' && i.value === 'app (platform not stated)'); if (ty && /android|ios|iphone/i.test(names.join(' '))) ty.value = 'mobile app (' + names.join(', ') + ')'; }
    // design
    const des = text.match(/\b(brand colou?rs?|our logo|figma|mockups?|wireframes?|style guide|reference (site|website)|colou?rs? (should|must) be [a-z ]+|(blue|red|green|black|white|purple|orange|yellow|dark|light|pastel) (theme|mode|colou?rs?|look))\b/i);
    if (des) add('design', des[0], quote(text, des.index, des.index + des[0].length), 'confirmed', 'Design input mentioned.');
    const likeRef = text.match(/\b(like|similar to|same as|inspired by)\s+((?:[a-z0-9-]+\.)+[a-z]{2,}|[A-Z][a-zA-Z]+(?:'s)?(?:\s+(?:site|website|app))?)/);
    if (likeRef && !/^(I|We|It|This|That)$/.test(likeRef[2])) add('design', 'Reference: ' + likeRef[2], quote(text, likeRef.index, likeRef.index + likeRef[0].length), 'unclear', 'A reference is given, but which parts to copy is not.');
    // tech
    const tech = text.match(/\b(wordpress|shopify|wix|webflow|squarespace|react|next\.?js|flutter|laravel|django|node|firebase|aws|vercel|godaddy|hostinger|domain|hosting)\b/i);
    if (tech) add('tech', tech[0], quote(text, tech.index, tech.index + tech[0].length), 'confirmed', 'Platform / hosting named.');
    // audience
    const aud = text.match(/\b(for (our |my )?(customers|clients|students|patients|parents|members|users|visitors|guests|shoppers|buyers|tourists|small businesses|kids|doctors)|target audience[^.]*|aimed at [^.,]+)/i);
    if (aud) add('audience', aud[0], quote(text, aud.index, aud.index + aud[0].length), 'confirmed', 'Audience named.');
    // definition of done
    const done = text.match(/\b(done when|acceptance criteria|sign[- ]off|signoff|approved by|must pass|success (means|is)|considered (done|complete)|ready when)\b[^.\n]*/i);
    if (done) add('done', done[0], quote(text, done.index, done.index + done[0].length), 'confirmed', 'Completion condition stated.');
    // approver
    const appr = text.match(/\b((my|our) (boss|manager|founder|ceo|partner|director|owner)|the (founder|ceo|owner|board)) (will )?(approve|decide|sign off|review)s?\b|\b(final (say|approval|decision) (is|rests) with [^.,]+)|\b(final )?approv(al|ed) (by|from) (our |my |the )?[^.,\n]{2,40}|\b(doctor|owner|founder|ceo|manager|boss|client) will (approve|sign off|decide)[^.,\n]*/i);
    const appr2 = appr || text.match(/\b(owner|founder|ceo|manager|boss|director|partner|principal)\b(?:(?:mr|ms|mrs|dr)\.\s*|[^.,\n]){0,25}?\b(approves|will approve|decides|signs off)\b/i);
    if (!appr && appr2) add('approver', appr2[0], quote(text, appr2.index, appr2.index + appr2[0].length), 'confirmed', 'Approver named.');
    if (appr) add('approver', appr[0], quote(text, appr.index, appr.index + appr[0].length), 'confirmed', 'Approver named.');
    // revisions
    const rev = text.match(/\b(\d+|one|two|three|four|five|unlimited)\s+(rounds? of )?(revisions?|changes|iterations)\b/i);
    if (rev) add('revisions', rev[0], quote(text, rev.index, rev.index + rev[0].length), /unlimited/i.test(rev[0]) ? 'unclear' : 'confirmed', /unlimited/i.test(rev[0]) ? '"Unlimited" revisions has no end point.' : 'Revision count stated.');
    // support
    const sup = text.match(/\b(maintenance|ongoing support|support for \d+ (months?|years?)|amc|after[- ]launch support|monthly updates)\b/i);
    if (sup) add('support', sup[0], quote(text, sup.index, sup.index + sup[0].length), 'confirmed', 'Post-launch support mentioned.');

    // ---------- Indian-language understanding (Devanagari: Hindi + Marathi) ----------
    // Same 14 decisions, read from words written in Devanagari. Quotes stay in the client's own script.
    if (/[ऀ-ॿ]/.test(text)) {
      const L = '(?<![\\u0900-\\u0963\\u0971-\\u097Fa-zA-Z])', R = '(?![\\u0900-\\u0963\\u0971-\\u097Fa-zA-Z])';
      const H = (src, fl) => new RegExp(L + '(?:' + src + ')' + R, fl || 'iu');
      const has = sl => items.some(i => i.slot === sl);
      const first = (src) => { const m = text.match(H(src)); return m ? m : null; };
      const HNUM = { 'एक': 1, 'दो': 2, 'दोन': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'पाच': 5, 'छह': 6, 'छः': 6, 'सहा': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'नऊ': 9, 'दस': 10, 'दहा': 10, 'बारह': 12, 'बारा': 12, 'पंद्रह': 15, 'पंधरा': 15, 'बीस': 20, 'वीस': 20 };
      const NUMS = '\\d{1,3}|' + Object.keys(HNUM).join('|'); const num = x => /\d/.test(x) ? +x : HNUM[x];
      const AMW = { 'डेढ़': 1.5, 'डेढ': 1.5, 'दीड': 1.5, 'ढाई': 2.5, 'अडीच': 2.5, 'सवा': 1.25, 'साढ़े तीन': 3.5, 'तीस': 30, 'चालीस': 40, 'चाळीस': 40, 'पच्चीस': 25, 'पंचवीस': 25, 'पचास': 50, 'पन्नास': 50, 'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'ऐंशी': 80, 'नब्बे': 90, 'नव्वद': 90, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'पाच': 5, 'दस': 10, 'दहा': 10, 'पंद्रह': 15, 'पंधरा': 15, 'बीस': 20, 'वीस': 20, 'एक': 1, 'दो': 2, 'दोन': 2 };
      const AMT = '(?:\\d[\\d,]*(?:\\.\\d+)?|' + Object.keys(AMW).sort((a, b) => b.length - a.length).join('|') + ')';
      const money = v => { const w = Object.keys(AMW).sort((a, b) => b.length - a.length).find(k => v.includes(k)); return w && !/\d/.test(v) ? { value: AMW[w] * (/लाख/.test(v) ? 1e5 : /करोड़|कोटी/.test(v) ? 1e7 : /हज़ार|हजार/.test(v) ? 1e3 : 1), currency: 'INR' } : parseMoney(v); };
      const ADD = (slot, value, m, st, why, extra) => add(slot, value, quote(text, m.index, m.index + m[0].length), st, why, extra);
      // project type
      if (!has('type')) { let best = null;
        for (const [name, src] of [['e-commerce store', 'ऑनलाइन\\s*(?:स्टोर|स्टोअर|दुकान|शॉप)|ई-?कॉमर्स'], ['mobile app', 'मोबाइल\\s*(?:ऐप|एप)|मोबाईल\\s*(?:ॲप|अ‍ॅप|ऐप)|एंड्रॉइड\\s*ऐप'], ['landing page', 'लैंडिंग\\s*पेज|लँडिंग\\s*पेज|एक\\s*पेज\\s*की\\s*(?:साइट|वेबसाइट)'], ['logo / branding', 'लोगो\\s*(?:डिज़ाइन|डिजाइन|बनाना|बनवाना|चाहिए|हवा|हवाय)'], ['website', 'वेबसाइट|वेब\\s*साइट|वेबसाईट|साइट|साईट|पोर्टफोलियो|प्रोफाइल\\s*पेज'], ['app (platform not stated)', 'ऐप|एप|ॲप|अ‍ॅप|एप्लिकेशन']]) {
          const m = first(src); if (m && (!best || m.index < best.m.index)) best = { name, m }; }
        if (best) { const pt = PROJECT_TYPES.find(p => p[0] === best.name); ptype = { name: best.name, hrs: pt ? pt[2] : 32 }; ADD('type', best.name, best.m, 'confirmed', 'Stated in the request.'); } }
      // pages
      if (!pageCount) { const m = text.match(new RegExp(L + '(' + NUMS + ')\\s*(?:पेज|पेजेस|पेजों|पन्ने|पन्नों|पृष्ठ|पानं|पाने|पानांची|स्क्रीन)(?:ची|चे|चा|ांची|ांचा|ची\\s*वेबसाईट)?' + R, 'iu'));
        if (m) { pageCount = num(m[1]); ADD('scope', pageCount + (pageCount > 1 ? ' pages' : ' page'), m, 'confirmed', 'Explicit count.'); } }
      if (!items.some(i => i.slot === 'scope' && /products|items/.test(i.value))) { const m = text.match(new RegExp('(?<![\\d,.])(\\d{1,4})(?:\\s*(?:-|–|से|ते)\\s*(\\d{1,4}))?\\s*(?:प्रोडक्ट|प्रोडक्ट्स|प्रॉडक्ट|प्रॉडक्ट्स|उत्पाद|आइटम|आइटम्स|वस्तू|डिश|प्रॉपर्टी|लिस्टिंग)[\\u0900-\\u0963\\u0971-\\u097F]*', 'u'));
        if (m) ADD('scope', (m[2] ? m[1] + '–' + m[2] : m[1]) + ' products', m, m[2] ? 'unclear' : 'confirmed', m[2] ? 'A range — the final number changes the effort.' : 'Item count stated.'); }
      // features
      for (const [name, src] of [['contact form', '(?:संपर्क|कॉन्टैक्ट|कांटेक्ट|कॉन्टॅक्ट)\\s*(?:फ़ॉर्म|फॉर्म)'], ['online ordering', 'ऑनलाइन\\s*ऑर्डर|ऑर्डर'], ['booking / appointments', 'बुकिंग|अपॉइंटमेंट|अपॉइंटमेंट्स|अपॉईंटमेंट|आरक्षण'], ['online payments', 'ऑनलाइन\\s*(?:पेमेंट|भुगतान)|यूपीआई|यूपीआय|पेमेंट\\s*गेटवे|डोनेशन|देणगी|दान|पेमेंट(?!\\s*(?:काम|के\\s*बाद|बाद|पूरा|डिलीवरी|मिलने|झाल्यावर|नंतर))'], ['user login / accounts', 'लॉगिन|लॉग\\s*इन|लॉगइन|साइन\\s*अप|अकाउंट|ओटीपी|मेंबरशिप|सदस्यता'], ['search', 'सर्च|खोज'], ['live chat / WhatsApp', 'व्हाट्सएप|व्हाट्सऐप|वॉट्सऐप|व्हॉट्सअ‍ॅप|व्हाट्सअप|लाइव\\s*चैट|चैटबॉट'], ['newsletter', 'न्यूज़लेटर|न्यूजलेटर'], ['photo gallery', 'गैलरी|गॅलरी'], ['map / location', 'मैप|मॅप|नक्शा|नकाशा'], ['blog / CMS', 'ब्लॉग'], ['admin panel', 'एडमिन|ॲडमिन'], ['analytics', 'एनालिटिक्स'], ['multilingual', '(?:हिंदी|मराठी)\\s*(?:और|आणि)\\s*(?:अंग्रेज़ी|अंग्रेजी|इंग्लिश|इंग्रजी)[\\u0900-\\u0963\\u0971-\\u097F]*|दो\\s*भाषा|दोन\\s*भाषा'], ['notifications', 'नोटिफिकेशन|अलर्ट|एसएमएस'], ['shopping cart', 'कार्ट'], ['reviews / testimonials', 'रिव्यू|रिव्यूज़|रिव्ह्यू|समीक्षा|रेटिंग'], ['online form', 'फ़ॉर्म|फॉर्म'], ['social media links', 'इंस्टाग्राम|इन्स्टाग्राम|फेसबुक|सोशल\\s*मीडिया'], ['inventory', 'इन्वेंटरी|स्टॉक'], ['invoices / billing', 'इनवॉइस|बिलिंग'], ['dark mode', 'डार्क\\s*मोड']]) {
        if (feats.some(f => f.name === name) || (name === 'online form' && feats.some(f => f.name === 'contact form'))) continue; const m = first(src); if (!m) continue;
        if (name === 'blog / CMS' && ptype && ptype.name === 'blog') continue;
        const f = FEATURES.find(x => x[0] === name); const hrs = f ? f[2] : 4; feats.push({ name, hrs }); ADD('features', name, m, 'confirmed', 'Feature named in the request.', { hrs }); }
      // deadline: a Hindi/Marathi date ("15 मार्च 2027 तक"), else a relative one ("अगले शुक्रवार तक")
      if (!has('deadline')) {
        const MON = { 'जनवरी': 0, 'जानेवारी': 0, 'फ़रवरी': 1, 'फरवरी': 1, 'फेब्रुवारी': 1, 'मार्च': 2, 'अप्रैल': 3, 'एप्रिल': 3, 'मई': 4, 'मे': 4, 'जून': 5, 'जुलाई': 6, 'जुलै': 6, 'अगस्त': 7, 'ऑगस्ट': 7, 'सितंबर': 8, 'सितम्बर': 8, 'सप्टेंबर': 8, 'अक्टूबर': 9, 'ऑक्टोबर': 9, 'नवंबर': 10, 'नवम्बर': 10, 'नोव्हेंबर': 10, 'दिसंबर': 11, 'दिसम्बर': 11, 'डिसेंबर': 11 };
        const dm2 = text.match(new RegExp('(?<!\\d)(\\d{1,2})\\s*(' + Object.keys(MON).join('|') + ')' + R + '(?:,?\\s*(\\d{4}))?', 'u'));
        if (dm2) { const d = roll(new Date(dm2[3] ? +dm2[3] : now.getFullYear(), MON[dm2[2]], +dm2[1]), !dm2[3], now); const ctx = sentenceAt(sents, dm2.index).text;
          const ok = /(तक|पहले|डेडलाइन|लॉन्च|लाइव|डिलीवरी|पर्यंत|आधी|पूर्वी|हवी|हवे|हवं|चाहिए|हो\s*जाना|पूरा|by|deadline|launch)/i.test(ctx);
          deadline = d; ADD('deadline', ymd(d) + ' (' + d.toDateString().slice(0, 3) + ')', dm2, ok ? 'confirmed' : 'unclear', ok ? 'Absolute date given.' : 'A date appears, but it is not clear it is the delivery date.', { date: ymd(d) }); }
        else { const rm = text.match(new RegExp(L + '(?:(?:अगले|अगली|पुढच्या|पुढील|इस|या)\\s*(?:सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार|सोमवारी|मंगळवारी|बुधवारी|गुरुवारी|शुक्रवारी|शनिवारी|रविवारी|हफ्ते|हफ़्ते|सप्ताह|महीने|आठवड्या[\\u0900-\\u0963\\u0971-\\u097F]*|महिन्या[\\u0900-\\u0963\\u0971-\\u097F]*)(?:\\s*(?:तक|पर्यंत|से\\s*पहले|आधी))?|(?:कल|परसों|उद्या|परवा)\\s*(?:तक|पर्यंत)|(?:सोमवार|मंगलवार|बुधवार|गुरुवार|शुक्रवार|शनिवार|रविवार)\\s*(?:तक|पर्यंत)|(?:' + NUMS + ')\\s*(?:दिन|दिनों|हफ्ते|हफ़्ते|हफ्तों|महीने|महीनों|दिवस|दिवसांत|दिवसात|आठवड्यात|आठवडे|महिन्यात)(?:\\s*(?:में|के\\s*अंदर|के\\s*भीतर|मध्ये))?|(?:दिवाली|दीवाली|दिवाळी|होली|होळी|दशहरा|दसरा)\\s*(?:से\\s*पहले|तक|आधी|पर्यंत))' + R, 'u'));
          if (rm) ADD('deadline', rm[0], rm, 'unclear', 'Relative timeframe — the exact date depends on when work starts.'); } }
      // budget: "₹40,000", "40 हज़ार", "50 हजार रुपये", "बजट 2 लाख", ranges "30-40 हज़ार" stay Unclear
      if (!has('budget')) {
        const U = '(?:k|K|हज़ार|हजार|लाख|करोड़|कोटी)';
        const rg = text.match(new RegExp('(?:बजट|बजेट|खर्च)[^.।\\n\\d]{0,25}?(\\d[\\d,]*(?:\\.\\d+)?\\s*' + U + '?\\s*(?:-|–|से|ते)\\s*\\d[\\d,]*(?:\\.\\d+)?\\s*' + U + '?)', 'u'));
        const mm = rg ? null : text.match(new RegExp('(?:₹|रु\\.?|रुपये|रुपए)\\s?\\d[\\d,]*(?:\\.\\d+)?\\s*' + U + '?|\\d[\\d,]*(?:\\.\\d+)?\\s*' + U + '?\\s*(?:रुपये|रुपए|रुपयांपर्यंत|रुपयांचे|रुपयांत|रुपया|रु\\.?)(?![\\u0900-\\u0963\\u0971-\\u097F])|(?:बजट|बजेट|खर्च)[^.।\\n\\d]{0,20}?' + AMT + '\\s*' + U + '?|' + L + AMT + '\\s*' + U + '[\\u0900-\\u0963\\u0971-\\u097F]*(?=\\s*(?:तक\\s*का\\s*|का\\s*|की\\s*)?(?:बजट|बजेट))|' + L + AMT + '\\s*(?:हज़ार|हजार|लाख|करोड़)', 'u'));
        if (rg) { const st = rg.index + rg[0].length - rg[1].length; add('budget', rg[1].trim(), quote(text, st, st + rg[1].length), 'unclear', 'A range, not a fixed amount — agree the final figure.', { amount: parseMoney(rg[1]) }); }
        else if (mm) { let st = mm.index, v = mm[0]; if (/^(?:बजट|बजेट|खर्च)/u.test(v)) { const am = v.match(new RegExp(AMT + '\\s*' + U + '?$', 'u')); if (am) { st += am.index; v = am[0]; } }
          add('budget', v.trim(), quote(text, st, st + v.trim().length), 'confirmed', 'Amount given.', { amount: money(v) }); } }
      // content owner
      const CW = 'फोटो|फ़ोटो|फोटोज़|फोटोज|तस्वीरें|तस्वीर|कंटेंट|टेक्स्ट|लोगो|सामग्री|मजकूर|माहिती|जानकारी|लेख|आर्टिकल';
      for (const m of findAll(text, new RegExp('(?:(' + CW + ')[^.।\\n]{0,25}?(?:हम|मैं|आम्ही|मी)[^.।\\n]{0,25}?|(?:हम|मैं|आम्ही|मी)[^.।\\n]{0,25}?(' + CW + ')[^.।\\n]{0,25}?)(?:देंगे|दूंगा|दूँगा|दूंगी|भेजेंगे|भेजूंगा|भेजूँगा|भेज\\s*देंगे|दे\\s*देंगे|देऊ|पाठवू|देतो|देईन)' + R, 'gu'))) {
        if (items.some(i => i.slot === 'content' && i.quote.start <= m.index && i.quote.end >= m.index)) continue;
        add('content', 'Client provides: ' + (m[1] || m[2]) + (/(बाद\s*में|नंतर)/.test(m[0]) ? ' (later)' : ''), quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — client side.', { owner: 'client' }); }
      for (const m of findAll(text, new RegExp(L + '(' + CW + ')[^.।\\n]{0,12}?(?:आप|तुम्ही)\\s*(?:लिखिए|लिखें|लिखेंगे|बनाइए|बनाएं|बनाएंगे|लिहा|लिहाल|तयार\\s*करा|तयार\\s*कराल)' + R, 'gu'))) { if (!items.some(i => i.slot === 'content' && i.quote.start <= m.index && i.quote.end >= m.index))
        add('content', 'Builder provides: ' + m[1], quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — builder side.', { owner: 'builder' }); }
      for (const m of findAll(text, new RegExp(L + '(?:आप|तुम्ही|तुम)[^.।\\n]{0,20}?(' + CW + ')[^.।\\n]{0,15}?(?:लिखें|लिखेंगे|लिखिए|लिखना|बनाएं|बनाइए|बनाना|लिहा|लिहाल|बनवा|तयार\\s*करा)' + R, 'gu')))
        add('content', 'Builder provides: ' + m[1], quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — builder side.', { owner: 'builder' });
      // platforms
      if (!has('platform')) { const PN = { 'मोबाइल': 'mobile', 'मोबाईल': 'mobile', 'फोन': 'mobile', 'फ़ोन': 'mobile', 'एंड्रॉइड': 'Android', 'एंड्रॉयड': 'Android', 'अँड्रॉइड': 'Android', 'आईफोन': 'iPhone (iOS)', 'आईफ़ोन': 'iPhone (iOS)', 'आयफोन': 'iPhone (iOS)', 'डेस्कटॉप': 'desktop', 'लैपटॉप': 'laptop', 'लॅपटॉप': 'laptop', 'टैबलेट': 'tablet' };
        const pm2 = findAll(text, new RegExp(L + '(' + Object.keys(PN).join('|') + ')' + R + '(?!\\s*(?:नंबर|नंबरवर|कॉल|करें|करो|करा))', 'gu'));
        if (pm2.length) { const a0 = pm2[0].index, near = pm2.filter(m => m.index - a0 < 80), b0 = near[near.length - 1].index + near[near.length - 1][0].length;
          add('platform', [...new Set(near.map(m => PN[m[1]]))].join(', '), quote(text, a0, b0), 'confirmed', 'Target devices named.'); } }
      // design, tech, audience, approver, revisions, support, done
      const one = (slot, src, why, st, val) => { if (has(slot)) return; const m = first(src); if (m) ADD(slot, val ? val(m) : m[0], m, st || 'confirmed', why); };
      one('design', '(?:ब्रांड|ब्रँड)\\s*(?:कलर|कलर्स|रंग)|(?:नीला|नीले|लाल|हरा|हरे|काला|काले|सफेद|सफ़ेद|बैंगनी|पीला|पीले|नारंगी|गुलाबी|निळा|हिरवा|काळा|पांढरा)\\s*(?:थीम|रंग|कलर)|फिग्मा|मॉकअप|रेफरेंस\\s*(?:साइट|वेबसाइट)', 'Design input mentioned.');
      one('tech', 'वर्डप्रेस|शॉपिफाई|डोमेन|होस्टिंग', 'Platform / hosting named.');
      one('audience', '(?:ग्राहकों|छात्रों|विद्यार्थियों|मरीज़ों|मरीजों|सदस्यों)\\s*के\\s*लिए|ग्राहकांसाठी|विद्यार्थ्यांसाठी|रुग्णांसाठी', 'Audience named.');
      one('approver', '(?:मालिक|ओनर|मैनेजर|बॉस|डॉक्टर|डायरेक्टर|पार्टनर|मालक|प्रिंसिपल|संस्थापक|सर|मैडम)[^.।\\n]{0,25}?(?:अप्रूव|मंज़ूरी|मंजूरी|मंजुरी|फाइनल\\s*करेंगे|फ़ाइनल\\s*करेंगे|फाइनल\\s*करतील|ठरवतील|तय\\s*करेंगे)[\\u0900-\\u0963\\u0971-\\u097F]*', 'Approver named.');
      if (!has('revisions')) { const m = text.match(new RegExp(L + '(' + NUMS + '|अनलिमिटेड|असीमित)\\s*(?:बार\\s*(?:का|के)?\\s*|राउंड\\s*(?:का|के)?\\s*)?(?:बदलाव|रिविज़न|रिवीजन|बदल|चेंजेस|चेंज)' + R, 'u'));
        if (m) { const unl = /अनलिमिटेड|असीमित/.test(m[1]); ADD('revisions', unl ? 'unlimited revisions' : num(m[1]) + ' revision round(s)', m, unl ? 'unclear' : 'confirmed', unl ? '"Unlimited" revisions has no end point.' : 'Revision count stated.'); } }
      one('support', 'मेंटेनेंस|मेंटेनन्स|सपोर्ट|देखरेख|देखभाल', 'Post-launch support mentioned.');
      one('done', '(?:तब\\s*)?पूरा\\s*माना\\s*जाएगा|अप्रूव\\s*होने\\s*पर|साइन\\s*ऑफ|पूर्ण\\s*मानले\\s*जाईल|मंजुरी\\s*मिळाल्यावर', 'Completion condition stated.');
    }

    // ---------- Tamil, Bengali, Gujarati: the same decisions, read from each script's own words ----------
    const SP = SCRIPT_PACKS[lang.code];
    if (SP) {
      const LB = '[' + SP.letters + 'a-zA-Z]', L = '(?<!' + LB + ')', R = '(?!' + LB + ')';
      const H = (src, fl) => new RegExp(L + '(?:' + src + ')' + R, fl || 'iu'); const has = sl => items.some(i => i.slot === sl);
      const ADD = (slot, value, m, st, why, extra) => add(slot, value, quote(text, m.index, m.index + m[0].length), st, why, extra);
      if (!has('type')) { let best = null; for (const [name, src] of SP.type) { const m = text.match(H(src)); if (m && (!best || m.index < best.m.index)) best = { name, m }; }
        if (best) { const pt = PROJECT_TYPES.find(p => p[0] === best.name); ptype = { name: best.name, hrs: pt ? pt[2] : 32 }; ADD('type', best.name, best.m, 'confirmed', 'Stated in the request.'); } }
      if (!pageCount) { const m = text.match(new RegExp('(?<![\\d,.])(\\d{1,3})\\s*(?:' + SP.pages + ')' + R.replace('(?!', '(?![' + SP.letters + ']*' + LB.slice(0, 0) + ''), 'u')) || text.match(new RegExp('(?<![\\d,.])(\\d{1,3})\\s*(?:' + SP.pages + ')', 'u'));
        if (m) { pageCount = +m[1]; ADD('scope', pageCount + (pageCount > 1 ? ' pages' : ' page'), m, 'confirmed', 'Explicit count.'); } }
      if (SP.items && !items.some(i => i.slot === 'scope' && /products/.test(i.value))) { const m = text.match(new RegExp('(?<![\\d,.])(\\d{1,4})\\s*(?:টা|টি)?\\s*(?:' + SP.items + ')', 'u')); if (m) ADD('scope', m[1] + ' products', m, 'confirmed', 'Item count stated.'); }
      for (const [name, src] of SP.features) { if (feats.some(f => f.name === name)) continue; const m = text.match(new RegExp(L + '(?:' + src + ')', 'iu')); if (!m) continue;
        const f = FEATURES.find(x => x[0] === name); const hrs = f ? f[2] : 4; feats.push({ name, hrs }); ADD('features', name, m, 'confirmed', 'Feature named in the request.', { hrs }); }
      if (!has('deadline')) {
        const dm = text.match(new RegExp('(?<!\\d)(\\d{1,2})\\s*(' + Object.keys(SP.months).join('|') + ')(?:,?\\s*(\\d{4}))?', 'u'));
        if (dm) { const d = roll(new Date(dm[3] ? +dm[3] : now.getFullYear(), SP.months[dm[2]], +dm[1]), !dm[3], now); const ok = new RegExp(SP.until, 'u').test(sentenceAt(sents, dm.index).text);
          deadline = d; ADD('deadline', ymd(d) + ' (' + d.toDateString().slice(0, 3) + ')', dm, ok ? 'confirmed' : 'unclear', ok ? 'Absolute date given.' : 'A date appears, but it is not clear it is the delivery date.', { date: ymd(d) }); }
        else { const rm = text.match(new RegExp(SP.relative, 'u')); if (rm) ADD('deadline', rm[0], rm, 'unclear', 'Relative timeframe — the exact date depends on when work starts.'); } }
      if (!has('budget')) { const U = '(?:' + SP.units.map(u => u[0]).join('|') + ')';
        const rg = text.match(new RegExp('(\\d[\\d,]*\\s*' + U + '?\\s*(?:-|–)\\s*\\d[\\d,]*\\s*' + U + ')', 'u'));
        const mm = rg ? null : text.match(new RegExp('₹\\s?\\d[\\d,]*(?:\\.\\d+)?\\s*' + U + '?|\\d[\\d,]*(?:\\.\\d+)?\\s*' + U + '[' + SP.letters + ']*(?:\\s*(?:' + SP.currency + '))?|\\d[\\d,]*(?:\\.\\d+)?\\s*(?:' + SP.currency + ')|(?:' + SP.budget + ')[^.।\\n\\d]{0,20}?\\d[\\d,]*(?:\\.\\d+)?\\s*' + U + '?', 'u'));
        const val = v => { let n = parseFloat(v.replace(/[^\d.]/g, '')) || 0; for (const [u, k] of SP.units) if (new RegExp(u, 'u').test(v)) { n *= k; break; } return { value: n, currency: 'INR' }; };
        if (rg) add('budget', rg[1].trim(), quote(text, rg.index, rg.index + rg[1].length), 'unclear', 'A range, not a fixed amount — agree the final figure.', { amount: val(rg[1]) });
        else if (mm) { let st = mm.index, v = mm[0]; const lead = v.match(new RegExp('^(?:' + SP.budget + ')[^\\d]*', 'u')); if (lead) { st += lead[0].length; v = v.slice(lead[0].length); }
          add('budget', v.trim(), quote(text, st, st + v.trim().length), 'confirmed', 'Amount given.', { amount: val(v) }); } }
      for (const m of findAll(text, new RegExp('(?:(' + SP.contentWords + ')[^.।\\n]{0,30}?(?:' + SP.we + ')[^.।\\n]{0,25}?|(?:' + SP.we + ')[^.।\\n]{0,25}?(' + SP.contentWords + ')[^.।\\n]{0,25}?)(?:' + SP.give + ')', 'gu'))) {
        if (items.some(i => i.slot === 'content' && i.quote.start <= m.index && i.quote.end >= m.index)) continue;
        add('content', 'Client provides: ' + (m[1] || m[2]), quote(text, m.index, m.index + m[0].length), 'confirmed', 'Responsibility stated — client side.', { owner: 'client' }); }
      if (!has('platform')) { const pm = findAll(text, new RegExp(L + '(' + Object.keys(SP.devices).join('|') + ')', 'gu'));
        if (pm.length) { const a0 = pm[0].index, near = pm.filter(m => m.index - a0 < 80), b0 = near[near.length - 1].index + near[near.length - 1][0].length; add('platform', [...new Set(near.map(m => SP.devices[m[1]]))].join(', '), quote(text, a0, b0), 'confirmed', 'Target devices named.'); } }
    }

    // ---------- Evidence Engine: contradictions and updates ----------
    // A client who says "budget 40k" and later "keep it under 30k" has given two answers. We never silently pick one:
    // inside the first message it is a CONTRADICTION (both quotes shown, the decision goes back to Unclear);
    // when the newer value comes from the client's answers it is an UPDATE (the newer one wins, the old one is kept as history).
    const ansAt = text.indexOf('\nClient answers:\n'); const conflicts = [], updates = [];
    const isAns = q => ansAt >= 0 && q.start > ansAt;
    {
      const mentions = { budget: [], deadline: [], scope: [] };
      // money: needs a currency mark or a k/lakh/हज़ार unit; ranges and hosting/monthly costs are not the project budget
      const MRE = /(?:₹|rs\.?|inr|\$|usd|रु\.?|रुपये|रुपए)\s?\d[\d,]*(?:\.\d+)?\s?(?:k|lakhs?|lac|crore|thousand|हज़ार|हजार|लाख)?(?![\da-z])|(?<![\d.,₹$])\d[\d,]*(?:\.\d+)?\s?(?:(?:k|lakhs?|lac|crore|thousand)(?![a-z])|(?:हज़ार|हजार|लाख)[\u0900-\u0963\u0971-\u097F]*)(?:\s?(?:rupees|rs\.?|inr|रुपये|रुपए))?|(?<![\d.,₹$])\d[\d,]*(?:\.\d+)?\s?(?:rupees|रुपये|रुपए)|(?<![\d.,₹$])\d[\d,]*\s?(?:ஆயிர(?:ம்|த்)|லட்ச(?:ம்|த்)|হাজার|লাখ|હજાર|લાખ)/gi;
      for (const m of findAll(text, MRE)) { const a = m.index, b = a + m[0].length; const near = text.slice(Math.max(0, a - 6), b + 8);
        if (/\d\s*(?:-|–|to|से|ते)\s*$/i.test(text.slice(Math.max(0, a - 8), a)) || /^\s*(?:-|–|to|से|ते)\s*\d/i.test(text.slice(b, b + 6))) continue;
        const ctx = sentenceAt(sents, a).text; if (/\b(hosting|domain|per month|monthly|a month|\/month|per year|yearly|salary|emi|rent|advance)\b|महीना|प्रति|किराया|एडवांस/i.test(ctx)) continue;
        // an amount with a unit (40k, 2 lakh, 40 हजार) or a currency mark is money; a bare number needs a budget word nearby
        if (/^\s*(?:users?|visitors?|followers?|downloads?|views?|subscribers?|members?|यूज़र|यूजर|विज़िटर|फॉलोअर)/i.test(text.slice(b, b + 14))) continue;
        if (!/(k|lakhs?|lac|crore|thousand|हज़ार|हजार|लाख|ஆயிர|லட்ச|হাজার|লাখ|હજાર|લાખ)/i.test(m[0]) && !/\b(budget|cost|price|pay|spend|kharcha|fee|quote|max|under|within|upto|up to|total|tak|chalega)\b|बजट|बजेट|खर्च|कीमत|दाम|पैसे|किंमत|अंदर|तक|पर्यंत|₹|rs|रुपये|रुपए|\$/i.test(ctx)) continue;
        if (/^\s*(?:%|percent|प्रतिशत)/i.test(text.slice(b, b + 9))) continue;
        const v = parseMoney(m[0]); if (v.value >= 500 || v.currency !== 'INR') mentions.budget.push({ key: v.currency + Math.round(v.value), show: m[0].trim(), q: quote(text, a, b), amount: v }); }
      // absolute dates in a delivery sentence
      for (const m of findAll(text, new RegExp(dateRe.source, 'gi'))) { const d = parseDate(m[0], now); if (!d) continue; const ctx = sentenceAt(sents, m.index).text;
        if (!/\b(by|before|deadline|due|launch|live|deliver|ready|until|till|on|complete|date)\b|तक|पहले|पर्यंत|आधी|डेडलाइन|लॉन्च/i.test(ctx)) continue; mentions.deadline.push({ key: ymd(d), show: m[0], q: quote(text, m.index, m.index + m[0].length), date: d }); }
      for (const m of findAll(text, /(?<!\d)\d{1,2}\s*(?:जनवरी|जानेवारी|फ़रवरी|फरवरी|फेब्रुवारी|मार्च|अप्रैल|एप्रिल|मई|जून|जुलाई|जुलै|अगस्त|ऑगस्ट|सितंबर|सितम्बर|सप्टेंबर|अक्टूबर|ऑक्टोबर|नवंबर|नवम्बर|नोव्हेंबर|दिसंबर|दिसम्बर|डिसेंबर)(?:,?\s*\d{4})?/gu)) { const d = parseDate(m[0], now); if (!d) continue;
        if (!mentions.deadline.some(x => x.q.start === m.index)) mentions.deadline.push({ key: ymd(d), show: m[0], q: quote(text, m.index, m.index + m[0].length), date: d }); }
      // page counts
      for (const m of findAll(text, new RegExp('(?<![\\d,.])\\b(\\d{1,3}|' + Object.keys(NUMWORDS).join('|') + ')[ \\t]*(?:-[ \\t]*)?(pages?|screens?)\\b|(?<![\\d,.])(\\d{1,3})\\s*(?:पेज|पेजेस|पन्ने|पृष्ठ|पानं|पाने)(?:ची|चे|चा)?(?![\\u0900-\\u0963\\u0971-\\u097F])', 'gi'))) {
        const n = m[3] ? +m[3] : /\d/.test(m[1]) ? +m[1] : NUMWORDS[m[1].toLowerCase()]; mentions.scope.push({ key: String(n), show: n + ' pages', q: quote(text, m.index, m.index + m[0].length), n }); }
      for (const slot of ['budget', 'deadline', 'scope']) {
        const ms = mentions[slot]; const keys = [...new Set(ms.map(x => x.key))]; if (keys.length < 2) continue;
        const req = ms.filter(x => !isAns(x.q)), ans = ms.filter(x => isAns(x.q)); const ansKeys = [...new Set(ans.map(x => x.key))];
        // the item that carries this decision's value (the count item for pages, never a page-name list)
        const carrier = items.find(i => i.slot === slot && i.status !== 'missing' && (slot !== 'scope' || /^\d+ (page|screen)/.test(i.value)) && (slot !== 'budget' || i.amount) && (slot !== 'deadline' || i.date));
        if (ans.length && ansKeys.length === 1 && req.some(x => x.key !== ansKeys[0])) { // the client's answer replaces what the request said
          const nw = ans[ans.length - 1], old = req.filter(x => x.key !== nw.key);
          const val = slot === 'deadline' ? ymd(nw.date) + ' (' + nw.date.toDateString().slice(0, 3) + ')' : nw.show;
          if (carrier) Object.assign(carrier, { value: val, quote: nw.q, status: 'confirmed', source: 'client', reason: 'Updated by the client\'s answer. The request first said "' + old.map(o => o.q.text).join('", "') + '".' }, slot === 'deadline' ? { date: ymd(nw.date) } : slot === 'budget' ? { amount: nw.amount } : {});
          else add(slot, val, nw.q, 'confirmed', 'Given in the client\'s answer.');
          if (slot === 'deadline') deadline = nw.date; if (slot === 'scope') pageCount = nw.n;
          updates.push({ slot, label: SLOT[slot].label, from: old.map(o => ({ value: o.show, quote: o.q })), to: { value: nw.show, quote: nw.q } });
        } else { // two different answers inside the same message (or two different answers from the client): ask, never guess
          const seen = new Set(), uniq = ms.filter(x => !seen.has(x.key) && seen.add(x.key));
          conflicts.push({ slot, label: SLOT[slot].label, mentions: uniq.map(x => ({ value: x.show, quote: x.q, fromAnswers: isAns(x.q) })) });
          for (const it of items.filter(i => i.slot === slot && i.status === 'confirmed' && (slot !== 'scope' || /^\d+ (page|screen)/.test(i.value)))) { it.status = 'unclear'; it.reason = 'The client gave different ' + SLOT[slot].label.toLowerCase() + ' values: "' + uniq.map(x => x.q.text).join('" and "') + '". Ask which one is final.'; it.conflict = true; }
          for (const x of uniq) if (!items.some(i => i.slot === slot && i.quote && i.quote.start === x.q.start)) items.push({ id: 'i' + (++uid), slot, label: SLOT[slot].label, value: slot === 'deadline' ? ymd(x.date) : x.show, status: 'unclear', quote: x.q, reason: 'One of ' + uniq.length + ' different ' + SLOT[slot].label.toLowerCase() + ' values the client gave.', source: isAns(x.q) ? 'client' : 'rules', conflict: true });
          if (slot === 'deadline') deadline = null;
        }
      }
    }
    // where each line came from: the request itself, or the client's answers
    for (const it of items) if (it.source === 'rules' && it.quote && isAns(it.quote)) it.source = 'client';

    // vague terms downgrade confirmed items whose quote contains them
    for (const it of items) if (it.status === 'confirmed') { const v = vague.find(v => v.start >= it.quote.start && v.end <= it.quote.end); if (v) { it.status = 'unclear'; it.reason = 'Contains the vague term "' + v.term + '".'; } }
    // a vague term in a slot with no item makes the slot unclear (cited)
    for (const v of vague) if (!items.some(i => i.slot === v.slot)) { items.push({ id: 'i' + (++uid), slot: v.slot, label: SLOT[v.slot].label, value: '"' + v.term + '"', status: 'unclear', quote: quote(text, v.start, v.end), reason: v.why, source: 'rules' }); }

    // missing slots
    const missing = [];
    for (const s of SLOTS) if (!items.some(i => i.slot === s.id)) missing.push({ id: 'm_' + s.id, slot: s.id, label: s.label, status: 'missing', value: 'To be confirmed', quote: null, reason: 'The request does not settle this.', source: 'rules' });

    // quotes are shown in the client's own script and digits (the analysis ran on a copy with Western digits, same positions)
    for (const it of items) if (it.quote) it.quote.text = orig.slice(it.quote.start, it.quote.end);
    for (const v of vague) v.term = orig.slice(v.start, v.end);
    for (const c of conflicts) for (const x of c.mentions) x.quote.text = orig.slice(x.quote.start, x.quote.end);
    for (const u of updates) { u.to.quote.text = orig.slice(u.to.quote.start, u.to.quote.end); for (const f of u.from) f.quote.text = orig.slice(f.quote.start, f.quote.end); }
    const all = gate(orig, items).accepted.concat(missing);
    const out = finish(orig, all, vague, { ptype, pageCount, feats, deadline, now, sents, conflicts, lang });
    out.conflicts = conflicts; out.updates = updates; out.lang = lang; return out;
  }

  function parseMoney(s) {
    const l = s.toLowerCase(); let n = parseFloat(l.replace(/[^\d.]/g, '')) || 0;
    if (/lakh|lac|लाख|லட்ச|লাখ|લાખ/.test(l)) n *= 1e5; else if (/crore|करोड़|कोटी/.test(l)) n *= 1e7; else if (/\d\s?k\b|thousand|हज़ार|हजार|ஆயிர|হাজার|હજાર/.test(l)) n *= 1e3;
    const cur = /\$|usd|dollar/.test(l) ? 'USD' : /€|eur/.test(l) ? 'EUR' : /£|gbp|pound/.test(l) ? 'GBP' : 'INR';
    return { value: n, currency: cur };
  }

  // ---------- the Assumption Firewall: verbatim-quote grounding gate ----------
  function gate(text, items) {
    const accepted = [], rejected = [];
    for (const it of items) {
      if (it.status === 'missing') { accepted.push(it); continue; }
      const q = it.quote;
      let ok = q && typeof q.text === 'string' && q.text.trim().length > 1;
      if (ok && !(typeof q.start === 'number' && text.slice(q.start, q.end) === q.text)) {
        const i = text.toLowerCase().indexOf(q.text.toLowerCase().trim());
        if (i >= 0) { q.start = i; q.end = i + q.text.trim().length; q.text = text.slice(q.start, q.end); } else ok = false;
      }
      if (ok && !SLOT[it.slot]) ok = false;
      // second check: the VALUE must be grounded in the quote too. A real quote attached to an interpreted value
      // ("for my bakery" -> "local customers") is an assumption, so it can only enter as Unclear, never Confirmed.
      if (ok && it.status === 'confirmed' && it.source !== 'rules') { const words = w => String(w).toLowerCase().match(/[a-z0-9\u0900-\u097f]{3,}|\d+/g) || []; const qw = new Set(words(q.text)); const vw = words(it.value).filter(x => !/^(the|and|for|with|page|pages|our|your)$/.test(x));
        if (vw.length && !vw.some(x => qw.has(x) || [...qw].some(y => y.startsWith(x.slice(0, 5)) || x.startsWith(y.slice(0, 5))))) { it.status = 'unclear'; it.reason = 'AI interpretation of "' + q.text + '" — the client did not say this directly. Confirm before relying on it.'; } }
      if (ok) accepted.push(it); else rejected.push(Object.assign({}, it, { rejectedBecause: q && q.text ? 'Quote "' + String(q.text).slice(0, 60) + '" does not appear in the request — that would be an assumption.' : 'No supporting quote — assumptions cannot enter the brief.' }));
    }
    return { accepted, rejected };
  }

  // Merge AI-proposed items (from the LLM) — every one must pass the gate.
  function mergeProposals(result, proposals) {
    const clean = (proposals || []).map((p, i) => ({ id: 'ai' + i, slot: p.slot, label: (SLOT[p.slot] || {}).label || p.slot, value: String(p.value || '').slice(0, 160), status: p.status === 'confirmed' ? 'confirmed' : 'unclear', quote: { text: String(p.quote || '') }, reason: 'Suggested by AI, verified against the request text.', source: 'ai' }));
    const g = gate(result.original, clean);
    const items = result.items.filter(i => !(i.status === 'missing' && g.accepted.some(a => a.slot === i.slot)));
    for (const a of g.accepted) if (!items.some(i => i.slot === a.slot && i.value.toLowerCase() === a.value.toLowerCase())) items.push(a);
    const out = finish(result.original, items, result.vague, result._ctx);
    out.firewall = (result.firewall || []).concat(g.rejected.map(r => ({ at: Date.now(), value: r.value, slot: r.slot, why: r.rejectedBecause })));
    return out;
  }

  // ---------- questions in the client's language (Hindi, Marathi) ----------
  const QL = {
    hi: { type: 'हम ठीक-ठीक क्या बना रहे हैं — वेबसाइट, मोबाइल ऐप, ऑनलाइन स्टोर या कुछ और?', scope: 'कितने पेज या स्क्रीन चाहिए, और उनके नाम क्या होंगे (जैसे होम, अबाउट, संपर्क)?', features: 'पहले दिन से कौन-से फीचर्स काम करने चाहिए (जैसे संपर्क फॉर्म, बुकिंग, पेमेंट, लॉगिन)?', deadline: 'डिलीवरी की सही तारीख़ क्या है, और क्या यह पक्की लॉन्च तारीख़ है या सिर्फ़ लक्ष्य?', content: 'टेक्स्ट, फोटो और लोगो कौन देगा — आप, या हमें बनाने होंगे?', done: 'हम दोनों कैसे तय करेंगे कि काम पूरा हो गया — कौन अप्रूव करेगा और किस चेकलिस्ट से?', budget: 'इस प्रोजेक्ट के लिए आपने कितना बजट रखा है?', platform: 'यह किन डिवाइस पर चलना चाहिए — फोन, कंप्यूटर, iPhone, Android?', design: 'क्या आपके पास ब्रांड के रंग, लोगो या कोई रेफरेंस डिज़ाइन है जिसे फॉलो करना है?', tech: 'क्या आपके पास पहले से डोमेन और होस्टिंग है, या कोई प्लेटफ़ॉर्म चाहिए (WordPress, Shopify)?', audience: 'इसके मुख्य यूज़र कौन हैं, और उन्हें इस पर क्या करना चाहिए?', approver: 'डिज़ाइन और लॉन्च पर आख़िरी मंज़ूरी कौन देगा?', revisions: 'कितने राउंड बदलाव शामिल होंगे?', support: 'क्या लॉन्च के बाद मेंटेनेंस या सपोर्ट चाहिए, और कितने समय के लिए?' },
    mr: { type: 'आपण नेमकं काय बनवत आहोत — वेबसाईट, मोबाईल ॲप, ऑनलाइन स्टोअर की आणखी काही?', scope: 'किती पेज किंवा स्क्रीन हवे आहेत, आणि त्यांची नावे काय असतील (उदा. होम, अबाउट, संपर्क)?', features: 'पहिल्या दिवसापासून कोणती फीचर्स चालू हवीत (उदा. संपर्क फॉर्म, बुकिंग, पेमेंट, लॉगिन)?', deadline: 'डिलिव्हरीची नेमकी तारीख कोणती, आणि ती पक्की लॉन्च तारीख आहे की फक्त अंदाज?', content: 'मजकूर, फोटो आणि लोगो कोण देणार — तुम्ही, की आम्ही तयार करायचे?', done: 'काम पूर्ण झालं हे आपण दोघं कसं ठरवणार — कोण मंजुरी देणार आणि कोणत्या यादीनुसार?', budget: 'या प्रोजेक्टसाठी तुम्ही किती बजेट ठरवलं आहे?', platform: 'हे कोणत्या डिव्हाइसवर चालायला हवं — फोन, कॉम्प्युटर, iPhone, Android?', design: 'तुमच्याकडे ब्रँडचे रंग, लोगो किंवा एखादं रेफरन्स डिझाइन आहे का?', tech: 'तुमच्याकडे आधीच डोमेन आणि होस्टिंग आहे का, की एखादा प्लॅटफॉर्म हवा आहे (WordPress, Shopify)?', audience: 'याचे मुख्य वापरकर्ते कोण आहेत, आणि त्यांनी यावर काय करायला हवं?', approver: 'डिझाइन आणि लॉन्चला अंतिम मंजुरी कोण देणार?', revisions: 'बदलांच्या किती फेऱ्या समाविष्ट असतील?', support: 'लॉन्चनंतर मेंटेनन्स किंवा सपोर्ट हवा आहे का, आणि किती काळासाठी?' }
  };
  const VQL = {
    hi: { design: 'आपने {t} लिखा — कृपया 2–3 वेबसाइट भेजें जिनका लुक आपको पसंद है, और बताइए उनमें क्या पसंद है।', scope: 'आपने {t} लिखा — इसका मतलब कितने पेज और कौन-से फीचर्स? सही संख्या बताइए।', done: 'आपने {t} लिखा — काम पूरा मानने के लिए कौन-सी 3 चीज़ें ज़रूर होनी चाहिए?', deadline: 'आपने {t} लिखा — इसे किस तारीख़ तक लाइव होना ज़रूरी है?', budget: 'आपने {t} लिखा — आपका अधिकतम बजट कितना है, रुपयों में?', features: 'आपने {t} लिखा — कृपया हर फीचर की पूरी सूची दें; जो सूची में नहीं है, वह अलग से जोड़ा जाएगा।', tech: 'आपने {t} लिखा — कितने यूज़र्स या किस तरह की सुरक्षा चाहिए?' },
    mr: { design: 'तुम्ही {t} लिहिलं — तुम्हाला आवडणाऱ्या 2–3 वेबसाईट पाठवा आणि त्यात काय आवडतं ते सांगा.', scope: 'तुम्ही {t} लिहिलं — म्हणजे नेमके किती पेज आणि कोणती फीचर्स?', done: 'तुम्ही {t} लिहिलं — काम पूर्ण मानण्यासाठी कोणत्या 3 गोष्टी नक्की हव्यात?', deadline: 'तुम्ही {t} लिहिलं — हे कोणत्या तारखेपर्यंत लाइव्ह व्हायला हवं?', budget: 'तुम्ही {t} लिहिलं — तुमचं जास्तीत जास्त बजेट किती आहे, रुपयांमध्ये?', features: 'तुम्ही {t} लिहिलं — कृपया सगळ्या फीचर्सची यादी द्या; यादीत नसलेलं वेगळं धरलं जाईल.', tech: 'तुम्ही {t} लिहिलं — किती वापरकर्ते किंवा कोणत्या प्रकारची सुरक्षा हवी?' }
  };
  const UQL = { hi: 'आपने लिखा "{q}" — क्या यह लॉन्च के लिए ज़रूरी है, और इसमें ठीक-ठीक क्या शामिल होना चाहिए?', mr: 'तुम्ही लिहिलं "{q}" — हे लॉन्चसाठी आवश्यक आहे का, आणि त्यात नेमकं काय असावं?' };
  const CNAME = { en: { budget: 'budget', deadline: 'deadline', scope: 'number of pages' }, hi: { budget: 'बजट', deadline: 'डेडलाइन', scope: 'पेजों की संख्या' }, mr: { budget: 'बजेट', deadline: 'डेडलाइन', scope: 'पेजची संख्या' } };
  const CQ = { en: 'You gave two different values for the {s}: {v}. Which one is final?', hi: 'आपने {s} के लिए दो अलग बातें लिखी हैं: {v}। इनमें से कौन-सी फ़ाइनल है?', mr: 'तुम्ही {s} साठी दोन वेगळ्या गोष्टी लिहिल्या आहेत: {v}. यापैकी कोणती अंतिम आहे?' };
  Object.assign(QL, {
    ta: { type: 'நாங்கள் சரியாக என்ன உருவாக்க வேண்டும் — இணையதளம், மொபைல் ஆப், ஆன்லைன் கடை அல்லது வேறு ஏதாவது?', scope: 'எத்தனை பக்கங்கள் அல்லது திரைகள் வேண்டும், அவற்றின் பெயர்கள் என்ன (உதா: முகப்பு, எங்களைப் பற்றி, தொடர்பு)?', features: 'முதல் நாளிலிருந்தே எந்த வசதிகள் வேலை செய்ய வேண்டும் (உதா: தொடர்பு படிவம், முன்பதிவு, பணம் செலுத்துதல், லாகின்)?', deadline: 'சரியான டெலிவரி தேதி என்ன, அது உறுதியான தேதியா அல்லது இலக்கு மட்டுமா?', content: 'உரை, புகைப்படங்கள், லோகோ யார் தருவார்கள் — நீங்களா, அல்லது நாங்கள் உருவாக்க வேண்டுமா?', done: 'வேலை முடிந்தது என்று இருவரும் எப்படி முடிவு செய்வோம் — யார் ஒப்புதல் தருவார்கள், எந்த பட்டியலின்படி?', budget: 'இந்த திட்டத்திற்கு நீங்கள் எவ்வளவு பட்ஜெட் வைத்துள்ளீர்கள்?', platform: 'இது எந்த சாதனங்களில் இயங்க வேண்டும் — மொபைல், கணினி, iPhone, Android?', design: 'பிராண்ட் நிறங்கள், லோகோ அல்லது பின்பற்ற வேண்டிய மாதிரி வடிவமைப்பு உங்களிடம் உள்ளதா?', tech: 'டொமைன் மற்றும் ஹோஸ்டிங் ஏற்கனவே உள்ளதா, அல்லது ஏதாவது தளம் வேண்டுமா (WordPress, Shopify)?', audience: 'இதன் முக்கிய பயனர்கள் யார், அவர்கள் இதில் என்ன செய்ய வேண்டும்?', approver: 'வடிவமைப்பு மற்றும் வெளியீட்டுக்கு இறுதி ஒப்புதல் யார் தருவார்?', revisions: 'எத்தனை சுற்று மாற்றங்கள் சேர்க்கப்படும்?', support: 'வெளியீட்டுக்குப் பிறகு பராமரிப்பு அல்லது ஆதரவு வேண்டுமா, எவ்வளவு காலத்திற்கு?' },
    bn: { type: 'আমরা ঠিক কী বানাব — ওয়েবসাইট, মোবাইল অ্যাপ, অনলাইন দোকান, নাকি অন্য কিছু?', scope: 'কতগুলো পেজ বা স্ক্রিন লাগবে, আর সেগুলোর নাম কী হবে (যেমন হোম, আমাদের সম্পর্কে, যোগাযোগ)?', features: 'প্রথম দিন থেকেই কোন কোন ফিচার কাজ করতে হবে (যেমন যোগাযোগ ফর্ম, বুকিং, পেমেন্ট, লগইন)?', deadline: 'ডেলিভারির সঠিক তারিখ কোনটা, আর সেটা কি নির্দিষ্ট লঞ্চের তারিখ নাকি শুধু লক্ষ্য?', content: 'লেখা, ছবি আর লোগো কে দেবে — আপনি, নাকি আমাদের বানাতে হবে?', done: 'কাজ শেষ হয়েছে কিনা আমরা দুজনে কীভাবে ঠিক করব — কে অনুমোদন দেবেন, কোন তালিকা অনুযায়ী?', budget: 'এই প্রজেক্টের জন্য আপনি কত বাজেট রেখেছেন?', platform: 'এটা কোন কোন ডিভাইসে চলবে — মোবাইল, কম্পিউটার, iPhone, Android?', design: 'আপনার কাছে কি ব্র্যান্ডের রং, লোগো বা অনুসরণ করার মতো কোনো রেফারেন্স ডিজাইন আছে?', tech: 'আপনার কি আগে থেকেই ডোমেইন আর হোস্টিং আছে, নাকি কোনো প্ল্যাটফর্ম চান (WordPress, Shopify)?', audience: 'এর মূল ব্যবহারকারী কারা, আর তারা এখানে কী করবেন?', approver: 'ডিজাইন আর লঞ্চের চূড়ান্ত অনুমোদন কে দেবেন?', revisions: 'কত রাউন্ড পরিবর্তন অন্তর্ভুক্ত থাকবে?', support: 'লঞ্চের পরে রক্ষণাবেক্ষণ বা সাপোর্ট লাগবে কি, আর কতদিনের জন্য?' },
    gu: { type: 'આપણે ચોક્કસ શું બનાવીએ છીએ — વેબસાઇટ, મોબાઇલ એપ, ઓનલાઇન સ્ટોર કે બીજું કંઈ?', scope: 'કેટલા પેજ કે સ્ક્રીન જોઈએ છે, અને તેના નામ શું હશે (જેમ કે હોમ, અમારા વિશે, સંપર્ક)?', features: 'પહેલા દિવસથી કયા ફીચર્સ ચાલુ હોવા જોઈએ (જેમ કે સંપર્ક ફોર્મ, બુકિંગ, પેમેન્ટ, લોગિન)?', deadline: 'ડિલિવરીની ચોક્કસ તારીખ કઈ છે, અને તે પાકી લોન્ચ તારીખ છે કે માત્ર લક્ષ્ય?', content: 'લખાણ, ફોટા અને લોગો કોણ આપશે — તમે, કે અમારે બનાવવાના છે?', done: 'કામ પૂરું થયું એ આપણે બંને કેવી રીતે નક્કી કરીશું — કોણ મંજૂરી આપશે અને કઈ યાદી મુજબ?', budget: 'આ પ્રોજેક્ટ માટે તમે કેટલું બજેટ રાખ્યું છે?', platform: 'આ કયા ડિવાઇસ પર ચાલવું જોઈએ — મોબાઇલ, કમ્પ્યુટર, iPhone, Android?', design: 'શું તમારી પાસે બ્રાન્ડના રંગો, લોગો કે અનુસરવા જેવી કોઈ રેફરન્સ ડિઝાઇન છે?', tech: 'શું તમારી પાસે પહેલેથી ડોમેન અને હોસ્ટિંગ છે, કે કોઈ પ્લેટફોર્મ જોઈએ છે (WordPress, Shopify)?', audience: 'આના મુખ્ય વપરાશકર્તાઓ કોણ છે, અને તેમણે અહીં શું કરવાનું છે?', approver: 'ડિઝાઇન અને લોન્ચ માટે અંતિમ મંજૂરી કોણ આપશે?', revisions: 'ફેરફારના કેટલા રાઉન્ડ સામેલ હશે?', support: 'લોન્ચ પછી મેન્ટેનન્સ કે સપોર્ટ જોઈએ છે, અને કેટલા સમય માટે?' }
  });
  Object.assign(VQL, {
    ta: { design: 'நீங்கள் {t} என்று எழுதினீர்கள் — உங்களுக்குப் பிடித்த 2–3 இணையதளங்களை அனுப்புங்கள், அவற்றில் என்ன பிடிக்கும் என்றும் சொல்லுங்கள்.', deadline: 'நீங்கள் {t} என்று எழுதினீர்கள் — எந்த தேதிக்குள் இது தயாராக வேண்டும்?', budget: 'நீங்கள் {t} என்று எழுதினீர்கள் — உங்கள் அதிகபட்ச பட்ஜெட் எவ்வளவு, ரூபாயில்?', scope: 'நீங்கள் {t} என்று எழுதினீர்கள் — சரியாக எத்தனை பக்கங்கள், எந்த வசதிகள்?', any: 'நீங்கள் {t} என்று எழுதினீர்கள் — இதன் சரியான அர்த்தம் என்ன? தெளிவாகச் சொல்லுங்கள்.' },
    bn: { design: 'আপনি {t} লিখেছেন — আপনার পছন্দের ২–৩টি ওয়েবসাইট পাঠান, আর সেগুলোর কী ভালো লাগে বলুন।', deadline: 'আপনি {t} লিখেছেন — কোন তারিখের মধ্যে এটা চালু হতেই হবে?', budget: 'আপনি {t} লিখেছেন — আপনার সর্বোচ্চ বাজেট কত, টাকায়?', scope: 'আপনি {t} লিখেছেন — ঠিক কতগুলো পেজ আর কোন কোন ফিচার?', any: 'আপনি {t} লিখেছেন — এর ঠিক মানে কী? একটু পরিষ্কার করে বলুন।' },
    gu: { design: 'તમે {t} લખ્યું — તમને ગમતી 2–3 વેબસાઇટ મોકલો, અને તેમાં શું ગમે છે તે જણાવો.', deadline: 'તમે {t} લખ્યું — કઈ તારીખ સુધીમાં આ લાઇવ થવું જ જોઈએ?', budget: 'તમે {t} લખ્યું — તમારું વધુમાં વધુ બજેટ કેટલું છે, રૂપિયામાં?', scope: 'તમે {t} લખ્યું — ચોક્કસ કેટલા પેજ અને કયા ફીચર્સ?', any: 'તમે {t} લખ્યું — તેનો ચોક્કસ અર્થ શું છે? સ્પષ્ટ જણાવો.' }
  });
  Object.assign(UQL, { ta: 'நீங்கள் "{q}" என்று எழுதினீர்கள் — இது வெளியீட்டுக்கு அவசியமா, இதில் சரியாக என்ன இருக்க வேண்டும்?', bn: 'আপনি লিখেছেন "{q}" — এটা কি লঞ্চের জন্য জরুরি, আর এতে ঠিক কী কী থাকবে?', gu: 'તમે લખ્યું "{q}" — શું આ લોન્ચ માટે જરૂરી છે, અને તેમાં ચોક્કસ શું હોવું જોઈએ?' });
  Object.assign(CNAME, { ta: { budget: 'பட்ஜெட்', deadline: 'கடைசி தேதி', scope: 'பக்கங்களின் எண்ணிக்கை' }, bn: { budget: 'বাজেট', deadline: 'ডেডলাইন', scope: 'পেজের সংখ্যা' }, gu: { budget: 'બજેટ', deadline: 'ડેડલાઇન', scope: 'પેજની સંખ્યા' } });
  Object.assign(CQ, { ta: 'நீங்கள் {s} க்கு இரண்டு வெவ்வேறு மதிப்புகளை எழுதியுள்ளீர்கள்: {v}. இவற்றில் எது இறுதியானது?', bn: 'আপনি {s} নিয়ে দুটো আলাদা কথা লিখেছেন: {v}। এর মধ্যে কোনটা চূড়ান্ত?', gu: 'તમે {s} માટે બે અલગ વાત લખી છે: {v}. એમાંથી કઈ અંતિમ છે?' });
  const LOCS = ['hi', 'mr', 'ta', 'bn', 'gu'], AND = { en: ' and ', hi: ' और ', mr: ' आणि ', ta: ' மற்றும் ', bn: ' আর ', gu: ' અને ' };
  const locAll = f => Object.fromEntries(LOCS.map(l => [l, f(l)]));
  const conflictQ = (c, lg) => CQ[lg].replace('{s}', CNAME[lg][c.slot]).replace('{v}', c.mentions.map(m => '"' + m.quote.text + '"').join(AND[lg]));

  function finish(text, items, vague, ctx) {
    const order = { confirmed: 0, unclear: 1, missing: 2 };
    items.sort((a, b) => SLOTS.findIndex(s => s.id === a.slot) - SLOTS.findIndex(s => s.id === b.slot) || order[a.status] - order[b.status]);
    // clarity score: per slot best status
    let got = 0, tot = 0; const slotStatus = {};
    for (const s of SLOTS) {
      const its = items.filter(i => i.slot === s.id);
      const st = its.some(i => i.status === 'confirmed') ? 'confirmed' : its.some(i => i.status === 'unclear') ? 'unclear' : 'missing';
      slotStatus[s.id] = st; tot += s.w; got += s.w * (st === 'confirmed' ? 1 : st === 'unclear' ? 0.4 : 0);
    }
    const vaguePenalty = Math.min(20, vague.length * 2);
    const clarity = Math.max(0, Math.round(got / tot * 100 - vaguePenalty));
    const counts = { confirmed: 0, unclear: 0, missing: 0 }; for (const s of SLOTS) counts[slotStatus[s.id]]++;
    // risks
    const scopeRisk = Math.min(100, Math.round((slotStatus.scope !== 'confirmed') * 30 + (slotStatus.features !== 'confirmed') * 25 + vague.filter(v => v.slot === 'scope' || v.slot === 'features').length * 12 + (slotStatus.done !== 'confirmed') * 20));
    const timeRisk = Math.min(100, Math.round((slotStatus.deadline === 'missing' ? 45 : slotStatus.deadline === 'unclear' ? 30 : 0) + vague.filter(v => v.slot === 'deadline').length * 25 + (slotStatus.content !== 'confirmed') * 20));
    const moneyRisk = Math.min(100, Math.round((slotStatus.budget === 'missing' ? 45 : slotStatus.budget === 'unclear' ? 30 : 0) + (slotStatus.revisions !== 'confirmed') * 20 + (slotStatus.done !== 'confirmed') * 20));
    // effort band (heuristic; widened by unknowns)
    const pt = ctx.ptype || { name: 'unspecified', hrs: 32 };
    const base = pt.hrs + (ctx.pageCount ? Math.max(0, ctx.pageCount - 3) * 4 : 0) + (ctx.feats || []).reduce((a, f) => a + f.hrs, 0);
    const p10 = Math.round(base * 0.85), p50 = Math.round(base * (1 + 0.04 * counts.unclear + 0.07 * counts.missing)), p90 = Math.round(base * (1.25 + 0.12 * counts.missing + 0.06 * counts.unclear + 0.02 * vague.length));
    // deadline reality
    let timing = null;
    if (ctx.deadline) { const wd = workingDays(ctx.now, ctx.deadline); timing = { date: ymd(ctx.deadline), workingDays: wd, capacityHours: wd * 6, fits: wd * 6 >= p50, weekend: [0, 6].includes(ctx.deadline.getDay()), past: ctx.deadline < ctx.now }; }
    // questions: missing P1 first, then vague, then unclear, then missing P2/P3
    const qs = []; const seen = new Set();
    const push = (q, pri, why, slot, cite, loc) => { if (seen.has(q)) return; seen.add(q); qs.push({ q, pri, why, slot, cite, loc: loc || locAll(l => QL[l][slot]) }); };
    for (const c of ctx.conflicts || []) push(conflictQ(c, 'en'), 1, 'Contradiction: ' + c.label, c.slot, c.mentions[0].quote.text, locAll(l => conflictQ(c, l)));
    for (const s of SLOTS) if (slotStatus[s.id] === 'missing' && s.pri === 1) push(s.q, 1, 'Missing: ' + s.label, s.id);
    const gs = {}; for (const v of vague) (gs[v.g] = gs[v.g] || []).push(v.term);
    for (const g in gs) { const v = vague.find(x => String(x.g) === g); const terms = gs[g].map(t => '"' + t + '"').join(' / '); push(v.q.replace('"simple"', terms), SLOT[v.slot].pri === 1 ? 1 : 2, 'Vague: ' + terms, v.slot, gs[g][0], locAll(l => (VQL[l][v.slot] || VQL[l].any || UQL[l].replace('"{q}"', '{t}')).replace('{t}', terms))); }
    for (const it of items) if (it.status === 'unclear' && !it.conflict && !vague.some(v => v.start >= it.quote.start && v.end <= it.quote.end)) push('You mentioned "' + it.quote.text + '" — is it a must-have for launch, and what exactly should it include?', SLOT[it.slot].pri, 'Unclear: ' + it.label, it.slot, it.quote.text, locAll(l => UQL[l].replace('{q}', it.quote.text)));
    for (const s of SLOTS) if (slotStatus[s.id] === 'missing' && s.pri > 1) push(s.q, s.pri, 'Missing: ' + s.label, s.id);
    qs.sort((a, b) => a.pri - b.pri);
    // brief fields — ONLY confirmed values; everything else "To be confirmed"
    const brief = SLOTS.map(s => { const c = items.filter(i => i.slot === s.id && i.status === 'confirmed'); const u = items.filter(i => i.slot === s.id && i.status === 'unclear' && i.quote); return { slot: s.id, label: s.label, value: c.length ? c.map(i => i.value).join('; ') : 'To be confirmed', confirmed: c.length > 0, cites: c.map(i => i.quote.text), unclear: u.map(i => i.quote.text) }; });
    const checklist = [];
    for (const it of items.filter(i => i.status === 'confirmed' && ['type', 'scope', 'features', 'platform', 'content', 'design', 'tech'].includes(i.slot))) checklist.push({ text: it.value, cite: it.quote.text, done: false });
    if (ctx.pages || (items.find(i => i.pages))) for (const p of (items.find(i => i.pages) || {}).pages || []) if (!checklist.some(c => c.text.toLowerCase().includes(p))) checklist.push({ text: p.replace(/^\w/, c => c.toUpperCase()) + ' page', cite: p, done: false });
    for (const s of SLOTS) if (slotStatus[s.id] !== 'confirmed' && s.pri === 1) checklist.push({ text: s.label + ' — To be confirmed', cite: null, tbc: true, done: false });
    return {
      original: text, items, vague, questions: qs.slice(0, 12), brief, checklist, slotStatus, counts,
      scores: { clarity, scopeRisk, timeRisk, moneyRisk, vaguePenalty, coverage: Math.round(got / tot * 100) },
      effort: { type: pt.name, p10, p50, p90, basis: 'heuristic: project-type base + pages + named features, widened by each unclear/missing decision' },
      timing, firewall: [], _ctx: ctx, version: 1
    };
  }

  // ---------- client answers loop: re-run with answers appended ----------
  function applyAnswers(original, answers) { return analyze(original + '\n\nClient answers:\n' + answers); }

  // ---------- diff between two analyses ----------
  function diff(a, b) {
    const out = [];
    for (const s of SLOTS) if (a.slotStatus[s.id] !== b.slotStatus[s.id]) out.push({ slot: s.label, from: a.slotStatus[s.id], to: b.slotStatus[s.id] });
    return { changes: out, clarity: [a.scores.clarity, b.scores.clarity] };
  }

  // ---------- exports ----------
  function toMarkdown(r, title, extra) {
    extra = extra || {}; const by = st => r.items.filter(i => i.status === st);
    const L = ['# ' + (title || 'Project brief'), '_Draft brief generated by BriefReady. Only details the client actually stated are filled in; everything else is **To be confirmed**._', '', '## Original request (quoted exactly)', '> ' + String(r.original || '').split('\n').join('\n> '), ''];
    L.push('## Confirmed requirements'); const c = by('confirmed'); if (c.length) c.forEach(i => L.push('- **' + i.label + ':** ' + i.value + (i.quote ? ' — _"' + i.quote.text + '"_' : ''))); else L.push('- None yet: the request states no requirement clearly.');
    L.push('', '## Unclear wording (needs the client to clarify)'); const u = by('unclear'); if (u.length) u.forEach(i => L.push('- **' + i.label + ':** _"' + (i.quote ? i.quote.text : i.value) + '"_ — ' + (i.reason || 'not specific enough to build from'))); else L.push('- None found.');
    if (r.vague && r.vague.length) L.push('- Vague terms: ' + r.vague.map(v => '"' + v.term + '"').join(', '));
    L.push('', '## Decisions still missing'); const m = by('missing'); if (m.length) m.forEach(i => L.push('- **' + i.label + ':** To be confirmed')); else L.push('- None: every decision is covered.');
    L.push('', '## Editable brief'); for (const f of r.brief) L.push('- **' + f.label + ':** ' + f.value + (f.cites && f.cites.length ? ' — _quote:_ "' + f.cites.join('" · "') + '"' : ''));
    L.push('', '## Deliverables checklist'); for (const ck of r.checklist) L.push('- [' + (ck.done ? 'x' : ' ') + '] ' + ck.text);
    L.push('', '## Questions for the client'); r.questions.forEach((q, i) => L.push((i + 1) + '. ' + q.q + ' _(P' + q.pri + ')_'));
    (extra.extraQs || []).forEach((q, i) => L.push((r.questions.length + i + 1) + '. ' + q + ' _(suggested)_'));
    L.push('', '## Clarity', 'Clarity score ' + r.scores.clarity + '/100 · ' + r.counts.confirmed + ' confirmed · ' + r.counts.unclear + ' unclear · ' + r.counts.missing + ' missing · ' + (r.vague || []).length + ' vague terms');
    return L.join('\n');
  }
  const MSG = {
    hi: { friendly: 'नमस्ते {n},\n\nआपके संदेश के लिए धन्यवाद! काम शुरू करने से पहले कुछ बातें साफ़ कर लें, ताकि हम दोनों एक ही नतीजे की उम्मीद करें:\n\n{l}\n\nकुछ भी अंदाज़े पर नहीं बनेगा — आपके जवाब मिलते ही मैं एक पक्का ब्रीफ़ भेजूँगा।\n\nधन्यवाद', formal: 'आदरणीय {n},\n\nआपके अनुरोध के लिए धन्यवाद। ताकि हम ठीक वही दे सकें जो आप चाहते हैं, कृपया इन बातों की पुष्टि करें:\n\n{l}\n\nआपके उत्तर मिलने पर हम पक्का ब्रीफ़ और टाइमलाइन भेजेंगे।\n\nसादर', short: 'नमस्ते {n}! शुरू करने से पहले कुछ सवाल:\n{l}\nधन्यवाद!', you: 'जी' },
    ta: { friendly: 'வணக்கம் {n},\n\nஉங்கள் செய்திக்கு நன்றி! வேலையைத் தொடங்கும் முன், நாம் இருவரும் ஒரே முடிவை எதிர்பார்க்க சில விஷயங்களைத் தெளிவுபடுத்திக் கொள்வோம்:\n\n{l}\n\nஎதுவும் யூகத்தில் உருவாக்கப்படாது — உங்கள் பதில்கள் வந்ததும் உறுதியான திட்டச் சுருக்கத்தை அனுப்புகிறேன்.\n\nநன்றி', formal: 'மதிப்பிற்குரிய {n},\n\nஉங்கள் கோரிக்கைக்கு நன்றி. நீங்கள் எதிர்பார்ப்பதையே நாங்கள் வழங்க, தயவுசெய்து பின்வருவனவற்றை உறுதிப்படுத்துங்கள்:\n\n{l}\n\nஉங்கள் பதில்கள் கிடைத்ததும் உறுதியான திட்டமும் கால அட்டவணையும் அனுப்புவோம்.\n\nநன்றியுடன்', short: 'வணக்கம் {n}! தொடங்கும் முன் சில கேள்விகள்:\n{l}\nநன்றி!', you: 'நண்பரே' },
    bn: { friendly: 'নমস্কার {n},\n\nআপনার মেসেজের জন্য ধন্যবাদ! কাজ শুরু করার আগে কয়েকটা বিষয় পরিষ্কার করে নিই, যাতে আমরা দুজনেই একই ফল আশা করি:\n\n{l}\n\nকিছুই আন্দাজে বানানো হবে না — আপনার উত্তর পেলেই একটা নিশ্চিত ব্রিফ পাঠাব।\n\nধন্যবাদ', formal: 'শ্রদ্ধেয় {n},\n\nআপনার অনুরোধের জন্য ধন্যবাদ। আপনি যা চান ঠিক সেটাই দেওয়ার জন্য অনুগ্রহ করে নিচের বিষয়গুলো নিশ্চিত করুন:\n\n{l}\n\nউত্তর পেলে আমরা নিশ্চিত ব্রিফ আর সময়সূচি পাঠাব।\n\nশুভেচ্ছান্তে', short: 'নমস্কার {n}! শুরুর আগে কয়েকটা প্রশ্ন:\n{l}\nধন্যবাদ!', you: 'বন্ধু' },
    gu: { friendly: 'નમસ્તે {n},\n\nતમારા મેસેજ બદલ આભાર! કામ શરૂ કરતાં પહેલાં થોડી વાતો સ્પષ્ટ કરી લઈએ, જેથી આપણે બંને એક જ પરિણામની અપેક્ષા રાખીએ:\n\n{l}\n\nકંઈ પણ અંદાજે નહીં બને — તમારા જવાબ મળતાં જ હું પાકું બ્રીફ મોકલીશ.\n\nઆભાર', formal: 'આદરણીય {n},\n\nતમારી વિનંતી બદલ આભાર. તમે ઇચ્છો છો તે જ આપી શકીએ તે માટે કૃપા કરીને નીચેની બાબતોની પુષ્ટિ કરો:\n\n{l}\n\nજવાબ મળતાં અમે પાકું બ્રીફ અને સમયપત્રક મોકલીશું.\n\nઆપનો', short: 'નમસ્તે {n}! શરૂ કરતાં પહેલાં થોડા પ્રશ્નો:\n{l}\nઆભાર!', you: 'મિત્ર' },
    mr: { friendly: 'नमस्कार {n},\n\nतुमच्या मेसेजसाठी धन्यवाद! काम सुरू करण्याआधी काही गोष्टी स्पष्ट करूया, म्हणजे आपल्या दोघांच्या अपेक्षा सारख्या राहतील:\n\n{l}\n\nकाहीही अंदाजावर बनवलं जाणार नाही — तुमची उत्तरं आली की मी पक्का ब्रीफ पाठवेन.\n\nधन्यवाद', formal: 'आदरणीय {n},\n\nतुमच्या विनंतीबद्दल धन्यवाद. तुम्हाला अपेक्षित तेच देता यावं म्हणून कृपया पुढील गोष्टींची खात्री करा:\n\n{l}\n\nउत्तरं मिळाल्यावर आम्ही पक्का ब्रीफ आणि वेळापत्रक पाठवू.\n\nआपला', short: 'नमस्कार {n}! सुरू करण्याआधी काही प्रश्न:\n{l}\nधन्यवाद!', you: 'जी' }
  };
  function questionsMessage(r, tone, name, lang) {
    const qs = r.questions.slice(0, tone === 'short' ? 5 : 8);
    if (MSG[lang]) { const M = MSG[lang], list = qs.map((q, i) => (i + 1) + (tone === 'short' ? ') ' : '. ') + ((q.loc && q.loc[lang]) || q.q)).join('\n'); return (M[tone] || M.friendly).replace('{n}', name || M.you).replace('{l}', list); }
    if (tone === 'short') return 'Hi' + (name ? ' ' + name : '') + '! Quick questions before I start:\n' + qs.map((q, i) => (i + 1) + ') ' + q.q).join('\n') + '\nThanks!';
    if (tone === 'formal') return 'Dear ' + (name || 'Client') + ',\n\nThank you for your request. To make sure we deliver exactly what you expect, could you please confirm the following:\n\n' + qs.map((q, i) => (i + 1) + '. ' + q.q).join('\n') + '\n\nOnce we have your answers we will share a confirmed brief and timeline.\n\nKind regards';
    return 'Hi ' + (name || 'there') + ',\n\nThanks for reaching out — excited to work on this! Before I start, a few things so we expect the same result:\n\n' + qs.map((q, i) => (i + 1) + '. ' + q.q).join('\n') + '\n\nNothing gets built on a guess — once you answer, I will send a short confirmed brief.\n\nCheers';
  }

  // ---------- benchmark corpus (Ambiguity Stress Lab) ----------
  const CORPUS = [
    { t: 'Build a modern website quickly.', vague: ['modern', 'quickly'], missing: ['scope', 'features', 'deadline', 'content', 'budget', 'done'] },
    { t: 'Need a simple landing page for my cafe, something clean and attractive. ASAP please.', vague: ['simple', 'clean', 'attractive', 'ASAP'], missing: ['deadline', 'budget', 'done', 'content', 'features'] },
    { t: 'We want a 5 page website (Home, About, Services, Gallery, Contact) with a contact form. Launch by 15 March 2027. Budget ₹40,000. We will provide all text and photos.', vague: [], missing: ['done', 'approver', 'revisions'] },
    { t: 'Make an app like Uber for our town, with payments and login. Should be scalable and secure.', vague: ['like Uber', 'scalable', 'secure'], missing: ['deadline', 'budget', 'content', 'done'] },
    { t: 'Online store for handmade candles, maybe 20 products, Razorpay checkout, affordable.', vague: ['affordable'], missing: ['deadline', 'done', 'content'] },
    { t: 'Logo for my startup. Professional and unique. Two rounds of revisions. Need it in 2 weeks.', vague: ['Professional', 'unique'], missing: ['budget', 'done', 'scope', 'features', 'content'] },
    { t: 'Dashboard for our sales team with some charts, a few filters, etc. Users are our managers.', vague: ['some', 'a few', 'etc'], missing: ['deadline', 'budget', 'done', 'content'] },
    { t: 'Website for clinic, booking appointments, Hindi and English, works on mobile. Doctor will approve final design. Deadline 2027-01-31. Rs 60000.', vague: [], missing: ['revisions', 'support', 'scope', 'content', 'done'] },
    { t: 'Bhai ek website bana do jaldi, simple sa, sasta.', vague: ['jaldi', 'simple sa', 'sasta'], missing: ['scope', 'features', 'deadline', 'budget', 'done', 'content'] },
    { t: 'Redesign our blog so it looks fresh look and loads fast. You will write the new copy.', vague: ['fresh look', 'fast'], missing: ['deadline', 'budget', 'done', 'scope', 'features'] },
    { t: 'Portfolio site, 3 pages, dark mode, done when my mentor signs off. Hosting on Vercel. $500.', vague: [], missing: ['content', 'revisions', 'deadline'] },
    { t: 'Need a user-friendly booking site, standard features, beautiful design, soon.', vague: ['user-friendly', 'standard', 'beautiful', 'soon'], missing: ['budget', 'done', 'content', 'scope'] },
    { t: 'Mobile app for android and ios for our students to see timetables and notifications. Deadline 20 June 2027.', vague: [], missing: ['budget', 'done', 'content', 'scope'] },
    { t: 'Ecommerce website with cart, payments, inventory and reviews. I think 30 products. Budget around 1.5 lakh.', vague: [], missing: ['deadline', 'done', 'content'] },
    { t: 'Can you make something cool and engaging for our launch, kind of interactive, whatever you think is best?', vague: ['cool', 'engaging', 'interactive', 'whatever', 'best'], missing: ['type', 'scope', 'deadline', 'budget'] },
    { t: 'Landing page with newsletter signup and Instagram links, brand colours are black and gold, by next Friday.', vague: [], missing: ['budget', 'done', 'content', 'scope'] },
    // real-world-style messages (patterns freelancers report most often: "How much?", "make it pop", "I'll know it when I see it", Hinglish WhatsApp)
    { t: 'Need a website. How much?', vague: [], missing: ['scope', 'features', 'deadline', 'content', 'budget', 'done'] },
    { t: 'hey can u make our site pop?? we want it to go viral. i dont know what i want but ill know it when i see it lol', vague: ['site pop', 'go viral', 'i dont know what i want', 'know it when i see it'], missing: ['scope', 'features', 'deadline', 'budget', 'content'] },
    { t: 'Hi, we need help with a website for our dental clinic. Work your magic! Budget not an issue. Need it by next friday', vague: ['work your magic', 'budget not an issue'], missing: ['scope', 'features', 'content', 'done'] },
    { t: 'website chahiye for my saree shop in Surat, whatsapp order button, 50-60 products, payment UPI se. sasta karna bhai, 15 din me chahiye', vague: ['sasta'], missing: ['content', 'done'] },
    { t: 'Need landing page for our startup launch. Make it modern and sleek like Apple. 3 sections. Need it tomorrow!!', vague: ['modern', 'sleek', 'like apple'], missing: ['features', 'content', 'budget', 'done'] },
    { t: 'Restaurant website + table booking + online menu (Zomato style) + loyalty points maybe. Owner Mr. Rao approves. Timeline flexible. Budget around 80-90k.', vague: ['timeline flexible'], missing: ['content', 'scope', 'done'] },
    // Evidence Engine: the client contradicts themselves (or does not)
    { t: 'Budget is 40k for the website. Actually please keep it under 30k total. Need 5 pages by 20 Jan 2027.', vague: [], missing: ['features', 'content', 'done'], conflicts: ['budget'] },
    { t: 'We need a 4 page site: Home, About, Menu, Contact. Oh and make it 6 pages with Blog and Gallery. Launch on 1 Feb 2027.', vague: [], missing: ['budget', 'content', 'done'], conflicts: ['scope'] },
    { t: 'Deadline is 10 January 2027 for the launch. Our investor demo is on 25 January 2027 so launch by then is fine too. Budget ₹60,000.', vague: [], missing: ['type', 'scope', 'features', 'content', 'done'], conflicts: ['deadline'] },
    { t: 'Online store with 40 products. Budget ₹80,000 (hosting ₹3,000 per year extra). Launch by 15 April 2027. We will provide product photos.', vague: [], missing: ['features', 'done'], conflicts: [] },
    { t: 'Need app for my gym asap, budget around 50k, 30% advance and rest on delivery. Android only.', vague: ['asap'], missing: ['scope', 'features', 'content', 'done'], conflicts: [] },
    { t: 'Website for wedding planner. Budget 25k-30k. Must be done by 5 March 2027. Also SEO friendly and fast.', vague: ['seo friendly', 'fast'], missing: ['scope', 'content', 'done'], conflicts: [] },
    { t: 'bhai website chahiye coaching ke liye, 6 pages, budget 20k. baad me socha 25k tak chalega. 1 march 2027 tak live chahiye', vague: [], missing: ['features', 'content', 'done'], conflicts: ['budget'] },
    { t: 'Need landing page. Due 12 Feb 2027. Sorry, correction: due 19 Feb 2027 because of the holiday. Budget $400.', vague: [], missing: ['features', 'content', 'done', 'scope'], conflicts: ['deadline'] },
    // Hindi (Devanagari)
    { t: 'मुझे अपनी कपड़ों की दुकान के लिए सस्ती और सुंदर वेबसाइट चाहिए, जल्दी। कुछ पेज, गैलरी वगैरह।', vague: ['सस्ती', 'सुंदर', 'जल्दी', 'कुछ', 'वगैरह'], missing: ['content', 'done'] },
    { t: 'हमें अपने क्लिनिक के लिए 5 पेज की वेबसाइट चाहिए: अपॉइंटमेंट बुकिंग, व्हाट्सएप और गूगल मैप। बजट 60 हज़ार रुपये। 31 जनवरी 2027 तक लाइव होनी चाहिए। फोटो और टेक्स्ट हम देंगे।', vague: [], missing: ['done', 'approver', 'revisions'], conflicts: [] },
    { t: 'हमें जिम के लिए वेबसाइट चाहिए। अगले शुक्रवार तक चाहिए। शायद लॉगिन भी। बजट 30-40 हज़ार। मालिक फाइनल करेंगे। 2 बार बदलाव।', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'ज़ोमैटो जैसी ऐप चाहिए हमारे कैंटीन के लिए, ऑनलाइन पेमेंट और लॉगिन के साथ। आधुनिक और यूज़र फ्रेंडली होनी चाहिए।', vague: ['ज़ोमैटो जैसी', 'आधुनिक', 'यूज़र फ्रेंडली'], missing: ['deadline', 'budget', 'content', 'done'] },
    { t: 'बजट 40 हज़ार है। बेकरी के लिए वेबसाइट चाहिए, 4 पेज। बाद में सोचा, बजट 30 हज़ार से ज़्यादा नहीं। 15 मार्च 2027 तक चाहिए।', vague: [], missing: ['features', 'content', 'done'], conflicts: ['budget'] },
    { t: 'एक लैंडिंग पेज चाहिए, बहुत प्रोफेशनल और शानदार। कोई जल्दी नहीं। पैसे की चिंता नहीं।', vague: ['प्रोफेशनल', 'शानदार', 'कोई जल्दी नहीं', 'पैसे की चिंता नहीं'], missing: ['features', 'content', 'scope'] },
    { t: 'ऑनलाइन स्टोर चाहिए साड़ियों के लिए, लगभग 50 प्रोडक्ट, यूपीआई पेमेंट, कार्ट। ₹75,000 तक। दिवाली से पहले चाहिए।', vague: [], missing: ['content', 'done'] },
    { t: 'स्कूल के लिए मोबाइल ऐप चाहिए, एंड्रॉइड और आईफोन दोनों। छात्रों के लिए टाइमटेबल और नोटिफिकेशन। डेडलाइन 20 जून 2027।', vague: [], missing: ['budget', 'content', 'done', 'scope'] },
    { t: 'वेबसाइट बना दो, अच्छी सी, बाकी आप देख लेना।', vague: ['अच्छी'], missing: ['scope', 'features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'कोचिंग इंस्टीट्यूट के लिए वेबसाइट, 6 पेज, एडमिन पैनल, ब्लॉग। 1 लाख बजट। 3 हफ्ते में चाहिए। कंटेंट आप लिखिए।', vague: [], missing: ['done'] },
    // Marathi (Devanagari)
    { t: 'आम्हाला आमच्या क्लिनिकसाठी वेबसाईट हवी आहे. अपॉइंटमेंट बुकिंग आणि व्हॉट्सअ‍ॅप. बजेट 25 हजार रुपये. 10 जानेवारी 2027 पर्यंत पूर्ण व्हायला हवी. फोटो आम्ही देऊ.', vague: [], missing: ['scope', 'done'] },
    { t: 'मला माझ्या दुकानासाठी स्वस्त आणि छान वेबसाईट लवकर हवी आहे. काही पेज, गॅलरी वगैरे.', vague: ['स्वस्त', 'छान', 'लवकर', 'काही', 'वगैरे'], missing: ['content', 'done'] },
    { t: 'आमच्या शाळेसाठी मोबाईल ॲप हवं आहे. पालकांसाठी नोटिफिकेशन. पुढच्या महिन्यापर्यंत हवं. बजेट 1 लाख.', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'बजेट 50 हजार आहे. नंतर विचार केला, 40 हजारांपेक्षा जास्त नको. 5 पेजची वेबसाईट हवी आहे.', vague: [], missing: ['features', 'content', 'done', 'deadline'], conflicts: ['budget'] },
    { t: 'मला एक लँडिंग पेज हवं आहे, आधुनिक आणि सोपं. घाई नाही.', vague: ['आधुनिक', 'सोपं', 'घाई नाही'], missing: ['features', 'budget', 'content', 'scope'] },    // Round 3 · batch 2 (labels written before running the engine)
    { t: 'मेरी ब्यूटी सैलून के लिए वेबसाइट चाहिए जिसमें अपॉइंटमेंट बुकिंग हो। बजट पचास हज़ार। अगले महीने तक चाहिए।', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'हमारे ट्यूशन सेंटर के लिए एक सिंपल सी वेबसाइट बना दीजिए, ज़्यादा कुछ नहीं, बस कुछ पेज।', vague: ['सिंपल', 'कुछ'], missing: ['features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'मंदिर ट्रस्ट के लिए वेबसाइट चाहिए: दान के लिए यूपीआई पेमेंट, कार्यक्रमों की गैलरी और संपर्क फॉर्म। 6 पेज। 2 लाख तक का बजट है। कंटेंट हम देंगे।', vague: [], missing: ['deadline', 'done'], conflicts: [] },
    { t: 'प्रॉपर्टी डीलर हूँ, एक बढ़िया वेबसाइट चाहिए जिसमें 100 प्रॉपर्टी की लिस्टिंग, सर्च और व्हाट्सएप बटन हो। डेढ़ लाख बजट। 1 फ़रवरी 2027 तक।', vague: ['बढ़िया'], missing: ['content', 'done'] },
    { t: 'एनजीओ के लिए डोनेशन वेबसाइट, हिंदी और अंग्रेज़ी दोनों भाषाओं में। शायद ब्लॉग भी। बजट 35 हज़ार। जल्द से जल्द।', vague: ['जल्द से जल्द'], missing: ['scope', 'content', 'done'] },
    { t: 'किराना दुकान के लिए ऐप चाहिए जिससे लोग ऑर्डर कर सकें, होम डिलीवरी के लिए। सस्ते में बन जाए तो अच्छा।', vague: ['सस्ते'], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'बुटीक के लिए ऑनलाइन स्टोर, करीब 80 प्रोडक्ट, कार्ट और यूपीआई पेमेंट। प्रोडक्ट की फोटो हम भेजेंगे। 25 जनवरी 2027 तक लाइव। बजट 70 हज़ार रुपये।', vague: [], missing: ['done'], conflicts: [] },
    { t: 'शादी की डेकोरेशन कंपनी के लिए पोर्टफोलियो वेबसाइट चाहिए, शानदार और आकर्षक, गैलरी के साथ। पैसे की कोई दिक्कत नहीं।', vague: ['शानदार', 'आकर्षक', 'पैसे की कोई दिक्कत नहीं'], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'योग स्टूडियो के लिए क्लास बुकिंग वेबसाइट। बजट 40 हज़ार। अरे नहीं, 50 हज़ार तक चलेगा। 4 पेज। 10 मार्च 2027 तक।', vague: [], missing: ['content', 'done'], conflicts: ['budget'] },
    { t: 'सीए फर्म के लिए प्रोफेशनल वेबसाइट, 5 पेज, संपर्क फॉर्म, क्लाइंट लॉगिन। डेडलाइन 15 फ़रवरी 2027। बजट 60 हज़ार। टेक्स्ट आप लिखिए।', vague: ['प्रोफेशनल'], missing: ['done'] },
    { t: 'डेंटल क्लिनिक की वेबसाइट: अपॉइंटमेंट, मैप, रिव्यू। 3 पेज। बजट ₹30,000। फोटो और जानकारी हम देंगे। डॉक्टर साहब फाइनल करेंगे।', vague: [], missing: ['deadline', 'done'], conflicts: [] },
    { t: 'फोटोग्राफी बिज़नेस के लिए वेबसाइट चाहिए, एकदम हटके और यूनिक। गैलरी वगैरह।', vague: ['हटके', 'यूनिक', 'वगैरह'], missing: ['scope', 'deadline', 'budget', 'content', 'done'] },
    { t: 'रेस्टोरेंट के लिए वेबसाइट और ऑनलाइन ऑर्डर, ज़ोमैटो जैसा। 2 हफ्ते में चाहिए। बजट 45 हज़ार।', vague: ['ज़ोमैटो जैसा'], missing: ['scope', 'content', 'done'] },
    { t: 'पीजी हॉस्टल के लिए 4 पेज की वेबसाइट, रूम की फोटो, किराया और संपर्क फॉर्म। बजट 20 हज़ार। 5 जनवरी 2027 तक। बाद में सोचा 3 पेज ही काफ़ी हैं।', vague: [], missing: ['content', 'done'], conflicts: ['scope'] },
    { t: 'स्कूल की वेबसाइट: एडमिशन फॉर्म, नोटिस बोर्ड, गैलरी। प्रिंसिपल मैडम अप्रूव करेंगी। बजट 1 लाख। 30 अप्रैल 2027 तक।', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'जिम के लिए मोबाइल ऐप, एंड्रॉइड पर, मेंबरशिप और पेमेंट के साथ। यूज़र फ्रेंडली होना चाहिए। कोई जल्दी नहीं।', vague: ['यूज़र फ्रेंडली', 'कोई जल्दी नहीं'], missing: ['scope', 'budget', 'content'] },
    { t: 'ट्रैवल एजेंसी की वेबसाइट, टूर पैकेज, बुकिंग, ऑनलाइन पेमेंट। 8 पेज। बजट 1.5 लाख। दिवाली से पहले।', vague: [], missing: ['content', 'done'] },
    { t: 'ज्वेलरी शॉप के लिए वेबसाइट, प्रीमियम लुक, 50 प्रोडक्ट, व्हाट्सएप पर ऑर्डर। मालिक फाइनल करेंगे। बजट 60-70 हज़ार।', vague: ['प्रीमियम'], missing: ['deadline', 'content', 'done'] },
    { t: 'हमें कोचिंग के लिए ऐप चाहिए, वीडियो क्लास, टेस्ट और लॉगिन के साथ। बजट 3 लाख। 3 महीने में।', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'वेबसाइट चाहिए। कितना लगेगा?', vague: [], missing: ['scope', 'features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'हमारे कैफ़े के लिए लैंडिंग पेज, मेनू, इंस्टाग्राम लिंक और मैप। शुक्रवार तक चाहिए। बजट 15 हज़ार।', vague: [], missing: ['content', 'done', 'scope'] },
    { t: 'मुझे एक ई-कॉमर्स वेबसाइट चाहिए अमेज़न जैसी, लेकिन बजट कम है।', vague: ['अमेज़न जैसी', 'बजट कम'], missing: ['scope', 'features', 'deadline', 'content', 'done'] },
    { t: 'डॉक्टर के क्लिनिक के लिए वेबसाइट, 5 पेज, ऑनलाइन अपॉइंटमेंट, हिंदी और अंग्रेज़ी में। 20 जनवरी 2027 तक लाइव होनी चाहिए। बजट 55 हज़ार। सारा कंटेंट हम देंगे। 2 बार बदलाव।', vague: [], missing: ['done'], conflicts: [] },
    { t: 'बेकरी की वेबसाइट: केक की गैलरी, ऑर्डर फॉर्म। बजट 25 हज़ार। होली से पहले चाहिए। बजट थोड़ा बढ़ा सकते हैं, 30 हज़ार तक।', vague: [], missing: ['scope', 'content', 'done'], conflicts: ['budget'] },
    { t: 'मोबाइल रिपेयर शॉप के लिए साधारण सी वेबसाइट। बस 2 पेज। लगभग 10 हज़ार में।', vague: ['साधारण'], missing: ['features', 'deadline', 'content', 'done'] },
    { t: 'हमें इवेंट टिकट बुकिंग ऐप चाहिए, आईफोन और एंड्रॉइड दोनों पर। बहुत सारे फीचर्स चाहिए। बजट की चिंता नहीं।', vague: ['बहुत सारे', 'बजट की चिंता नहीं'], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'लॉ फर्म के लिए 6 पेज की वेबसाइट, ब्लॉग और संपर्क फॉर्म, 28 फ़रवरी 2027 तक। बजट ₹80,000। ब्लॉग के लेख आप लिखेंगे।', vague: [], missing: ['done'], conflicts: [] },
    { t: 'होम ट्यूटर के लिए प्रोफाइल पेज, सिंपल और साफ़-सुथरा। 5 हज़ार बजट। इस हफ्ते तक।', vague: ['सिंपल', 'साफ़-सुथरा'], missing: ['features', 'content', 'done'] },
    { t: 'हमें डेयरी की होम डिलीवरी ऐप चाहिए, सब्सक्रिप्शन, यूपीआई पेमेंट, नोटिफिकेशन। 15 मार्च 2027 तक। बाद में बताया, 1 मार्च 2027 तक चाहिए।', vague: [], missing: ['scope', 'budget', 'content', 'done'], conflicts: ['deadline'] },
    { t: 'हमें वेबसाइट चाहिए, अच्छी सी, जो सब कुछ कर सके।', vague: ['अच्छी', 'सब कुछ'], missing: ['scope', 'deadline', 'budget', 'content', 'done'] },
    { t: 'आमच्या बेकरीसाठी वेबसाईट हवी आहे, ऑनलाइन ऑर्डर आणि गॅलरी. बजेट 30 हजार रुपये. पुढच्या आठवड्यापर्यंत हवी.', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'मला माझ्या ब्युटी पार्लरसाठी छान आणि आकर्षक वेबसाईट लवकरात लवकर हवी आहे.', vague: ['छान', 'आकर्षक', 'लवकरात लवकर'], missing: ['scope', 'features', 'budget', 'content', 'done'] },
    { t: 'आमच्या शाळेसाठी 6 पेजची वेबसाईट, ऍडमिशन फॉर्म आणि गॅलरी. बजेट 1 लाख. 31 मार्च 2027 पर्यंत. मजकूर आम्ही देऊ.', vague: [], missing: ['done'] },
    { t: 'क्लिनिकसाठी अपॉइंटमेंट बुकिंग ॲप हवं आहे. कदाचित ऑनलाइन पेमेंट पण. बजेट 50 हजार.', vague: [], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'आम्हाला ऑनलाइन स्टोअर हवं आहे, साधारण 40 प्रॉडक्ट, कार्ट आणि यूपीआय. 20 जानेवारी 2027 पर्यंत.', vague: [], missing: ['budget', 'content', 'done'] },
    { t: 'बजेट 20 हजार आहे. नंतर कळवलं, 25 हजार चालतील. 3 पेजची वेबसाईट.', vague: [], missing: ['features', 'deadline', 'content', 'done'], conflicts: ['budget'] },
    { t: 'आमच्या कोचिंग क्लाससाठी वेबसाईट हवी, सोपी आणि मॉडर्न. काही पेज, फॉर्म वगैरे.', vague: ['सोपी', 'मॉडर्न', 'काही', 'वगैरे'], missing: ['deadline', 'budget', 'content', 'done'] },
    { t: 'रेस्टॉरंटसाठी वेबसाईट, मेनू, टेबल बुकिंग आणि मॅप. 15 फेब्रुवारी 2027 पर्यंत. बजेट 45 हजार. फोटो आम्ही पाठवू.', vague: [], missing: ['scope', 'done'], conflicts: [] },
    { t: 'मला एक लँडिंग पेज हवं आहे, झकास दिसलं पाहिजे. घाई नाही. बजेटची काळजी नाही.', vague: ['झकास', 'घाई नाही', 'बजेटची काळजी नाही'], missing: ['features', 'content', 'done', 'scope'] },
    { t: 'जिमसाठी मोबाईल ॲप, अँड्रॉइड आणि आयफोन. मेंबरशिप आणि पेमेंट. मालक ठरवतील. बजेट 2 लाख.', vague: [], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'वेबसाईट हवी आहे. किती खर्च येईल?', vague: [], missing: ['scope', 'features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'आमच्या एनजीओसाठी देणगी वेबसाईट, मराठी आणि इंग्रजीत. 4 पेज. 10 जानेवारी 2027 पर्यंत. बजेट 35 हजार. 2 वेळा बदल.', vague: [], missing: ['content', 'done'], conflicts: [] },
    { t: 'फोटो स्टुडिओसाठी पोर्टफोलिओ वेबसाईट, क्रिएटिव्ह आणि हटके. गॅलरी आणि संपर्क फॉर्म. 3 आठवड्यात हवी.', vague: ['क्रिएटिव्ह', 'हटके'], missing: ['scope', 'budget', 'content', 'done'] },
    { t: 'आम्हाला झोमॅटो सारखं ॲप हवं आहे पण स्वस्त. उद्या पर्यंत.', vague: ['झोमॅटो सारखं', 'स्वस्त'], missing: ['scope', 'features', 'content', 'done'] },
    { t: 'डेंटल क्लिनिकसाठी 5 पेजची वेबसाईट, अपॉइंटमेंट आणि रिव्ह्यू. 28 फेब्रुवारी 2027 पर्यंत. बजेट 60 हजार. नंतर ठरवलं, 10 मार्च 2027 पर्यंत चालेल.', vague: [], missing: ['content', 'done'], conflicts: ['deadline'] },
    { t: 'Need a website for my CA practice. 4 pages. Budget 50k. Launch by 15 January 2027. Actually make it 5 pages, add a blog.', vague: [], missing: ['content', 'done'], conflicts: ['scope'] },
    { t: 'Looking for someone to build an e-commerce site for organic spices, around 60 products, Razorpay, by end of January. Budget flexible.', vague: ['flexible'], missing: ['content', 'done'] },
    { t: 'yaar ek portfolio site chahiye, 3 pages, dark theme, 10k budget, next week tak. content main de dunga', vague: [], missing: ['features', 'done'] },
    { t: 'Need app urgently for food delivery in our society. Like Swiggy but small. Budget 1 lakh. Login, cart, UPI payments.', vague: ['urgently', 'like swiggy'], missing: ['scope', 'content', 'done'] },
    { t: 'Website for my pet grooming business. 5 pages: Home, Services, Pricing, Gallery, Contact. Booking form. Budget ₹35,000 max. Deadline 1 March 2027. I will send photos and prices.', vague: [], missing: ['done'], conflicts: [] },
    { t: 'We want a nice, modern looking site for our architecture firm. Some project pages, etc. Budget is reasonable.', vague: ['nice', 'modern', 'some', 'etc', 'reasonable'], missing: ['deadline', 'content', 'done'] },
    { t: 'Budget is $1,200. Please finish by 20 Feb 2027. Small update: our max is $900 now.', vague: [], missing: ['type', 'scope', 'features', 'content', 'done'], conflicts: ['budget'] },
    { t: 'bhai mere shop ke liye simple website, 4 pages, whatsapp button, 15k me ho jaye to best. 2 hafte me chahiye', vague: ['simple'], missing: ['content', 'done'] },
    { t: 'Need a 2 page landing site for my book launch, ready by 10 January 2027, budget ₹12,000. I will provide the cover image and text. Done when my publisher approves it.', vague: [], missing: ['features'], conflicts: [] },
    { t: 'App for our housing society: complaints, notices, maintenance payments. Should be secure and scalable. Budget around 2 lakh. Phase 1 by 31 March 2027.', vague: ['secure', 'scalable'], missing: ['scope', 'content', 'done'] },
    // Tamil, Bengali, Gujarati (labels written before running the engine)
    { t: 'எங்கள் உணவகத்திற்கு ஒரு இணையதளம் வேண்டும், 4 பக்கங்கள், ஆன்லைன் ஆர்டர் மற்றும் வரைபடம். பட்ஜெட் 35 ஆயிரம். 20 ஜனவரி 2027 க்குள் வேண்டும். புகைப்படங்கள் நாங்கள் தருவோம்.', vague: [], missing: ['done'], conflicts: [] },
    { t: 'எனக்கு அழகான, நவீன இணையதளம் சீக்கிரம் வேண்டும். மலிவான விலையில்.', vague: ['அழகான', 'நவீன', 'சீக்கிரம்', 'மலிவான'], missing: ['scope', 'features', 'content', 'done'] },
    { t: 'கிளினிக்கிற்கு முன்பதிவு ஆப் வேண்டும், மொபைலில். ஒருவேளை ஆன்லைன் பேமென்ட். பட்ஜெட் 1 லட்சம்.', vague: [], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'பட்ஜெட் 50 ஆயிரம். பிறகு யோசித்தேன், 40 ஆயிரத்துக்குள் முடிக்கவும். 5 பக்கங்கள் கொண்ட இணையதளம்.', vague: [], missing: ['features', 'deadline', 'content', 'done'], conflicts: ['budget'] },
    { t: 'இணையதளம் வேண்டும். எவ்வளவு ஆகும்?', vague: [], missing: ['scope', 'features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'பள்ளிக்கு இணையதளம்: சேர்க்கை படிவம், கேலரி, அறிவிப்புகள். அடுத்த மாதத்திற்குள் வேண்டும். பட்ஜெட் 60 ஆயிரம் ரூபாய்.', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'ஆன்லைன் கடை வேண்டும், சுமார் 50 பொருட்கள், யுபிஐ பணம் செலுத்துதல், வாட்ஸ்அப். 10 பிப்ரவரி 2027 வரை.', vague: [], missing: ['budget', 'content', 'done'] },
    { t: 'எங்கள் ஜிம்முக்கு சிம்பிள் இணையதளம், சில பக்கங்கள், போன்றவை.', vague: ['சிம்பிள்', 'சில', 'போன்றவை'], missing: ['features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'আমাদের রেস্টুরেন্টের জন্য একটা ওয়েবসাইট চাই, ৪ পেজ, অনলাইন অর্ডার আর ম্যাপ। বাজেট ৩৫ হাজার টাকা। ২০ জানুয়ারি ২০২৭ এর মধ্যে লাগবে। ছবি আমরা দেব।', vague: [], missing: ['done'], conflicts: [] },
    { t: 'আমার একটা সুন্দর, আধুনিক ওয়েবসাইট তাড়াতাড়ি দরকার। সস্তায় হলে ভালো।', vague: ['সুন্দর', 'আধুনিক', 'তাড়াতাড়ি', 'সস্তায়'], missing: ['scope', 'features', 'content', 'done'] },
    { t: 'ক্লিনিকের জন্য অ্যাপয়েন্টমেন্ট বুকিং অ্যাপ চাই, মোবাইলে। হয়তো অনলাইন পেমেন্টও। বাজেট ১ লাখ।', vague: [], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'বাজেট ৫০ হাজার। পরে ভাবলাম, ৪০ হাজারের মধ্যে করে দিন। ৫ পেজের ওয়েবসাইট।', vague: [], missing: ['features', 'deadline', 'content', 'done'], conflicts: ['budget'] },
    { t: 'ওয়েবসাইট লাগবে। কত খরচ হবে?', vague: [], missing: ['scope', 'features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'স্কুলের ওয়েবসাইট: ভর্তি ফর্ম, গ্যালারি, নোটিশ। আগামী মাসের মধ্যে চাই। বাজেট ৬০ হাজার টাকা।', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'অনলাইন দোকান চাই, প্রায় ৫০টা প্রোডাক্ট, ইউপিআই পেমেন্ট, হোয়াটসঅ্যাপ। ১০ ফেব্রুয়ারি ২০২৭ পর্যন্ত।', vague: [], missing: ['budget', 'content', 'done'] },
    { t: 'জিমের জন্য সিম্পল ওয়েবসাইট, কিছু পেজ, ইত্যাদি।', vague: ['সিম্পল', 'কিছু', 'ইত্যাদি'], missing: ['features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'અમારા રેસ્ટોરન્ટ માટે વેબસાઇટ જોઈએ, 4 પેજ, ઓનલાઇન ઓર્ડર અને મેપ. બજેટ 35 હજાર રૂપિયા. 20 જાન્યુઆરી 2027 સુધી જોઈએ. ફોટા અમે આપીશું.', vague: [], missing: ['done'], conflicts: [] },
    { t: 'મારે સુંદર અને આધુનિક વેબસાઇટ જલ્દી જોઈએ છે. સસ્તી હોવી જોઈએ.', vague: ['સુંદર', 'આધુનિક', 'જલ્દી', 'સસ્તી'], missing: ['scope', 'features', 'content', 'done'] },
    { t: 'ક્લિનિક માટે એપોઇન્ટમેન્ટ બુકિંગ એપ જોઈએ, મોબાઇલમાં. કદાચ ઓનલાઇન પેમેન્ટ પણ. બજેટ 1 લાખ.', vague: [], missing: ['scope', 'deadline', 'content', 'done'] },
    { t: 'બજેટ 50 હજાર છે. પછી વિચાર્યું, 40 હજારમાં કરી આપો. 5 પેજની વેબસાઇટ.', vague: [], missing: ['features', 'deadline', 'content', 'done'], conflicts: ['budget'] },
    { t: 'વેબસાઇટ જોઈએ છે. કેટલો ખર્ચ થશે?', vague: [], missing: ['scope', 'features', 'deadline', 'budget', 'content', 'done'] },
    { t: 'સ્કૂલ માટે વેબસાઇટ: એડમિશન ફોર્મ, ગેલેરી, નોટિસ. આવતા મહિના સુધી જોઈએ. બજેટ 60 હજાર રૂપિયા.', vague: [], missing: ['scope', 'content', 'done'] },
    { t: 'ઓનલાઇન સ્ટોર જોઈએ, લગભગ 50 પ્રોડક્ટ, યુપીઆઈ પેમેન્ટ, વોટ્સએપ. 10 ફેબ્રુઆરી 2027 સુધી.', vague: [], missing: ['budget', 'content', 'done'] },
    { t: 'જીમ માટે સિમ્પલ વેબસાઇટ, થોડા પેજ, વગેરે.', vague: ['સિમ્પલ', 'થોડા', 'વગેરે'], missing: ['features', 'deadline', 'budget', 'content', 'done'] },
  ];
  // The first 45 tests were used while writing the rules. Tests 101–124 (Tamil, Bengali, Gujarati) were also labelled first; UNSEEN2 is their first-run score.
  // The first 45 tests were used while writing the rules. Tests 46–100 were labelled BEFORE the engine ever saw them; this was the engine's score on them
  // on first run (then the gaps they exposed were fixed). Kept here so the Test lab shows both numbers honestly.
  const UNSEEN = { n: 55, vagueF1: 91, missingRecall: 95, conflicts: '6 of 8', falseAlarms: 0, statedFound: 88 };
  const UNSEEN2 = { n: 24, langs: 'Tamil, Bengali, Gujarati', vagueF1: 98, missingRecall: 97, conflicts: '2 of 3', falseAlarms: 0, statedFound: 96 };
  function benchmark() {
    let tp = 0, fp = 0, fn = 0, mtp = 0, mfp = 0, mfn = 0, ctp = 0, cfn = 0, cfp = 0, cN = 0, fHit = 0, fTot = 0; const P1 = SLOTS.filter(x => x.pri === 1).map(x => x.id); const rows = []; const byLang = {}; const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    const fixedNow = new Date(2026, 11, 1);
    for (const c of CORPUS) {
      const r = analyze(c.t, { now: fixedNow }); const got = r.vague.map(v => v.term.toLowerCase()); const exp = c.vague.map(v => v.toLowerCase());
      const ov = (g, e) => g.includes(e) || e.includes(g); const a = exp.filter(e => got.some(g => ov(g, e))).length; tp += a; fn += exp.length - a; const xfp = got.filter(g => !exp.some(e => ov(g, e))).length; fp += xfp;
      const gm = Object.keys(r.slotStatus).filter(k => r.slotStatus[k] === 'missing'); const b = c.missing.filter(m => gm.includes(m)).length; mtp += b; mfn += c.missing.length - b;
      mfp += c.missing.length ? 0 : 0; for (const sl of P1) if (!c.missing.includes(sl)) { fTot++; if (r.slotStatus[sl] !== 'missing') fHit++; }   // what the client DID say must be found too
      const gc = (r.conflicts || []).map(x => x.slot), ec = c.conflicts || []; if (c.conflicts) cN++; const cc = ec.filter(x => gc.includes(x)).length; ctp += cc; cfn += ec.length - cc; cfp += gc.filter(x => !ec.includes(x)).length;
      const lg = r.lang.code === 'en' ? (/\b(bhai|chahiye|hai|karna|ke liye|sasta|jaldi|tak)\b/i.test(c.t) ? 'hinglish' : 'en') : r.lang.code; const L = byLang[lg] = byLang[lg] || { n: 0, tp: 0, fp: 0, fn: 0, mtp: 0, mfn: 0 };
      L.n++; L.tp += a; L.fn += exp.length - a; L.fp += xfp; L.mtp += b; L.mfn += c.missing.length - b;
      rows.push({ text: c.t, lang: lg, clarity: r.scores.clarity, vagueFound: got.length, vagueExpected: exp.length, missingHit: b, missingExpected: c.missing.length, conflictsFound: gc, conflictsExpected: ec });
    }
    const ms = (typeof performance !== 'undefined' ? performance : Date).now() - t0;
    const pr = tp / Math.max(1, tp + fp), rc = tp / Math.max(1, tp + fn);
    const f1 = (tp, fp, fn) => { const p = tp / Math.max(1, tp + fp), r = tp / Math.max(1, tp + fn); return Math.round(2 * p * r / Math.max(1e-9, p + r) * 100); };
    const langs = Object.fromEntries(Object.entries(byLang).map(([k, L]) => [k, { n: L.n, vagueF1: f1(L.tp, L.fp, L.fn), missingRecall: Math.round(L.mtp / Math.max(1, L.mtp + L.mfn) * 100) }]));
    return { n: CORPUS.length, vaguePrecision: Math.round(pr * 100), vagueRecall: Math.round(rc * 100), vagueF1: Math.round(2 * pr * rc / Math.max(1e-9, pr + rc) * 100), missingRecall: Math.round(mtp / Math.max(1, mtp + mfn) * 100),
      statedFound: Math.round(fHit / Math.max(1, fTot) * 100), conflictCases: cN, conflictRecall: Math.round(ctp / Math.max(1, ctp + cfn) * 100), conflictFalseAlarms: cfp, unseen: UNSEEN, unseen2: UNSEEN2, langs, ms: Math.round(ms), rows };
  }

  const SAMPLES = {
    vague: 'Hi! We need a modern website for our bakery quickly. Something simple and clean, with online orders maybe, and Instagram links. Budget is affordable. Can you also make it SEO friendly etc? Thanks — Priya',
    clear: 'Please build a 5 page website (Home, About, Menu, Gallery, Contact) for our cafe in Pune. It needs a contact form, Google Maps and Instagram links, and must be mobile-friendly. We will provide all photos and text. Launch by 20 March 2027. Budget ₹45,000. Two rounds of revisions. Done when the owner signs off on the staging site.',
    app: 'We want an app like Zomato for our college canteen — students should log in, order food and pay by UPI. Admin panel for the canteen staff. Should be fast and user-friendly. Need it before Diwali if possible.',
    hinglish: 'Bhai mere gym ke liye ek website bana do, jaldi chahiye. Simple sa, accha dikhe. Booking aur WhatsApp chat ho. Budget Rs 15000.',
    'हिन्दी': 'नमस्ते! हमें अपने क्लिनिक के लिए 5 पेज की वेबसाइट चाहिए: अपॉइंटमेंट बुकिंग और व्हाट्सएप। सुंदर और आधुनिक दिखे। बजट 50 हज़ार रुपये। 31 जनवरी 2027 तक लाइव होनी चाहिए। फोटो हम देंगे।',
    'मराठी': 'नमस्कार! आमच्या कोचिंग क्लाससाठी वेबसाईट हवी आहे, 4 पेज, ऑनलाइन फॉर्म आणि गॅलरी. छान आणि सोपी हवी. बजेट 30 हजार रुपये. पुढच्या महिन्यापर्यंत हवी. मजकूर आम्ही देऊ.',
    'two budgets': 'Hi, we need a 5 page website for our yoga studio with class booking. Budget is ₹60,000. Launch by 10 February 2027. Actually, after talking to my partner, please keep it under ₹45,000 total. Launch by 31 January 2027 if you can.'
  };


  // ---------- random request generator (fresh words for every Brief Prism round) ----------
  function randomRequest(seed) {
    let a = (seed || Date.now()) >>> 0; const r = () => { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; const pick = a => a[Math.floor(r() * a.length)];
    const who = ['Hi! We run a bakery', 'Hello, I own a gym', 'Hey, our clinic', 'Namaste, my coaching institute', 'Hi team, our startup', 'Hello, my boutique', 'Hey, our NGO', 'Hi, my cafe in Pune', 'Hello, our dental practice', 'Hi, my wedding photography studio'];
    const what = ['needs a modern website', 'wants a simple landing page', 'needs an app like Zomato', 'needs an online store', 'wants a sleek dashboard', 'needs a basic portfolio site', 'wants a professional blog', 'needs a booking website'];
    const feat = ['with online orders maybe', 'with a contact form', 'with payments and login', 'with WhatsApp chat', 'with a photo gallery', 'with booking and reviews', 'with Instagram links', 'with a newsletter signup', 'with search etc'];
    const when = ['quickly', 'ASAP', 'by next Friday', 'before Diwali if possible', 'soon', 'by 15 March 2027', 'in 2 weeks', 'jaldi'];
    const money = ['Budget is affordable.', 'Budget ₹25,000.', 'Keep it cheap.', 'Around $800.', 'Budget is reasonable.', ''];
    const extra = ['Make it pop.', 'Something clean and attractive.', 'We will send the photos.', 'You can write the content.', 'Should be user-friendly.', 'Like Apple but simpler.', 'Two rounds of revisions.', ''];
    return pick(who) + ' — ' + pick(what) + ' ' + pick(feat) + ', ' + pick(when) + '. ' + pick(money) + ' ' + pick(extra);
  }

  // ---------- red flags (risky terms for the freelancer) ----------
  const FLAGS = [
    [/unlimited (revisions?|changes)/i, 'Unlimited revisions', 'No end point — cap revisions (e.g. 2 rounds) in the brief.'],
    [/\b(pay|payment)\b[^.]{0,30}\b(after|once|when)\b[^.]{0,20}\b(launch|live|done|complet\w*|finished|happy|delivery)/i, 'Payment only after launch', 'Ask for an advance (30–50%) and milestone payments.'],
    [/\b(exposure|portfolio piece|for your portfolio)\b/i, 'Paid in "exposure"', 'Exposure is not payment — agree a fee in writing.'],
    [/\b(equity|revenue share|share of profits?)\b/i, 'Equity instead of fee', 'Get the equity terms on paper or ask for cash.'],
    [/\b(free (sample|trial|test)|sample work|test task)\b/i, 'Free sample work', 'Offer a paid discovery task instead of free work.'],
    [/\b(guarantee|guaranteed)\b[^.]{0,40}\b(rank|#?1|first page|sales|traffic|viral)/i, 'Outcome guarantee', 'Never promise rankings or sales — promise deliverables.'],
    [/\blike (amazon|flipkart|uber|zomato|swiggy|netflix|instagram|airbnb)\b[^.]{0,40}\b(cheap|low|affordable|small budget)/i, 'Big product, small budget', 'Scope down to the 2–3 features they really need.'],
    [/\b(asap|urgent|tomorrow|today)\b/i, 'Rush timeline', 'Rush work usually costs more — add a rush fee or move the date.'],
    [/\b(and (so on|more)|etc\.?|everything|all features|whatever)\b/i, 'Open-ended scope', 'List every feature; anything unlisted is a change request.'],
    [/\b(my (friend|nephew|cousin) (did|made|can make)|i could do it myself)\b/i, 'Price anchoring', 'Explain the value; do not compete with free.']
  ];
  function redFlags(text) { const out = []; for (const [re, title, advice] of FLAGS) { const m = String(text).match(re); if (m) out.push({ title, advice, quote: m[0], start: m.index }); } return out; }

  // ---------- hidden requirements (typically needed, NOT in the request → suggestions, never Confirmed) ----------
  function hiddenReqs(result, clientCountry) {
    const t = result.original.toLowerCase(), type = (result.items.find(i => i.slot === 'type' && i.status !== 'missing') || {}).value || '';
    const feats = result.items.filter(i => i.slot === 'features').map(i => i.value).join(' ');
    const out = []; const add = (k, title, why, q) => { if (!t.includes(k)) out.push({ title, why, q }); };
    if (/website|store|landing|blog|dashboard|app/.test(type) || !type) {
      add('domain', 'Domain name & ownership', 'Who buys the domain, and in whose name? Avoid lock-in.', 'Do you already own a domain? It should be registered in your name.');
      add('hosting', 'Hosting & renewals', 'Hosting costs recur every year.', 'Who pays for hosting and yearly renewals?');
      add('ssl', 'HTTPS / SSL certificate', 'Browsers warn on non-HTTPS sites.', 'Is HTTPS included in the hosting plan?');
      add('privacy', 'Privacy policy & terms', 'Required whenever you collect personal data.', 'Who will provide the privacy policy and terms pages?');
    }
    if (/contact form|booking|login|newsletter|online ordering|payments/.test(feats)) {
      if (!clientCountry || clientCountry === 'IN') out.push({ title: 'DPDP Act 2023 consent (India)', why: 'Collecting names, phones or emails needs clear consent and a stated purpose under India\'s Digital Personal Data Protection Act.', q: 'Can we add a consent checkbox and a privacy notice to the forms?' });
      if (/^(DE|FR|IT|ES|NL|IE|PT|SE|PL|AT|BE|DK|FI|GR|CZ|RO|HU|GB|CH)$/.test(clientCountry || '')) out.push({ title: 'GDPR cookie & data consent (EU/UK)', why: 'EU/UK visitors need a cookie banner and lawful basis for data.', q: 'Do you need a cookie consent banner for EU/UK visitors?' });
    }
    if (/payments|online ordering|shopping cart/.test(feats)) out.push({ title: 'Payment gateway KYC', why: 'Razorpay/Stripe need business documents and approval before going live — this can take days.', q: 'Do you already have a Razorpay/Stripe account with KYC completed?' });
    add('backup', 'Backups & maintenance', 'Sites break after updates without a backup plan.', 'Do you want backups and monthly maintenance after launch?');
    add('analytics', 'Analytics', 'Measuring visits is usually expected but rarely asked for.', 'Should we set up Google Analytics or a privacy-friendly alternative?');
    add('access', 'Accessibility (WCAG 2.1 AA)', 'Readable contrast, alt text and keyboard use widen the audience.', 'Should the site meet basic accessibility (WCAG 2.1 AA)?');
    return out.slice(0, 8);
  }

  // ---------- scope creep: compare a new client message against the signed brief ----------
  function scopeCreep(signed, newText) {
    const nr = analyze(newText); const have = new Set(signed.items.filter(i => i.status === 'confirmed').map(i => i.slot + ':' + i.value.toLowerCase()));
    const added = nr.items.filter(i => i.status !== 'missing' && ['features', 'scope', 'platform'].includes(i.slot) && !have.has(i.slot + ':' + i.value.toLowerCase()));
    return added.map(i => ({ value: i.value, slot: i.label, quote: i.quote.text, hrs: i.hrs || (i.slot === 'scope' ? 6 : 4) }));
  }


  // ---------- client answers: only a VALID answer may confirm a decision ----------
  // Each answer line is matched to a decision (by its label or its content) and checked. A clear answer is kept;
  // a non-answer ("idk", "you decide"), a vague one ("ASAP", "cheap"), a past date or an odd amount is held back
  // as "needs a clearer answer" with the reason, and a polite follow-up to send the client is written for it.
  const NONANS = /^(?:\?+|-+|n\/?a|na|idk|i don'?t know|dont know|not sure|no idea|maybe|will tell(?: you)? later|later|tbd|tba|to be decided|you decide|up to you|your call|whatever(?: you think)?|anything|any|same(?: as (?:before|discussed))?|as discussed|depends|it depends|flexible|ok|okay|fine|sure|yes|no|pata nahi|baad me(?:in)? batate|aap dekh lo|dekh lo|jo theek lage)\.?$/i;
  const SLOT_KEYS = [['deadline', /\b(deadline|due|launch|live|deliver(?:y|ed)?|date|by when|finish(?:ed)? by|go[- ]live|kab tak)\b|डेडलाइन|तारीख़|तारीख|तारीख|लॉन्च/i], ['budget', /\b(budget|price|cost|pay|fee|quote|amount|rate|kharcha|paisa)\b|₹|\brs\.?\s?\d|\binr\b|\$|£|€|बजट|बजेट|खर्च|रुपये|हज़ार|हजार|लाख/i],
    ['scope', /\b(pages?|screens?|sections?)\b|पेज|पन्ने/i], ['content', /\b(content|photos?|images?|text|copy|logo|menu text|descriptions?)\b/i], ['revisions', /\b(revisions?|rounds?|changes)\b/i],
    ['platform', /\b(devices?|platforms?|android|ios|iphone|mobile|desktop)\b/i], ['approver', /\b(approv\w*|sign[- ]?off|decision maker|final say)\b/i], ['tech', /\b(domain|hosting|wordpress|shopify|server)\b/i],
    ['features', /\b(features?|functions?|login|payments?|booking|checkout|form)\b/i], ['design', /\b(colou?rs?|brand(?:ing)?|fonts?|style|design|reference)\b/i], ['done', /\b(done|finished|complete|acceptance)\b/i], ['support', /\b(support|maintenance|after launch)\b/i]];
  function slotOfLine(line) {
    const lab = line.match(/^\s*([^:]{2,40}):/); if (lab) { const l = lab[1].toLowerCase(); const s = SLOTS.find(x => x.label.toLowerCase() === l || l.includes(x.id) || x.label.toLowerCase().split(/[\s/&]+/).some(w => w.length > 3 && l.includes(w))); if (s) return s.id; }
    for (const [id, re] of SLOT_KEYS) if (re.test(line)) return id; return null;
  }
  function checkAnswers(answers, opts) {
    const now = (opts && opts.now) || new Date(), out = [];
    normDigits(String(answers || '')).split(/\n+/).map(l => l.trim()).filter(Boolean).forEach(line => {
      const slot = slotOfLine(line), val = line.replace(/^\s*[^:]{2,40}:\s*/, '').trim(), low = val.toLowerCase(), S = slot ? SLOT[slot] : null;
      const bad = (why, ask) => out.push({ line, slot, label: S ? S.label : 'Answer', ok: false, why, ask: ask || (S ? S.q : 'Could you answer this more specifically?') });
      if (!val || NONANS.test(val.replace(/[!.]+$/, ''))) return bad('This is not an answer yet (“' + (val || line) + '”).');
      const vg = VAGUE.find(v => v.terms.some(t => new RegExp('(^|[^a-z])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])', 'i').test(val)) && (!slot || v.slot === slot || v.slot === 'deadline' && slot === 'deadline'));
      if (slot === 'deadline') {
        const d = parseDate(val, now);
        if (!d) return bad(vg ? '“' + val + '” is not a date.' : 'No exact date in the answer.', 'Which exact date should it be live (for example 15 March 2027)? Is that a hard launch date or a target?');
        const days = Math.round((d - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
        if (days < 0) return bad('That date (' + ymd(d) + ') is already in the past.', 'The date you gave has already passed — which date should we aim for now?');
        if (days < 3) return bad('That date is only ' + days + ' day(s) away — almost certainly too soon.', 'Is ' + ymd(d) + ' really the launch date? A realistic date would help us plan properly.');
        if (days > 1100) return bad('That date is more than 3 years away — probably a typo.', 'Could you double-check the year of the deadline?');
        return out.push({ line, slot, label: S.label, ok: true, value: ymd(d) });
      }
      if (slot === 'budget') {
        if (!/\d/.test(val)) return bad('No amount in the answer' + (vg ? ' (“' + vg.terms.find(t => low.includes(t)) + '” is not a number).' : '.'), 'What is the budget as a number (for example ₹40,000), and is it a fixed cap or an estimate?');
        const m = parseMoney(val);
        if (!m.value) return bad('The amount could not be read.', 'Could you write the budget as a number, for example ₹40,000?');
        if (m.currency === 'INR' && m.value < 1000 || m.currency !== 'INR' && m.value < 20) return bad('The amount (' + val + ') looks far too low for a project — maybe a missing zero or “k”.', 'Just to confirm the budget: did you mean ' + val + '? It looks lower than expected.');
        if (/\b(around|approx|approximately|roughly|about|tentative|flexible|negotiable|lagbhag)\b/i.test(val)) return bad('It is an estimate, not a fixed budget.', 'Is ' + val.replace(/^(around|approx\.?|approximately|roughly|about)\s*/i, '') + ' a fixed maximum, or can it change?');
        return out.push({ line, slot, label: S.label, ok: true, value: val });
      }
      if (vg) return bad('“' + vg.terms.find(t => new RegExp('(^|[^a-z])' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z])', 'i').test(val)) + '” is still vague: ' + vg.why.toLowerCase(), vg.q);
      if (slot === 'scope' && !/\d/.test(val) && (val.split(/,|\band\b/).length < 2)) return bad('No number of pages and no list of pages.', SLOT.scope.q);
      if (slot === 'revisions') { if (/unlimited|infinite|as many as|till (?:we|i) (?:like|are happy)/i.test(val)) return bad('Unlimited revisions has no end point.', 'Could we agree a number of revision rounds (for example 2), with extra rounds charged separately?'); if (!/\d|one|two|three|four|five|single/i.test(val)) return bad('No number of revision rounds.', SLOT.revisions.q); }
      if (slot === 'content' && !/\b(we|i|you|our|my|your|client|team|will|provide|send|give|create|write|shoot)\b|हम|मैं|आप|आम्ही|मी|तुम्ही|देंगे|भेजेंगे|देऊ/i.test(val)) return bad('It does not say who provides the content.', SLOT.content.q);
      if (hedged(val)) return bad('The answer is hedged (“' + hedged(val) + '”), so it is not a decision yet.', S ? S.q : 'Could you confirm this one way or the other?');
      out.push({ line, slot, label: S ? S.label : 'Note', ok: true, value: val });
    });
    return out;
  }
  function followUp(issues, name, tone) {
    const bad = issues.filter(i => !i.ok); if (!bad.length) return '';
    const hi = tone === 'formal' ? 'Dear ' + (name || 'Sir/Madam') + ',' : 'Hi' + (name ? ' ' + name : '') + ',';
    return hi + '\n\nThanks for the answers — most of it is clear now. A few points still need a clearer answer before I can lock the brief:\n\n' +
      bad.map((b, k) => (k + 1) + '. ' + b.label + ' — you wrote: “' + b.line.replace(/^\s*[^:]{2,40}:\s*/, '') + '”\n   ' + b.ask).join('\n\n') + '\n\nThank you!';
  }

  const api = { detectLang, normDigits, QL, randomRequest, redFlags, hiddenReqs, scopeCreep, SLOTS, VAGUE, HEDGES, analyze, gate, mergeProposals, applyAnswers, diff, toMarkdown, questionsMessage, benchmark, CORPUS, SAMPLES, workingDays, parseDate, ymd, checkAnswers, followUp };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SpecEngine = api;
})(typeof self !== 'undefined' ? self : globalThis);
