import { CampaignDefSchema, ScenarioDefSchema } from "@/lib/content/schema";
import type { CampaignDef, FinaleKind, QuestionKind, ScenarioDef } from "@/lib/content/types";

/**
 * ADR-0010: campaigns and scenarios are DATA. Adding one must not require changes to
 * the engine or to `app/campaign/[scenario]/page.tsx`.
 *
 * `status: "implemented"` means the scenario has a verified quote pool and person records,
 * and is subject to full registry integrity checks. `"registered"` means the owner has
 * approved it and its design exists, but content authoring is still pending.
 */

export const campaigns: CampaignDef[] = [
  { id: "ancient-greece", title: "Ancient Greece", periodLabel: "600–200 BCE", description: "Dawn of Inquiry" },
  { id: "rome", title: "Rome", periodLabel: "100 BCE–200 CE", description: "Politicizing Philosophizing" },
  { id: "asian-thought", title: "Asian Thought", periodLabel: "500 BCE–1200 CE", description: "Owner-supplied campaign #1" },
  { id: "dark-ages-bright-thought", title: "Dark Ages, Bright Thought", periodLabel: "500–1400", description: "Owner-supplied campaign #2" },
  { id: "renaissance-reformation", title: "Renaissance & Reformation", periodLabel: "1400–1650", description: "Campaign set #3" },
  { id: "enlightenment-salon", title: "Enlightenment Salon", periodLabel: "1600–1800", description: "Campaign set #3" },
  { id: "long-nineteenth-century", title: "The Long 19th Century", periodLabel: "1789–1914", description: "Campaign set #3" },
  { id: "twentieth-century", title: "The 20th Century", periodLabel: "1900–2000", description: "Campaign set #3" },
  { id: "contemporary-global", title: "Contemporary & Global", periodLabel: "1945–", description: "Campaign set #3" },
  { id: "women-in-the-library", title: "Women in the Library", periodLabel: "cross-era", description: "Thematic campaign" },
  { id: "philosophy-in-literature", title: "Philosophy in Literature", periodLabel: "1300–2000", description: "Thematic campaign" },
  { id: "ways-of-knowing", title: "Ways of Knowing", periodLabel: "300 BCE–1970", description: "Thematic campaign" },
].map((c) => CampaignDefSchema.parse(c));

type Seed = {
  id: string;
  campaignId: string;
  title: string;
  roster: string[];
  status?: "implemented" | "registered";
  quotePool?: string[];
  roundCount?: number;
  periodStart?: number;
  periodEnd?: number;
  collectibles?: string[];
  unlocks?: string[];
  kinds?: QuestionKind[];
  finale?: { kind: FinaleKind; seed?: string; config?: Record<string, unknown> };
};

const seeds: Seed[] = [
  // Ancient Greece
  { id: "king-of-elements", campaignId: "ancient-greece", title: "The King of Elements", status: "implemented", roster: ["thales", "anaximander", "anaximenes", "heraclitus", "pythagoras", "aristotle"], quotePool: ["all-things-are-water", "the-boundless-is-the-first-principle", "air-is-the-first-principle", "everything-is-number", "cannot-step-twice", "way-up-and-down", "political-animal", "happiness-is-activity"], periodStart: -600, periodEnd: -300, collectibles: ["Water", "The Boundless", "Air", "Number", "Flux"], unlocks: ["pythagoras", "heraclitus", "thales", "anaximander", "anaximenes", "aristotle", "the-arche", "the-apeiron", "flux", "number-as-principle"], kinds: ["identify-speaker", "which-school", "which-era", "who-belongs"], finale: { kind: "sudoku", config: { clues: 38 } } },
  { id: "geometers-court", campaignId: "ancient-greece", title: "The Geometer's Court", status: "implemented", roster: ["pythagoras", "aristotle", "thales", "eudoxus", "archimedes", "euclid"], quotePool: ["geometer-everything-is-number", "geometer-first-principle-water", "geometer-equal-ratios", "geometer-method-of-exhaustion", "geometer-parallel-postulate", "geometer-extreme-and-mean-ratio", "geometer-give-me-a-place-to-stand", "geometer-quantity-discrete-continuous"], collectibles: ["Golden ratio", "Method of exhaustion", "The Elements", "Sphere & cylinder", "Theory of proportions"], unlocks: ["euclid", "archimedes", "eudoxus", "method-of-exhaustion"], finale: { kind: "lights-out" } },
  { id: "measure-of-the-world", campaignId: "ancient-greece", title: "The Measure of the World", status: "implemented", roster: ["aristotle", "eratosthenes", "claudius-ptolemy", "anaximander", "theophrastus", "hipparchus"], quotePool: ["measure-circumference-of-the-earth", "measure-almagest-geocentric", "measure-geocentrism-living-things", "measure-first-map", "measure-historia-plantarum", "measure-star-catalogue-precession", "measure-geographia-grid", "measure-meteorologica"], collectibles: ["Geocentrism", "The Almagest", "Circumference of the Earth", "First map", "Precession"], unlocks: ["eratosthenes", "claudius-ptolemy", "theophrastus", "hipparchus"], finale: { kind: "matchstick" } },
  // Rome
  { id: "politicizing-philosophizing", campaignId: "rome", title: "Politicizing Philosophizing", status: "implemented", roster: ["cicero", "marcus-aurelius", "seneca", "epictetus"], quotePool: ["rome-safety-of-the-people", "rome-in-our-control", "rome-impediment-to-action", "rome-short-time-to-live", "rome-o-tempora", "rome-chance-for-kindness", "rome-imagination-suffering", "rome-not-ten-thousand-years"], unlocks: ["cicero", "marcus-aurelius", "seneca", "epictetus", "stoicism"], collectibles: ["Senator", "Emperor", "Tutor", "Advisor"], finale: { kind: "sudoku" } },
  // Asian Thought
  { id: "hundred-schools", campaignId: "asian-thought", title: "Hundred Schools of Thought", status: "implemented", roster: ["mozi", "confucius", "mencius", "li-kui", "laozi", "huangdi-neijing"], quotePool: ["hundred-schools-confucius-virtue", "hundred-schools-confucius-golden-rule", "hundred-schools-mozi-jian-ai", "hundred-schools-mozi-against-war", "hundred-schools-mencius-people", "hundred-schools-mencius-human-nature", "hundred-schools-laozi-way", "hundred-schools-li-kui-law"], collectibles: ["ren (humaneness)", "jian ai", "wu wei", "fa (law)", "yin-yang & five phases", "the Inner Canon"], unlocks: ["confucius", "laozi", "mozi", "mencius", "li-kui", "huangdi-neijing", "wu-wei", "confucianism"], finale: { kind: "lights-out", config: { size: 4 } } },
  { id: "upanishads", campaignId: "asian-thought", title: "Indian Upanishads", status: "implemented", roster: ["uddalaka-aruni", "yajnavalkya", "kanada", "gautama-buddha", "nagarjuna", "adi-shankara"], quotePool: ["upanishad-that-thou-art", "upanishad-not-this-not-that", "upanishad-self-is-brahman", "upanishad-six-categories", "upanishad-all-conditioned-impermanent", "upanishad-be-lamps-unto-yourselves", "upanishad-dependent-emptiness", "upanishad-brahman-is-real"], collectibles: ["tat tvam asi", "neti neti", "atoms (anu)", "emptiness (sunyata)", "Brahman", "the middle way"], unlocks: ["uddalaka-aruni", "yajnavalkya", "kanada", "gautama-buddha", "nagarjuna", "adi-shankara", "sunyata", "madhyamaka", "vaisheshika-sutra", "mulamadhyamakakarika"], finale: { kind: "sudoku", config: { clues: 40 } } },
  { id: "long-bridge", campaignId: "asian-thought", title: "The Long Bridge", status: "implemented", roster: ["zarathustra", "hypatia", "al-farabi", "avicenna"], quotePool: ["long-bridge-good-thoughts", "long-bridge-two-choices", "long-bridge-hypatia-teaching", "long-bridge-farabi-virtuous-city", "long-bridge-farabi-harmony", "long-bridge-floating-man", "long-bridge-necessary-existent", "long-bridge-canon-medicine"], collectibles: ["asha & druj", "the virtuous city", "the Necessary Existent", "the Second Teacher", "the floating man", "the Canon of Medicine"], unlocks: ["zarathustra", "hypatia", "al-farabi", "avicenna"], finale: { kind: "matchstick" } },
  // Dark Ages, Bright Thought
  { id: "morning-of-night", campaignId: "dark-ages-bright-thought", title: "The Morning of Night", status: "implemented", periodStart: 500, periodEnd: 900, roster: ["boethius", "cassiodorus", "isidore-of-seville", "pseudo-dionysius", "john-scotus-eriugena", "alcuin-of-york"], quotePool: ["boethius-nothing-is-miserable", "boethius-happy-misfortune", "boethius-love-law", "dionysius-darkness-beyond-light", "dionysius-one-beyond-all", "eriugena-nature-general-name", "eriugena-authority-from-reason", "alcuin-ingeld-and-christ"], collectibles: ["The Consolation", "Mystical Theology", "Periphyseon", "Palace school"], unlocks: ["boethius", "cassiodorus", "isidore-of-seville", "pseudo-dionysius", "john-scotus-eriugena", "alcuin-of-york"], finale: { kind: "lights-out", config: { size: 5, toggles: 5 } } },
  { id: "christian-philosophers", campaignId: "dark-ages-bright-thought", title: "Christian Philosophers", status: "implemented", periodStart: 1000, periodEnd: 1400, roster: ["anselm", "peter-abelard", "hildegard-of-bingen", "bonaventure", "thomas-aquinas", "john-duns-scotus", "william-of-ockham", "meister-eckhart"], quotePool: ["anselm-greatest-thought", "abelard-doubting-inquiry", "hildegard-feather-breath", "bonaventure-ask-grace", "aquinas-grace-perfects-nature", "scotus-will-power", "ockham-plurality-necessity", "eckhart-one-eye"], collectibles: ["Proslogion", "Sic et Non", "Scivias", "Itinerarium", "Summa", "Ordinatio", "The razor", "Sermons"], unlocks: ["anselm", "peter-abelard", "hildegard-of-bingen", "bonaventure", "thomas-aquinas", "john-duns-scotus", "william-of-ockham", "meister-eckhart"], finale: { kind: "sudoku", config: { clues: 36 } } },
  { id: "laic-europe", campaignId: "dark-ages-bright-thought", title: "Laic Europe", status: "implemented", periodStart: 1000, periodEnd: 1400, roster: ["adelard-of-bath", "william-of-conches", "bernard-of-chartres", "gerard-of-cremona", "irnerius", "john-of-salisbury", "dante", "marsilius-of-padua"], quotePool: ["adelard-reason-halter", "bernard-dwarfs-giants", "john-salisbury-age-benefit", "dante-brutes-virtue", "dante-love-moves-stars", "dante-bread-of-exile", "marsilius-human-legislator", "william-world-soul"], collectibles: ["The Schools", "The Digests", "Toledo translations", "Metalogicon", "Defensor Pacis", "The Comedy", "Monarchia", "Quaestiones"], unlocks: ["adelard-of-bath", "william-of-conches", "bernard-of-chartres", "gerard-of-cremona", "irnerius", "john-of-salisbury", "dante", "marsilius-of-padua"], finale: { kind: "matchstick" } },
  { id: "no-europe", campaignId: "dark-ages-bright-thought", title: "No Europe", status: "implemented", periodStart: 1000, periodEnd: 1400, roster: ["al-ghazali", "averroes", "ibn-tufayl", "maimonides", "judah-halevi", "ibn-khaldun", "ramanuja", "zhu-xi", "zhou-dunyi", "dogen"], quotePool: ["al-ghazali-certainty", "averroes-truth-truth", "maimonides-foundation-foundations", "halevi-heart-nations", "zhu-xi-living-water", "dogen-study-self", "ibn-khaldun-group-feeling", "ramanuja-intellect-bhakti"], collectibles: ["The Munqidh", "The Decisive Treatise", "Mishneh Torah", "The Kuzari", "The pond", "Genjokoan", "Asabiyya", "Sri Bhashya"], unlocks: ["al-ghazali", "averroes", "ibn-tufayl", "maimonides", "judah-halevi", "ibn-khaldun", "ramanuja", "zhu-xi", "zhou-dunyi", "dogen"], finale: { kind: "lights-out", config: { size: 4, toggles: 4 } } },
  // Renaissance & Reformation
  { id: "the-humanists", campaignId: "renaissance-reformation", title: "The Humanists", status: "implemented", roster: ["ficino", "pico-della-mirandola", "erasmus", "thomas-more", "juan-luis-vives", "montaigne"], quotePool: ["ficino-linked-together", "pico-shape-yourself", "erasmus-war-sweet", "more-last-words", "vives-true-goods", "montaigne-what-do-i-know", "montaigne-study-myself", "montaigne-belong-to-oneself"], collectibles: ["Platonic Theology", "Oration", "Adagia", "Utopia", "The dialogues", "The Essays"], unlocks: ["ficino", "pico-della-mirandola", "erasmus", "thomas-more", "juan-luis-vives", "montaigne"], finale: { kind: "matchstick" } },
  { id: "the-new-heavens", campaignId: "renaissance-reformation", title: "The New Heavens", status: "implemented", roster: ["copernicus", "tycho", "giordano-bruno", "telesio", "patrizi", "kepler", "galileo"], quotePool: ["copernicus-sun-middle", "bruno-innumerable-suns", "bruno-immense-space", "kepler-clockwork", "kepler-epitaph", "galileo-book-of-nature", "galileo-scripture-and-sense", "galileo-eppur-si-muove"], collectibles: ["De revolutionibus", "Uraniborg", "The infinite worlds", "De rerum natura", "Nova philosophia", "Astronomia nova", "The Assayer"], unlocks: ["copernicus", "tycho", "giordano-bruno", "telesio", "patrizi", "kepler", "galileo"], finale: { kind: "lights-out", config: { size: 5, toggles: 6 } } },
  { id: "faith-power-and-the-city", campaignId: "renaissance-reformation", title: "Faith, Power & the City", status: "implemented", roster: ["machiavelli", "luther", "calvin", "bodin", "suarez", "grotius"], quotePool: ["machiavelli-fear-love", "machiavelli-appear", "luther-free-lord", "luther-worms", "calvin-two-parts", "calvin-not-our-own", "bodin-sovereignty", "grotius-etiamsi-deus"], collectibles: ["The Prince", "The Freedom of a Christian", "Institutes", "Six Books", "De legibus", "De jure belli ac pacis"], unlocks: ["machiavelli", "luther", "calvin", "bodin", "suarez", "grotius"], finale: { kind: "sudoku", config: { clues: 38 } } },
  // Enlightenment Salon
  { id: "the-rationalists", campaignId: "enlightenment-salon", title: "The Rationalists", status: "implemented", roster: ["descartes", "spinoza", "leibniz", "malebranche", "wolff"], quotePool: ["descartes-cogito", "descartes-good-mind", "spinoza-eternal", "spinoza-peace", "leibniz-sufficient-reason", "leibniz-two-truths", "malebranche-see-in-god", "wolff-philosophy-possible"], collectibles: ["Discourse on Method", "Meditations", "Ethics", "Tractatus Politicus", "Monadology", "Théodicée", "Search after Truth", "Logic"], unlocks: ["descartes", "spinoza", "cogito", "leibniz", "malebranche", "wolff", "rationalism", "monad", "ethics-spinoza"], finale: { kind: "sudoku", config: { clues: 36 } } },
  { id: "the-empiricists", campaignId: "enlightenment-salon", title: "The Empiricists", status: "implemented", roster: ["bacon", "locke", "berkeley", "hume", "thomas-reid"], quotePool: ["bacon-knowledge-power", "bacon-nature-obeyed", "locke-white-paper", "locke-no-law-no-freedom", "berkeley-esse-percipi", "hume-proportion-evidence", "hume-slave-passions", "reid-common-sense-root"], collectibles: ["Novum Organum", "Essay Concerning Understanding", "Principles", "Treatise of Human Nature", "Enquiry", "Inquiry into the Human Mind"], unlocks: ["bacon", "locke", "berkeley", "hume", "thomas-reid", "empiricism", "idealism", "novum-organum", "essay-concerning-human-understanding", "treatise-of-human-nature", "tabula-rasa", "causation"], finale: { kind: "matchstick" } },
  { id: "the-salon", campaignId: "enlightenment-salon", title: "The Salon", status: "implemented", roster: ["voltaire", "rousseau", "montesquieu", "diderot", "condorcet", "du-chatelet", "wollstonecraft"], quotePool: ["voltaire-invent-god", "voltaire-cultivate-garden", "rousseau-born-free", "rousseau-emile-good", "montesquieu-separation", "diderot-scepticism", "condorcet-perfectibility", "wollstonecraft-power-over-selves"], collectibles: ["Candide", "The Social Contract", "Émile", "Spirit of Laws", "Philosophical Thoughts", "Sketch of Progress", "Vindication"], finale: { kind: "lights-out", config: { size: 5, toggles: 5 } } },
  { id: "the-critical-turn", campaignId: "enlightenment-salon", title: "The Critical Turn", status: "implemented", roster: ["kant", "hamann", "herder", "mendelssohn", "lessing", "fichte"], quotePool: ["kant-sapere-aude", "kant-starry-heavens", "kant-universal-law", "hamann-poetry-mother-tongue", "lessing-left-hand", "fichte-posits-itself", "herder-center-of-happiness", "mendelssohn-state-and-religion"], collectibles: ["Critique of Pure Reason", "Critique of Practical Reason", "Groundwork", "Aesthetica in Nuce", "Eine Duplik", "Wissenschaftslehre", "Ideas on History", "Jerusalem"], unlocks: ["categorical-imperative", "critique-of-pure-reason"], finale: { kind: "sudoku", config: { clues: 36 } } },
  // The Long 19th Century
  { id: "german-idealism", campaignId: "long-nineteenth-century", title: "German Idealism & Its Shadow", status: "implemented", roster: ["fichte", "schelling", "hegel", "schopenhauer", "feuerbach", "kierkegaard"], quotePool: ["hegel-rational-real", "hegel-owl-minerva", "fichte-philosophy-person", "schelling-nature-spirit", "schopenhauer-world-representation", "feuerbach-man-is-what-he-eats", "kierkegaard-lived-forwards", "kierkegaard-anxiety-freedom"], collectibles: ["Phenomenology", "Philosophy of Right", "Science of Knowledge", "System of Idealism", "The World as Will", "Essence of Christianity", "Either/Or", "Concept of Anxiety"], finale: { kind: "matchstick" } },
  { id: "masters-of-suspicion", campaignId: "long-nineteenth-century", title: "Masters of Suspicion", status: "implemented", roster: ["marx", "engels", "nietzsche", "stirner", "proudhon", "bakunin", "sorel"], quotePool: ["marx-change-it", "marx-opium", "engels-withers-away", "nietzsche-god-dead", "nietzsche-stronger", "stirner-creative-nothing", "proudhon-property-theft", "bakunin-destruction-creative"], collectibles: ["Theses on Feuerbach", "Capital", "Anti-Dühring", "The Gay Science", "Twilight of the Idols", "The Ego and Its Own", "What Is Property?", "Reflections on Violence"], finale: { kind: "lights-out", config: { size: 5, toggles: 6 } } },
  { id: "useful-minds", campaignId: "long-nineteenth-century", title: "Useful Minds", status: "implemented", roster: ["bentham", "john-stuart-mill", "comte", "spencer", "peirce", "william-james", "dewey"], quotePool: ["bentham-greatest-happiness", "mill-only-freedom", "mill-socrates-dissatisfied", "comte-know-to-foresee", "spencer-survival-fittest", "peirce-pragmatic-maxim", "james-true-is-good", "dewey-education-reconstruction"], collectibles: ["Fragment on Government", "On Liberty", "Utilitarianism", "Positive Philosophy", "Principles of Biology", "Pragmatism", "Democracy and Education"], unlocks: ["utilitarianism", "pragmatism"], finale: { kind: "sudoku", config: { clues: 36 } } },
  // The 20th Century
  { id: "the-linguistic-turn", campaignId: "twentieth-century", title: "The Linguistic Turn", status: "implemented", roster: ["frege", "russell", "wittgenstein", "carnap", "quine", "austin", "kripke"], quotePool: ["frege-concept-horse", "russell-point-of-philosophy", "wittgenstein-limits-language", "wittgenstein-silent", "carnap-no-morals", "quine-tribunal-experience", "austin-not-reporting", "kripke-possible-worlds"], collectibles: ["On Concept and Object", "Logical Atomism", "Tractatus", "Logical Syntax", "Two Dogmas", "How to Do Things with Words", "Naming and Necessity"], finale: { kind: "matchstick" } },
  { id: "existence-and-phenomenology", campaignId: "twentieth-century", title: "Existence & Phenomenology", roster: ["husserl", "heidegger", "sartre", "merleau-ponty", "de-beauvoir", "camus", "levinas"] },
  { id: "structures-and-their-undoing", campaignId: "twentieth-century", title: "Structures and Their Undoing", roster: ["levi-strauss", "althusser", "foucault", "derrida", "deleuze", "lyotard", "baudrillard"] },
  { id: "critical-theory", campaignId: "twentieth-century", title: "Critical Theory", roster: ["horkheimer", "adorno", "benjamin", "marcuse", "fromm", "habermas", "arendt"] },
  // Contemporary & Global
  { id: "minds-and-machines", campaignId: "contemporary-global", title: "Minds and Machines", roster: ["turing", "putnam", "searle", "dennett", "nagel", "chalmers", "andy-clark"] },
  { id: "justice-power-difference", campaignId: "contemporary-global", title: "Justice, Power, Difference", roster: ["rawls", "nozick", "arendt", "fanon", "bell-hooks", "judith-butler", "iris-marion-young", "sen", "nussbaum", "charles-mills"] },
  { id: "decentering-philosophy", campaignId: "contemporary-global", title: "Decentering Philosophy", roster: ["nishida-kitaro", "tanabe-hajime", "nishitani-keiji", "sri-aurobindo", "radhakrishnan", "ambedkar", "muhammad-iqbal", "al-afghani"] },
  { id: "the-decolonial-turn", campaignId: "contemporary-global", title: "The Decolonial Turn", roster: ["anton-wilhelm-amo", "nkrumah", "senghor", "dussel", "zea", "gloria-anzaldua"] },
  // Women in the Library
  { id: "the-forgotten-shelf", campaignId: "women-in-the-library", title: "The Forgotten Shelf", roster: ["hypatia", "hildegard-of-bingen", "christine-de-pizan", "margaret-cavendish", "mary-astell", "sor-juana", "emilie-du-chatelet"] },
  { id: "the-public-voice", campaignId: "women-in-the-library", title: "The Public Voice", roster: ["harriet-taylor-mill", "rosa-luxemburg", "edith-stein", "simone-weil", "hannah-arendt", "simone-de-beauvoir", "susanne-langer"] },
  { id: "rewriting-the-canon", campaignId: "women-in-the-library", title: "Rewriting the Canon", roster: ["elizabeth-anscombe", "philippa-foot", "iris-murdoch", "mary-midgley", "bell-hooks", "judith-butler", "martha-nussbaum"] },
  // Philosophy in Literature
  { id: "the-stage-and-the-self", campaignId: "philosophy-in-literature", title: "The Stage & the Self", roster: ["shakespeare", "calderon", "racine", "goethe", "ibsen"] },
  { id: "the-novel-as-argument", campaignId: "philosophy-in-literature", title: "The Novel as Argument", roster: ["dostoevsky", "tolstoy", "kafka", "musil", "thomas-mann", "borges"] },
  { id: "the-poem-thinks", campaignId: "philosophy-in-literature", title: "The Poem Thinks", roster: ["dante", "donne", "holderlin", "dickinson", "rilke", "eliot", "celan"] },
  // Ways of Knowing
  { id: "the-sceptics", campaignId: "ways-of-knowing", title: "The Sceptics", roster: ["pyrrho", "sextus-empiricus", "cicero", "montaigne", "hume", "descartes"] },
  { id: "the-logicians", campaignId: "ways-of-knowing", title: "The Logicians", roster: ["aristotle", "chrysippus", "boethius", "william-of-ockham", "frege", "russell", "tarski", "godel"] },
  { id: "what-is-a-fact", campaignId: "ways-of-knowing", title: "What Is a Fact?", roster: ["bacon", "galileo", "hume", "kant", "duhem", "poincare", "popper", "kuhn", "lakatos", "feyerabend"] },
];

export const scenarios: ScenarioDef[] = seeds.map((s) =>
  ScenarioDefSchema.parse({
    id: s.id,
    campaignId: s.campaignId,
    title: s.title,
    subtitle: "",
    roster: s.roster,
    quotePool: s.quotePool ?? [],
    kinds: s.kinds ?? ["identify-speaker", "which-school", "which-era", "who-belongs"],
    rounds: s.roundCount ?? 10,
    timePerRound: 20,
    periodStart: s.periodStart,
    periodEnd: s.periodEnd,
    hintTokens: 3,
    unlocks: s.unlocks ?? [],
    collectibles: s.collectibles ?? [],
    finale: s.finale,
    status: s.status ?? "registered",
  }),
);

export const implementedScenarios = scenarios.filter((s) => s.status === "implemented");

export function getScenario(id: string): ScenarioDef | undefined {
  return scenarios.find((s) => s.id === id);
}

export function getCampaign(id: string): CampaignDef | undefined {
  return campaigns.find((c) => c.id === id);
}

export function scenariosForCampaign(campaignId: string): ScenarioDef[] {
  return scenarios.filter((s) => s.campaignId === campaignId);
}
