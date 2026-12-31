import type { Gender, Qualification, TeachingMode } from '@ezitutor/contracts';

type Item = [en: string, ur: string | null];

export const cities: { name: Item; areas: Item[] }[] = [
  {
    name: ['Lahore', 'لاہور'],
    areas: [
      ['DHA', 'ڈی ایچ اے'],
      ['Gulberg', 'گلبرگ'],
      ['Johar Town', 'جوہر ٹاؤن'],
      ['Model Town', 'ماڈل ٹاؤن'],
      ['Bahria Town', 'بحریہ ٹاؤن'],
      ['Wapda Town', 'واپڈا ٹاؤن'],
      ['Allama Iqbal Town', 'علامہ اقبال ٹاؤن'],
    ],
  },
  {
    name: ['Karachi', 'کراچی'],
    areas: [
      ['Clifton', 'کلفٹن'],
      ['DHA', 'ڈی ایچ اے'],
      ['Gulshan-e-Iqbal', 'گلشن اقبال'],
      ['North Nazimabad', 'نارتھ ناظم آباد'],
      ['PECHS', 'پی ای سی ایچ ایس'],
      ['Gulistan-e-Johar', 'گلستان جوہر'],
    ],
  },
  {
    name: ['Islamabad', 'اسلام آباد'],
    areas: [
      ['F-7', 'ایف سیون'],
      ['F-10', 'ایف ٹین'],
      ['G-11', 'جی الیون'],
      ['I-8', 'آئی ایٹ'],
      ['E-11', 'ای الیون'],
      ['Bahria Town', 'بحریہ ٹاؤن'],
    ],
  },
  {
    name: ['Rawalpindi', 'راولپنڈی'],
    areas: [
      ['Saddar', 'صدر'],
      ['Satellite Town', 'سیٹلائٹ ٹاؤن'],
      ['Chaklala Scheme 3', 'چکلالہ سکیم تھری'],
    ],
  },
  {
    name: ['Faisalabad', 'فیصل آباد'],
    areas: [
      ['Madina Town', 'مدینہ ٹاؤن'],
      ['Peoples Colony', 'پیپلز کالونی'],
    ],
  },
  {
    name: ['Multan', 'ملتان'],
    areas: [
      ['Gulgasht Colony', 'گلگشت کالونی'],
      ['Cantt', 'کینٹ'],
    ],
  },
  {
    name: ['Peshawar', 'پشاور'],
    areas: [
      ['Hayatabad', 'حیات آباد'],
      ['University Town', 'یونیورسٹی ٹاؤن'],
    ],
  },
];

export const subjects: Item[] = [
  ['All Subjects', 'تمام مضامین'],
  ['Maths', 'ریاضی'],
  ['English', 'انگریزی'],
  ['Urdu', 'اردو'],
  ['Science', 'سائنس'],
  ['Physics', 'فزکس'],
  ['Chemistry', 'کیمسٹری'],
  ['Biology', 'بیالوجی'],
  ['Computer Science', 'کمپیوٹر سائنس'],
  ['Islamiat', 'اسلامیات'],
  ['Pakistan Studies', 'مطالعہ پاکستان'],
  ['Quran', 'قرآن'],
  ['Accounting', 'اکاؤنٹنگ'],
  ['Economics', 'معاشیات'],
  ['Statistics', 'شماریات'],
];

export const classLevels: Item[] = [
  ['Nursery to KG', null],
  ['Class 1 to 5', null],
  ['Class 6 to 8', null],
  ['Class 9 and 10 (Matric)', null],
  ['O Level', null],
  ['Class 11 and 12 (Inter)', null],
  ['A Level', null],
  ['University', null],
];

export const languages: Item[] = [
  ['Urdu', 'اردو'],
  ['English', 'انگریزی'],
  ['Punjabi', 'پنجابی'],
  ['Sindhi', 'سندھی'],
  ['Pashto', 'پشتو'],
  ['Saraiki', 'سرائیکی'],
];

export interface SampleTutor {
  name: string;
  gender: Gender;
  city: string;
  area: string;
  qualification: Qualification;
  institution: string;
  years: number;
  modes: TeachingMode[];
  fee: [number, number];
  offerings: Record<string, string[]>;
  languages: string[];
  days: number[];
  hours: [number, number];
  verified?: boolean;
  status?: 'PENDING' | 'APPROVED';
  intro: string;
}

const PRIMARY = ['Nursery to KG', 'Class 1 to 5'];
const MATRIC = ['Class 9 and 10 (Matric)', 'O Level'];
const INTER = ['Class 11 and 12 (Inter)', 'A Level'];

/** Invented people for development. */
export const sampleTutors: SampleTutor[] = [
  {
    name: 'Ayesha Siddiqui',
    gender: 'FEMALE',
    city: 'lahore',
    area: 'johar-town',
    qualification: 'MASTERS',
    institution: 'University of the Punjab',
    years: 9,
    modes: ['PARENT_HOME', 'ONLINE'],
    fee: [12000, 20000],
    offerings: { Maths: [...MATRIC, 'Class 6 to 8'], Physics: MATRIC },
    languages: ['Urdu', 'English', 'Punjabi'],
    days: [0, 1, 2, 3, 4],
    hours: [16, 20],
    verified: true,
    intro:
      'I help students who are afraid of maths. We begin with what the child already knows, then solve past papers together every week. I send parents a short progress note at the end of each month.',
  },
  {
    name: 'Bilal Ahmed',
    gender: 'MALE',
    city: 'lahore',
    area: 'dha',
    qualification: 'MPHIL',
    institution: 'Government College University Lahore',
    years: 14,
    modes: ['TUTOR_HOME', 'ONLINE'],
    fee: [25000, 40000],
    offerings: { Chemistry: [...MATRIC, ...INTER], Biology: MATRIC },
    languages: ['Urdu', 'English'],
    days: [0, 2, 4, 5],
    hours: [17, 21],
    verified: true,
    intro:
      'I have taught chemistry to O Level and A Level students for fourteen years. My lessons use simple home experiments, and every topic ends with a short written test.',
  },
  {
    name: 'Hira Khan',
    gender: 'FEMALE',
    city: 'karachi',
    area: 'gulshan-e-iqbal',
    qualification: 'BACHELORS',
    institution: 'University of Karachi',
    years: 4,
    modes: ['PARENT_HOME'],
    fee: [8000, 14000],
    offerings: { 'All Subjects': PRIMARY, English: ['Class 1 to 5', 'Class 6 to 8'] },
    languages: ['Urdu', 'English'],
    days: [0, 1, 2, 3, 4],
    hours: [15, 18],
    intro:
      'I teach young children at home. I am patient, and I use stories and drawing to build reading and writing. I also help with daily homework and school tests.',
  },
  {
    name: 'Usman Tariq',
    gender: 'MALE',
    city: 'islamabad',
    area: 'f-10',
    qualification: 'MASTERS',
    institution: 'NUST Islamabad',
    years: 7,
    modes: ['ONLINE', 'PARENT_HOME'],
    fee: [18000, 30000],
    offerings: { 'Computer Science': [...MATRIC, ...INTER], Maths: ['O Level', 'A Level'] },
    languages: ['Urdu', 'English'],
    days: [1, 3, 5, 6],
    hours: [18, 22],
    verified: true,
    intro:
      'I am a software engineer who enjoys teaching. My students learn programming by making small projects, and we practise the exam paper in the last two months.',
  },
  {
    name: 'Maryam Yousaf',
    gender: 'FEMALE',
    city: 'lahore',
    area: 'model-town',
    qualification: 'BACHELORS',
    institution: 'Kinnaird College',
    years: 5,
    modes: ['PARENT_HOME', 'TUTOR_HOME'],
    fee: [10000, 16000],
    offerings: { English: ['Class 6 to 8', ...MATRIC], Urdu: ['Class 1 to 5', 'Class 6 to 8'] },
    languages: ['Urdu', 'English', 'Punjabi'],
    days: [0, 1, 3, 4],
    hours: [15, 19],
    verified: true,
    intro:
      'I teach English and Urdu with a focus on writing. Each week the student writes one page, and we correct it together line by line. Confidence in speaking comes with practice.',
  },
  {
    name: 'Hafiz Zubair Aslam',
    gender: 'MALE',
    city: 'multan',
    area: 'gulgasht-colony',
    qualification: 'MASTERS',
    institution: 'Bahauddin Zakariya University',
    years: 11,
    modes: ['ONLINE', 'PARENT_HOME'],
    fee: [5000, 9000],
    offerings: { Quran: [...PRIMARY, 'Class 6 to 8'], Islamiat: ['Class 6 to 8', ...MATRIC] },
    languages: ['Urdu', 'Saraiki', 'Punjabi'],
    days: [0, 1, 2, 3, 4, 5],
    hours: [14, 20],
    intro:
      'I teach Quran with tajweed to children and adults. Lessons are thirty minutes a day. I am gentle with beginners and give extra time to memorisation.',
  },
  {
    name: 'Sana Mirza',
    gender: 'FEMALE',
    city: 'karachi',
    area: 'clifton',
    qualification: 'MASTERS',
    institution: 'IBA Karachi',
    years: 8,
    modes: ['ONLINE', 'TUTOR_HOME'],
    fee: [22000, 35000],
    offerings: { Accounting: ['O Level', ...INTER], Economics: ['O Level', ...INTER] },
    languages: ['Urdu', 'English', 'Sindhi'],
    days: [0, 2, 4, 5],
    hours: [16, 20],
    verified: true,
    intro:
      'I explain accounting and economics with examples from real shops and businesses. My students practise full past papers with a timer, so the exam feels familiar.',
  },
  {
    name: 'Kamran Shah',
    gender: 'MALE',
    city: 'peshawar',
    area: 'hayatabad',
    qualification: 'BACHELORS',
    institution: 'University of Engineering and Technology Peshawar',
    years: 3,
    modes: ['PARENT_HOME', 'ONLINE'],
    fee: [7000, 12000],
    offerings: { Maths: ['Class 6 to 8', ...MATRIC], Physics: MATRIC },
    languages: ['Urdu', 'Pashto', 'English'],
    days: [0, 1, 2, 3, 4],
    hours: [17, 20],
    intro:
      'I am a civil engineer and I teach maths and physics in the evening. I draw every problem first, because a clear picture makes the answer easier to find.',
  },
  {
    name: 'Nadia Rehman',
    gender: 'FEMALE',
    city: 'rawalpindi',
    area: 'satellite-town',
    qualification: 'MASTERS',
    institution: 'Fatima Jinnah Women University',
    years: 12,
    modes: ['TUTOR_HOME'],
    fee: [6000, 10000],
    offerings: {
      'All Subjects': [...PRIMARY, 'Class 6 to 8'],
      Science: ['Class 1 to 5', 'Class 6 to 8'],
    },
    languages: ['Urdu', 'English', 'Punjabi'],
    days: [0, 1, 2, 3, 4],
    hours: [14, 18],
    verified: true,
    intro:
      'I was a school teacher for eight years and now teach small groups at my home. No group has more than four children, so each child gets my attention.',
  },
  {
    name: 'Danish Iqbal',
    gender: 'MALE',
    city: 'karachi',
    area: 'north-nazimabad',
    qualification: 'PHD',
    institution: 'University of Karachi',
    years: 18,
    modes: ['ONLINE'],
    fee: [30000, 50000],
    offerings: { Statistics: [...INTER, 'University'], Maths: [...INTER, 'University'] },
    languages: ['Urdu', 'English'],
    days: [2, 5, 6],
    hours: [10, 14],
    verified: true,
    intro:
      'I teach statistics and advanced maths to A Level and university students. Bring me the topic you find hardest, and we will begin there in the first class.',
  },
  {
    name: 'Rabia Noor',
    gender: 'FEMALE',
    city: 'faisalabad',
    area: 'madina-town',
    qualification: 'BACHELORS',
    institution: 'University of Agriculture Faisalabad',
    years: 2,
    modes: ['PARENT_HOME'],
    fee: [6000, 9000],
    offerings: { Biology: MATRIC, Science: ['Class 6 to 8'] },
    languages: ['Urdu', 'Punjabi'],
    days: [0, 1, 2, 3],
    hours: [15, 18],
    status: 'PENDING',
    intro:
      'I am a biology graduate and I love teaching with diagrams. We draw and label every system together, and this makes long answers much easier to remember.',
  },
  {
    name: 'Fahad Mehmood',
    gender: 'MALE',
    city: 'islamabad',
    area: 'g-11',
    qualification: 'MASTERS',
    institution: 'Quaid-i-Azam University',
    years: 6,
    modes: ['PARENT_HOME', 'ONLINE'],
    fee: [15000, 24000],
    offerings: { Physics: [...MATRIC, ...INTER] },
    languages: ['Urdu', 'English'],
    days: [0, 1, 3, 4],
    hours: [17, 21],
    status: 'PENDING',
    intro:
      'I teach physics by asking questions first and giving formulas later. Students who understand the idea need far less memorising before the exam.',
  },
];
