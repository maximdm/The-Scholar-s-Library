import { PersonSchema } from "@/lib/content/schema";
import type { Person } from "@/lib/content/types";

/** Person records for implemented scenarios. `articleSlug` links to the atlas article. */
export const people: Person[] = [
  {
    id: "thales", name: "Thales", lifespan: "c. 624–546 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Thales of Miletus"],
    sourceRef: "aristotle-metaphysics-a3", reviewedAt: "2026-12-16",
  },
  {
    id: "anaximander", name: "Anaximander", lifespan: "c. 610–546 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Anaximandros"],
    sourceRef: "simplicius-physics-commentary", reviewedAt: "2026-12-16",
  },
  {
    id: "anaximenes", name: "Anaximenes", lifespan: "c. 585–528 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Anaximenēs"],
    sourceRef: "aristotle-metaphysics-a3", reviewedAt: "2026-12-16",
  },
  {
    id: "heraclitus", name: "Heraclitus", lifespan: "c. 535–475 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Herakleitos", "Heraclitus of Ephesus"],
    sourceRef: "diels-kranz-22b", reviewedAt: "2026-12-16",
  },
  {
    id: "pythagoras", name: "Pythagoras", lifespan: "c. 570–495 BCE", era: "ancient-greece",
    region: "mediterranean", school: "Pythagoreanism", aliases: ["Pythagoras of Samos"],
    articleSlug: "pythagoras",
    sourceRef: "aristotle-metaphysics-a5", reviewedAt: "2026-12-16",
  },
  {
    id: "aristotle", name: "Aristotle", lifespan: "384–322 BCE", era: "ancient-greece",
    region: "mediterranean", school: "Peripatetic", aliases: ["Aristotelēs"],
    sourceRef: "aristotle-politics-i2", reviewedAt: "2026-12-16",
  },
  // The Geometer's Court
  {
    id: "eudoxus", name: "Eudoxus", lifespan: "c. 390–337 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Eudoxus of Cnidus"],
    sourceRef: "euclid-elements-v-definition-5", reviewedAt: "2026-12-16",
  },
  {
    id: "archimedes", name: "Archimedes", lifespan: "c. 287–212 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Archimedes of Syracuse"],
    sourceRef: "pappus-collection-viii", reviewedAt: "2026-12-16",
  },
  {
    id: "euclid", name: "Euclid", lifespan: "fl. c. 300 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Euclid of Alexandria"],
    sourceRef: "euclid-elements-i-postulate-5", reviewedAt: "2026-12-16",
  },
  // The Measure of the World
  {
    id: "eratosthenes", name: "Eratosthenes", lifespan: "c. 276–194 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Eratosthenes of Cyrene"],
    sourceRef: "cleomedes-on-the-circular-motions-i", reviewedAt: "2026-12-16",
  },
  {
    id: "claudius-ptolemy", name: "Claudius Ptolemy", lifespan: "c. 100–170 CE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Ptolemy", "Ptolemy of Alexandria"],
    sourceRef: "ptolemy-almagest-i", reviewedAt: "2026-12-16",
  },
  {
    id: "theophrastus", name: "Theophrastus", lifespan: "c. 371–287 BCE", era: "ancient-greece",
    region: "mediterranean", school: "Peripatetic", aliases: ["Theophrastus of Eresos"],
    sourceRef: "theophrastus-historia-plantarum-i", reviewedAt: "2026-12-16",
  },
  {
    id: "hipparchus", name: "Hipparchus", lifespan: "c. 190–120 BCE", era: "ancient-greece",
    region: "mediterranean", aliases: ["Hipparchus of Nicaea"],
    sourceRef: "ptolemy-almagest-vii", reviewedAt: "2026-12-16",
  },
  // Politicizing Philosophizing
  {
    id: "cicero", name: "Cicero", lifespan: "106–43 BCE", era: "rome",
    region: "mediterranean", aliases: ["Marcus Tullius Cicero"],
    sourceRef: "cicero-de-legibus-iii", reviewedAt: "2026-12-16",
  },
  {
    id: "marcus-aurelius", name: "Marcus Aurelius", lifespan: "121–180 CE", era: "rome",
    region: "mediterranean", school: "Stoicism", aliases: ["Marcus Aurelius Antoninus"],
    sourceRef: "marcus-aurelius-meditations-iv", reviewedAt: "2026-12-16",
  },
  {
    id: "seneca", name: "Seneca", lifespan: "c. 4 BCE–65 CE", era: "rome",
    region: "mediterranean", school: "Stoicism", aliases: ["Seneca the Younger", "Lucius Annaeus Seneca"],
    sourceRef: "seneca-de-brevitate-vitae-i", reviewedAt: "2026-12-16",
  },
  {
    id: "epictetus", name: "Epictetus", lifespan: "c. 50–135 CE", era: "rome",
    region: "mediterranean", school: "Stoicism", aliases: ["Epiktetos"],
    sourceRef: "epictetus-enchiridion-1", reviewedAt: "2026-12-16",
  },
  // Indian Upanishads (Asian Thought)
  {
    id: "uddalaka-aruni", name: "Uddalaka Aruni", era: "asian-thought", region: "india",
    aliases: ["Uddālaka Āruṇi"], sourceRef: "chandogya-upanishad-6", reviewedAt: "2026-12-16",
  },
  {
    id: "yajnavalkya", name: "Yajnavalkya", era: "asian-thought", region: "india",
    aliases: ["Yājñavalkya"], sourceRef: "brihadaranyaka-upanishad", reviewedAt: "2026-12-16",
  },
  {
    id: "kanada", name: "Kanada", era: "asian-thought", region: "india", school: "Vaisheshika",
    aliases: ["Kaṇāda", "Konada"], sourceRef: "vaisheshika-sutra", reviewedAt: "2026-12-16",
  },
  {
    id: "gautama-buddha", name: "Gautama Buddha", era: "asian-thought", region: "india",
    aliases: ["The Buddha", "Siddhartha Gautama"], sourceRef: "dhammapada-277",
    reviewedAt: "2026-12-16",
  },
  {
    id: "nagarjuna", name: "Nagarjuna", era: "asian-thought", region: "india", school: "Madhyamaka",
    aliases: ["Nāgārjuna"], sourceRef: "mulamadhyamakakarika-24-18", reviewedAt: "2026-12-16",
  },
  {
    id: "adi-shankara", name: "Adi Shankara", era: "asian-thought", region: "india",
    school: "Advaita Vedanta", aliases: ["Ādi Śaṅkara", "Shankara"],
    sourceRef: "vivekachudamani-20", reviewedAt: "2026-12-16",
  },
  // Hundred Schools of Thought (Asian Thought)
  {
    id: "confucius", name: "Confucius", lifespan: "551–479 BCE", era: "asian-thought",
    region: "china", school: "Confucianism", aliases: ["Kongzi", "Kong Qiu"],
    sourceRef: "analects", reviewedAt: "2026-12-16",
  },
  {
    id: "mozi", name: "Mozi", lifespan: "c. 470–391 BCE", era: "asian-thought",
    region: "china", school: "Mohism", aliases: ["Mo Di"], sourceRef: "mozi-jian-ai",
    reviewedAt: "2026-12-16",
  },
  {
    id: "mencius", name: "Mencius", lifespan: "c. 372–289 BCE", era: "asian-thought",
    region: "china", school: "Confucianism", aliases: ["Mengzi"], sourceRef: "mencius",
    reviewedAt: "2026-12-16",
  },
  {
    id: "li-kui", name: "Li Kui", lifespan: "fl. c. 400 BCE", era: "asian-thought",
    region: "china", school: "Legalism", aliases: ["Li Kui of Wei"],
    sourceRef: "han-shu-yiwenzhi", reviewedAt: "2026-12-16",
  },
  {
    id: "laozi", name: "Laozi", lifespan: "traditional: 6th century BCE", era: "asian-thought",
    region: "china", school: "Daoism", aliases: ["Lao Tzu", "Lao Dan"],
    sourceRef: "dao-de-jing", reviewedAt: "2026-12-16",
  },
  // The Long Bridge (Asian Thought)
  {
    id: "zarathustra", name: "Zarathustra", era: "long-bridge", region: "persia",
    aliases: ["Zarathushtra", "Zoroaster"], sourceRef: "gathas-yasna-30",
    reviewedAt: "2026-12-16",
  },
  {
    id: "hypatia", name: "Hypatia", lifespan: "c. 355–415 CE", era: "long-bridge",
    region: "mediterranean", aliases: ["Hypatia of Alexandria"],
    sourceRef: "socrates-scholasticus-vii", reviewedAt: "2026-12-16",
  },
  {
    id: "al-farabi", name: "Al-Farabi", lifespan: "c. 872–950 CE", era: "long-bridge",
    region: "islamic-golden-age", school: "Islamic philosophy",
    aliases: ["Alpharabius", "Abu Nasr al-Farabi"], sourceRef: "al-farabi-al-madina-al-fadila",
    reviewedAt: "2026-12-16",
  },
  {
    id: "avicenna", name: "Avicenna", lifespan: "980–1037 CE", era: "long-bridge",
    region: "islamic-golden-age", school: "Islamic philosophy",
    aliases: ["Ibn Sina", "Abu Ali al-Husayn ibn Sina"], sourceRef: "avicenna-al-shifa",
    reviewedAt: "2026-12-16",
  },
  // The Morning of Night (Dark Ages, Bright Thought)
  {
    id: "boethius", name: "Boethius", lifespan: "c. 480–524", era: "medieval",
    region: "mediterranean", aliases: ["Anicius Manlius Severinus Boethius"],
    sourceRef: "boethius-consolation-ii-4", reviewedAt: "2026-12-17",
  },
  {
    id: "cassiodorus", name: "Cassiodorus", lifespan: "c. 485–585", era: "medieval",
    region: "mediterranean", aliases: ["Flavius Magnus Aurelius Cassiodorus Senator"],
    sourceRef: "cassiodorus-institutiones-i", reviewedAt: "2026-12-17",
  },
  {
    id: "isidore-of-seville", name: "Isidore of Seville", lifespan: "c. 560–636", era: "medieval",
    region: "europe", aliases: ["Isidorus Hispalensis"],
    sourceRef: "isidore-etymologiae", reviewedAt: "2026-12-17",
  },
  {
    id: "pseudo-dionysius", name: "Pseudo-Dionysius", lifespan: "fl. c. 500", era: "medieval",
    region: "mediterranean", aliases: ["Dionysius the Areopagite (pseudonym)", "Pseudo-Dionysius the Areopagite"],
    sourceRef: "pseudo-dionysius-mystical-theology-2", reviewedAt: "2026-12-17",
  },
  {
    id: "john-scotus-eriugena", name: "John Scotus Eriugena", lifespan: "c. 800–877", era: "medieval",
    region: "europe", aliases: ["Johannes Scotus Eriugena", "John the Scot"],
    sourceRef: "eriugena-periphyseon-i", reviewedAt: "2026-12-17",
  },
  {
    id: "alcuin-of-york", name: "Alcuin of York", lifespan: "c. 735–804", era: "medieval",
    region: "europe", aliases: ["Alcuin", "Flaccus Albinus Alcuinus"],
    sourceRef: "alcuin-epistola-124", reviewedAt: "2026-12-17",
  },
  // Christian Philosophers (Dark Ages, Bright Thought)
  {
    id: "anselm", name: "Anselm of Canterbury", lifespan: "1033–1109", era: "medieval",
    region: "europe", aliases: ["Anselm", "Saint Anselm"],
    sourceRef: "anselm-proslogion-2", reviewedAt: "2026-12-17",
  },
  {
    id: "peter-abelard", name: "Peter Abelard", lifespan: "1079–1142", era: "medieval",
    region: "europe", school: "Scholasticism", aliases: ["Petrus Abaelardus"],
    sourceRef: "abelard-sic-et-non-prologue", reviewedAt: "2026-12-17",
  },
  {
    id: "hildegard-of-bingen", name: "Hildegard of Bingen", lifespan: "1098–1179", era: "medieval",
    region: "europe", aliases: ["Hildegardis Bingensis", "Saint Hildegard"],
    sourceRef: "hildegard-epistolarium-40r", reviewedAt: "2026-12-17",
  },
  {
    id: "bonaventure", name: "Bonaventure", lifespan: "c. 1217–1274", era: "medieval",
    region: "europe", school: "Franciscan", aliases: ["Bonaventura", "John of Fidanza"],
    sourceRef: "bonaventure-itinerarium-vii-6", reviewedAt: "2026-12-17",
  },
  {
    id: "thomas-aquinas", name: "Thomas Aquinas", lifespan: "1225–1274", era: "medieval",
    region: "europe", school: "Scholasticism", aliases: ["Aquinas", "Doctor Angelicus"],
    sourceRef: "aquinas-summa-i-1-8", reviewedAt: "2026-12-17",
  },
  {
    id: "john-duns-scotus", name: "John Duns Scotus", lifespan: "c. 1266–1308", era: "medieval",
    region: "europe", school: "Franciscan", aliases: ["Duns Scotus", "Doctor Subtilis"],
    sourceRef: "scotus-ordinatio-i-1-4", reviewedAt: "2026-12-17",
  },
  {
    id: "william-of-ockham", name: "William of Ockham", lifespan: "c. 1287–1347", era: "medieval",
    region: "europe", school: "Franciscan", aliases: ["Ockham", "Doctor Invincibilis"],
    sourceRef: "ockham-sentences-i-27-2", reviewedAt: "2026-12-17",
  },
  {
    id: "meister-eckhart", name: "Meister Eckhart", lifespan: "c. 1260–1328", era: "medieval",
    region: "europe", school: "Dominican", aliases: ["Eckhart von Hochheim"],
    sourceRef: "eckhart-predigt-12", reviewedAt: "2026-12-17",
  },
  // Laic Europe (Dark Ages, Bright Thought)
  {
    id: "adelard-of-bath", name: "Adelard of Bath", lifespan: "c. 1080–c. 1152", era: "medieval",
    region: "europe", aliases: ["Adelardus Bathoniensis"],
    sourceRef: "adelard-quaestiones-naturales", reviewedAt: "2026-12-17",
  },
  {
    id: "william-of-conches", name: "William of Conches", lifespan: "c. 1090–c. 1154", era: "medieval",
    region: "europe", school: "Chartres", aliases: ["Guillaume de Conches"],
    sourceRef: "william-of-conches-philosophia-i-15", reviewedAt: "2026-12-17",
  },
  {
    id: "bernard-of-chartres", name: "Bernard of Chartres", lifespan: "d. c. 1130", era: "medieval",
    region: "europe", school: "Chartres", aliases: ["Bernardus Carnotensis"],
    sourceRef: "john-of-salisbury-metalogicon-iii-4", reviewedAt: "2026-12-17",
  },
  {
    id: "gerard-of-cremona", name: "Gerard of Cremona", lifespan: "c. 1114–1187", era: "medieval",
    region: "europe", aliases: ["Gerardus Cremonensis"],
    sourceRef: "gerard-of-cremona-almagest-translation", reviewedAt: "2026-12-17",
  },
  {
    id: "irnerius", name: "Irnerius", lifespan: "c. 1050–c. 1125", era: "medieval",
    region: "europe", aliases: ["Irnerius of Bologna", "Wernerius"],
    sourceRef: "irnerius-corpus-iuris-civilis-glosses", reviewedAt: "2026-12-17",
  },
  {
    id: "john-of-salisbury", name: "John of Salisbury", lifespan: "c. 1115–1180", era: "medieval",
    region: "europe", school: "Chartres", aliases: ["Johannes Sarisberiensis"],
    sourceRef: "john-of-salisbury-metalogicon-iii-4", reviewedAt: "2026-12-17",
  },
  {
    id: "dante", name: "Dante Alighieri", lifespan: "1265–1321", era: "medieval",
    region: "europe", aliases: ["Dante"], sourceRef: "dante-inferno-xxvi",
    reviewedAt: "2026-12-17",
  },
  {
    id: "marsilius-of-padua", name: "Marsilius of Padua", lifespan: "c. 1280–c. 1343", era: "medieval",
    region: "europe", aliases: ["Marsiglio dei Mainardini"],
    sourceRef: "marsilius-defensor-pacis-i-12", reviewedAt: "2026-12-17",
  },
  // No Europe (Dark Ages, Bright Thought)
  {
    id: "al-ghazali", name: "Al-Ghazali", lifespan: "1058–1111", era: "medieval",
    region: "islamic-golden-age", school: "Ash'arism and Sufism",
    aliases: ["Abu Hamid al-Ghazali", "Algazel"], sourceRef: "al-ghazali-munqidh",
    reviewedAt: "2026-12-17",
  },
  {
    id: "averroes", name: "Averroes", lifespan: "1126–1198", era: "medieval",
    region: "islamic-golden-age", school: "Peripatetic",
    aliases: ["Ibn Rushd", "Abu al-Walid Muhammad ibn Rushd"],
    sourceRef: "averroes-decisive-treatise", reviewedAt: "2026-12-17",
  },
  {
    id: "ibn-tufayl", name: "Ibn Tufayl", lifespan: "c. 1105–1185", era: "medieval",
    region: "islamic-golden-age", aliases: ["Abu Bakr Muhammad ibn Tufayl"],
    sourceRef: "ibn-tufayl-hayy-ibn-yaqzan", reviewedAt: "2026-12-17",
  },
  {
    id: "maimonides", name: "Maimonides", lifespan: "1138–1204", era: "medieval",
    region: "mediterranean", school: "Jewish philosophy",
    aliases: ["Moses ben Maimon", "Rambam"], sourceRef: "maimonides-mishneh-torah-yesodei-1-1",
    reviewedAt: "2026-12-17",
  },
  {
    id: "judah-halevi", name: "Judah Halevi", lifespan: "c. 1075–1141", era: "medieval",
    region: "mediterranean", aliases: ["Yehuda ha-Levi"], sourceRef: "halevi-kuzari-ii-36",
    reviewedAt: "2026-12-17",
  },
  {
    id: "ibn-khaldun", name: "Ibn Khaldun", lifespan: "1332–1406", era: "medieval",
    region: "islamic-golden-age", aliases: ["Abd al-Rahman ibn Khaldun"],
    sourceRef: "ibn-khaldun-muqaddimah", reviewedAt: "2026-12-17",
  },
  {
    id: "ramanuja", name: "Ramanuja", lifespan: "1017–1137", era: "medieval",
    region: "india", school: "Vishishtadvaita", aliases: ["Rāmānuja", "Sri Ramanuja"],
    sourceRef: "ramanuja-sri-bhashya-1-1-1", reviewedAt: "2026-12-17",
  },
  {
    id: "zhu-xi", name: "Zhu Xi", lifespan: "1130–1200", era: "medieval",
    region: "china", school: "Neo-Confucianism", aliases: ["Chu Hsi", "Zhu Yuanhui"],
    sourceRef: "zhu-xi-guan-shu-you-gan", reviewedAt: "2026-12-17",
  },
  {
    id: "zhou-dunyi", name: "Zhou Dunyi", lifespan: "1017–1073", era: "medieval",
    region: "china", aliases: ["Zhou Lianshu", "Zhou Maoshu"],
    sourceRef: "zhou-dunyi-taiji-tushuo", reviewedAt: "2026-12-17",
  },
  {
    id: "dogen", name: "Dogen", lifespan: "1200–1253", era: "medieval",
    school: "Zen Buddhism", aliases: ["Eihei Dogen", "Dōgen"],
    sourceRef: "dogen-shobogenzo-genjokoan", reviewedAt: "2026-12-17",
  },
  // The Humanists (Renaissance & Reformation)
  {
    id: "ficino", name: "Marsilio Ficino", lifespan: "1433–1499", era: "early-modern",
    region: "europe", school: "Platonism", aliases: ["Marsilius Ficinus"],
    sourceRef: "ficino-platonic-theology-iii-2-1", reviewedAt: "2026-12-17",
  },
  {
    id: "pico-della-mirandola", name: "Giovanni Pico della Mirandola", lifespan: "1463–1494",
    era: "early-modern", region: "europe", school: "Platonism",
    aliases: ["Pico della Mirandola", "Giovanni Pico"],
    sourceRef: "pico-oratio-de-hominis-dignitate", reviewedAt: "2026-12-17",
  },
  {
    id: "erasmus", name: "Erasmus", lifespan: "1466–1536", era: "early-modern",
    region: "europe", school: "Humanism", aliases: ["Desiderius Erasmus", "Erasmus of Rotterdam"],
    sourceRef: "erasmus-adagia-iv-i-1", reviewedAt: "2026-12-17",
  },
  {
    id: "thomas-more", name: "Thomas More", lifespan: "1478–1535", era: "early-modern",
    region: "europe", school: "Humanism", aliases: ["Saint Thomas More"],
    sourceRef: "paris-newsletter-1535", reviewedAt: "2026-12-17",
  },
  {
    id: "juan-luis-vives", name: "Juan Luis Vives", lifespan: "1493–1540", era: "early-modern",
    region: "europe", school: "Humanism", aliases: ["Joannes Ludovicus Vives"],
    sourceRef: "vives-exercitatio-linguae-latinae", reviewedAt: "2026-12-17",
  },
  {
    id: "montaigne", name: "Michel de Montaigne", lifespan: "1533–1592", era: "early-modern",
    region: "europe", school: "Skepticism", aliases: ["Michel Eyquem de Montaigne"],
    sourceRef: "montaigne-essais-ii-12", reviewedAt: "2026-12-17",
  },
  // The New Heavens (Renaissance & Reformation)
  {
    id: "copernicus", name: "Nicolaus Copernicus", lifespan: "1473–1543", era: "early-modern",
    region: "europe", school: "Renaissance astronomy",
    aliases: ["Copernicus", "Mikołaj Kopernik"], sourceRef: "copernicus-de-revolutionibus-i-10",
    reviewedAt: "2026-12-17",
  },
  {
    id: "tycho", name: "Tycho Brahe", lifespan: "1546–1601", era: "early-modern",
    region: "europe", school: "Renaissance astronomy", aliases: ["Tyge Brahe"],
    sourceRef: "tycho-astronomiae-instaurationes-mechanica", reviewedAt: "2026-12-17",
  },
  {
    id: "giordano-bruno", name: "Giordano Bruno", lifespan: "1548–1600", era: "early-modern",
    region: "europe", school: "Hermeticism and Platonism", aliases: ["Filippo Bruno", "Bruno"],
    sourceRef: "bruno-de-l-infinito-universo-e-mondi", reviewedAt: "2026-12-17",
  },
  {
    id: "telesio", name: "Bernardino Telesio", lifespan: "1509–1588", era: "early-modern",
    region: "europe", aliases: ["Telesio"], sourceRef: "telesio-de-rerum-natura",
    reviewedAt: "2026-12-17",
  },
  {
    id: "patrizi", name: "Francesco Patrizi", lifespan: "1529–1597", era: "early-modern",
    region: "europe", aliases: ["Franciscus Patricius", "Patrizi"],
    sourceRef: "patrizi-nova-de-universis-philosophia", reviewedAt: "2026-12-17",
  },
  {
    id: "kepler", name: "Johannes Kepler", lifespan: "1571–1630", era: "early-modern",
    region: "europe", school: "Renaissance astronomy", aliases: ["Kepler"],
    sourceRef: "kepler-letter-herwart-1605", reviewedAt: "2026-12-17",
  },
  {
    id: "galileo", name: "Galileo Galilei", lifespan: "1564–1642", era: "early-modern",
    region: "europe", school: "Copernicanism", aliases: ["Galileo"],
    sourceRef: "galileo-il-saggiatore", reviewedAt: "2026-12-17",
  },
  // Faith, Power & the City (Renaissance & Reformation)
  {
    id: "machiavelli", name: "Niccolò Machiavelli", lifespan: "1469–1527", era: "early-modern",
    region: "europe", aliases: ["Machiavelli"], sourceRef: "machiavelli-principe-17",
    reviewedAt: "2026-12-17",
  },
  {
    id: "luther", name: "Martin Luther", lifespan: "1483–1546", era: "early-modern",
    region: "europe", school: "Reformation", aliases: ["Luther"],
    sourceRef: "luther-von-der-freiheit-1520", reviewedAt: "2026-12-17",
  },
  {
    id: "calvin", name: "John Calvin", lifespan: "1509–1564", era: "early-modern",
    region: "europe", school: "Reformed theology", aliases: ["Jean Calvin", "Calvin"],
    sourceRef: "calvin-institutio-i-1-1", reviewedAt: "2026-12-17",
  },
  {
    id: "bodin", name: "Jean Bodin", lifespan: "1530–1596", era: "early-modern",
    region: "europe", aliases: ["Bodin"], sourceRef: "bodin-six-livres-i-8",
    reviewedAt: "2026-12-17",
  },
  {
    id: "suarez", name: "Francisco Suárez", lifespan: "1548–1617", era: "early-modern",
    region: "europe", school: "Scholasticism", aliases: ["Suárez"],
    sourceRef: "suarez-de-legibus", reviewedAt: "2026-12-17",
  },
  {
    id: "grotius", name: "Hugo Grotius", lifespan: "1583–1645", era: "early-modern",
    region: "europe", aliases: ["Grotius", "Hugo de Groot"],
    sourceRef: "grotius-de-iure-belli-ac-pacis-prolegomena-11", reviewedAt: "2026-12-17",
  },
  // The Rationalists (Enlightenment Salon)
  {
    id: "descartes", name: "René Descartes", lifespan: "1596–1650", era: "enlightenment",
    region: "europe", school: "Rationalism", aliases: ["Cartesius", "Descartes"],
    sourceRef: "descartes-discours-iv", reviewedAt: "2026-12-17",
  },
  {
    id: "spinoza", name: "Baruch Spinoza", lifespan: "1632–1677", era: "enlightenment",
    region: "europe", school: "Rationalism", aliases: ["Benedictus de Spinoza", "Spinoza"],
    sourceRef: "spinoza-ethica-v-23", reviewedAt: "2026-12-17",
  },
  {
    id: "leibniz", name: "Gottfried Wilhelm Leibniz", lifespan: "1646–1716", era: "enlightenment",
    region: "europe", school: "Rationalism", aliases: ["Leibniz"],
    sourceRef: "leibniz-monadology-32", reviewedAt: "2026-12-17",
  },
  {
    id: "malebranche", name: "Nicolas Malebranche", lifespan: "1638–1715", era: "enlightenment",
    region: "europe", school: "Rationalism", aliases: ["Malebranche"],
    sourceRef: "malebranche-recherche-iii-2-6", reviewedAt: "2026-12-17",
  },
  {
    id: "wolff", name: "Christian Wolff", lifespan: "1679–1754", era: "enlightenment",
    region: "europe", school: "Rationalism", aliases: ["Wolff"],
    sourceRef: "wolff-discursus-praeliminaris", reviewedAt: "2026-12-17",
  },
  // The Empiricists (Enlightenment Salon)
  {
    id: "bacon", name: "Francis Bacon", lifespan: "1561–1626", era: "early-modern",
    region: "europe", school: "Empiricism", aliases: ["Bacon", "Lord Verulam"],
    sourceRef: "bacon-novum-organum-i-3", reviewedAt: "2026-12-17",
  },
  {
    id: "locke", name: "John Locke", lifespan: "1632–1704", era: "enlightenment",
    region: "europe", school: "Empiricism", aliases: ["Locke"],
    sourceRef: "locke-essay-ii-1-2", reviewedAt: "2026-12-17",
  },
  {
    id: "berkeley", name: "George Berkeley", lifespan: "1685–1753", era: "enlightenment",
    region: "europe", school: "Empiricism", aliases: ["Berkeley", "Bishop Berkeley"],
    sourceRef: "berkeley-principles-3", reviewedAt: "2026-12-17",
  },
  {
    id: "hume", name: "David Hume", lifespan: "1711–1776", era: "enlightenment",
    region: "europe", school: "Empiricism", aliases: ["Hume"],
    sourceRef: "hume-enquiry-10", reviewedAt: "2026-12-17",
  },
  {
    id: "thomas-reid", name: "Thomas Reid", lifespan: "1710–1796", era: "enlightenment",
    region: "europe", school: "Common Sense", aliases: ["Reid"],
    sourceRef: "reid-inquiry-introduction-7", reviewedAt: "2026-12-17",
  },
  // The Salon (Enlightenment Salon)
  {
    id: "voltaire", name: "Voltaire", lifespan: "1694–1778", era: "enlightenment",
    region: "europe", aliases: ["François-Marie Arouet"],
    sourceRef: "voltaire-candide-30", reviewedAt: "2026-12-17",
  },
  {
    id: "rousseau", name: "Jean-Jacques Rousseau", lifespan: "1712–1778", era: "enlightenment",
    region: "europe", aliases: ["Rousseau"],
    sourceRef: "rousseau-du-contrat-social-i-1", reviewedAt: "2026-12-17",
  },
  {
    id: "montesquieu", name: "Montesquieu", lifespan: "1689–1755", era: "enlightenment",
    region: "europe", aliases: ["Charles-Louis de Secondat", "Baron de Montesquieu"],
    sourceRef: "montesquieu-de-l-esprit-des-lois-xi-6", reviewedAt: "2026-12-17",
  },
  {
    id: "diderot", name: "Denis Diderot", lifespan: "1713–1784", era: "enlightenment",
    region: "europe", aliases: ["Diderot"], sourceRef: "diderot-pensees-philosophiques",
    reviewedAt: "2026-12-17",
  },
  {
    id: "condorcet", name: "Nicolas de Condorcet", lifespan: "1743–1794", era: "enlightenment",
    region: "europe", aliases: ["Marquis de Condorcet", "Condorcet"],
    sourceRef: "condorcet-esquisse", reviewedAt: "2026-12-17",
  },
  {
    id: "du-chatelet", name: "Émilie du Châtelet", lifespan: "1706–1749", era: "enlightenment",
    region: "europe", aliases: ["Gabrielle Émilie Le Tonnelier de Breteuil"],
    sourceRef: "du-chatelet-institutions-de-physique", reviewedAt: "2026-12-17",
  },
  {
    id: "wollstonecraft", name: "Mary Wollstonecraft", lifespan: "1759–1797", era: "enlightenment",
    region: "europe", aliases: ["Wollstonecraft"],
    sourceRef: "wollstonecraft-vindication", reviewedAt: "2026-12-17",
  },
  // The Critical Turn (Enlightenment Salon)
  {
    id: "kant", name: "Immanuel Kant", lifespan: "1724–1804", era: "enlightenment",
    region: "europe", school: "German Idealism", aliases: ["Kant"],
    sourceRef: "kant-kritik-praktische-vernunft", reviewedAt: "2026-12-17",
  },
  {
    id: "hamann", name: "Johann Georg Hamann", lifespan: "1730–1788", era: "enlightenment",
    region: "europe", aliases: ["Hamann", "the Magus of the North"],
    sourceRef: "hamann-aesthetica-in-nuce", reviewedAt: "2026-12-17",
  },
  {
    id: "herder", name: "Johann Gottfried Herder", lifespan: "1744–1803", era: "enlightenment",
    region: "europe", aliases: ["Herder"], sourceRef: "herder-ideen-zur-philosophie",
    reviewedAt: "2026-12-17",
  },
  {
    id: "mendelssohn", name: "Moses Mendelssohn", lifespan: "1729–1786", era: "enlightenment",
    region: "europe", school: "Jewish Enlightenment", aliases: ["Mendelssohn"],
    sourceRef: "mendelssohn-jerusalem", reviewedAt: "2026-12-17",
  },
  {
    id: "lessing", name: "Gotthold Ephraim Lessing", lifespan: "1729–1781", era: "enlightenment",
    region: "europe", aliases: ["Lessing"], sourceRef: "lessing-eine-duplik",
    reviewedAt: "2026-12-17",
  },
  {
    id: "fichte", name: "Johann Gottlieb Fichte", lifespan: "1762–1814", era: "enlightenment",
    region: "europe", school: "German Idealism", aliases: ["Fichte"],
    sourceRef: "fichte-wissenschaftslehre-1794", reviewedAt: "2026-12-17",
  },
  // German Idealism & Its Shadow (The Long 19th Century)
  {
    id: "schelling", name: "Friedrich Wilhelm Joseph Schelling", lifespan: "1775–1854",
    era: "enlightenment", region: "europe", school: "German Idealism",
    aliases: ["Schelling"], sourceRef: "schelling-ideen-zu-einer-philosophie", reviewedAt: "2026-12-17",
  },
  {
    id: "hegel", name: "Georg Wilhelm Friedrich Hegel", lifespan: "1770–1831",
    era: "enlightenment", region: "europe", school: "German Idealism",
    aliases: ["Hegel"], sourceRef: "hegel-grundlinien-rechtsphilosophie", reviewedAt: "2026-12-17",
  },
  {
    id: "schopenhauer", name: "Arthur Schopenhauer", lifespan: "1788–1860",
    era: "enlightenment", region: "europe", school: "Pessimism",
    aliases: ["Schopenhauer"], sourceRef: "schopenhauer-die-welt-als-wille-i-1",
    reviewedAt: "2026-12-17",
  },
  {
    id: "feuerbach", name: "Ludwig Feuerbach", lifespan: "1804–1872", era: "enlightenment",
    region: "europe", school: "Left Hegelianism", aliases: ["Feuerbach"],
    sourceRef: "feuerbach-die-naturwissenschaft", reviewedAt: "2026-12-17",
  },
  {
    id: "kierkegaard", name: "Søren Kierkegaard", lifespan: "1813–1855", era: "enlightenment",
    region: "europe", school: "Existentialism", aliases: ["Kierkegaard"],
    sourceRef: "kierkegaard-journalen-1843", reviewedAt: "2026-12-17",
  },
  // Masters of Suspicion (The Long 19th Century)
  {
    id: "marx", name: "Karl Marx", lifespan: "1818–1883", era: "modern", region: "europe",
    school: "Marxism", aliases: ["Marx"], sourceRef: "marx-thesen-uber-feuerbach",
    reviewedAt: "2026-12-17",
  },
  {
    id: "engels", name: "Friedrich Engels", lifespan: "1820–1895", era: "modern",
    region: "europe", school: "Marxism", aliases: ["Engels"],
    sourceRef: "engels-herr-eugen-duhring", reviewedAt: "2026-12-17",
  },
  {
    id: "nietzsche", name: "Friedrich Nietzsche", lifespan: "1844–1900", era: "modern",
    region: "europe", school: "Vitalism", aliases: ["Nietzsche"],
    sourceRef: "nietzsche-frohliche-wissenschaft-125", reviewedAt: "2026-12-17",
  },
  {
    id: "stirner", name: "Max Stirner", lifespan: "1806–1856", era: "modern", region: "europe",
    school: "Egoism", aliases: ["Johann Kaspar Schmidt"], sourceRef: "stirner-der-einzige-und-sein-eigentum",
    reviewedAt: "2026-12-17",
  },
  {
    id: "proudhon", name: "Pierre-Joseph Proudhon", lifespan: "1809–1865", era: "modern",
    region: "europe", school: "Anarchism", aliases: ["Proudhon"],
    sourceRef: "proudhon-qu-est-ce-que-la-propriete", reviewedAt: "2026-12-17",
  },
  {
    id: "bakunin", name: "Mikhail Bakunin", lifespan: "1814–1876", era: "modern",
    region: "europe", school: "Anarchism", aliases: ["Bakunin"],
    sourceRef: "bakunin-reaktion-in-deutschland", reviewedAt: "2026-12-17",
  },
  {
    id: "sorel", name: "Georges Sorel", lifespan: "1847–1922", era: "modern", region: "europe",
    school: "Syndicalism", aliases: ["Sorel"], sourceRef: "sorel-reflexions-sur-la-violence",
    reviewedAt: "2026-12-17",
  },
  // Useful Minds (The Long 19th Century)
  {
    id: "bentham", name: "Jeremy Bentham", lifespan: "1748–1832", era: "modern",
    region: "europe", school: "Utilitarianism", aliases: ["Bentham"],
    sourceRef: "bentham-fragment-on-government", reviewedAt: "2026-12-17",
  },
  {
    id: "john-stuart-mill", name: "John Stuart Mill", lifespan: "1806–1873", era: "modern",
    region: "europe", school: "Liberalism", aliases: ["J. S. Mill", "Mill"],
    sourceRef: "mill-on-liberty", reviewedAt: "2026-12-17",
  },
  {
    id: "comte", name: "Auguste Comte", lifespan: "1798–1857", era: "modern",
    region: "europe", school: "Positivism", aliases: ["Comte"],
    sourceRef: "comte-cours-de-philosophie-positive", reviewedAt: "2026-12-17",
  },
  {
    id: "spencer", name: "Herbert Spencer", lifespan: "1820–1903", era: "modern",
    region: "europe", school: "Evolutionism", aliases: ["Spencer"],
    sourceRef: "spencer-principles-of-biology", reviewedAt: "2026-12-17",
  },
  {
    id: "peirce", name: "Charles Sanders Peirce", lifespan: "1839–1914", era: "modern",
    school: "Pragmatism", aliases: ["C. S. Peirce", "Peirce"],
    sourceRef: "peirce-how-to-make-ideas-clear", reviewedAt: "2026-12-17",
  },
  {
    id: "william-james", name: "William James", lifespan: "1842–1910", era: "modern",
    school: "Pragmatism", aliases: ["James"],
    sourceRef: "james-pragmatism", reviewedAt: "2026-12-17",
  },
  {
    id: "dewey", name: "John Dewey", lifespan: "1859–1952", era: "modern",
    school: "Pragmatism", aliases: ["Dewey"], sourceRef: "dewey-democracy-and-education",
    reviewedAt: "2026-12-17",
  },
  // The Linguistic Turn (The 20th Century)
  {
    id: "frege", name: "Gottlob Frege", lifespan: "1848–1925", era: "modern",
    region: "europe", school: "Logicism", aliases: ["Frege"],
    sourceRef: "frege-uber-begriff-und-gegenstand", reviewedAt: "2026-12-17",
  },
  {
    id: "russell", name: "Bertrand Russell", lifespan: "1872–1970", era: "modern",
    region: "europe", school: "Analytic philosophy", aliases: ["Russell"],
    sourceRef: "russell-philosophy-of-logical-atomism", reviewedAt: "2026-12-17",
  },
  {
    id: "wittgenstein", name: "Ludwig Wittgenstein", lifespan: "1889–1951", era: "modern",
    region: "europe", school: "Analytic philosophy", aliases: ["Wittgenstein"],
    sourceRef: "wittgenstein-tractatus-5-6", reviewedAt: "2026-12-17",
  },
  {
    id: "carnap", name: "Rudolf Carnap", lifespan: "1891–1970", era: "modern",
    region: "europe", school: "Logical positivism", aliases: ["Carnap"],
    sourceRef: "carnap-logical-syntax", reviewedAt: "2026-12-17",
  },
  {
    id: "quine", name: "Willard Van Orman Quine", lifespan: "1908–2000", era: "modern",
    school: "Analytic philosophy", aliases: ["W. V. O. Quine", "Quine"],
    sourceRef: "quine-two-dogmas", reviewedAt: "2026-12-17",
  },
  {
    id: "austin", name: "J. L. Austin", lifespan: "1911–1960", era: "modern",
    region: "europe", school: "Ordinary language philosophy", aliases: ["John Langshaw Austin"],
    sourceRef: "austin-how-to-do-things-with-words", reviewedAt: "2026-12-17",
  },
  {
    id: "kripke", name: "Saul Kripke", lifespan: "1940–2022", era: "modern",
    school: "Analytic philosophy", aliases: ["Kripke"], sourceRef: "kripke-naming-and-necessity",
    reviewedAt: "2026-12-17",
  },
  {
    id: "pyrrho", name: "Pyrrho", lifespan: "c. 360–270 BCE", era: "ancient-greece",
    region: "mediterranean", school: "Pyrrhonian scepticism", aliases: ["Pyrrhon", "Pyrrho of Elis"],
    articleSlug: "pyrrho", sourceRef: "diogenes-laertius-ix-61", reviewedAt: "2026-12-20",
  },
  {
    id: "sextus-empiricus", name: "Sextus Empiricus", lifespan: "c. 160–210 CE", era: "rome",
    region: "mediterranean", school: "Pyrrhonian scepticism", aliases: ["Sextus"],
    articleSlug: "sextus-empiricus", sourceRef: "sextus-outlines-i", reviewedAt: "2026-12-20",
  },
  {
    id: "christine-de-pizan", name: "Christine de Pizan", lifespan: "1364–1430", era: "medieval",
    region: "europe", aliases: ["Christine de Pisan"], articleSlug: "christine-de-pizan",
    sourceRef: "christine-de-pizan-cite-des-dames", reviewedAt: "2026-12-20",
  },
  {
    id: "margaret-cavendish", name: "Margaret Cavendish", lifespan: "1623–1673", era: "early-modern",
    region: "europe", aliases: ["Duchess of Newcastle"], articleSlug: "margaret-cavendish",
    sourceRef: "cavendish-observations-upon-experimental-philosophy", reviewedAt: "2026-12-20",
  },
  {
    id: "mary-astell", name: "Mary Astell", lifespan: "1666–1731", era: "enlightenment",
    region: "europe", aliases: ["Mary Astell"], articleSlug: "mary-astell",
    sourceRef: "astell-some-reflections-upon-marriage", reviewedAt: "2026-12-20",
  },
  {
    id: "sor-juana", name: "Sor Juana Inés de la Cruz", lifespan: "1648–1695", era: "early-modern",
    region: "global", aliases: ["Juana Inés de Asbaje"], articleSlug: "sor-juana",
    sourceRef: "sor-juana-respuesta-a-sor-filotea", reviewedAt: "2026-12-20",
  },
  {
    id: "turing", name: "Alan Turing", lifespan: "1912–1954", era: "modern", region: "europe",
    aliases: ["Alan Mathison Turing"], articleSlug: "turing",
    sourceRef: "turing-computing-machinery-and-intelligence", reviewedAt: "2026-12-20",
  },
  {
    id: "putnam", name: "Hilary Putnam", lifespan: "1926–2016", era: "modern",
    aliases: ["Hilary Whitehall Putnam"], articleSlug: "putnam",
    sourceRef: "putnam-the-meaning-of-meaning", reviewedAt: "2026-12-20",
  },
  {
    id: "searle", name: "John Searle", lifespan: "1932–", era: "modern",
    aliases: ["John Rogers Searle"], articleSlug: "searle",
    sourceRef: "searle-minds-brains-and-programs", reviewedAt: "2026-12-20",
  },
  {
    id: "dennett", name: "Daniel Dennett", lifespan: "1942–2024", era: "modern",
    aliases: ["Daniel C. Dennett"], articleSlug: "dennett",
    sourceRef: "dennett-darwins-dangerous-idea", reviewedAt: "2026-12-20",
  },
  {
    id: "nagel", name: "Thomas Nagel", lifespan: "1937–", era: "modern",
    aliases: ["Thomas Nagel"], articleSlug: "nagel",
    sourceRef: "nagel-what-is-it-like-to-be-a-bat", reviewedAt: "2026-12-20",
  },
  {
    id: "chalmers", name: "David Chalmers", lifespan: "1966–", era: "modern",
    aliases: ["David J. Chalmers"], articleSlug: "chalmers",
    sourceRef: "chalmers-facing-up-to-the-problem-of-consciousness", reviewedAt: "2026-12-20",
  },
  {
    id: "andy-clark", name: "Andy Clark", lifespan: "1957–", era: "modern", region: "europe",
    aliases: ["Andrew Clark"], articleSlug: "andy-clark",
    sourceRef: "clark-chalmers-the-extended-mind", reviewedAt: "2026-12-20",
  },
  {
    id: "rawls", name: "John Rawls", lifespan: "1921–2002", era: "modern",
    aliases: ["John Bordley Rawls"], articleSlug: "rawls",
    sourceRef: "rawls-a-theory-of-justice", reviewedAt: "2026-12-20",
  },
  {
    id: "nozick", name: "Robert Nozick", lifespan: "1938–2002", era: "modern",
    aliases: ["Robert Nozick"], articleSlug: "nozick",
    sourceRef: "nozick-anarchy-state-and-utopia", reviewedAt: "2026-12-20",
  },
  {
    id: "arendt", name: "Hannah Arendt", lifespan: "1906–1975", era: "modern",
    aliases: ["Hannah Arendt"], articleSlug: "arendt",
    sourceRef: "arendt-eichmann-in-jerusalem", reviewedAt: "2026-12-20",
  },
  {
    id: "fanon", name: "Frantz Fanon", lifespan: "1925–1961", era: "modern", region: "global",
    aliases: ["Frantz Omar Fanon"], articleSlug: "fanon",
    sourceRef: "fanon-les-damnes-de-la-terre", reviewedAt: "2026-12-20",
  },
  {
    id: "bell-hooks", name: "bell hooks", lifespan: "1952–2021", era: "modern",
    aliases: ["Gloria Jean Watkins"], articleSlug: "bell-hooks",
    sourceRef: "hooks-feminism-is-for-everybody", reviewedAt: "2026-12-20",
  },
  {
    id: "judith-butler", name: "Judith Butler", lifespan: "1956–", era: "modern",
    aliases: ["Judith Pamela Butler"], articleSlug: "judith-butler",
    sourceRef: "butler-gender-trouble", reviewedAt: "2026-12-20",
  },
  {
    id: "iris-marion-young", name: "Iris Marion Young", lifespan: "1949–2006", era: "modern",
    aliases: ["Iris Young"], articleSlug: "iris-marion-young",
    sourceRef: "young-justice-and-the-politics-of-difference", reviewedAt: "2026-12-20",
  },
  {
    id: "sen", name: "Amartya Sen", lifespan: "1933–", era: "modern", region: "global",
    aliases: ["Amartya Kumar Sen"], articleSlug: "sen",
    sourceRef: "sen-development-as-freedom", reviewedAt: "2026-12-20",
  },
  {
    id: "nussbaum", name: "Martha Nussbaum", lifespan: "1947–", era: "modern",
    aliases: ["Martha C. Nussbaum"], articleSlug: "nussbaum",
    sourceRef: "nussbaum-creating-capabilities", reviewedAt: "2026-12-20",
  },
  {
    id: "charles-mills", name: "Charles W. Mills", lifespan: "1951–2021", era: "modern", region: "global",
    aliases: ["Charles Wade Mills"], articleSlug: "charles-mills",
    sourceRef: "mills-the-racial-contract", reviewedAt: "2026-12-20",
  },
  {
    id: "anton-wilhelm-amo", name: "Anton Wilhelm Amo", lifespan: "c. 1703–1759", era: "early-modern",
    region: "europe", aliases: ["Antonius Guilielmus Amo Afer"], articleSlug: "anton-wilhelm-amo",
    sourceRef: "amo-de-jure-maurorum-in-europa", reviewedAt: "2026-12-20",
  },
  {
    id: "nkrumah", name: "Kwame Nkrumah", lifespan: "1909–1972", era: "modern", region: "global",
    aliases: ["Kwame Nkrumah"], articleSlug: "nkrumah",
    sourceRef: "nkrumah-neo-colonialism", reviewedAt: "2026-12-20",
  },
  {
    id: "senghor", name: "Léopold Sédar Senghor", lifespan: "1906–2001", era: "modern", region: "global",
    aliases: ["Léopold Senghor"], articleSlug: "senghor",
    sourceRef: "senghor-liberte-i-negritude", reviewedAt: "2026-12-20",
  },
  {
    id: "dussel", name: "Enrique Dussel", lifespan: "1934–2023", era: "modern", region: "global",
    aliases: ["Enrique D. Dussel"], articleSlug: "dussel",
    sourceRef: "dussel-filosofia-de-la-liberacion", reviewedAt: "2026-12-20",
  },
  {
    id: "zea", name: "Leopoldo Zea", lifespan: "1919–2019", era: "modern", region: "global",
    aliases: ["Leopoldo Zea Aguilar"], articleSlug: "zea",
    sourceRef: "zea-filosofia-americana-como-filosofia-sin-mas", reviewedAt: "2026-12-20",
  },
  {
    id: "gloria-anzaldua", name: "Gloria Anzaldúa", lifespan: "1942–2004", era: "modern", region: "global",
    aliases: ["Gloria Evangelina Anzaldúa"], articleSlug: "gloria-anzaldua",
    sourceRef: "anzaldua-borderlands", reviewedAt: "2026-12-20",
  },
  {
    id: "nishida-kitaro", name: "Nishida Kitarō", lifespan: "1870–1945", era: "modern", region: "global",
    aliases: ["Nishida Kitaro"], articleSlug: "nishida-kitaro",
    sourceRef: "nishida-zen-no-kenkyu", reviewedAt: "2026-12-20",
  },
  {
    id: "tanabe-hajime", name: "Tanabe Hajime", lifespan: "1885–1962", era: "modern", region: "global",
    aliases: ["Tanabe Hajime"], articleSlug: "tanabe-hajime",
    sourceRef: "tanabe-philosophy-as-metanoetics", reviewedAt: "2026-12-20",
  },
  {
    id: "nishitani-keiji", name: "Nishitani Keiji", lifespan: "1900–1990", era: "modern", region: "global",
    aliases: ["Nishitani Keiji"], articleSlug: "nishitani-keiji",
    sourceRef: "nishitani-religion-and-nothingness", reviewedAt: "2026-12-20",
  },
  {
    id: "sri-aurobindo", name: "Sri Aurobindo", lifespan: "1872–1950", era: "modern", region: "india",
    aliases: ["Aurobindo Ghose"], articleSlug: "sri-aurobindo",
    sourceRef: "aurobindo-the-synthesis-of-yoga", reviewedAt: "2026-12-20",
  },
  {
    id: "radhakrishnan", name: "Sarvepalli Radhakrishnan", lifespan: "1888–1975", era: "modern", region: "india",
    aliases: ["S. Radhakrishnan"], articleSlug: "radhakrishnan",
    sourceRef: "radhakrishnan-the-hindu-view-of-life", reviewedAt: "2026-12-20",
  },
  {
    id: "ambedkar", name: "B. R. Ambedkar", lifespan: "1891–1956", era: "modern", region: "india",
    aliases: ["Bhimrao Ramji Ambedkar"], articleSlug: "ambedkar",
    sourceRef: "ambedkar-annihilation-of-caste", reviewedAt: "2026-12-20",
  },
  {
    id: "muhammad-iqbal", name: "Muhammad Iqbal", lifespan: "1877–1938", era: "modern", region: "india",
    aliases: ["Allama Iqbal"], articleSlug: "muhammad-iqbal",
    sourceRef: "iqbal-reconstruction-of-religious-thought", reviewedAt: "2026-12-20",
  },
  {
    id: "al-afghani", name: "Jamal al-Din al-Afghani", lifespan: "1838–1897", era: "modern", region: "global",
    aliases: ["Sayyid Jamal al-Din al-Afghani"], articleSlug: "al-afghani",
    sourceRef: "al-afghani-al-urwa-al-wuthqa", reviewedAt: "2026-12-20",
  },
].map((p) => PersonSchema.parse(p));

export function getPerson(id: string): Person | undefined {
  return people.find((p) => p.id === id);
}
