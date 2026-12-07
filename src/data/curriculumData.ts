import { Lesson, Unit, SyllabusIntelligence } from '../types';

export interface SubtopicCurriculum {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  weightPercentage?: number;
  lessons: Lesson[];
}

export interface UnitCurriculum {
  id: string;
  slug: string;
  titleBn: string;
  titleEn: string;
  descriptionBn?: string;
  orderIndex: number;
  subtopics: SubtopicCurriculum[];
}

export interface SubjectCurriculum {
  subjectCode: string;
  nameBn: string;
  nameEn: string;
  totalMarks: number;
  descriptionBn: string;
  units: UnitCurriculum[];
}

export const CURRICULUM_DATA: Record<string, SubjectCurriculum> = {
  BANGLA: {
    subjectCode: 'BANGLA',
    nameBn: 'বাংলা ভাষা ও সাহিত্য',
    nameEn: 'Bengali Language & Literature',
    totalMarks: 35,
    descriptionBn: 'বিসিএস প্রিলিমিনারি সিলেবাসে বাংলা সাহিত্য থেকে ২০ নম্বর এবং বাংলা ব্যাকরণ ও ভাষা থেকে ১৫ নম্বরের প্রশ্ন আসে।',
    units: [
      {
        id: 'unit_bangla_ancient_medieval',
        slug: 'ancient-medieval',
        titleBn: 'প্রাচীন ও মধ্যযুগীয় সাহিত্য',
        titleEn: 'Ancient & Medieval Literature',
        descriptionBn: 'চর্যাপদ থেকে শুরু করে মঙ্গলকাব্য, বৈষ্ণব পদাবলী এবং আরাকান রাজসভার সাহিত্যের সম্পূর্ণ বিশ্লেষণ।',
        orderIndex: 1,
        subtopics: [
          {
            id: 'st_charyapada',
            slug: 'charyapada',
            titleBn: 'চর্যাপদ ও আদি যুগের সাহিত্যধারা',
            titleEn: 'Charyapada & Early Bengali Era',
            weightPercentage: 20,
            lessons: [
              {
                id: 'les_charyapada_mastery',
                slug: 'charyapada-discovery-analysis',
                subtopicId: 'st_charyapada',
                unitId: 'unit_bangla_ancient_medieval',
                subjectCode: 'BANGLA',
                titleBn: 'চর্যাপদ: আবিষ্কার, ভাষা, তাত্ত্বিক দর্শন ও পদকর্তাগণ',
                titleEn: 'Charyapada: Discovery, Linguistics & Poets',
                subtitleBn: 'বাংলা সাহিত্যের প্রাচীনতম প্রামাণ্য দলিলের আদ্যোপান্ত বিশ্লেষণ',
                orderIndex: 1,
                readTimeMinutes: 12,
                importanceLevel: 'high_yield',
                pyqFrequencyScore: 9,
                pyqCount: 14,
                mcqCount: 28,
                flashcardsCount: 8,
                writtenQuestionsCount: 4,
                trendAlert: {
                  type: 'high_frequency',
                  messageBn: 'গত ১০টি বিসিএস প্রিলিমিনারি পরীক্ষার মধ্যে ৮ বার চর্যাপদ সংক্রান্ত প্রশ্ন এসেছে।',
                  evidenceBn: '৩৫তম, ৩৭তম, ৩৮তম, ৪০তম, ৪১তম, ৪৩তম, ৪৪তম ও ৪৫তম বিসিএসে একাধিক প্রশ্ন ছিল।',
                },
                contentMarkdown: `
### ১. চর্যাপদের পরিচয় ও আবিষ্কারের ইতিহাস
চর্যাপদ বাংলা ভাষা ও সাহিত্যের **প্রাচীনতম প্রামাণ্য কাব্য নিদর্শন**। এটি মূলত বৌদ্ধ সহজিয়া সাধকদের রচিত সাধন সঙ্গীত বা পদাবলী। 

- **আবিষ্কারক:** মহামহোপাধ্যায় হরপ্রসাদ শাস্ত্রী।
- **আবিষ্কারের সাল ও স্থান:** ১৯০৭ সালে নেপালের রাজদরবারের 'রয়্যাল লাইব্রেরি' (Royal Library) থেকে এটি আবিষ্কার করেন।
- **প্রকাশনা:** ১৯১৬ সালে (বঙ্গাব্দ ১৩২৩) কলকাতার বঙ্গীয় সাহিত্য পরিষদ থেকে হরপ্রসাদ শাস্ত্রীর সম্পাদনায় **'হাজার বছরের পুরাণ বাঙ্গালা ভাষায় রচিত বৌদ্ধগান ও দোহা'** গ্রন্থে এটি প্রকাশিত হয়।
- **মূল নাম:** হরপ্রসাদ শাস্ত্রী প্রদত্ত নাম 'চর্যাচর্যবিনিশ্চয়' (অর্থ: কোনটি আচরণীয় আর কোনটি আচরণীয় নয়)। ড. প্রবোধচন্দ্র বাগচী নেপালি পুথির তিব্বতি অনুবাদ আবিষ্কার করে এর প্রকৃত নাম প্রস্তাব করেন **'চর্যাগীতিকোষ'**।

---

### ২. চর্যাপদের রচনাকাল ও ভাষার বিতর্ক
চর্যাপদের রচনাকাল নিয়ে পণ্ডিতদের মধ্যে মতভেদ রয়েছে:
- **ড. মুহাম্মদ শহীদুল্লাহ:** ৬৫০ খ্রিষ্টাব্দ থেকে ১২০০ খ্রিষ্টাব্দ (সপ্তম থেকে দ্বাদশ শতক)। তাঁর মতে সবচেয়ে প্রাচীন পদকর্তা শবরপা।
- **ড. সুনীতিকুমার চট্টোপাধ্যায়:** ৯৫০ খ্রিষ্টাব্দ থেকে ১২০০ খ্রিষ্টাব্দ (দশম থেকে দ্বাদশ শতক)। তাঁর মতে সবচেয়ে প্রাচীন পদকর্তা লুইপা।

#### ভাষার প্রামাণ্যতা:
ড. সুনীতিকুমার চট্টোপাধ্যায় ১৯২৬ সালে তাঁর কালজয়ী গবেষণা গ্রন্থ **'The Origin and Development of the Bengali Language' (ODBL)**-এ ধ্বনিতাত্ত্বিক ও রূপতাত্ত্বিক বিশ্লেষণের মাধ্যমে সন্দেহাতীতভাবে প্রমাণ করেন যে চর্যাপদের মূল ভাষা **বাংলা**।
- হরপ্রসাদ শাস্ত্রী চর্যাপদের ভাষাকে **'সান্ধ্য ভাষা'** বা আলো-আঁধারি ভাষা (Sandhya Bhasha) নামে অভিহিত করেছেন, কারণ এর অন্তরালে রয়েছে আধ্যাত্মিক গুহ্য সাধনতত্ত্ব।
- বিজয়চন্দ্র মজুমদার একে 'সন্ধ্যা ভাষা' বলেন।

---

### ৩. পদসংখ্যা ও পদকর্তাদের পরিসংখ্যান
- **প্রাপ্ত পদের সংখ্যা:** চর্যাপদের মোট পদের সংখ্যা ছিল ৫০ বা ৫১টি (মতভেদে)। তবে হরপ্রসাদ শাস্ত্রী সাড়ে ছেচল্লিশটি (৪৬.৫) পদ উদ্ধার করেন।
- **অনুপস্থিত পদসমূহ:** ২৪, ২৫ ও ৪৮ নম্বর পদ সম্পূর্ণ পাওয়া যায়নি এবং ২৩ নম্বর পদের অর্ধাংশ খণ্ডিত।
- **মোট পদকর্তা:** ড. সুনীতিকুমার চট্টোপাধ্যায়ের মতে ২৪ জন, ড. মুহাম্মদ শহীদুল্লাহর মতে ২৩ জন।
- **সর্বাধিক পদ রচয়িতা:** **কাহ্নপা** (সর্বোচ্চ ১৩টি পদ রচনা করেন: ৭, ৯, ১০, ১১, ১২, ১৩, ১৮, ১৯, ২৪, ৩৬, ৪০, ৪২, ৪৫ নম্বর পদ)।
- **দ্বিতীয় সর্বোচ্চ পদ রচয়িতা:** **ভুসুকুপা** (৮টি পদ)। ভুসুকুপা নিজেকে খাঁটি বাঙালি বলে দাবি করেছিলেন ("আজি ভুসুকু বাঙ্গালী ভইলী" - ৪৯ নং পদ)।
- **একমাত্র মহিলা পদকর্তা (অনুমিত):** কুক্কুরীপা (৩টি পদ রচনা করেন)।
- **কোনো পদ পাওয়া যায়নি কার:** লাড়ীডোম্বীপা।

---

### ৪. চর্যাপদের সমাজজীবন ও প্রাকৃতিক চিত্র
চর্যাপদে তৎকালীন বাংলার ভৌগোলিক রূপ, নদীমাতৃক প্রকৃতি, নৌকার ব্যবহার, ডোম-শবর-নিষাদ প্রভৃতি নিম্নবর্গীয় মানুষের দারিদ্র্যপীড়িত জীবনের অসামান্য প্রতিচ্ছবি প্রতিফলিত হয়েছে:
> *"টালত মোর ঘর নাহি পড়বেষী। / হাড়ীত ভাত নাহি নিতি আবেশী।।"* (ঢেণ্ঢণপা - ৩৩ নং পদ)  
*(অর্থ: টিলার ওপর আমার ঘর, কোনো প্রতিবেশী নেই। হাঁড়িতে ভাত নেই, অথচ প্রতিদিন প্রেমিকেরা এসে ভিড় করে।)*
`,
                bcsFocusPoints: [
                  {
                    title: 'প্রিলিমিনারি নিশ্চিত নম্বর পয়েন্টার',
                    type: 'preliminary',
                    points: [
                      'হরপ্রসাদ শাস্ত্রী নেপালে মোট ৩ বার গিয়েছিলেন (১৮৯৭, ১৮৯৮ ও ১৯০৭)। ৩য় বারে চর্যাপদ আবিষ্কার করেন।',
                      'চর্যাপদ মূলত মাত্রাবৃত্ত ছন্দে রচিত। এর তিব্বতি অনুবাদ আবিষ্কার করেন ড. প্রবোধচন্দ্র বাগচী (১৯৩৮ সালে)।',
                      'চর্যাপদের টীকাকারের নাম মুনিদত্ত (তিনি সংস্কৃত ভাষায় নির্মলগিরা টীকা রচনা করেন)।',
                      'লুইপা ১ ও ২৯ নম্বর পদ এবং কুক্কুরীপা ২, ২০ ও ৪৮ নম্বর পদের রচয়িতা।',
                    ],
                  },
                  {
                    title: 'বিসিএস লিখিত পরীক্ষার মডেল কাঠামো',
                    type: 'written',
                    points: [
                      'চর্যাপদের সাহিত্যমূল্য ও সমকালীন সমাজচিত্র (১০ নম্বরের জন্য প্রায়শই আসে)।',
                      'চর্যাপদের ভাষা যে বাংলা - সুনীতিকুমার চট্টোপাধ্যায়ের প্রদত্ত ব্যাকরণিক যুক্তিসমূহ।',
                    ],
                  },
                ],
                mnemonics: [
                  {
                    title: 'সর্বোচ্চ পদকর্তা মনে রাখার টেকনিক',
                    memoryTrickBn: 'কাহ্নু ভাইয়ের ১৩ খানা ভুসুকুর ৮ খানা কুক্কুরের ৩ খানা',
                    explanationBn: 'কাহ্নপা ১৩টি, ভুসুকুপা ৮টি, সরহপা ৪টি এবং কুক্কুরীপা ৩টি পদ রচনা করেছেন।',
                  },
                  {
                    title: 'রচনাকালের পার্থক্য মনে রাখার ট্রিক',
                    memoryTrickBn: 'শহীদুল্লাহ শুরু করেন ৬৫০ (সপ্তম), সুনীতি শুরু করেন ৯৫০ (দশম)',
                    explanationBn: 'ড. মুহাম্মদ শহীদুল্লাহর মতে ৬৫০-১২০০ খ্রিষ্টাব্দ; ড. সুনীতিকুমার চট্টোপাধ্যায়ের মতে ৯৫০-১২০০ খ্রিষ্টাব্দ।',
                  },
                ],
                keyFactTables: [
                  {
                    title: 'চর্যাপদের প্রধান গবেষক ও তাদের গুরুত্বপূর্ণ অবদান',
                    headers: ['গবেষকের নাম', 'অবদানের ক্ষেত্র', 'গুরুত্বপূর্ণ তথ্য/গ্রন্থ'],
                    rows: [
                      ['হরপ্রসাদ শাস্ত্রী', 'আবিষ্কার ও প্রথম প্রকাশ (১৯০৭, ১৯১৬)', 'হাজার বছরের পুরাণ বাঙ্গালা ভাষায় রচিত বৌদ্ধগান ও দোহা'],
                      ['ড. সুনীতিকুমার চট্টোপাধ্যায়', 'ভাষাতাত্ত্বিক বিশ্লেষণ (১৯২৬)', 'ODBL গ্রন্থে চর্যাপদকে আদি বাংলা হিসেবে প্রতিষ্ঠা'],
                      ['ড. মুহাম্মদ শহীদুল্লাহ', 'রচনাকাল ও ধর্মতত্ত্ব বিচার (১৯২৭)', 'Les Chants Mystiques গ্রন্থে প্রাচীনত্ব নিরূপণ'],
                      ['ড. প্রবোধচন্দ্র বাগচী', 'তিব্বতি অনুবাদ আবিষ্কার (১৯৩৮)', 'মূল গ্রন্থের নাম "চর্যাগীতিকোষ" নির্ধারণ'],
                      ['মুনিদত্ত', 'সংস্কৃত টীকা রচনা', 'চর্যাপদের পদের অভ্যন্তরীণ গুহ্য অর্থের ব্যাখ্যাকার'],
                    ],
                  },
                  {
                    title: 'গুরুত্বপূর্ণ পদ ও পদকর্তার তুলনামূলক তালিকা',
                    headers: ['পদের সংখ্যা', 'পদকর্তা', 'বিখ্যাত চরণ/বৈশিষ্ট্য'],
                    rows: [
                      ['১ নং পদ', 'লুইপা', '"কাআ তরুবর পাঞ্চ বি ডাল" (চর্যাপদের প্রথম পদ)'],
                      ['১০ নং পদ', 'কাহ্নপা', '"নগর বাহিরে রে ডোম্বি তোহোরি কুড়িআ"'],
                      ['২৮ নং পদ', 'শবরপা', '"উঁচা উঁচা পাবত তঁহি বসই সবরী বালী"'],
                      ['৩৩ নং পদ', 'ঢেণ্ঢণপা', '"টালত মোর ঘর নাহি পড়বেষী / হাড়ীত ভাত নাহি..."'],
                      ['৪৯ নং পদ', 'ভুসুকুপা', '"আজি ভুসুকু বাঙ্গালী ভইলী" (বাঙালি পরিচয়ের প্রমাণ)'],
                    ],
                  },
                ],
                relatedPyqs: [
                  {
                    bcsBatch: '৪৫তম বিসিএস',
                    questionText: 'চর্যাপদে কতজন পদকর্তার পদ রয়েছে?',
                    answerText: '২৪ জন (মতান্তরে ২৩ জন)',
                    note: 'বিকল্পে ২৪ থাকলে ২৪ সঠিক, না থাকলে ২৩ সঠিক।',
                  },
                  {
                    bcsBatch: '৪৪তম বিসিএস',
                    questionText: 'কোন পণ্ডিত চর্যাপদের পদগুলোকে প্রাচীন বাংলার কাব্য হিসেবে প্রমাণ করেন?',
                    answerText: 'ড. সুনীতিকুমার চট্টোপাধ্যায় (১৯২৬ সালে ODBL গ্রন্থে)',
                  },
                  {
                    bcsBatch: '৪৩তম বিসিএস',
                    questionText: 'চর্যাপদ কোন ছন্দে রচিত?',
                    answerText: 'মাত্রাবৃত্ত ছন্দে',
                  },
                  {
                    bcsBatch: '৪০তম বিসিএস',
                    questionText: '"টালত মোর ঘর নাহি পড়বেষী / হাড়ীত ভাত নাহি নিতি আবেশী" - কার পদ?',
                    answerText: 'ঢেণ্ঢণপা (৩৩ নম্বর পদ)',
                  },
                  {
                    bcsBatch: '৩৭তম বিসিএস',
                    questionText: 'হরপ্রসাদ শাস্ত্রী চর্যাপদ কোথা থেকে আবিষ্কার করেন?',
                    answerText: 'নেপালের রাজদরবারের রয়্যাল লাইব্রেরি থেকে (১৯০৭ সালে)',
                  },
                ],
                checkpointQuiz: [
                  {
                    id: 'cpq_charya_1',
                    questionTextBn: 'চর্যাপদের তিব্বতি অনুবাদ কে আবিষ্কার করেন?',
                    options: [
                      { key: 'A', textBn: 'হরপ্রসাদ শাস্ত্রী', isCorrect: false },
                      { key: 'B', textBn: 'ড. প্রবোধচন্দ্র বাগচী', isCorrect: true },
                      { key: 'C', textBn: 'ড. সুনীতিকুমার চট্টোপাধ্যায়', isCorrect: false },
                      { key: 'D', textBn: 'ড. মুহাম্মদ শহীদুল্লাহ', isCorrect: false },
                    ],
                    explanationBn: '১৯৩৮ সালে ড. প্রবোধচন্দ্র বাগচী চর্যাপদের তিব্বতি অনুবাদ আবিষ্কার করে প্রমাণ করেন যে এর মূল নাম ছিল চর্যাগীতিকোষ।',
                  },
                  {
                    id: 'cpq_charya_2',
                    questionTextBn: 'চর্যাপদের কোন পদকর্তা নিজেকে সরাসরি "বাঙালি" হিসেবে পরিচয় দিয়েছেন?',
                    options: [
                      { key: 'A', textBn: 'লুইপা', isCorrect: false },
                      { key: 'B', textBn: 'কাহ্নপা', isCorrect: false },
                      { key: 'C', textBn: 'ভুসুকুপা', isCorrect: true },
                      { key: 'D', textBn: 'শবরপা', isCorrect: false },
                    ],
                    explanationBn: 'ভুসুকুপা তাঁর ৪৯ নম্বর পদে লিখেছেন "আজি ভুসুকু বাঙ্গালী ভইলী", যা বাঙালি জাতীয়তাবাদী ভাবধারার প্রাচীনতম লিখিত প্রমাণ।',
                  },
                  {
                    id: 'cpq_charya_3',
                    questionTextBn: 'চর্যাপদের একমাত্র সংস্কৃত টীকাকারের নাম কী?',
                    options: [
                      { key: 'A', textBn: 'মুনিদত্ত', isCorrect: true },
                      { key: 'B', textBn: 'ভবদেব ভট্ট', isCorrect: false },
                      { key: 'C', textBn: 'জয়দেব', isCorrect: false },
                      { key: 'D', textBn: 'অতীশ দীপঙ্কর', isCorrect: false },
                    ],
                    explanationBn: 'মুনিদত্ত চর্যাপদের পদসমূহের সংস্কৃত ভাষায় বিশদ ব্যাখ্যামূলক টীকা রচনা করেছিলেন।',
                  },
                ],
                relatedConceptTags: ['BANGLA-LIT-CHARYA', 'BANGLA-LIT-MEDIEVAL', 'ODBL-SUNITHI'],
              },
              {
                id: 'les_srikrishnakirtana',
                slug: 'srikrishnakirtana-and-dark-age',
                subtopicId: 'st_charyapada',
                unitId: 'unit_bangla_ancient_medieval',
                subjectCode: 'BANGLA',
                titleBn: 'অন্ধকার যুগ ও শ্রীকৃষ্ণকীর্তন কাব্য',
                titleEn: 'Dark Age Controversy & Srikrishnakirtana',
                subtitleBn: 'মধ্যযুগের প্রথম একক কবির সৃষ্টিকর্ম ও অন্ধকার যুগের চুলচেরা বিশ্লেষণ',
                orderIndex: 2,
                readTimeMinutes: 10,
                importanceLevel: 'core',
                pyqFrequencyScore: 7,
                pyqCount: 9,
                mcqCount: 18,
                flashcardsCount: 6,
                writtenQuestionsCount: 2,
                trendAlert: null,
                contentMarkdown: `
### ১. তথাকথিত 'অন্ধকার যুগ' (১২০১ - ১৩৫০ খ্রিষ্টাব্দ)
বাংলা সাহিত্যের ইতিহাসে ১২০১ থেকে ১৩৫০ খ্রিষ্টাব্দ পর্যন্ত সময়কে পণ্ডিতগণ **'অন্ধকার যুগ' (Dark Age)** বা বন্ধ্যা যুগ হিসেবে অভিহিত করেছেন।

- **কারণ:** ১২০৪ সালে ইখতিয়ার উদ্দিন মুহম্মদ বখতিয়ার খলজীর বাংলা বিজয়ের পর রাজনৈতিক অস্থিরতা ও মুসলিম শাসনের গোড়াপত্তনের যুগে কোনো উল্লেখযোগ্য বাংলা সাহিত্য রচিত হয়নি বলে ধারণা করা হয়।
- **অন্ধকার যুগের নিদর্শন:**
  ১. **সেক শুভোদয়া:** হলায়ুধ মিশ্র রচিত সংস্কৃত চম্পুকাব্য।
  ২. **প্রাকৃতপৈঙ্গল:** প্রাকৃত ও অপভ্রংশ ভাষার গীতিকবিতার সংকলন।
  ৩. **শূন্যপুরাণ:** রামাই পণ্ডিত রচিত চম্পুকাব্য (গদ্য-পদ্য মিশ্রিত)। এতে বিখ্যাত 'নিরঞ্জনের রুষ্মা' কবিতাটি সংকলিত রয়েছে যেখানে মুসলিম আক্রমণকে জাজপুরীয় ব্রাহ্মণদের অত্যাচারের বিরুদ্ধে মুক্তির রূপক হিসেবে দেখানো হয়েছে।
  ৪. **ডাকি ও খনার বচন:** লোকসাহিত্যের ধারা।
- **মতভেদ:** আহমেদ শরীফসহ আধুনিক গবেষকগণ মনে করেন, এই যুগটি সাহিত্যহীন ছিল না; বরং মৌখিক লোকসাহিত্যের ব্যাপক বিস্তার ঘটেছিল।

---

### ২. শ্রীকৃষ্ণকীর্তন কাব্য: মধ্যযুগের প্রথম নিদর্শন
- **কবি:** **বড়ু চণ্ডীদাস**। তিনি মধ্যযুগের **প্রথম একক কবি** এবং বাংলা সাহিত্যের আদি-মধ্যযুগের (১৩৫০-১৫০০) একমাত্র সুনির্দিষ্ট নিদর্শন।
- **আবিষ্কার:** ১৯০৯ সালে বসন্তরঞ্জন রায় বিদ্বদ্বল্লভ পশ্চিমবঙ্গের বাঁকুড়া জেলার কাঁকিল্যা গ্রামের দেবেন্দ্রনাথ মুখোপাধ্যায়ের বাড়ির গোয়ালঘর থেকে পুথিটি আবিষ্কার করেন।
- **প্রকাশনা:** ১৯১৬ সালে বঙ্গীয় সাহিত্য পরিষদ থেকে বসন্তরঞ্জন রায়ের সম্পাদনায় এটি প্রকাশিত হয়।
- **চরিত্রসমূহ:** ৩টি প্রধান চরিত্র: **কৃষ্ণ**, **রাধা** এবং দূত চরিত্র **বড়ায়ি** (বাড়াই)।
- **খণ্ড:** কাব্যটি মোট ১৩টি খণ্ডে বিভক্ত (জন্মখণ্ড, তাম্বুলখণ্ড, দানখণ্ড, নৌকাখণ্ড, ভারখণ্ড, ছত্রখণ্ড, বৃন্দাবনখণ্ড, যমুনখণ্ড, বাণখণ্ড, বংশীখণ্ড, রাধাবিরহ ইত্যাদি)।
`,
                bcsFocusPoints: [
                  {
                    title: 'প্রিলি বুলেট পয়েন্ট',
                    type: 'preliminary',
                    points: [
                      'শ্রীকৃষ্ণকীর্তন কাব্যের মূল পুথিতে কোনো নাম ছিল না; এর ভেতরের চিরকুটে লেখা ছিল "শ্রীকৃষ্ণসন্দর্ভ"।',
                      'বসন্তরঞ্জন রায় বিদ্বদ্বল্লভ এর নাম দেন "শ্রীকৃষ্ণকীর্তন"।',
                      'বড়ায়ি চরিত্রটি বাংলা সাহিত্যের প্রথম নারী মধ্যস্থতাকারী চরিত্র।',
                      'রামাই পণ্ডিতের "শূন্যপুরাণ" গ্রন্থে মোট ৫১টি অধ্যায় রয়েছে।',
                    ],
                  },
                ],
                mnemonics: [
                  {
                    title: 'শ্রীকৃষ্ণকীর্তনের ৩টি প্রধান চরিত্র',
                    memoryTrickBn: 'কৃষ্ণ প্রেমে রাধা পাগল, মাঝখানে বড়ায়ি দূত',
                    explanationBn: 'নায়ক কৃষ্ণ, নায়িকা রাধা, এবং সংবাদবাহক বড়ায়ি।',
                  },
                ],
                keyFactTables: [
                  {
                    title: 'অন্ধকার যুগের গ্রন্থ ও রচয়িতা',
                    headers: ['গ্রন্থের নাম', 'রচয়িতা', 'ভাষা ও ধরন'],
                    rows: [
                      ['সেক শুভোদয়া', 'হলায়ুধ মিশ্র', 'সংস্কৃত গদ্য-পদ্য চম্পুকাব্য'],
                      ['শূন্যপুরাণ', 'রামাই পণ্ডিত', 'বৌদ্ধধর্মীয় তত্ত্ব ও নিরঞ্জনের রুষ্মা'],
                      ['প্রাকৃতপৈঙ্গল', 'অজ্ঞাত/সংকলিত', 'অপভ্রংশ গীতিকবিতা'],
                    ],
                  },
                ],
                relatedPyqs: [
                  {
                    bcsBatch: '৪১তম বিসিএস',
                    questionText: 'শ্রীকৃষ্ণকীর্তন কাব্য কে আবিষ্কার করেন?',
                    answerText: 'বসন্তরঞ্জন রায় বিদ্বদ্বল্লভ (১৯০৯ সালে বাঁকুড়া থেকে)',
                  },
                  {
                    bcsBatch: '৩৮তম বিসিএস',
                    questionText: 'মধ্যযুগের প্রথম কাব্য কোনটি?',
                    answerText: 'শ্রীকৃষ্ণকীর্তন কাব্য',
                  },
                  {
                    bcsBatch: '৩৬তম বিসিএস',
                    questionText: 'বাংলা সাহিত্যের অন্ধকার যুগ হিসেবে বিবেচিত কোন সময়কাল?',
                    answerText: '১২০১ - ১৩৫০ খ্রিষ্টাব্দ',
                  },
                ],
                checkpointQuiz: [
                  {
                    id: 'cpq_skk_1',
                    questionTextBn: 'শ্রীকৃষ্ণকীর্তন কাব্যটি কোথা থেকে আবিষ্কৃত হয়েছিল?',
                    options: [
                      { key: 'A', textBn: 'নেপালের রাজদরবার', isCorrect: false },
                      { key: 'B', textBn: 'বাঁকুড়ার কাঁকিল্যা গ্রামের গোয়ালঘর', isCorrect: true },
                      { key: 'C', textBn: 'শান্তিনিকেতনের গ্রন্থাগার', isCorrect: false },
                      { key: 'D', textBn: 'রংপুরের মহারাজার বাড়ি', isCorrect: false },
                    ],
                    explanationBn: '১৯০৯ সালে বসন্তরঞ্জন রায় বিদ্বদ্বল্লভ বাঁকুড়ার কাঁকিল্যা গ্রামের দেবেন্দ্রনাথ মুখোপাধ্যায়ের গোয়ালঘর থেকে পুথিটি উদ্ধার করেন।',
                  },
                ],
                relatedConceptTags: ['BANGLA-LIT-SKK', 'BANGLA-DARK-AGE'],
              },
            ],
          },
        ],
      },
    ],
  },
  BD_AFFAIRS: {
    subjectCode: 'BD_AFFAIRS',
    nameBn: 'বাংলাদেশ বিষয়াবলী',
    nameEn: 'Bangladesh Affairs',
    totalMarks: 30,
    descriptionBn: 'সংবিধান, মুক্তিযুদ্ধ, ইতিহাস, অর্থনীতি, ভৌগোলিক সীমানা ও শাসনব্যবস্থার সমন্বিত প্ল্যাটফর্ম।',
    units: [
      {
        id: 'unit_constitution',
        slug: 'constitution-governance',
        titleBn: 'সংবিধান ও শাসনব্যবস্থা',
        titleEn: 'Constitution & Governance System',
        descriptionBn: 'গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধানের প্রস্তাবনা, মৌলিক অধিকার (অনুচ্ছেদ ২৭-৪৪), রাষ্ট্র পরিচালনার মূলনীতি ও সংশোধনীসমূহ।',
        orderIndex: 1,
        subtopics: [
          {
            id: 'st_fundamental_rights',
            slug: 'fundamental-rights',
            titleBn: 'মৌলিক অধিকার ও সাংবিধানিক প্রতিকার',
            titleEn: 'Fundamental Rights & Constitutional Remedies',
            weightPercentage: 35,
            lessons: [
              {
                id: 'les_const_fundamental_rights',
                slug: 'articles-26-to-47-rights',
                subtopicId: 'st_fundamental_rights',
                unitId: 'unit_constitution',
                subjectCode: 'BD_AFFAIRS',
                titleBn: 'সংবিধানের ৩য় ভাগ: মৌলিক অধিকার (অনুচ্ছেদ ২৭ হতে ৪৪)',
                titleEn: 'Part III of Constitution: Fundamental Rights (Articles 27-44)',
                subtitleBn: 'নাগরিক সমতা, ব্যক্তি স্বাধীনতা ও সুপ্রিম কোর্টে রিট প্রতিকারের বিধান',
                orderIndex: 1,
                readTimeMinutes: 15,
                importanceLevel: 'high_yield',
                pyqFrequencyScore: 10,
                pyqCount: 22,
                mcqCount: 42,
                flashcardsCount: 12,
                writtenQuestionsCount: 6,
                trendAlert: {
                  type: 'high_frequency',
                  messageBn: 'প্রতি বিসিএস প্রিলিতে সংবিধানের ৩য় ভাগ (মৌলিক অধিকার) থেকে ন্যূনতম ২-৩টি প্রশ্ন আবশ্যিক।',
                  evidenceBn: '৪০তম, ৪১তম, ৪৩তম, ৪৪তম, ৪৫তম ও ৪৬তম বিসিএসে ধারাবাহিকভাবে অনুচ্ছেদ ২৭, ২৮, ৩১, ৩২, ৩৯ ও ১০২ থেকে প্রশ্ন এসেছে।',
                },
                contentMarkdown: `
### ১. সংবিধানের মৌলিক অধিকারের ভিত্তি ও অনুচ্ছেদ ২৬
- **অবস্থান:** গণপ্রজাতন্ত্রী বাংলাদেশের সংবিধানের **তৃতীয় ভাগে** (Part III) অনুচ্ছেদ ২৬ থেকে ৪৭ক পর্যন্ত মৌলিক অধিকার সন্নিবেশিত হয়েছে।
- **অনুচ্ছেদ ২৬ (মৌলিক অধিকারের সহিত অসামঞ্জস্য আইন বাতিল):**
  - ২৬(১): সংবিধান প্রবর্তনের পূর্বে প্রচলিত কোনো আইন মৌলিক অধিকারের সাথে অসামঞ্জস্যপূর্ণ হলে তা বাতিল হবে (Doctrine of Eclipse / Severability)।
  - ২৬(২): রাষ্ট্র মৌলিক অধিকার ক্ষুণ্ণ করে এমন কোনো আইন প্রণয়ন করবে না; করলে তা স্বতঃস্ফূর্তভাবে বাতিল (Void ab initio) হবে।
  - ২৬(৩): তবে সংবিধান সংশোধনীর ক্ষেত্রে অনুচ্ছেদ ২৬ প্রযোজ্য হবে না (১৪২ অনুচ্ছেদ অনুযায়ী)।

---

### ২. সমতা ও বৈষম্যহীনতার বিধান (অনুচ্ছেদ ২৭ - ৩১)
1. **অনুচ্ছেদ ২৭ (আইনের দৃষ্টিতে সমতা):**
   > *"সকল নাগরিক আইনের দৃষ্টিতে সমান এবং আইনের সমান আশ্রয় লাভের অধিকারী।"*  
   - এটি সমতার প্রধান স্তম্ভ। তবে আদালত কর্তৃক যুক্তিসঙ্গত শ্রেণিবিভাগ (Reasonable Classification) স্বীকৃত।
2. **অনুচ্ছেদ ২৮ (ধর্ম প্রভৃতি কারণে বৈষম্য):**
   - ২৮(১): ধর্ম, বর্ণ, জাতি, লিঙ্গ বা জন্মস্থানের কারণে কোনো নাগরিকের প্রতি বৈষম্য করা যাবে না।
   - ২৮(২): রাষ্ট্র ও গণজীবনের সর্বস্তরে নারী-পুরুষের সমান অধিকার থাকবে।
   - **২৮(৪) [বিশেষ ব্যতিক্রম]:** নারী বা শিশুদের অনুকূলে কিংবা নাগরিকদের যে কোনো অনগ্রসর অংশের অগ্রগতির জন্য রাষ্ট্র বিশেষ বিধান প্রণয়ন করতে পারবে (ইতিবাচক বৈষম্য / Affirmative Action)।
3. **অনুচ্ছেদ ২৯ (সরকারি নিয়োগলাভে সুযোগের সমতা):**
   - সকল নাগরিকের জন্য প্রজাতন্ত্রের কর্মে নিয়োগলাভে সুযোগের সমতা থাকবে। অনগ্রসর অংশের জন্য কোটার সাংবিধানিক ভিত্তি এই অনুচ্ছেদের ২৯(৩)(ক) দফা।
4. **অনুচ্ছেদ ৩১ (আইনের আশ্রয়লাভের অধিকার):**
   - আইনের আশ্রয়লাভ এবং আইনানুযায়ী ব্যবহারলাভ কেবল নাগরিক নয়, **বাংলাদেশে সাময়িকভাবে অবস্থানরত সকল ব্যক্তির** অবিচ্ছেদ্য অধিকার।

---

### ৩. ব্যক্তি স্বাধীনতা, চলাফেরা ও মতপ্রকাশ (অনুচ্ছেদ ৩২ - ৪৩)
- **অনুচ্ছেদ ৩২:** আইনানুযায়ী ব্যতীত জীবন ও ব্যক্তি-স্বাধীনতা হইতে কোনো ব্যক্তিকে বঞ্চিত করা যাইবে না (Right to life and personal liberty)।
- **অনুচ্ছেদ ৩৩:** গ্রেফতার ও আটক সম্পর্কে রক্ষাকবচ (২৪ ঘণ্টার মধ্যে ম্যাজিস্ট্রেটের সামনে হাজির করার বাধ্যবাধকতা)।
- **অনুচ্ছেদ ৩৬:** চলাফেরার স্বাধীনতা।
- **অনুচ্ছেদ ৩৭:** সমাবেশের স্বাধীনতা (শান্তিপূর্ণ ও নিরস্ত্রভাবে)।
- **অনুচ্ছেদ ৩৮:** সমিতি বা সংগঠন গঠনের স্বাধীনতা।
- **অনুচ্ছেদ ৩৯:** চিন্তা ও বিবেকের স্বাধীনতা (নিরঙ্কুশ) এবং **বাক ও ভাব প্রকাশের স্বাধীনতা এবং সংবাদপত্রের স্বাধীনতা** (যুক্তিসঙ্গত বাধানিষেধ সাপেক্ষে)।
- **অনুচ্ছেদ ৪১:** ধর্মীয় স্বাধীনতা।
- **অনুচ্ছেদ ৪২:** সম্পত্তির অধিকার।
- **অনুচ্ছেদ ৪৩:** গৃহ ও যোগাযোগের গোপনীয়তা রক্ষার অধিকার।

---

### ৪. মৌলিক অধিকার বলবৎকরণ ও রিট পিটিশন (অনুচ্ছেদ ৪৪ ও ১০২)
- **অনুচ্ছেদ ৪৪:** মৌলিক অধিকার বলবৎ করার জন্য সংবিধানের **১০২ অনুচ্ছেদের (১) দফা** অনুযায়ী সুপ্রিম কোর্টের হাইকোর্ট বিভাগে আবেদন করার অধিকার নিশ্চিত করা হয়েছে।
- **রিটের প্রকৃতি (Writ Remedies):**
  ১. **Habeas Corpus (বন্দি প্রদর্শন):** বেআইনিভাবে আটক ব্যক্তিকে হাজির করা।
  ২. **Mandamus (পরমাদেশ):** সরকারি কর্তৃপক্ষকে অর্পিত দায়িত্ব পালনে বাধ্য করা।
  ৩. **Prohibition (নিষেধাজ্ঞা):** অধস্তন আদালতকে এখতিয়ার বহির্ভূত কাজ থেকে বিরত রাখা।
  ৪. **Certiorari (উৎপ্রেষণ):** অধস্তন আদালতের বেআইনি রায় বাতিল করা।
  ৫. **Quo-Warranto (অধিকার পৃচ্ছা):** কোন ক্ষমতাবলে সরকারি পদে অধিষ্ঠিত তা যাচাই করা।
`,
                bcsFocusPoints: [
                  {
                    title: 'প্রিলি নিশ্চিত প্রশ্ন পয়েন্টার',
                    type: 'preliminary',
                    points: [
                      'অনুচ্ছেদ ২৭: শুধুমাত্র "নাগরিকদের" জন্য প্রযোজ্য।',
                      'অনুচ্ছেদ ৩১: নাগরিক এবং বাংলাদেশে অবস্থানরত "অন্যান্য ব্যক্তি"- উভয়ের জন্য প্রযোজ্য।',
                      'অনুচ্ছেদ ৩৯(১): চিন্তা ও বিবেকের স্বাধীনতা সম্পূর্ণ নিরঙ্কুশ (কোনো বাধানিষেধ নেই)।',
                      'অনুচ্ছেদ ৩৯(২): বাক, ভাবপ্রকাশ ও সংবাদপত্রের স্বাধীনতা যুক্তিসঙ্গত বাধানিষেধ সাপেক্ষ।',
                      'মৌলিক অধিকার স্থগিতের ঘোষণা দেওয়া যায় অনুচ্ছেদ ১৪১খ ও ১৪১গ অনুযায়ী (জরুরি অবস্থা চলাকালীন)।',
                    ],
                  },
                  {
                    title: 'বিসিএস লিখিত পরীক্ষার ড্রিল',
                    type: 'written',
                    points: [
                      'মৌলিক অধিকার ও মৌলিক প্রয়োজনের মধ্যে তুলনামূলক পার্থক্য।',
                      'সংবিধানের ১০২ অনুচ্ছেদের অধীনে ৫ প্রকার রিটের সাংবিধানিক বিশ্লেষণ ও উদাহরণ।',
                    ],
                  },
                ],
                mnemonics: [
                  {
                    title: 'স্বাধীনতাসমূহের ক্রম মনে রাখার ছন্দ (৩৬ - ৪৩)',
                    memoryTrickBn: 'চলাফেরা (৩৬) করে সমাবেশ (৩৭) ডেকে সমিতি (৩৮) গড়ে চিন্তা ও বাকস্বাধীনতা (৩৯) প্রকাশ করে পেশা (৪০) ও ধর্ম (৪১) গ্রহণপূর্বক সম্পত্তি (৪২) নিয়ে ঘরে (৪৩) ফেরা।',
                    explanationBn: '৩৬-চলাফেরা, ৩৭-সমাবেশ, ৩৮-সমিতি, ৩৯-বাকস্বাধীনতা, ৪০-পেশা, ৪১-ধর্ম, ৪২-সম্পত্তি, ৪৩-গৃহ ও যোগাযোগ।',
                  },
                ],
                keyFactTables: [
                  {
                    title: 'মৌলিক অধিকার সমূহের সারসংক্ষেপ ছক',
                    headers: ['অনুচ্ছেদ', 'অধিকারের নাম', 'প্রযোজ্যতার পরিধি', 'মূল বিষয়'],
                    rows: [
                      ['২৭', 'আইনের দৃষ্টিতে সমতা', 'নাগরিক', 'আইনের সমান আশ্রয়'],
                      ['২৮', 'ধর্ম প্রভৃতি কারণে বৈষম্য বিলোপ', 'নাগরিক', '২৮(২) নারী-পুরুষ সমতা, ২৮(৪) বিশেষ বিধান'],
                      ['২৯', 'কর্মের সুযোগের সমতা', 'নাগরিক', 'কোটা ও সরকারি নিয়োগের ভিত্তি'],
                      ['৩১', 'আইনের আশ্রয়লাভ', 'নাগরিক ও বিদেশি', 'আইনানুগ বিচার পাওয়ার অধিকার'],
                      ['৩২', 'জীবন ও ব্যক্তি স্বাধীনতা', 'নাগরিক ও বিদেশি', 'বেআইনি প্রাণহানি বা আটক রোধ'],
                      ['৩৯', 'চিন্তা, বাক ও সংবাদপত্র', 'নাগরিক', 'চিন্তা নিরঙ্কুশ; বাকস্বাধীনতা সাপেক্ষ'],
                      ['৪৪ / ১০২(১)', 'মৌলিক অধিকার বলবৎকরণ', 'যেকোনো সংক্ষুব্ধ ব্যক্তি', 'হাইকোর্ট বিভাগে রিট দায়ের'],
                    ],
                  },
                ],
                relatedPyqs: [
                  {
                    bcsBatch: '৪৬তম বিসিএস',
                    questionText: 'সংবিধানের কত অনুচ্ছেদ অনুযায়ী নারী-পুরুষের সমতা নিশ্চিত করা হয়েছে?',
                    answerText: 'অনুচ্ছেদ ২৮(২)',
                  },
                  {
                    bcsBatch: '৪৫তম বিসিএস',
                    questionText: 'সংবিধানের কত অনুচ্ছেদে আইনের দৃষ্টিতে সমতার কথা বলা হয়েছে?',
                    answerText: 'অনুচ্ছেদ ২৭',
                  },
                  {
                    bcsBatch: '৪৪তম বিসিএস',
                    questionText: 'সংবিধানের কোন অনুচ্ছেদে বাক ও ভাব প্রকাশের স্বাধীনতা স্বীকৃত?',
                    answerText: 'অনুচ্ছেদ ৩৯(২)(ক)',
                  },
                  {
                    bcsBatch: '৪১তম বিসিএস',
                    questionText: 'মৌলিক অধিকার লংঘিত হলে সংবিধানের কোন অনুচ্ছেদ অনুযায়ী রিট করা যায়?',
                    answerText: 'অনুচ্ছেদ ১০২(১) [অধিকার অনুচ্ছেদ ৪৪ এর অধীন]',
                  },
                  {
                    bcsBatch: '৪০তম বিসিএস',
                    questionText: 'সংবিধানের কত অনুচ্ছেদে সংবাদপত্রের স্বাধীনতার নিশ্চয়তা রয়েছে?',
                    answerText: 'অনুচ্ছেদ ৩৯(২)(খ)',
                  },
                ],
                checkpointQuiz: [
                  {
                    id: 'cpq_const_1',
                    questionTextBn: 'সংবিধানের কোন অনুচ্ছেদের কারণে রাষ্ট্র নারী বা শিশুদের জন্য বিশেষ বিধান প্রণয়ন করতে পারে?',
                    options: [
                      { key: 'A', textBn: 'অনুচ্ছেদ ২৭', isCorrect: false },
                      { key: 'B', textBn: 'অনুচ্ছেদ ২৮(৪)', isCorrect: true },
                      { key: 'C', textBn: 'অনুচ্ছেদ ২৯(২)', isCorrect: false },
                      { key: 'D', textBn: 'অনুচ্ছেদ ৩১', isCorrect: false },
                    ],
                    explanationBn: 'অনুচ্ছেদ ২৮(৪)-এ বলা হয়েছে যে নারী বা শিশুদের অনুকূলে কিংবা অনগ্রসর নাগরিকদের অগ্রগতির জন্য রাষ্ট্র বিশেষ বিধান করতে পারবে।',
                  },
                  {
                    id: 'cpq_const_2',
                    questionTextBn: 'সংবিধানের ৩৯ অনুচ্ছেদের কোন অংশটি সম্পূর্ণ নিরঙ্কুশ (কোনো বাধানিষেধ আরোপ করা যায় না)?',
                    options: [
                      { key: 'A', textBn: 'সংবাদপত্রের স্বাধীনতা', isCorrect: false },
                      { key: 'B', textBn: 'বাক ও ভাব প্রকাশের স্বাধীনতা', isCorrect: false },
                      { key: 'C', textBn: 'চিন্তা ও বিবেকের স্বাধীনতা', isCorrect: true },
                      { key: 'D', textBn: 'সমাবেশের স্বাধীনতা', isCorrect: false },
                    ],
                    explanationBn: 'অনুচ্ছেদ ৩৯(১) অনুযায়ী চিন্তা ও বিবেকের স্বাধীনতা সম্পূর্ণ শর্তহীন ও নিরঙ্কুশ। অন্যদিকে ৩৯(২) এর বাক ও সংবাদপত্রের স্বাধীনতা যুক্তিসঙ্গত বাধানিষেধ সাপেক্ষ।',
                  },
                ],
                relatedConceptTags: ['BD-CONST-ART27', 'BD-CONST-ART28', 'BD-CONST-ART39', 'BD-CONST-WRIT'],
              },
            ],
          },
        ],
      },
    ],
  },
  ENGLISH: {
    subjectCode: 'ENGLISH',
    nameBn: 'ইংরেজি ভাষা ও সাহিত্য',
    nameEn: 'English Language & Literature',
    totalMarks: 35,
    descriptionBn: 'ইংরেজি সাহিত্যের যুগবিভাগ, প্রধান সাহিত্যিক ও ব্যাকরণিক কাঠামোর সামগ্রিক বিশ্লেষণ।',
    units: [
      {
        id: 'unit_eng_lit_periods',
        slug: 'literary-periods',
        titleBn: 'ইংরেজি সাহিত্যের যুগবিভাগ ও সাহিত্যিকগণ',
        titleEn: 'Literary Eras, Major Authors & Works',
        descriptionBn: 'Elizabethan, Romantic, Victorian ও Modern যুগের প্রধান সাহিত্যকর্মের তথ্যকোষ।',
        orderIndex: 1,
        subtopics: [
          {
            id: 'st_romantic_era',
            slug: 'romantic-period',
            titleBn: 'রোমান্টিক যুগ (১৭৯৮ - ১৮৩২)',
            titleEn: 'The Romantic Period (1798 - 1832)',
            weightPercentage: 30,
            lessons: [
              {
                id: 'les_romantic_poets',
                slug: 'major-romantic-poets',
                subtopicId: 'st_romantic_era',
                unitId: 'unit_eng_lit_periods',
                subjectCode: 'ENGLISH',
                titleBn: 'রোমান্টিক যুগ: বৈশিষ্ট্য ও প্রধান কবিগণ (Wordsworth, Keats, Shelley, Byron, Coleridge)',
                titleEn: 'The Romantic Era: Poets, Themes & Masterpieces',
                subtitleBn: 'Lyrical Ballads থেকে শুরু করে সৌন্দর্য ও প্রকৃতির পূজারীদের অমর সৃষ্টি',
                orderIndex: 1,
                readTimeMinutes: 14,
                importanceLevel: 'high_yield',
                pyqFrequencyScore: 9,
                pyqCount: 18,
                mcqCount: 35,
                flashcardsCount: 10,
                writtenQuestionsCount: 2,
                trendAlert: {
                  type: 'high_frequency',
                  messageBn: 'প্রতি বিসিএস পরীক্ষায় রোমান্টিক যুগ থেকে গড়ে ৩-৪টি প্রশ্ন আসে।',
                  evidenceBn: 'Wordsworth, John Keats ও P.B. Shelley সংক্রান্ত কোটেশন ও কবিতার প্রশ্ন অত্যন্ত নিয়মিত।',
                },
                contentMarkdown: `
### 1. Introduction to the Romantic Period (1798–1832)
- **Starting Point:** 1798 with the joint publication of **'Lyrical Ballads'** by William Wordsworth and Samuel Taylor Coleridge.
- **Ending Point:** 1832 with the passing of the **First Reform Act** in the British Parliament.
- **Core Philosophies:** 
  - Return to Nature ("Nature never did betray the heart that loved her")
  - Primacy of Imagination over Reason
  - Individualism & Subjectivity
  - Spontaneity ("Poetry is the spontaneous overflow of powerful feelings")
  - Supernaturalism & Medievalism

---

### 2. The Major Romantic Poets
#### A. William Wordsworth (1770–1850)
- **Title:** "Poet of Nature", "Poet of Childhood", "Lake Poet", "High Priest of Nature", "Poet Laureate (1843)".
- **Famous Poems:** *Tintern Abbey*, *The Solitary Reaper*, *I Wandered Lonely as a Cloud (Daffodils)*, *The Prelude* (Autobiographical Epic), *Ode on Intimations of Immortality*.
- **Famous Quotes:**
  > *"Child is the father of man."*  
  > *"Nature never did betray the heart that loved her."*  
  > *"Ten thousand saw I at a glance / Tossing their heads in sprightly dance."*

#### B. Samuel Taylor Coleridge (1772–1834)
- **Title:** "Poet of Supernaturalism", "Opium Eater".
- **Masterpieces:** *The Rime of the Ancient Mariner*, *Kubla Khan*, *Christabel*, *Biographia Literaria* (Literary Criticism).
- **Famous Concept:** **"Willing suspension of disbelief"**.
- **Famous Quotes:**
  > *"Water, water, everywhere, / Nor any drop to drink."*  
  > *"He prayeth best, who loveth best / All things both great and small."*

#### C. John Keats (1795–1821)
- **Title:** "Poet of Beauty", "Poet of Sensuousness", "Escapist Poet".
- **Concept:** **"Negative Capability"** (ability to exist in uncertainties without reaching after fact).
- **Great Odes:** *Ode to a Nightingale*, *Ode on a Grecian Urn*, *Ode to Autumn*, *Ode on Melancholy*, *Endymion*.
- **Famous Quotes:**
  > *"A thing of beauty is a joy forever."* (Endymion)  
  > *"Beauty is truth, truth beauty,-that is all / Ye know on earth, and all ye need to know."* (Ode on a Grecian Urn)

#### D. Percy Bysshe Shelley (1792–1822)
- **Title:** "Revolutionary Poet", "Poet of Hope and Regeneration", "Lyrical Genius".
- **Masterpieces:** *Ode to the West Wind*, *To a Skylark*, *Ozymandias*, *Prometheus Unbound*, *Adonais* (Elegy on the death of Keats).
- **Famous Quotes:**
  > *"If Winter comes, can Spring be far behind?"* (Ode to the West Wind)  
  > *"Our sweetest songs are those that tell of saddest thought."* (To a Skylark)

#### E. Lord Byron (1788–1824)
- **Title:** "Rebel Poet", creator of the **"Byronic Hero"**.
- **Masterpieces:** *Don Juan* (Satirical Epic), *Childe Harold's Pilgrimage*, *She Walks in Beauty*.
`,
                bcsFocusPoints: [
                  {
                    title: 'BCS Preliminary Must-Know Facts',
                    type: 'preliminary',
                    points: [
                      'Lyrical Ballads contained 23 poems (19 by Wordsworth, 4 by Coleridge). Opening poem: The Rime of the Ancient Mariner; Closing poem: Tintern Abbey.',
                      'Adonais is an elegy written by Shelley mourning the premature death of John Keats.',
                      'The "Lake Poets" were: William Wordsworth, S.T. Coleridge, and Robert Southey.',
                      'Jane Austen and Sir Walter Scott are the dominant novelists of the Romantic Period.',
                    ],
                  },
                ],
                mnemonics: [
                  {
                    title: 'Lake Poets Trio Mnemonic',
                    memoryTrickBn: 'Wordsworth, Coleridge ও Southey - তিনজনে মিলে Lake-এর ধারে রোমান্টিক চা পান করে।',
                    explanationBn: 'Lake District-এর ৩ কবি: William Wordsworth, Samuel Taylor Coleridge, Robert Southey.',
                  },
                ],
                keyFactTables: [
                  {
                    title: 'Major Romantic Poets & Their Titles',
                    headers: ['Poet', 'Notable Titles', 'Signature Masterpiece'],
                    rows: [
                      ['William Wordsworth', 'Poet of Nature, High Priest of Nature', 'The Prelude / Daffodils'],
                      ['Samuel Taylor Coleridge', 'Poet of Supernaturalism', 'The Rime of the Ancient Mariner'],
                      ['John Keats', 'Poet of Beauty & Sensuousness', 'Ode on a Grecian Urn'],
                      ['P.B. Shelley', 'Revolutionary Poet, Poet of Hope', 'Ode to the West Wind'],
                      ['Lord Byron', 'Rebel Poet, Creator of Byronic Hero', 'Don Juan'],
                      ['William Blake', 'Poet and Painter, Mystic Poet', 'Songs of Innocence and Experience'],
                    ],
                  },
                ],
                relatedPyqs: [
                  {
                    bcsBatch: '৪৫তম বিসিএস',
                    questionText: '"If Winter comes, can Spring be far behind?" - Who wrote this?',
                    answerText: 'P.B. Shelley (in Ode to the West Wind)',
                  },
                  {
                    bcsBatch: '৪৪তম বিসিএস',
                    questionText: 'Who is known as the "Poet of Beauty" in English Literature?',
                    answerText: 'John Keats',
                  },
                  {
                    bcsBatch: '৪৩তম বিসিএস',
                    questionText: '"Water, water, everywhere, / Nor any drop to drink" - from which poem?',
                    answerText: 'The Rime of the Ancient Mariner by S.T. Coleridge',
                  },
                  {
                    bcsBatch: '৪১তম বিসিএস',
                    questionText: 'Who wrote "Adonais"?',
                    answerText: 'P.B. Shelley (Elegy on the death of John Keats)',
                  },
                ],
                checkpointQuiz: [
                  {
                    id: 'cpq_eng_1',
                    questionTextBn: 'Which poem marks the beginning of the Romantic Period in English Literature (1798)?',
                    options: [
                      { key: 'A', textBn: 'Paradise Lost', isCorrect: false },
                      { key: 'B', textBn: 'Lyrical Ballads', isCorrect: true },
                      { key: 'C', textBn: 'The Waste Land', isCorrect: false },
                      { key: 'D', textBn: 'Faerie Queene', isCorrect: false },
                    ],
                    explanationBn: 'The publication of "Lyrical Ballads" by Wordsworth and Coleridge in 1798 officially ushered in the Romantic Era.',
                  },
                  {
                    id: 'cpq_eng_2',
                    questionTextBn: 'Who coined the famous literary concept "Negative Capability"?',
                    options: [
                      { key: 'A', textBn: 'William Shakespeare', isCorrect: false },
                      { key: 'B', textBn: 'John Keats', isCorrect: true },
                      { key: 'C', textBn: 'P.B. Shelley', isCorrect: false },
                      { key: 'D', textBn: 'T.S. Eliot', isCorrect: false },
                    ],
                    explanationBn: 'John Keats coined "Negative Capability" to describe a writer\'s ability to accept uncertainties and doubts without irritable reaching after reason.',
                  },
                ],
                relatedConceptTags: ['ENG-LIT-ROMANTIC', 'ENG-LIT-WORDSWORTH', 'ENG-LIT-KEATS'],
              },
            ],
          },
        ],
      },
    ],
  },
};

export const GLOBAL_SYLLABUS_INTELLIGENCE: SyllabusIntelligence = {
  subjectCode: 'GLOBAL',
  subjectNameBn: 'সার্বিক বিসিএস সিলেবাস বুদ্ধিমত্তা',
  totalPyqAnalysed: 2450,
  highYieldTopics: [
    {
      titleBn: 'সংবিধানের ৩য় ভাগ: মৌলিক অধিকার (অনুচ্ছেদ ২৭-৪৪)',
      unitTitleBn: 'বাংলাদেশ বিষয়াবলী • সংবিধান ও শাসনব্যবস্থা',
      pyqCount: 22,
      frequencyDescriptionBn: 'গত ১০টি বিসিএস প্রিলিতে শতভাগ (১০/১০) উপস্থিতি। প্রতি পরীক্ষায় গড়ে ২.৫টি প্রশ্ন।',
      importanceLevel: 'high_yield',
      lessonSlug: 'articles-26-to-47-rights',
      routePath: '/learn/BD_AFFAIRS/constitution-governance/fundamental-rights/articles-26-to-47-rights',
    },
    {
      titleBn: 'চর্যাপদ: আবিষ্কার, ভাষা, তাত্ত্বিক দর্শন ও পদকর্তাগণ',
      unitTitleBn: 'বাংলা ভাষা ও সাহিত্য • প্রাচীন ও মধ্যযুগীয় সাহিত্য',
      pyqCount: 14,
      frequencyDescriptionBn: 'গত ১০টি বিসিএস পরীক্ষায় ৮ বার এসেছে। আদি সাহিত্য থেকে সর্বোচ্চ প্রায়োরিটি।',
      importanceLevel: 'high_yield',
      lessonSlug: 'charyapada-discovery-analysis',
      routePath: '/learn/BANGLA/ancient-medieval/charyapada/charyapada-discovery-analysis',
    },
    {
      titleBn: 'The Romantic Period: Wordsworth, Keats, Shelley & Coleridge',
      unitTitleBn: 'English Literature • Literary Eras',
      pyqCount: 18,
      frequencyDescriptionBn: 'ইংরেজি সাহিত্য অংশের সর্বোচ্চ রিপিটেড টপিক। গড়ে প্রতি বছর ৩-৪টি প্রশ্ন আসে।',
      importanceLevel: 'high_yield',
      lessonSlug: 'major-romantic-poets',
      routePath: '/learn/ENGLISH/literary-periods/romantic-period/major-romantic-poets',
    },
  ],
  weakestAreas: [
    {
      topicBn: 'জাতীয় বাজেট, মুদ্রানীতি ও ব্যাংক ব্যবস্থা',
      studentAccuracy: 42,
      errorCount: 18,
      recommendedActionBn: 'অর্থনৈতিক সমীক্ষা ২০২৪ ও বাজেট ডাটাবেজ কুইজ রি-টেক করুন।',
      routePath: '/learn/BD_AFFAIRS',
    },
    {
      topicBn: 'মধ্যযুগের মঙ্গলকাব্য ও অনুবাদ সাহিত্য',
      studentAccuracy: 51,
      errorCount: 12,
      recommendedActionBn: 'অন্নদামঙ্গল ও পদ্মাবতীর ফ্ল্যাশকার্ডগুলো আজই রিভাইজ করুন।',
      routePath: '/learn/BANGLA',
    },
  ],
  overdueRevisions: [
    {
      titleBn: 'সংবিধানের অনুচ্ছেদ ২৭-৪৪ ফ্ল্যাশকার্ড ডেকের ১২টি কার্ড',
      daysOverdue: 14,
      cardCount: 12,
      routePath: '/revision',
    },
    {
      titleBn: 'রোমান্টিক কবিদের বিখ্যাত কোটেশন ও উপাধি',
      daysOverdue: 8,
      cardCount: 7,
      routePath: '/revision',
    },
  ],
  trendInsights: [
    {
      topicBn: 'সংবিধানের মৌলিক অধিকার ও অনুচ্ছেদভিত্তিক প্রয়োগ',
      insightBn: 'সাম্প্রতিক বিসিএস (৪৩তম-৪৬তম) পরীক্ষায় সরাসরি অনুচ্ছেদ নম্বরের চেয়ে অনুচ্ছেদের ভেতরের দফা (Clause) ও ব্যতিক্রম থেকে বেশি প্রশ্ন আসছে।',
      trendType: 'pattern_shift',
      evidenceBn: '৪৬তম বিসিএসে অনুচ্ছেদ ২৮(২) ও ৪৪তম বিসিএসে অনুচ্ছেদ ৩৯(২)(ক) সংক্রান্ত প্রশ্ন।',
    },
    {
      topicBn: 'ইংরেজি সাহিত্যের কোটেশন ও থিম্যাটিক অ্যানালাইসিস',
      insightBn: 'কেবল সাহিত্যিকের নাম নয়, বিখ্যাত উক্তিটি কোন কবিতার এবং এর মূল ভাব কী- তা বেশি জানতে চাওয়া হচ্ছে।',
      trendType: 'pattern_shift',
      evidenceBn: '৪৫তম বিসিএসে "If Winter comes..." এবং ৪৩তম বিসিএসে "Water, water everywhere..." এর প্রেক্ষাপট।',
    },
  ],
  studyRecommendations: [
    {
      titleBn: 'সংবিধানের ৩য় ভাগ: মৌলিক অধিকার (অনুচ্ছেদ ২৭ হতে ৪৪)',
      subjectNameBn: 'বাংলাদেশ বিষয়াবলী',
      priority: 'high',
      rationaleBn: 'বিসিএস প্রিলিমিনারিতে এটি সর্বোচ্চ নম্বর উৎপাদক অধ্যায় (গড়ে ৩ নম্বর)।',
      routePath: '/learn/BD_AFFAIRS/constitution-governance/fundamental-rights/articles-26-to-47-rights',
      readTimeMinutes: 15,
    },
    {
      titleBn: 'চর্যাপদ: আবিষ্কার, ভাষা, তাত্ত্বিক দর্শন ও পদকর্তাগণ',
      subjectNameBn: 'বাংলা ভাষা ও সাহিত্য',
      priority: 'high',
      rationaleBn: 'বাংলা প্রাচীন যুগের এই একটি অধ্যায় থেকেই প্রিলিমিনারিতে ২ নম্বর নিশ্চিত করা সম্ভব।',
      routePath: '/learn/BANGLA/ancient-medieval/charyapada/charyapada-discovery-analysis',
      readTimeMinutes: 12,
    },
    {
      titleBn: 'রোমান্টিক যুগ: বৈশিষ্ট্য ও প্রধান কবিগণ',
      subjectNameBn: 'ইংরেজি ভাষা ও সাহিত্য',
      priority: 'medium',
      rationaleBn: 'রোমান্টিক যুগের ৪ প্রধান কবির সৃষ্টি ও কোটেশন নিয়মিত রিভিশন রাখলে ৩ নম্বর নিশ্চিত হয়।',
      routePath: '/learn/ENGLISH/literary-periods/romantic-period/major-romantic-poets',
      readTimeMinutes: 14,
    },
  ],
};
