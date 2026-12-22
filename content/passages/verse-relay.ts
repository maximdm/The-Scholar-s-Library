import { PassageSchema } from "@/lib/realtime/contract";
import type { RelayPassage } from "@/lib/realtime/contract";

/**
 * ADR-0013: Verse Relay passage packs accept only `public-domain` or `cleared` texts.
 * All entries below are public-domain originals or public-domain translations, with the
 * edition/translation year recorded. Modern copyrighted works are deliberately excluded.
 */
export const relayPassages: RelayPassage[] = [
  {
    id: "passage-inferno-i", workId: "inferno", title: "Inferno, Canto I", author: "Dante Alighieri",
    lines: [
      "Midway upon the journey of our life",
      "I found myself within a forest dark,",
      "For the straightforward pathway had been lost.",
    ],
    translation: "Henry Wadsworth Longfellow", translationYear: 1867,
    rightsStatus: "public-domain", sourceRef: "dante-inferno-i-longfellow-1867", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-othello-jealousy", workId: "othello", title: "Othello, Act III", author: "William Shakespeare",
    lines: [
      "O, beware, my lord, of jealousy;",
      "It is the green-eyed monster which doth mock",
      "The meat it feeds on.",
    ],
    rightsStatus: "public-domain", sourceRef: "shakespeare-othello-iii-3-first-folio", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-paradise-lost-i", workId: "paradise-lost", title: "Paradise Lost, Book I", author: "John Milton",
    lines: [
      "Of Man's First Disobedience, and the Fruit",
      "Of that Forbidden Tree, whose mortal taste",
      "Brought Death into the World, and all our woe,",
    ],
    rightsStatus: "public-domain", sourceRef: "milton-paradise-lost-i-1667", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-ancient-mariner", workId: "ancient-mariner", title: "The Rime of the Ancient Mariner", author: "Samuel Taylor Coleridge",
    lines: [
      "It is an ancient Mariner,",
      "And he stoppeth one of three.",
      "'By thy long grey beard and glittering eye,",
    ],
    rightsStatus: "public-domain", sourceRef: "coleridge-ancient-mariner-1798", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-ozymandias", workId: "ozymandias", title: "Ozymandias", author: "Percy Bysshe Shelley",
    lines: [
      "I met a traveller from an antique land",
      "Who said: Two vast and trunkless legs of stone",
      "Stand in the desert.",
    ],
    rightsStatus: "public-domain", sourceRef: "shelley-ozymandias-1818", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-the-raven", workId: "the-raven", title: "The Raven", author: "Edgar Allan Poe",
    lines: [
      "Once upon a midnight dreary, while I pondered, weak and weary,",
      "Over many a quaint and curious volume of forgotten lore—",
      "While I nodded, nearly napping, suddenly there came a tapping,",
    ],
    rightsStatus: "public-domain", sourceRef: "poe-the-raven-1845", reviewedAt: "2026-12-16",
  },
  {
    id: "passage-hamlet-soliloquy", workId: "hamlet", title: "Hamlet, Act III", author: "William Shakespeare",
    lines: [
      "To be, or not to be, that is the question:",
      "Whether 'tis nobler in the mind to suffer",
      "The slings and arrows of outrageous fortune,",
    ],
    rightsStatus: "public-domain", sourceRef: "shakespeare-hamlet-iii-1", reviewedAt: "2026-12-16",
  },
  // Longer passages for turn-based rooms (the engine prefers 8+ lines).
  {
    id: "passage-inferno-i-long", workId: "inferno", title: "Inferno, Canto I (opening)", author: "Dante Alighieri",
    lines: [
      "Midway upon the journey of our life",
      "I found myself within a forest dark,",
      "For the straightforward pathway had been lost.",
      "Ah me! how hard a thing it is to say",
      "What was this forest savage, rough, and stern,",
      "Which in the very thought renews the fear.",
      "So bitter is it, death is little more;",
      "But of the good to treat, which there I found,",
      "Speak will I of the other things I saw there.",
      "I cannot well repeat how there I entered,",
      "So full was I of slumber at the moment",
      "In which I had abandoned the true way.",
      "But after I had reached a mountain's foot,",
      "At that point where the valley terminated,",
    ],
    translation: "Henry Wadsworth Longfellow", translationYear: 1867,
    rightsStatus: "public-domain", sourceRef: "dante-inferno-i-longfellow-1867", reviewedAt: "2026-12-17",
  },
  {
    id: "passage-odyssey-i-long", workId: "odyssey", title: "Odyssey, Book I (opening)", author: "Homer",
    lines: [
      "The man for wisdom's various arts renown'd,",
      "Long exercised in woes, O Muse! resound;",
      "Who, when his arms had wrought the destined fall",
      "Of sacred Troy, and razed her heaven-built wall,",
      "Wandering from clime to clime, observant stray'd,",
      "Their manners noted, and their states survey'd,",
      "On stormy seas unnumber'd toils he bore,",
      "Safe with his friends to gain his natal shore:",
      "Vain toils! their impious folly dared to prey",
      "On herds devoted to the god of day;",
      "The god vindictive doom'd them never more",
      "(Ah, men unbless'd!) to touch that natal shore.",
      "Oh, snatch some portion of these acts from fate,",
      "Celestial Muse! and to our world relate.",
    ],
    translation: "Alexander Pope", translationYear: 1725,
    rightsStatus: "public-domain", sourceRef: "homer-odyssey-i-pope-1725", reviewedAt: "2026-12-17",
  },
  {
    id: "passage-beowulf-long", workId: "beowulf", title: "Beowulf (opening)", author: "Anonymous",
    lines: [
      "LO, praise of the prowess of people-kings",
      "of spear-armed Danes, in days long sped,",
      "we have heard, and what honor the athelings won!",
      "Oft Scyld the Scefing from squadroned foes,",
      "from many a tribe, the mead-bench tore,",
      "awing the earls. Since erst he lay",
      "friendless, a foundling, fate repaid him:",
      "for he waxed under welkin, in wealth he throve,",
      "till before him the folk, both far and near,",
      "who house by the whale-path, heard his mandate,",
      "gave him gifts: a good king he!",
      "To him an heir was afterward born,",
      "a son in his halls, whom heaven sent",
      "to favor the folk, feeling their woe",
    ],
    translation: "Francis B. Gummere", translationYear: 1910,
    rightsStatus: "public-domain", sourceRef: "gummere-beowulf-1910", reviewedAt: "2026-12-17",
  },
  {
    id: "passage-odyssey-i", workId: "odyssey", title: "Odyssey, Book I", author: "Homer",
    lines: [
      "The man for wisdom's various arts renown'd,",
      "Long exercised in woes, O Muse! resound;",
      "Who, when his arms had wrought the destined fall",
    ],
    translation: "Alexander Pope", translationYear: 1725,
    rightsStatus: "public-domain", sourceRef: "homer-odyssey-i-pope-1725", reviewedAt: "2026-12-16",
    jurisdictionNotes: "Pope's 18th-century translation is public domain; check modern editions separately.",
  },
  {
    id: "passage-roland-i-long", workId: "song-of-roland", title: "The Song of Roland, Laisse I", author: "Anonymous",
    lines: [
      "Charles the King, our Lord and Sovereign,",
      "Full seven years hath sojourned in Spain,",
      "Conquered the land, and won the western main,",
      "Now no fortress against him doth remain,",
      "No city walls are left for him to gain,",
      "Save Sarraguce, that sits on high mountain.",
      "Marsile its King, who feareth not God's name,",
      "Mahumet's man, he invokes Apollin's aid,",
      "Nor wards off ills that shall to him attain.",
    ],
    translation: "C. K. Scott-Moncrieff", translationYear: 1919,
    rightsStatus: "public-domain", sourceRef: "scott-moncrieff-song-of-roland-1919", reviewedAt: "2026-12-22",
  },
  {
    id: "passage-nibelungenlied-i-long", workId: "nibelungenlied", title: "The Nibelungenlied, First Adventure", author: "Anonymous",
    lines: [
      "In stories of our fathers high marvels we are told",
      "Of champions well approved in perils manifold.",
      "Of feasts and merry meetings, of weeping and of wail,",
      "And deeds of gallant daring I'll tell you in my tale.",
      "In Burgundy there flourish'd a maid so fair to see,",
      "That in all the world together a fairer could not be.",
      "This maiden's name was Kriemhild; through her in dismal strife",
      "Full many a prowest warrior thereafter lost his life.",
      "Many a fearless champion, as such well became,",
      "Woo'd the lovely lady; she from none had blame.",
      "Matchless was her person, matchless was her mind.",
      "This one maiden's virtue grac'd all womankind.",
    ],
    translation: "William Nanson Lettsom", translationYear: 1901,
    rightsStatus: "public-domain", sourceRef: "lettsom-nibelungenlied-revised-1901", reviewedAt: "2026-12-22",
  },
].map((p) => PassageSchema.parse(p));
