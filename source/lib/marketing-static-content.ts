export type MarketingPageKey =
  | "about"
  | "careers"
  | "blog"
  | "press"
  | "help"
  | "faq"
  | "status"
  | "privacy"
  | "terms"
  | "cookies"

type LocaleBlock = { title: string; paragraphs: string[] }

export const marketingStaticContent: Record<MarketingPageKey, { ar: LocaleBlock; en: LocaleBlock }> = {
  about: {
    ar: {
      title: "عن المنصة",
      paragraphs: [
        "Scholigo منصة تعليمية تركز على الجانب العملي والتطبيقي، وتجمع بين المحتوى النظري والتمارين والاختبارات لدعم مسار تعلّمك.",
        "نعمل مع مدربين ومؤسسات تعليمية لتقديم تجربة متسقة عبر الأجهزة، مع متابعة التقدم والشهادات عند توفرها.",
        "هذه الصفحة نص تعريفي عام ويُستحسن استبداله بنسختكم الرسمية بعد المراجعة.",
      ],
    },
    en: {
      title: "About us",
      paragraphs: [
        "Scholigo is a learning platform with a strong practical focus, combining structured lessons, exercises, and assessments to support real skill building.",
        "We work with instructors and training partners to deliver a consistent experience across devices, with progress tracking and certificates where enabled.",
        "This page is placeholder copy and should be replaced with your official wording after review.",
      ],
    },
  },
  careers: {
    ar: {
      title: "الوظائف",
      paragraphs: [
        "نرحب بالمواهب التي تشاركنا رؤية تعليم عالي الجودة. يمكنكم متابعتنا للإعلان عن فرص عمل مستقبلية.",
        "للاستفسارات العامة حول التوظيف، يرجى التواصل عبر صفحة «تواصل معنا».",
        "هذه الصفحة نص مؤقت إلى حين تفعيل قسم التوظيف الرسمي.",
      ],
    },
    en: {
      title: "Careers",
      paragraphs: [
        "We welcome people who share our vision for high-quality education. Follow us for future role announcements.",
        "For general hiring inquiries, please use the Contact page.",
        "This is placeholder content until a formal careers section is published.",
      ],
    },
  },
  blog: {
    ar: {
      title: "المدونة",
      paragraphs: [
        "ستجدون هنا قريباً مقالات ونصائح تعليمية وتحديثات عن المنصة.",
        "لمتابعة الأخبار الحالية، يمكنكم زيارة الصفحة الرئيسية أو التواصل مع الدعم.",
      ],
    },
    en: {
      title: "Blog",
      paragraphs: [
        "Articles, learning tips, and platform updates will appear here soon.",
        "For the latest news, visit the homepage or contact support.",
      ],
    },
  },
  press: {
    ar: {
      title: "الأخبار والإعلام",
      paragraphs: [
        "لطلبات الإعلام والشراكات الإعلانية، يرجى التواصل معنا عبر البريد الإلكتروني المعتمد في صفحة التواصل.",
        "يمكنكم استخدام هذه الصفحة كمرجع مؤقت لحين إعداد غرفة صحافية كاملة.",
      ],
    },
    en: {
      title: "Press",
      paragraphs: [
        "For media and partnership inquiries, please reach out through the official email on our Contact page.",
        "This page is a temporary reference until a full press room is available.",
      ],
    },
  },
  help: {
    ar: {
      title: "مركز المساعدة",
      paragraphs: [
        "إذا واجهتكم مشكلة تقنية أو سؤالاً حول الدورات، جرّبوا أولاً التحقق من الأسئلة الشائعة أو إعادة تسجيل الدخول.",
        "للمساعدة المباشرة، افتحوا صفحة «تواصل معنا» وأرسلوا تفاصيل المشكلة ولقطة شاشة إن أمكن.",
        "فريق الدعم يعمل على الرد في أقرب وقت ضمن ساعات العمل المعتادة.",
      ],
    },
    en: {
      title: "Help center",
      paragraphs: [
        "If you run into a technical issue or a question about courses, try the FAQ or signing out and back in.",
        "For direct help, visit Contact and send details of the issue (screenshots help).",
        "Our team aims to respond as soon as possible during normal business hours.",
      ],
    },
  },
  faq: {
    ar: {
      title: "الأسئلة الشائعة",
      paragraphs: [
        "كيف أسجّل في دورة؟ من صفحة الدورة اختروا التسجيل أو أضيفوا الدورة للسلة إن كان ذلك متاحاً، ثم أكملوا الدفع أو التسجيل المجاني.",
        "نسيت كلمة المرور؟ استخدموا رابط «نسيت كلمة المرور» في صفحة تسجيل الدخول.",
        "لمزيد من الأسئلة، راجعوا أيضاً صفحة التواصل أو مركز المساعدة.",
      ],
    },
    en: {
      title: "FAQ",
      paragraphs: [
        "How do I enroll? Open the course page and choose enroll or add to cart when available, then complete checkout or free enrollment.",
        "Forgot your password? Use the link on the login page.",
        "For more questions, see Help center or Contact us.",
      ],
    },
  },
  status: {
    ar: {
      title: "حالة النظام",
      paragraphs: [
        "جميع الخدمات الأساسية للمنصة تعمل بشكل طبيعي حالياً.",
        "في حال انقطاع مخطط له، سيتم إعلام المستخدمين عبر الصفحة الرئيسية أو البريد عند الإمكان.",
        "هذه الحالة معلومات عامة وقد لا تعكس لحظة بلحظة كل المكونات؛ للمشاكل الفورية تواصلوا مع الدعم.",
      ],
    },
    en: {
      title: "System status",
      paragraphs: [
        "Core platform services are operating normally at this time.",
        "For planned maintenance, we will announce updates on the homepage or by email when possible.",
        "This is general information and may not reflect every subsystem in real time; contact support for urgent issues.",
      ],
    },
  },
  privacy: {
    ar: {
      title: "سياسة الخصوصية",
      paragraphs: [
        "آخر تحديث: 30 أبريل 2026.",
        "توضح سياسة الخصوصية هذه كيفية جمع واستخدام ومشاركة وحماية بياناتك عند استخدامك لمنصة Scholigo وخدماتها (ويشار إليها بـ «المنصة»). باستخدامك للمنصة فإنك توافق على هذه السياسة.",
        "1) التعاريف: «البيانات الشخصية» هي أي بيانات تُعرّفك أو يمكن ربطها بك (مثل الاسم والبريد والهاتف). «البيانات غير الشخصية» هي بيانات لا تُعرّفك مباشرة (مثل إحصاءات الاستخدام المجمّعة).",
        "2) البيانات التي نجمعها منك مباشرة: عند إنشاء حساب أو تحديث ملفك قد نجمع الاسم، البريد الإلكتروني، كلمة المرور (مشفّرة)، رقم الهاتف، الدولة/المدينة، صورة الملف الشخصي، نبذة تعريفية، وتفضيلات اللغة.",
        "3) بيانات الشراء والفوترة: عند إجراء عملية شراء نجمع معلومات تتعلق بالطلب (المقررات/المنتجات، السعر، العملة، حالة الدفع، رقم الطلب). لا نقوم عادةً بتخزين بيانات بطاقة الدفع كاملة؛ تتم معالجة المدفوعات عبر مزودي دفع معتمدين وقد نتلقى منهم معرفات معاملات أو حالة الدفع فقط.",
        "4) بيانات الاستخدام والتشغيل: نجمع سجلات تقنية لازمة لتشغيل الخدمة مثل عنوان IP (قد يتم اختصاره)، نوع المتصفح والجهاز، نظام التشغيل، صفحات تمت زيارتها، أوقات الوصول، معرفات الجلسة، وأحداث مرتبطة بالأداء والأمان.",
        "5) محتوى المستخدم والاتصالات: إذا استخدمت الرسائل أو المجتمعات أو أرسلت ملفات/مرفقات فقد نعالج محتوى الرسائل وبيانات المرفقات (الاسم، النوع، الحجم) بما يلزم لتقديم الخدمة وتطبيق السياسات.",
        "6) ملفات تعريف الارتباط والتقنيات المشابهة: نستخدم cookies لتسجيل الدخول، تذكر التفضيلات، حماية الحساب، وتحسين الأداء. يمكنك التحكم بها من إعدادات المتصفح، وقد يؤثر حظرها على بعض الوظائف.",
        "7) أغراض المعالجة: نستخدم البيانات لتقديم الخدمات (إدارة الحساب، تسجيل الدورات، تشغيل المتجر/السلة)، ولتحسين المنصة، ولخدمة العملاء، ولمنع الاحتيال وإساءة الاستخدام، وللامتثال القانوني، ولإرسال إشعارات تشغيلية (مثل تغييرات مهمة أو تحديثات أمنية).",
        "8) الأساس القانوني للمعالجة: نعالج بياناتك بناءً على تنفيذ العقد (تقديم الخدمة)، والامتثال للالتزامات القانونية، والمصلحة المشروعة (الأمان وتحسين الخدمة)، وموافقتك عندما يُطلب ذلك (مثل بعض الرسائل التسويقية حيث ينطبق).",
        "9) مشاركة البيانات: قد نشارك بيانات محدودة مع مزودي خدمات موثوقين يعملون نيابة عنا مثل الاستضافة، قواعد البيانات، البريد الإلكتروني، التحليلات، مزودي الدفع، وخدمات دعم العملاء. نُلزمهم تعاقدياً بحماية البيانات واستخدامها فقط لأغراض تقديم الخدمة.",
        "10) الإفصاح القانوني: قد نفصح عن بيانات إذا طُلب منا ذلك بموجب القانون أو أمر قضائي، أو لحماية حقوقنا ومستخدمينا، أو للتحقيق في إساءة استخدام/احتيال/تهديد أمني.",
        "11) نقل البيانات دولياً: قد تتم معالجة البيانات في بلدان أخرى تبعاً لمكان مزودي الخدمة. نتخذ تدابير معقولة لضمان حماية مناسبة عند نقل البيانات عبر الحدود.",
        "12) الاحتفاظ بالبيانات: نحتفظ بالبيانات طالما كان ذلك ضرورياً لتقديم الخدمة أو للامتثال القانوني أو لحل النزاعات. قد نحتفظ بسجلات معينة لمدة أطول لأغراض الأمان أو المحاسبة أو منع الاحتيال.",
        "13) أمان البيانات: نستخدم تدابير تقنية وتنظيمية معقولة مثل التشفير عند النقل (HTTPS)، ضوابط وصول، ومراقبة للأنشطة. ومع ذلك لا يمكن ضمان الأمان بنسبة 100% عبر الإنترنت.",
        "14) حسابات الأطفال: إن كانت القوانين المحلية تتطلب موافقة ولي الأمر لمعالجة بيانات قاصر، فيجب توفير تلك الموافقة قبل الاستخدام. يمكن لولي الأمر التواصل معنا لطلب المراجعة أو الحذف وفقاً للقانون.",
        "15) حقوقك: بحسب بلدك قد يكون لك حق الوصول إلى بياناتك، تصحيحها، حذفها، تقييد المعالجة، الاعتراض، أو سحب الموافقة، وحق نقل البيانات. يمكنك بدء بعض هذه الطلبات عبر إعدادات الحساب أو عبر التواصل مع الدعم.",
        "16) رسائل البريد والتسويق: قد نرسل رسائل تشغيلية ضرورية. أما الرسائل التسويقية (إن وُجدت) فيمكن إلغاء الاشتراك منها عبر رابط الإلغاء أو إعدادات الحساب.",
        "17) التغييرات على هذه السياسة: قد نحدّث هذه السياسة من وقت لآخر. سنعرض تاريخ «آخر تحديث»، وقد نرسل إشعاراً عند التغييرات الجوهرية.",
        "18) التواصل: للاستفسارات أو طلبات الخصوصية تواصل معنا عبر البريد المعروض في صفحة «تواصل معنا» أو عبر قنوات الدعم داخل المنصة.",
      ],
    },
    en: {
      title: "Privacy policy",
      paragraphs: [
        "Last updated: April 30, 2026.",
        "This Privacy Policy explains how Scholigo (“the Platform”, “we”, “us”) collects, uses, shares, and protects information when you use our website, apps, and services. By using the Platform, you agree to this policy.",
        "1) Definitions. “Personal data” means information that identifies you or can be linked to you (e.g., name, email, phone). “Non‑personal data” means aggregated or de‑identified information that does not directly identify you.",
        "2) Data you provide. When you register or update your profile, we may collect your name, email address, password (stored in encrypted/hashed form), phone number, country/city, profile photo, bio, and language preferences.",
        "3) Purchases & billing. When you purchase a course or product, we collect order details (items, price, currency, payment status, order identifiers). We generally do not store full card details; payments are processed by payment providers, and we receive transaction identifiers and payment status.",
        "4) Usage & device data. We collect technical and usage logs required to operate the service such as IP address (may be truncated), browser/device type, operating system, pages viewed, timestamps, session identifiers, and performance/security events.",
        "5) User content & communications. If you use messaging, communities, or upload files, we process message content and attachment metadata (filename/type/size) as needed to provide the service and enforce policies.",
        "6) Cookies and similar technologies. We use cookies for authentication, preferences, security, and performance. You can control cookies in your browser settings; blocking cookies may affect some features.",
        "7) Purposes of processing. We use data to provide the services (account management, enrollment, store/cart), improve and maintain the Platform, provide customer support, prevent fraud and abuse, comply with legal obligations, and send important operational notices (e.g., security updates).",
        "8) Legal bases. We process data based on contract performance (providing the service), legal obligations, legitimate interests (security and service improvement), and your consent where required (e.g., certain marketing communications, where applicable).",
        "9) Sharing. We may share limited data with trusted service providers acting on our behalf (hosting, databases, email delivery, analytics, payment providers, customer support). They are contractually required to protect your data and use it only to provide services to us.",
        "10) Legal disclosure. We may disclose information if required by law, court order, or to protect our rights and users, or to investigate suspected fraud, abuse, or security threats.",
        "11) International transfers. Your data may be processed in other countries depending on where our providers operate. We take reasonable measures to ensure appropriate protection for cross‑border transfers.",
        "12) Retention. We retain data as long as needed to provide the service, comply with legal obligations, resolve disputes, and enforce agreements. Some logs may be retained longer for security, accounting, or anti‑fraud purposes.",
        "13) Security. We use reasonable technical and organizational safeguards such as HTTPS encryption in transit, access controls, and monitoring. However, no online service can be 100% secure.",
        "14) Children. If local law requires parental consent to process a minor’s data, such consent must be obtained before use. Parents/guardians may contact us to request review or deletion as permitted by law.",
        "15) Your rights. Depending on your location, you may have rights to access, correct, delete, restrict processing, object, withdraw consent, and data portability. Some requests can be completed via account settings; others may require contacting support.",
        "16) Email and marketing. We may send necessary operational emails. If marketing emails are offered, you can opt out via the unsubscribe link or your account settings.",
        "17) Changes. We may update this policy from time to time. We will update the “Last updated” date and may notify you of material changes.",
        "18) Contact. For privacy questions or requests, contact us using the email shown on the Contact page or via in‑product support channels.",
      ],
    },
  },
  terms: {
    ar: {
      title: "الشروط والأحكام",
      paragraphs: [
        "آخر تحديث: 30 أبريل 2026.",
        "تحكم هذه الشروط والأحكام («الشروط») استخدامك لمنصة Scholigo وخدماتها. باستخدامك للمنصة أو إنشاء حساب فإنك توافق على الالتزام بهذه الشروط.",
        "1) الأهلية وإنشاء الحساب: يجب أن تقدم بيانات صحيحة وحديثة، وأن تحافظ على سرية بيانات الدخول. أنت مسؤول عن جميع الأنشطة التي تتم عبر حسابك.",
        "2) قواعد الاستخدام المقبول: يجب عدم إساءة استخدام المنصة أو محاولة اختراقها أو تعطيلها أو الوصول غير المصرح به. يمنع نشر محتوى غير قانوني أو مسيء أو ينتهك حقوق الآخرين.",
        "3) المحتوى والدورات: قد نوفر محتوى تعليمي ودورات رقمية. قد تختلف الميزات بين الدورات (وصول غير محدود/مدة وصول/مرفقات). وصف الدورة هو المرجع الأساسي لما تتضمنه.",
        "4) التراخيص والملكية الفكرية: جميع حقوق المنصة والبرمجيات والتصميمات والعلامات التجارية مملوكة للمنصة أو للجهات المرخصة. يمنحك استخدام المنصة ترخيصاً محدوداً غير حصري وغير قابل للنقل للاستخدام الشخصي فقط.",
        "5) حظر النسخ وإعادة التوزيع: يمنع نسخ أو تسجيل أو إعادة نشر أو بيع أو مشاركة محتوى الدورات أو الملفات أو الفيديوهات أو الاختبارات دون إذن صريح. قد تُطبق وسائل حماية مثل العلامات المائية.",
        "6) محتوى المستخدم: إذا نشرت تعليقات/رسائل/مرفقات، فأنت تضمن أنك تملك الحق في نشرها. قد نزيل المحتوى الذي ينتهك السياسات أو القانون دون إشعار مسبق.",
        "7) المدفوعات والضرائب: الأسعار تظهر بالعملة المحددة وقد تتضمن ضرائب/رسوم حسب بلدك. أنت مسؤول عن أي رسوم يفرضها مزود الدفع أو البنك (مثل رسوم التحويل أو فرق العملة).",
        "8) الطلبات والمتجر: قد يتوفر متجر لمنتجات رقمية أو مادية. شروط الشحن والتسليم تُعرض أثناء الدفع وعلى صفحات السياسات ذات الصلة.",
        "9) الاسترجاع والإلغاء: تخضع طلبات الاسترجاع لسياسة الاسترجاع المنشورة. قد تختلف أهلية الاسترجاع للمنتجات الرقمية بعد الوصول للمحتوى.",
        "10) الاشتراكات والعروض: إن وُجدت اشتراكات أو عروض ترويجية فستنطبق شروط خاصة بها (المدة، التجديد، القيود).",
        "11) إنهاء الخدمة والحساب: يمكننا تعليق أو إيقاف الحساب عند انتهاك الشروط أو لأسباب أمنية. قد يؤدي الإيقاف إلى فقدان الوصول للمحتوى وفقاً للقانون والسياسات.",
        "12) إخلاء المسؤولية: تُقدم المنصة «كما هي» و«حسب التوفر». قد تحدث انقطاعات أو أخطاء. لا نضمن أن الخدمة ستكون دون توقف أو خالية من العيوب بشكل دائم.",
        "13) حدود المسؤولية: إلى الحد الذي يسمح به القانون، لا نتحمل مسؤولية الأضرار غير المباشرة أو الخاصة أو التبعية (مثل فقدان البيانات أو الأرباح) الناتجة عن استخدام المنصة.",
        "14) الروابط الخارجية وخدمات الطرف الثالث: قد تحتوي المنصة على روابط أو تكاملات لطرف ثالث. استخدامك لها يخضع لشروط وسياسات ذلك الطرف.",
        "15) التغييرات: قد نحدث هذه الشروط. استمرارك في الاستخدام بعد نشر التحديثات يعني قبولك لها.",
        "16) القانون الواجب التطبيق وتسوية النزاعات: تُطبق القوانين المعمول بها حسب نطاق تشغيل المنصة، وقد نطلب محاولة حل النزاع ودياً قبل اللجوء للقضاء حيث يسمح القانون.",
        "17) التواصل: للاستفسارات حول هذه الشروط تواصل معنا عبر صفحة «تواصل معنا» أو دعم المنصة.",
      ],
    },
    en: {
      title: "Terms of service",
      paragraphs: [
        "Last updated: April 30, 2026.",
        "These Terms and Conditions (“Terms”) govern your access to and use of Scholigo (the “Platform”) and related services. By using the Platform or creating an account, you agree to be bound by these Terms.",
        "1) Eligibility & account. You must provide accurate, current information and keep your login credentials secure. You are responsible for all activity that occurs under your account.",
        "2) Acceptable use. You may not misuse the Platform, attempt unauthorized access, disrupt service, or upload unlawful, abusive, or infringing content. We may suspend access to protect users and the Platform.",
        "3) Courses and digital content. The Platform may provide educational courses and materials. Features can vary per course (access duration, downloads, attachments). The course description is the primary reference for what is included.",
        "4) License & intellectual property. The Platform, software, design, trademarks, and content are owned by us or our licensors. We grant you a limited, non‑exclusive, non‑transferable license for personal use only.",
        "5) No copying or redistribution. You may not copy, record, reproduce, republish, sell, or share course content (videos, files, quizzes) without explicit written permission. Technical protections (e.g., watermarking) may apply.",
        "6) User content. If you post messages, comments, or upload files, you represent you have the necessary rights. We may remove content that violates law or policies, and we may restrict accounts that repeatedly violate rules.",
        "7) Payments, pricing, and taxes. Prices are shown in the applicable currency and may include taxes/fees depending on your location. You are responsible for bank/provider fees such as conversion or transfer charges.",
        "8) Store orders (if applicable). The Platform may offer digital and/or physical products. Shipping, delivery, and fulfillment terms are presented at checkout and in the relevant policy pages.",
        "9) Refunds and cancellations. Refund eligibility is governed by our published refund policy. Digital items may be non‑refundable after access or download, unless required by applicable law.",
        "10) Promotions and subscriptions (if applicable). Special promotions or subscriptions may have additional terms (duration, renewal rules, limitations) that will be provided at the time of offer.",
        "11) Suspension and termination. We may suspend or terminate accounts for violations, security reasons, or legal compliance. Termination may affect access to content as permitted by law and our policies.",
        "12) Disclaimer. The Platform is provided “as is” and “as available”. Service interruptions, delays, or errors may occur. We do not guarantee uninterrupted or error‑free operation.",
        "13) Limitation of liability. To the maximum extent permitted by law, we are not liable for indirect, incidental, special, or consequential damages (including loss of data or profits) arising from use of the Platform.",
        "14) Third‑party services. The Platform may integrate or link to third‑party services. Your use of third‑party services is governed by their own terms and policies.",
        "15) Changes to these Terms. We may update these Terms from time to time. Continued use after updates become effective constitutes acceptance of the revised Terms.",
        "16) Governing law & disputes. Applicable law and dispute resolution depend on the jurisdiction where the Platform operates. Where permitted, we encourage good‑faith attempts to resolve issues before formal proceedings.",
        "17) Contact. For questions about these Terms, contact us via the Contact page or in‑product support channels.",
      ],
    },
  },
  cookies: {
    ar: {
      title: "ملفات الارتباط (Cookies)",
      paragraphs: [
        "نستخدم ملفات تعريف الارتباط والتقنيات المشابهة لتشغيل الجلسة، والأمان، وتحسين الأداء، وقياس الاستخدام حيث يُسمح.",
        "يمكنكم ضبط المتصفح لتقليل أو رفض بعض أنواع الـ cookies؛ قد يؤثر ذلك على تجربة الموقع.",
        "للتفاصيل الكاملة اربطوا هذه الصفحة بسياسة الخصوصية بعد اعتماد النسخة النهائية.",
      ],
    },
    en: {
      title: "Cookies",
      paragraphs: [
        "We use cookies and similar technologies for sessions, security, performance, and analytics where permitted.",
        "You can adjust your browser to limit or block some cookies; that may affect how the site works.",
        "Link this page to your final privacy policy once your legal text is approved.",
      ],
    },
  },
}

export function getMarketingContent(key: MarketingPageKey, locale: "ar" | "en"): LocaleBlock {
  return marketingStaticContent[key][locale]
}
