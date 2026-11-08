import { contrast, mix, type Palette } from '@/site/theme';
import type { FestivalId } from './calendar';

export type EffectKind = 'fireworks' | 'sparks' | 'snow' | 'confetti' | 'petals' | 'gulal' | 'kites' | 'lanterns' | 'stars' | 'coins';
export type GarlandKind = 'marigold' | 'lights' | 'bunting' | 'tricolour' | 'lanterns';
export type MotifKind =
  | 'diya'
  | 'hill'
  | 'coins'
  | 'sun'
  | 'tree'
  | 'burst'
  | 'bonfire'
  | 'kite'
  | 'flag'
  | 'lotus'
  | 'moon'
  | 'splash'
  | 'crescent'
  | 'wheat'
  | 'rakhi'
  | 'flute'
  | 'flower'
  | 'modak'
  | 'dandiya'
  | 'bow';

interface Bilingual {
  en: string;
  hi: string;
}

export interface FestivalLook {
  /** The festival's signature colour, its second colour and a glow; the accents are derived from them. */
  hue: string;
  second: string;
  glow: string;
  /** Colours for decorations and particles. */
  colours: string[];
  effects: EffectKind[];
  garland: GarlandKind;
  motif: MotifKind;
  greeting: Bilingual;
  message: Bilingual;
  /** What tapping the page does, when it does something. */
  hint?: Bilingual;
}

const MARIGOLD = ['#f59e0b', '#f97316', '#fbbf24', '#ea580c'];
const TRICOLOUR = ['#ff9933', '#ffffff', '#138808'];
const RAINBOW = ['#e84393', '#00a8ff', '#ffd32a', '#2ed573', '#ff7f50', '#a55eea'];

export const LOOKS: Record<FestivalId, FestivalLook> = {
  'new-year': {
    hue: '#d4af37',
    second: '#6c5ce7',
    glow: '#ffe27a',
    colours: ['#ffd700', '#f5f5f5', '#a29bfe', '#ff7675', '#55efc4'],
    effects: ['fireworks', 'confetti'],
    garland: 'lights',
    motif: 'burst',
    greeting: { en: 'Happy New Year', hi: 'नव वर्ष की शुभकामनाएँ' },
    message: { en: 'Here’s to a year of putting down roots.', hi: 'जड़ें मज़बूत करने वाले साल के नाम।' },
    hint: { en: 'Tap anywhere to light a firework.', hi: 'आतिशबाज़ी के लिए कहीं भी टैप करें।' },
  },
  lohri: {
    hue: '#e0782d',
    second: '#c0392b',
    glow: '#ffb347',
    colours: ['#ffb347', '#ff7f2a', '#ffd166', '#ff5e3a'],
    effects: ['sparks'],
    garland: 'bunting',
    motif: 'bonfire',
    greeting: { en: 'Happy Lohri', hi: 'लोहड़ी की लख-लख बधाइयाँ' },
    message: { en: 'The warmth of the bonfire, the joy of the harvest.', hi: 'अलाव की गरमाहट, फ़सल की ख़ुशी।' },
  },
  'makar-sankranti': {
    hue: '#f39c12',
    second: '#2980b9',
    glow: '#7fd3ff',
    colours: ['#f39c12', '#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#f1c40f'],
    effects: ['kites'],
    garland: 'bunting',
    motif: 'kite',
    greeting: { en: 'Happy Makar Sankranti', hi: 'मकर संक्रांति की शुभकामनाएँ' },
    message: { en: 'May your hopes fly as high as the kites.', hi: 'आपकी उम्मीदें पतंगों जितनी ऊँची उड़ें।' },
  },
  'vasant-panchami': {
    hue: '#e3b505',
    second: '#e67e22',
    glow: '#fff07a',
    colours: ['#ffd60a', '#ffc300', '#fff3b0', '#f9a825'],
    effects: ['petals'],
    garland: 'marigold',
    motif: 'lotus',
    greeting: { en: 'Happy Vasant Panchami', hi: 'बसंत पंचमी की शुभकामनाएँ' },
    message: { en: 'A season of new learning and fresh blooms.', hi: 'नए ज्ञान और नई कलियों का मौसम।' },
  },
  'republic-day': {
    hue: '#ff9933',
    second: '#138808',
    glow: '#9be7a3',
    colours: TRICOLOUR,
    effects: ['confetti'],
    garland: 'tricolour',
    motif: 'flag',
    greeting: { en: 'Happy Republic Day', hi: 'गणतंत्र दिवस की शुभकामनाएँ' },
    message: { en: 'Proud of the land we stand on.', hi: 'जिस ज़मीन पर हम खड़े हैं, उस पर गर्व।' },
  },
  'maha-shivratri': {
    hue: '#5b7bd5',
    second: '#8e7cc3',
    glow: '#b9d3ff',
    colours: ['#dbe7ff', '#b9d3ff', '#ffffff', '#c9b8ff'],
    effects: ['stars'],
    garland: 'lights',
    motif: 'moon',
    greeting: { en: 'Happy Maha Shivratri', hi: 'महाशिवरात्रि की शुभकामनाएँ' },
    message: { en: 'A night of stillness and devotion.', hi: 'ध्यान और भक्ति की रात।' },
  },
  holi: {
    hue: '#e84393',
    second: '#00a8ff',
    glow: '#ffe66d',
    colours: RAINBOW,
    effects: ['gulal'],
    garland: 'bunting',
    motif: 'splash',
    greeting: { en: 'Happy Holi', hi: 'होली की हार्दिक शुभकामनाएँ' },
    message: { en: 'Bura na mano, Holi hai!', hi: 'बुरा न मानो, होली है!' },
    hint: { en: 'Tap anywhere to throw some colour.', hi: 'रंग डालने के लिए कहीं भी टैप करें।' },
  },
  'eid-ul-fitr': {
    hue: '#1e8f6e',
    second: '#c9a227',
    glow: '#fff2a8',
    colours: ['#ffe9a8', '#f6c453', '#9fe0c9', '#ffffff'],
    effects: ['lanterns', 'stars'],
    garland: 'lanterns',
    motif: 'crescent',
    greeting: { en: 'Eid Mubarak', hi: 'ईद मुबारक' },
    message: { en: 'Wishing you peace, joy and togetherness.', hi: 'आपको अमन, ख़ुशी और साथ की शुभकामनाएँ।' },
  },
  'ram-navami': {
    hue: '#f08c2e',
    second: '#c0392b',
    glow: '#ffd27f',
    colours: MARIGOLD,
    effects: ['petals'],
    garland: 'marigold',
    motif: 'bow',
    greeting: { en: 'Happy Ram Navami', hi: 'राम नवमी की शुभकामनाएँ' },
    message: { en: 'Wishing you courage and righteousness.', hi: 'साहस और सच्चाई की शुभकामनाएँ।' },
  },
  baisakhi: {
    hue: '#d8a031',
    second: '#2e7d32',
    glow: '#ffe082',
    colours: ['#f2c14e', '#e09f3e', '#f6e27f', '#9bc53d'],
    effects: ['petals'],
    garland: 'bunting',
    motif: 'wheat',
    greeting: { en: 'Happy Baisakhi', hi: 'बैसाखी की लख-लख बधाइयाँ' },
    message: { en: 'Celebrating the harvest — and the land that gives it.', hi: 'फ़सल का जश्न — और उस ज़मीन का जो इसे देती है।' },
  },
  'independence-day': {
    hue: '#ff9933',
    second: '#138808',
    glow: '#9be7a3',
    colours: TRICOLOUR,
    effects: ['kites', 'confetti'],
    garland: 'tricolour',
    motif: 'flag',
    greeting: { en: 'Happy Independence Day', hi: 'स्वतंत्रता दिवस की शुभकामनाएँ' },
    message: { en: 'Jai Hind!', hi: 'जय हिंद!' },
  },
  onam: {
    hue: '#d4a017',
    second: '#2e8b57',
    glow: '#fff1a0',
    colours: ['#f9c80e', '#f86624', '#ea3546', '#ffffff', '#43bccd'],
    effects: ['petals'],
    garland: 'marigold',
    motif: 'flower',
    greeting: { en: 'Happy Onam', hi: 'ओणम की शुभकामनाएँ' },
    message: { en: 'A harvest of happiness for your family.', hi: 'आपके परिवार के लिए ख़ुशियों की फ़सल।' },
  },
  'raksha-bandhan': {
    hue: '#e0567c',
    second: '#f0a500',
    glow: '#ffd1dc',
    colours: ['#ff8fab', '#ffb3c6', '#ffd166', '#ef476f'],
    effects: ['petals'],
    garland: 'marigold',
    motif: 'rakhi',
    greeting: { en: 'Happy Raksha Bandhan', hi: 'रक्षा बंधन की शुभकामनाएँ' },
    message: { en: 'To the threads that hold us together.', hi: 'उन धागों के नाम जो हमें बाँधे रखते हैं।' },
  },
  janmashtami: {
    hue: '#1f8a9e',
    second: '#2c3e9e',
    glow: '#9df0ff',
    colours: ['#1abc9c', '#2e86de', '#f6e58d', '#6ab04c'],
    effects: ['petals', 'stars'],
    garland: 'marigold',
    motif: 'flute',
    greeting: { en: 'Happy Janmashtami', hi: 'जन्माष्टमी की शुभकामनाएँ' },
    message: { en: 'May joy and devotion fill your home.', hi: 'आपका घर आनंद और भक्ति से भर जाए।' },
  },
  'ganesh-chaturthi': {
    hue: '#e8762d',
    second: '#c0392b',
    glow: '#ffd27f',
    colours: MARIGOLD,
    effects: ['petals'],
    garland: 'marigold',
    motif: 'modak',
    greeting: { en: 'Happy Ganesh Chaturthi', hi: 'गणेश चतुर्थी की शुभकामनाएँ' },
    message: { en: 'May every new beginning be blessed.', hi: 'हर नई शुरुआत मंगलमय हो।' },
  },
  navratri: {
    hue: '#d6336c',
    second: '#f59f00',
    glow: '#ffd8a8',
    colours: ['#e64980', '#f59f00', '#7950f2', '#12b886', '#fa5252'],
    effects: ['confetti'],
    garland: 'bunting',
    motif: 'dandiya',
    greeting: { en: 'Happy Navratri', hi: 'नवरात्रि की शुभकामनाएँ' },
    message: { en: 'Nine nights of colour, music and strength.', hi: 'रंग, संगीत और शक्ति की नौ रातें।' },
  },
  dussehra: {
    hue: '#e2742b',
    second: '#b03a2e',
    glow: '#ffcc80',
    colours: ['#ffb347', '#ff7f2a', '#ffd166', '#ffffff'],
    effects: ['fireworks', 'sparks'],
    garland: 'marigold',
    motif: 'bow',
    greeting: { en: 'Happy Dussehra', hi: 'विजयादशमी की शुभकामनाएँ' },
    message: { en: 'May good always triumph.', hi: 'अच्छाई की सदा जीत हो।' },
    hint: { en: 'Tap anywhere to light a firework.', hi: 'आतिशबाज़ी के लिए कहीं भी टैप करें।' },
  },
  dhanteras: {
    hue: '#c9a227',
    second: '#b8860b',
    glow: '#ffe08a',
    colours: ['#ffd700', '#f5c542', '#ffe9a3', '#e6b422'],
    effects: ['coins', 'sparks'],
    garland: 'lights',
    motif: 'coins',
    greeting: { en: 'Happy Dhanteras', hi: 'शुभ धनतेरस' },
    message: { en: 'An auspicious day to invest in something lasting.', hi: 'कुछ स्थायी में निवेश करने का शुभ दिन।' },
  },
  diwali: {
    hue: '#e0a21a',
    second: '#e2572b',
    glow: '#ffd36e',
    colours: ['#ffd36e', '#ffb347', '#ff7f50', '#fff1c1', '#ff5e7e', '#7ee2ff'],
    effects: ['fireworks', 'sparks'],
    garland: 'marigold',
    motif: 'diya',
    greeting: { en: 'Happy Diwali', hi: 'शुभ दीपावली' },
    message: { en: 'May your home glow with light, and your land with prosperity.', hi: 'आपका घर रोशनी से और आपकी ज़मीन समृद्धि से जगमगाए।' },
    hint: { en: 'Tap anywhere to light a firework.', hi: 'आतिशबाज़ी के लिए कहीं भी टैप करें।' },
  },
  'govardhan-puja': {
    hue: '#c8902e',
    second: '#5f8f3a',
    glow: '#b6e37b',
    colours: ['#f59e0b', '#fbbf24', '#84cc16', '#ea580c'],
    effects: ['petals'],
    garland: 'marigold',
    motif: 'hill',
    greeting: { en: 'Happy Govardhan Puja', hi: 'गोवर्धन पूजा की शुभकामनाएँ' },
    message: { en: 'Gratitude for the earth that feeds us.', hi: 'उस धरती का आभार जो हमें पालती है।' },
  },
  'bhai-dooj': {
    hue: '#d4664a',
    second: '#c2185b',
    glow: '#ffb4a2',
    colours: ['#ff8a65', '#ffb4a2', '#f06292', '#ffd166'],
    effects: ['petals'],
    garland: 'marigold',
    motif: 'diya',
    greeting: { en: 'Happy Bhai Dooj', hi: 'भाई दूज की शुभकामनाएँ' },
    message: { en: 'To bonds that grow stronger every year.', hi: 'उन रिश्तों के नाम जो हर साल और गहरे होते हैं।' },
  },
  chhath: {
    hue: '#e08a2b',
    second: '#d9542b',
    glow: '#ffcf70',
    colours: ['#ffcf70', '#ffb347', '#ff8c42', '#fff1c1'],
    effects: ['sparks'],
    garland: 'marigold',
    motif: 'sun',
    greeting: { en: 'Happy Chhath Puja', hi: 'छठ पूजा की शुभकामनाएँ' },
    message: { en: 'Offerings to the rising sun, and to new beginnings.', hi: 'उगते सूरज और नई शुरुआतों को अर्घ्य।' },
  },
  'guru-nanak-jayanti': {
    hue: '#e8892b',
    second: '#1f4e8c',
    glow: '#ffd27f',
    colours: ['#ffd27f', '#fff1c1', '#ffb347'],
    effects: ['sparks'],
    garland: 'lights',
    motif: 'diya',
    greeting: { en: 'Happy Gurpurab', hi: 'गुरु नानक जयंती की शुभकामनाएँ' },
    message: { en: 'Light, service and sharing — today and always.', hi: 'रोशनी, सेवा और बाँटना — आज और हमेशा।' },
  },
  christmas: {
    hue: '#c0392b',
    second: '#1e7b4f',
    glow: '#ffe7a3',
    colours: ['#ffffff', '#e8f4ff', '#ffe7a3'],
    effects: ['snow', 'stars'],
    garland: 'lights',
    motif: 'tree',
    greeting: { en: 'Merry Christmas', hi: 'मेरी क्रिसमस' },
    message: { en: 'Warm wishes for the season of giving.', hi: 'देने के इस मौसम की ढेरों शुभकामनाएँ।' },
  },
};

/** Moves a colour toward white or black until it reads against another at the given ratio. */
function until(colour: string, toward: string, against: string, ratio: number): string {
  let out = colour;
  for (let step = 0; step < 40 && contrast(out, against) < ratio; step++) out = mix(out, toward, 0.06);
  return out;
}

/**
 * The accents a festival paints over the site's theme. Only the accent family changes, and each shade is pushed
 * until it passes the same readability checks as the theme editor: dark text on the gold buttons, deep accent text
 * on the page, light accent text on dark bands.
 */
export function festivalAccents(look: FestivalLook, base: Palette): Partial<Palette> {
  const brass = until(look.hue, '#ffffff', base.ink, 4.6);
  return {
    brass,
    'brass-light': until(mix(look.hue, '#ffffff', 0.35), '#ffffff', base.ink, 7),
    'brass-deep': until(mix(look.hue, '#000000', 0.2), '#000000', base.cream, 4.8),
    terra: look.second,
    glow: look.glow,
  };
}
