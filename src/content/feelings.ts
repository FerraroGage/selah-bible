import type { Theme } from './stories';

export interface Feeling {
  id: string;
  label: string;        // how a person would say it
  theme: Theme;         // stories tagged with this theme are shown
  extraThemes?: Theme[];
  intro: string;        // one gentle sentence, not preachy
  passages: { ref: string; note: string }[];
  care?: boolean;       // show the "talk to someone" note
}

export const FEELINGS: Feeling[] = [
  {
    id: 'anxious', label: 'Anxious or stressed', theme: 'anxiety',
    intro: 'Worry is one of the most common things Scripture speaks to. These passages are short enough to read slowly.',
    passages: [
      { ref: 'PHP 4:4-9', note: 'Prayer, thanksgiving, and a peace that guards the heart.' },
      { ref: 'MAT 6:25-34', note: 'Birds, lilies, and one day at a time.' },
      { ref: '1PE 5:6-7', note: 'Cast all your anxiety on him.' },
      { ref: 'PSA 46:1-11', note: 'Be still, and know.' },
      { ref: 'ISA 41:10', note: 'Do not fear, for I am with you.' },
      { ref: 'PSA 94:18-19', note: 'When anxiety was great within me.' },
      { ref: 'MAT 11:28-30', note: 'Rest for the weary.' },
      { ref: 'PSA 55:22', note: 'Cast your burden on the LORD.' },
    ],
  },
  {
    id: 'sad', label: 'Sad or depressed', theme: 'sadness', extraThemes: ['hope'], care: true,
    intro: 'Many people in the Bible felt low enough to want to give up. God met them there rather than scolding them.',
    passages: [
      { ref: 'PSA 42:1-11', note: 'Why are you downcast, O my soul?' },
      { ref: 'PSA 34:17-18', note: 'The LORD is near to the brokenhearted.' },
      { ref: 'PSA 40:1-3', note: 'Lifted out of the pit.' },
      { ref: 'PSA 13:1-6', note: '“How long, O LORD?” A prayer for the long nights.' },
      { ref: 'LAM 3:19-26', note: 'His mercies are new every morning.' },
      { ref: '1KI 19:3-8', note: 'Elijah is given sleep and food before anything else.' },
      { ref: 'ISA 61:1-3', note: 'A garment of praise instead of a spirit of despair.' },
      { ref: 'PSA 143:7-8', note: 'Let me hear of your loving devotion in the morning.' },
    ],
  },
  {
    id: 'suffering', label: 'Suffering or in pain', theme: 'suffering', care: true,
    intro: 'The Bible does not pretend suffering is small. It holds lament and hope side by side.',
    passages: [
      { ref: 'ROM 8:18-28', note: 'The Spirit helps us in our weakness.' },
      { ref: '2CO 4:7-18', note: 'Hard pressed on every side, but not crushed.' },
      { ref: 'PSA 22:1-11', note: 'The psalm Jesus prayed from the cross.' },
      { ref: 'ROM 5:1-5', note: 'Suffering, endurance, character, hope.' },
      { ref: 'JAS 1:2-4', note: 'Trials that produce endurance.' },
      { ref: '1PE 4:12-13', note: 'Do not be surprised by the fiery trial.' },
      { ref: 'HEB 12:1-3', note: 'So that you will not grow weary and lose heart.' },
      { ref: 'REV 21:3-5', note: 'No more death or mourning or crying or pain.' },
    ],
  },
  {
    id: 'strength', label: 'In need of strength', theme: 'strength', extraThemes: ['courage'],
    intro: 'For days when you are running on empty.',
    passages: [
      { ref: 'ISA 40:28-31', note: 'They will soar on wings like eagles.' },
      { ref: 'PHP 4:11-13', note: 'I can do all things through him.' },
      { ref: 'JOS 1:9', note: 'Be strong and courageous.' },
      { ref: '2CO 12:9-10', note: 'Power made perfect in weakness.' },
      { ref: 'PSA 73:25-26', note: 'God is the strength of my heart.' },
      { ref: 'NEH 8:10', note: 'The joy of the LORD is your strength.' },
      { ref: 'EPH 6:10-18', note: 'Be strong in the Lord.' },
      { ref: 'PSA 18:1-6', note: 'The LORD is my rock.' },
    ],
  },
  {
    id: 'grieving', label: 'Grieving a loss', theme: 'grief', care: true,
    intro: 'Jesus wept at his friend’s grave. Grief is not a lack of faith.',
    passages: [
      { ref: 'PSA 23:1-6', note: 'Through the valley of the shadow of death.' },
      { ref: 'JHN 11:32-44', note: 'Jesus wept.' },
      { ref: '1TH 4:13-18', note: 'Grieve, but not without hope.' },
      { ref: 'PSA 147:3', note: 'He heals the brokenhearted.' },
      { ref: 'MAT 5:4', note: 'Those who mourn will be comforted.' },
      { ref: 'JHN 14:1-3', note: 'In my Father’s house are many rooms.' },
      { ref: 'ECC 3:1-8', note: 'A time to weep and a time to laugh.' },
      { ref: 'REV 21:4', note: 'He will wipe away every tear.' },
    ],
  },
  {
    id: 'afraid', label: 'Afraid', theme: 'fear', extraThemes: ['courage'],
    intro: '“Do not be afraid” is one of the most repeated commands in Scripture.',
    passages: [
      { ref: 'PSA 27:1-14', note: 'The LORD is my light. Whom shall I fear?' },
      { ref: 'ISA 43:1-3', note: 'When you pass through the waters, I will be with you.' },
      { ref: 'DEU 31:6-8', note: 'He will never leave you nor forsake you.' },
      { ref: 'PSA 56:3-4', note: 'When I am afraid, I put my trust in you.' },
      { ref: '2TI 1:7', note: 'Not a spirit of fear.' },
      { ref: 'PSA 91:1-16', note: 'Under his wings you will find refuge.' },
      { ref: 'JHN 14:27', note: 'Let not your heart be troubled.' },
    ],
  },
  {
    id: 'lonely', label: 'Lonely', theme: 'loneliness',
    intro: 'For when you feel unseen or left out.',
    passages: [
      { ref: 'PSA 139:1-18', note: 'You know when I sit and when I rise.' },
      { ref: 'GEN 16:7-13', note: 'Hagar names God “the One who sees me.”' },
      { ref: 'PSA 68:5-6', note: 'God sets the lonely in families.' },
      { ref: 'HEB 13:5-6', note: 'I will never leave you.' },
      { ref: 'ISA 49:15-16', note: 'I have engraved you on the palms of my hands.' },
      { ref: 'MAT 28:20', note: 'I am with you always.' },
      { ref: 'PSA 25:16-18', note: 'Turn to me, for I am lonely and afflicted.' },
    ],
  },
  {
    id: 'guilty', label: 'Guilty or ashamed', theme: 'guilt', extraThemes: ['forgiveness'],
    intro: 'The Bible is full of people who failed badly and were welcomed back.',
    passages: [
      { ref: 'PSA 51:1-12', note: 'Create in me a clean heart.' },
      { ref: '1JN 1:8-9', note: 'He is faithful and just to forgive.' },
      { ref: 'ROM 8:1-2', note: 'No condemnation.' },
      { ref: 'PSA 103:8-14', note: 'As far as the east is from the west.' },
      { ref: 'ISA 1:18', note: 'Though your sins are like scarlet.' },
      { ref: 'MIC 7:18-19', note: 'Into the depths of the sea.' },
      { ref: 'PSA 32:1-5', note: 'When I kept silent, my bones wasted away.' },
    ],
  },
  {
    id: 'angry', label: 'Angry', theme: 'anger',
    intro: 'Anger is not always wrong, but it is heavy to carry.',
    passages: [
      { ref: 'EPH 4:26-32', note: 'Do not let the sun go down on your anger.' },
      { ref: 'JAS 1:19-20', note: 'Quick to listen, slow to speak, slow to anger.' },
      { ref: 'PRO 15:1', note: 'A gentle answer turns away wrath.' },
      { ref: 'PSA 37:1-11', note: 'Do not fret because of evildoers.' },
      { ref: 'ROM 12:17-21', note: 'Overcome evil with good.' },
      { ref: 'COL 3:12-15', note: 'Bear with one another and forgive.' },
    ],
  },
  {
    id: 'doubting', label: 'Doubting', theme: 'doubt',
    intro: 'Honest questions show up all through Scripture, from Job to Thomas.',
    passages: [
      { ref: 'MRK 9:21-24', note: 'I believe; help my unbelief.' },
      { ref: 'PSA 73:1-28', note: 'A psalm that starts with doubt and ends near God.' },
      { ref: 'HEB 11:1-6', note: 'Faith is the assurance of things hoped for.' },
      { ref: 'JAS 1:5-6', note: 'If any of you lacks wisdom, ask.' },
      { ref: 'JHN 20:24-29', note: 'Thomas puts his hand in Jesus’ side.' },
      { ref: 'HAB 1:1-4', note: 'How long, O LORD, must I call for help?' },
    ],
  },
  {
    id: 'waiting', label: 'Uncertain about the future', theme: 'waiting', extraThemes: ['hope'],
    intro: 'For when you are waiting and cannot see what is next.',
    passages: [
      { ref: 'PRO 3:5-6', note: 'Trust in the LORD with all your heart.' },
      { ref: 'JER 29:11-13', note: 'Plans to give you a hope and a future.' },
      { ref: 'PSA 27:13-14', note: 'Wait for the LORD.' },
      { ref: 'LAM 3:25-26', note: 'It is good to wait quietly.' },
      { ref: 'ROM 8:28', note: 'All things work together for good.' },
      { ref: 'ISA 30:15', note: 'In quietness and trust is your strength.' },
    ],
  },
  {
    id: 'thankful', label: 'Thankful', theme: 'gratitude',
    intro: 'For good days, and for remembering them.',
    passages: [
      { ref: 'PSA 100:1-5', note: 'Enter his gates with thanksgiving.' },
      { ref: 'PSA 103:1-5', note: 'Forget not all his benefits.' },
      { ref: '1TH 5:16-18', note: 'Give thanks in all circumstances.' },
      { ref: 'PSA 136:1-9', note: 'His loving devotion endures forever.' },
      { ref: 'JAS 1:17', note: 'Every good and perfect gift.' },
    ],
  },
];
