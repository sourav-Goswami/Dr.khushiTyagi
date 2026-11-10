import type { LucideIcon } from 'lucide-react';
import { CalendarCheck, FilePlus2, HandCoins, MessageSquareHeart, PartyPopper, Share2 } from 'lucide-react';
import type { FormContent, FormField, FormOption } from '@/types/api';
import { text } from '@/forms/logic';

const opts = (...pairs: [string, string, string][]): FormOption[] => pairs.map(([id, en, hi]) => ({ id, label: text(en, hi) }));

const contact = (phoneRequired = false): FormField[] => [
  { id: 'name', type: 'SHORT_TEXT', label: text('Your full name', 'आपका पूरा नाम'), required: true, contact: 'name' },
  { id: 'email', type: 'EMAIL', label: text('Email address', 'ईमेल पता'), placeholder: text('you@example.com'), required: true, contact: 'email' },
  { id: 'phone', type: 'PHONE', label: text('Mobile number', 'मोबाइल नंबर'), placeholder: text('+91 98xxx xxxxx'), required: phoneRequired, contact: 'phone' },
];

const consent: FormField = {
  id: 'consent',
  type: 'CONSENT',
  label: text('I agree to be contacted by the MittiMoney team about this.', 'मैं इस बारे में MittiMoney टीम से संपर्क के लिए सहमत हूँ।'),
  required: true,
};

export interface Template {
  id: string;
  name: string;
  blurb: string;
  icon: LucideIcon;
  content: FormContent;
}

/** Starting points for a new form; every question can be changed afterwards. */
export const TEMPLATES: Template[] = [
  {
    id: 'blank',
    name: 'Start from scratch',
    blurb: 'An empty form with one question to get going.',
    icon: FilePlus2,
    content: {
      title: text('Untitled form', 'बिना नाम का फ़ॉर्म'),
      description: text(''),
      fields: [{ id: 'q1', type: 'SHORT_TEXT', label: text('Your first question', 'आपका पहला सवाल'), required: false }],
      settings: { layout: 'classic', theme: 'brass', createLead: false },
    },
  },
  {
    id: 'site-visit',
    name: 'Site visit booking',
    blurb: 'Let people pick a day and a time slot to see a property.',
    icon: CalendarCheck,
    content: {
      title: text('Book a site visit', 'साइट विज़िट बुक करें'),
      description: text(
        'See the land for yourself. Pick a day, and our team will meet you there.',
        'ज़मीन ख़ुद देखें। एक दिन चुनें, हमारी टीम आपसे वहीं मिलेगी।',
      ),
      fields: [
        ...contact(true),
        { id: 'day', type: 'DATE', label: text('Which day suits you?', 'आपके लिए कौन-सा दिन ठीक है?'), required: true },
        {
          id: 'slot',
          type: 'SINGLE_CHOICE',
          label: text('And what time?', 'और कौन-सा समय?'),
          required: true,
          options: opts(
            ['morning', 'Morning · 9–12', 'सुबह · 9–12'],
            ['afternoon', 'Afternoon · 12–4', 'दोपहर · 12–4'],
            ['evening', 'Evening · 4–7', 'शाम · 4–7'],
          ),
        },
        { id: 'people', type: 'NUMBER', label: text('How many of you are coming?', 'आप कितने लोग आएँगे?'), min: 1, max: 10 },
        { id: 'pickup', type: 'YES_NO', label: text('Would you like a pickup from the metro station?', 'क्या आप मेट्रो स्टेशन से पिकअप चाहेंगे?') },
        consent,
      ],
      settings: {
        layout: 'conversational',
        theme: 'moss',
        createLead: true,
        submitLabel: text('Book my visit', 'मेरी विज़िट बुक करें'),
        successTitle: text('See you on site!', 'साइट पर मिलते हैं!'),
        successMessage: text('We’ll call you within a day to confirm the visit.', 'विज़िट पक्की करने के लिए हम एक दिन में आपको कॉल करेंगे।'),
      },
    },
  },
  {
    id: 'interest',
    name: 'Investment interest',
    blurb: 'Learn a prospect’s budget, horizon and favourite kinds of property.',
    icon: HandCoins,
    content: {
      title: text('What are you looking for?', 'आप क्या ढूँढ रहे हैं?'),
      description: text('Two minutes, and we’ll suggest offerings that fit you.', 'दो मिनट, और हम आपके हिसाब से ऑफ़रिंग सुझाएँगे।'),
      fields: [
        ...contact(),
        {
          id: 'budget',
          type: 'SINGLE_CHOICE',
          label: text('How much would you like to invest?', 'आप कितना निवेश करना चाहेंगे?'),
          required: true,
          options: opts(
            ['b1', 'Under ₹1 lakh', '₹1 लाख से कम'],
            ['b2', '₹1–5 lakh', '₹1–5 लाख'],
            ['b3', '₹5–25 lakh', '₹5–25 लाख'],
            ['b4', 'More than ₹25 lakh', '₹25 लाख से ज़्यादा'],
          ),
        },
        {
          id: 'horizon',
          type: 'DROPDOWN',
          label: text('For how long?', 'कितने समय के लिए?'),
          options: opts(['h1', 'Up to 1 year', '1 साल तक'], ['h2', '1–3 years', '1–3 साल'], ['h3', '3–5 years', '3–5 साल'], ['h4', 'Longer', 'उससे ज़्यादा']),
        },
        {
          id: 'kinds',
          type: 'MULTI_CHOICE',
          label: text('Which kinds of property interest you?', 'किस तरह की प्रॉपर्टी में आपकी रुचि है?'),
          options: opts(
            ['land', 'Farm land', 'खेती की ज़मीन'],
            ['plots', 'Residential plots', 'आवासीय प्लॉट'],
            ['commercial', 'Commercial', 'कमर्शियल'],
            ['warehouse', 'Warehousing', 'वेयरहाउस'],
          ),
        },
        {
          id: 'source',
          type: 'DROPDOWN',
          label: text('How did you hear about us?', 'आपको हमारे बारे में कैसे पता चला?'),
          options: opts(
            ['friend', 'A friend or family', 'दोस्त या परिवार'],
            ['social', 'Instagram / Facebook', 'इंस्टाग्राम / फ़ेसबुक'],
            ['search', 'Google', 'गूगल'],
            ['event', 'An event', 'किसी इवेंट में'],
          ),
        },
        consent,
      ],
      settings: { layout: 'classic', theme: 'sky', createLead: true, submitLabel: text('Show me what fits', 'मेरे लिए सुझाव दिखाएँ') },
    },
  },
  {
    id: 'feedback',
    name: 'Investor feedback',
    blurb: 'Ratings, what people love, and what to fix — with a follow-up if they want one.',
    icon: MessageSquareHeart,
    content: {
      title: text('How are we doing?', 'हम कैसा कर रहे हैं?'),
      description: text('Your honest view shapes what we build next.', 'आपकी सच्ची राय तय करती है कि हम आगे क्या बनाएँ।'),
      fields: [
        {
          id: 'overall',
          type: 'RATING',
          label: text('Overall, how happy are you with MittiMoney?', 'कुल मिलाकर, आप MittiMoney से कितने ख़ुश हैं?'),
          required: true,
          max: 5,
        },
        {
          id: 'recommend',
          type: 'RATING',
          label: text('How likely are you to recommend us to a friend?', 'आप हमें किसी दोस्त को सुझाने की कितनी संभावना रखते हैं?'),
          max: 10,
        },
        {
          id: 'loves',
          type: 'MULTI_CHOICE',
          label: text('What do you like most?', 'आपको सबसे ज़्यादा क्या पसंद है?'),
          max: 2,
          options: opts(
            ['payouts', 'Daily payouts', 'रोज़ाना भुगतान'],
            ['clarity', 'Clear reporting', 'साफ़ रिपोर्टिंग'],
            ['app', 'The app', 'ऐप'],
            ['team', 'The team', 'टीम'],
          ),
        },
        { id: 'improve', type: 'LONG_TEXT', label: text('What should we do better?', 'हमें क्या बेहतर करना चाहिए?') },
        { id: 'callback', type: 'YES_NO', label: text('Would you like us to call you about this?', 'क्या आप चाहेंगे कि हम इस बारे में आपको कॉल करें?') },
        {
          id: 'phone',
          type: 'PHONE',
          label: text('Best number to reach you', 'आपसे संपर्क का सबसे अच्छा नंबर'),
          required: true,
          showIf: { field: 'callback', equals: 'yes' },
        },
      ],
      settings: { layout: 'classic', theme: 'brass', createLead: false, successTitle: text('Thank you for telling us', 'बताने के लिए धन्यवाद') },
    },
  },
  {
    id: 'rsvp',
    name: 'Event RSVP',
    blurb: 'Invite investors to a meet-up and count heads.',
    icon: PartyPopper,
    content: {
      title: text('Join us for the investor evening', 'इन्वेस्टर शाम में हमारे साथ जुड़ें'),
      description: text('Chai, conversations, and a first look at upcoming offerings.', 'चाय, बातचीत, और आने वाली ऑफ़रिंग की पहली झलक।'),
      fields: [
        { id: 'name', type: 'SHORT_TEXT', label: text('Your name', 'आपका नाम'), required: true, contact: 'name' },
        { id: 'email', type: 'EMAIL', label: text('Email', 'ईमेल'), required: true, contact: 'email' },
        { id: 'coming', type: 'YES_NO', label: text('Will you be there?', 'क्या आप आएँगे?'), required: true },
        {
          id: 'guests',
          type: 'NUMBER',
          label: text('How many guests will you bring?', 'आप कितने मेहमान लाएँगे?'),
          min: 0,
          max: 5,
          showIf: { field: 'coming', equals: 'yes' },
        },
        {
          id: 'food',
          type: 'SINGLE_CHOICE',
          label: text('Food preference', 'खाने की पसंद'),
          options: opts(['veg', 'Vegetarian', 'शाकाहारी'], ['jain', 'Jain', 'जैन'], ['nonveg', 'Non-vegetarian', 'मांसाहारी']),
          showIf: { field: 'coming', equals: 'yes' },
        },
      ],
      settings: {
        layout: 'conversational',
        theme: 'rose',
        createLead: true,
        submitLabel: text('Count me in', 'मुझे शामिल करें'),
        successTitle: text('You’re on the list!', 'आप सूची में हैं!'),
      },
    },
  },
  {
    id: 'referral',
    name: 'Refer a friend',
    blurb: 'Collect introductions from happy investors.',
    icon: Share2,
    content: {
      title: text('Know someone who’d like this?', 'किसी को जानते हैं जिसे यह पसंद आए?'),
      description: text('Introduce them and we’ll take it gently from there.', 'उनसे मिलवाइए, आगे हम सहजता से बात करेंगे।'),
      fields: [
        { id: 'friend', type: 'SHORT_TEXT', label: text('Your friend’s name', 'आपके दोस्त का नाम'), required: true, contact: 'name' },
        { id: 'friendEmail', type: 'EMAIL', label: text('Their email', 'उनका ईमेल'), required: true, contact: 'email' },
        { id: 'friendPhone', type: 'PHONE', label: text('Their phone', 'उनका फ़ोन'), contact: 'phone' },
        { id: 'you', type: 'SHORT_TEXT', label: text('And your name?', 'और आपका नाम?'), required: true },
        { id: 'note', type: 'LONG_TEXT', label: text('Anything we should know?', 'कुछ और जो हमें जानना चाहिए?') },
      ],
      settings: { layout: 'classic', theme: 'terra', createLead: true, submitLabel: text('Send the introduction', 'परिचय भेजें') },
    },
  },
];
