/** TMC Edu homepage FAQ — content sourced from ischooltech.com Frequently Asked Questions. */

export type TmceduFaqItem = {
  q_ar: string
  q_en: string
  a_ar: string
  a_en: string
}

export const TMCEDU_DEFAULT_FAQS: TmceduFaqItem[] = [
  {
    q_en: "What are coding classes?",
    q_ar: "ما هي حصص البرمجة؟",
    a_en:
      "Coding classes teach students how to communicate effectively with computers, allowing them to create and develop a variety of digital creations such as software, games, programmes, websites, and applications. These online classes provide valuable insights into the use of programming languages such as JavaScript and Python, as well as interactive tools such as MIT Scratch, Unity, Unreal Engine, and others.",
    a_ar:
      "تعلّم الطلاب في حصص البرمجة كيفية التواصل الفعّال مع الحاسوب، مما يتيح لهم إنشاء وتطوير مجموعة متنوعة من المنتجات الرقمية مثل البرمجيات والألعاب والبرامج والمواقع والتطبيقات. توفر هذه الحصص أونلاين فهمًا عمليًا للغات البرمجة مثل JavaScript وPython، بالإضافة إلى أدوات تفاعلية مثل MIT Scratch وUnity وUnreal Engine وغيرها.",
  },
  {
    q_en: "How can children learn artificial intelligence?",
    q_ar: "كيف يمكن للأطفال تعلم الذكاء الاصطناعي؟",
    a_en:
      "Children can learn artificial intelligence through educational platforms that offer interactive sessions with specialized instructors and hands-on exercises to build projects such as image classification and AI-powered games.",
    a_ar:
      "يمكن للأطفال تعلم الذكاء الاصطناعي من خلال منصات تعليمية مثل منصة تعلم الآلة للأطفال، التي توفر حصصًا تفاعلية مع مدربين متخصصين، وتمارين عملية لبناء مشاريع مثل تصنيف الصور وألعاب الذكاء الاصطناعي.",
  },
  {
    q_en: "How to explain coding to a child?",
    q_ar: "كيف أشرح البرمجة لطفلي؟",
    a_en:
      "It is best to introduce coding to children through relatable, practical examples such as games, cartoons, and music. Our classes focus on teaching children how to code through the creation of simple games or the use of cartoon characters. Examples include Coding for Animation and Storytelling, Art & Music Coding, and Game Logical Programming.",
    a_ar:
      "من الأفضل تقديم البرمجة للأطفال من خلال أمثلة عملية مألوفة مثل الألعاب والرسوم المتحركة والموسيقى. تركز حصصنا على تعليم الأطفال البرمجة عبر إنشاء ألعاب بسيطة أو استخدام شخصيات كرتونية. من الأمثلة: البرمجة للرسوم المتحركة والسرد، البرمجة للفن والموسيقى، والبرمجة المنطقية للألعاب.",
  },
  {
    q_en: "What is a good age to start coding?",
    q_ar: "ما هو العمر المناسب لبدء تعلم البرمجة؟",
    a_en:
      "Children can benefit significantly from starting their coding journey at a young age. Scratch Jr, a coding language, is available to children as young as five. Learning to code is similar to learning a second language, and children excel at language acquisition during their formative years. What matters most, however, is not their age, but their enthusiasm for the subject and the supportive environment that fosters their curiosity.",
    a_ar:
      "يستفيد الأطفال كثيرًا عند بدء رحلة البرمجة في سن مبكرة. لغة Scratch Jr متاحة للأطفال من عمر خمس سنوات. تعلم البرمجة يشبه تعلم لغة ثانية، والأطفال يتفوقون في اكتساب اللغات خلال سنواتهم الأولى. الأهم ليس العمر بحد ذاته، بل حماسهم للموضوع والبيئة الداعمة التي تنمّي فضولهم.",
  },
  {
    q_en: "Is coding easy to learn?",
    q_ar: "هل البرمجة سهلة التعلم؟",
    a_en:
      "Learning to code is not a difficult task. Software development can be done by children as young as five years old. The child's ease of learning is primarily determined by the quality of instructors, projects, and examples available to them. Our approach fosters a sense of innovation and creativity in children, making learning an enjoyable and simple experience.",
    a_ar:
      "تعلم البرمجة ليس بالأمر الصعب. يمكن للأطفal من عمر خمس سنوات البدء في تطوير البرمجيات. يرتبط سهولة التعلم بجودة المدربين والمشاريع والأمثلة المتاحة. نهجنا يعزّز الإبداع والابتكار لدى الأطفال ويجعل التعلم تجربة ممتعة وبسيطة.",
  },
  {
    q_en: "Can a 6 year old learn coding?",
    q_ar: "هل يمكن لطفل في سن الست سنوات تعلم البرمجة؟",
    a_en:
      "Yes, a 6-year-old can pick up coding skills. For extremely young children, reading and typing skills might be a barrier, which can be particularly difficult for those under six. Our classes deal with this by introducing programming through MIT Scratch and other user-friendly drag-and-drop languages, enabling children to explore core coding ideas through engaging and interactive learning techniques.",
    a_ar:
      "نعم، يمكن لطفل في سن الست سنوات تعلم مهارات البرمجة. قد تكون مهارات القراءة والكتابة عائقًا للأطفal الصغار جدًا. نتعامل مع ذلك من خلال تقديم البرمجة عبر MIT Scratch ولغات السحب والإفلات السهلة، مما يمكّن الأطفال من استكشاف أساسيات البرمجة بطريقة تفاعلية وممتعة.",
  },
  {
    q_en: "How do I encourage my child to code?",
    q_ar: "كيف أشجّع طفلي على تعلم البرمجة؟",
    a_en:
      "By demonstrating to kids the power of coding as a tool for letting their imaginations run wild and creating their own enchanted worlds, we aim to inspire them. In addition to teaching the benefits of programming, our courses also promote creativity and self-confidence through interesting and interactive programming languages such as MIT Scratch. Our lessons cover a wide range of subjects, such as cartoons, music, painting, storytelling, and much more.",
    a_ar:
      "نسعى لإلهام الأطفال بإظهار قوة البرمجة كأداة لتحويل خيالهم إلى عوالم يصنعونها بأنفسهم. بالإضافة إلى فوائد البرمجة، تعزّز دوراتنا الإبداع والثقة بالنفس عبر لغات برمجة تفاعلية مثل MIT Scratch. تغطي حصصنا موضوعات متنوعة مثل الرسوم المتحركة والموسيقى والرسم والسرد وغيرها.",
  },
  {
    q_en: "Do you have to be good at math to code?",
    q_ar: "هل يجب أن يكون الطفل متميزًا في الرياضيات ليتعلم البرمجة؟",
    a_en:
      "Your child does not need to be a math prodigy to excel at coding, though they will find it easier to learn if they are. Coding can even improve their academic achievement in subjects like math and English. We stress the development of creativity, logical reasoning, and analytical thinking, which are critical for developing robust software and take precedence over a strong math background.",
    a_ar:
      "لا يحتاج طفلك أن يكون عبقريًا في الرياضيات ليتفوق في البرمجة، رغم أن التميز فيها قد يسهّل التعلم. يمكن للبرمجة حتى أن تحسّن أداءه في مواد مثل الرياضيات والإنجليزية. نركّز على تنمية الإبداع والتفكير المنطقي والتحليلي، وهي مهارات أساسية لبناء برمجيات قوية وتسبق الحاجة إلى خلفية رياضية متقدمة.",
  },
  {
    q_en: "Can I learn to code on my own?",
    q_ar: "هل يمكن تعلم البرمجة بمفردي؟",
    a_en:
      "The difficulty of learning to code varies depending on when, where, and how you learn. However, it is critical to distinguish between simply knowing the fundamentals and genuinely understanding and utilizing the numerous coding ideas that open the door to limitless possibilities. Our workshops are intended to help children appreciate the beauty of creating their own software and illuminate the unlimited possibilities that coding expertise can open up.",
    a_ar:
      "تختلف صعوبة تعلم البرمجة حسب الوقت والمكان وطريقة التعلم. من المهم التمييز بين معرفة الأساسيات فقط وفهم واستخدام أفكار البرمجة المتعددة التي تفتح آفاقًا لا حدود لها. صُممت ورشنا لمساعدة الأطفال على تقدير جمال صنع برمجياتهم الخاصة وإدراك الإمكانات اللامحدودة التي تفتحها مهارات البرمجة.",
  },
  {
    q_en: "Is game development included in coding?",
    q_ar: "هل تطوير الألعاب جزء من البرمجة؟",
    a_en:
      "Absolutely, game development is an essential component of coding. In fact, it's one of the most engaging and impactful ways to introduce children to coding. As they embark on the adventure of game development, your child will not only learn technical skills but will also develop important talents such as idea generation, problem-solving, and execution. This approach boosts creativity, spatial reasoning, and logical thinking, among other benefits.",
    a_ar:
      "بالتأكيد، تطوير الألعاب جزء أساسي من البرمجة، وهو من أكثر الطرق جذبًا لتعريف الأطفال بالبرمجة. عند بدء رحلة تطوير الألعاب، يكتسب طفلك مهارات تقنية ويطوّر مواهب مهمة مثل توليد الأفكار وحل المشكلات والتنفيذ. هذا النهج يعزّز الإبداع والتفكير المكاني والمنطقي وغيرها من الفوائد.",
  },
  {
    q_en: "What is the best game programming language for beginners for kids to learn?",
    q_ar: "ما أفضل لغة برمجة ألعاب للمبتدئين من الأطفال؟",
    a_en:
      "It depends on age. The best game programming language for beginners is Scratch for ages 6 to 8, then Python and JavaScript for ages 9 to 12, progressing to Unity and advanced languages as teenagers.",
    a_ar:
      "يعتمد ذلك على العمر. أفضل لغة للمبتدئين هي Scratch للأعمار من 6 إلى 8 سنوات، ثم Python وJavaScript للأعمار من 9 إلى 12 سنة، مع التقدم إلى Unity ولغات متقدمة في سن المراهقة.",
  },
]
