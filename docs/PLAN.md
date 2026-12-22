# The Scholar's Library — Expanded Product & Delivery Plan

Companion to `.stitch/SITE.md` (constitution), `DESIGN.md` (visual contract), and `docs/adr/`.
Phase 0 — planning and design — is complete.

---

## 0. Confirmed owner decisions

| Decision | Value | Consequence |
| --- | --- | --- |
| Product name | The Scholar's Library | Replaces "Guess the Quote" everywhere |
| Verse Relay | 4 players, fixed for Phase 1 | No 8-player expansion until Phase 3 |
| Mind map | Interactive, explorable graph | Custom SVG canvas with deterministic force layout, node → article links (ADR-0018)
| Atlas entries | Long-form articles | MDX with validated frontmatter (ADR-0007) |
| Access | Hybrid | Open summaries, gameplay-unlocked deep notes (ADR-0009) |
| More content | Owner will supply campaigns/scenarios | Data-driven registry, no engine rewrite (ADR-0010) |
| Asian Thought | One campaign with 3 scenarios: Hundred Schools, Indian Upanishads, The Long Bridge | First owner-supplied content; designed now, implemented in Phase 2 |
| Dark Ages, Bright Thought | 500–1400, four scenarios: The Morning of Night (500–900), Christian Philosophers, Laic Europe and No Europe (all 1000–1400) | Rosters **approved**; replaces the Medieval & Scholastic placeholder |
| Accuracy notes | Binding rules: caveats, verified flags, aliases, one-article-per-entity, orientation-only geography, source criticism as play | ADR-0012, §3.8 |
| Campaign set #3 | 8 more campaigns approved: 5 chronological + 3 thematic, 27 new scenarios | §3.9 |
| Modern works | Rights-clearance layer alongside accuracy; relay passages restricted to cleared texts | ADR-0013 |
| The Collage Desk | Free creative mode: shuffled deck of verified-library cards, local save + export, no scoring | ADR-0014, §11 |

---

## 1. Vision & product shape

> **One sentence:** A library where you can read about a thinker, trace their influence on a map,
> then prove you know them by playing a scenario — with a four-player verse race for the finish.

Three surfaces, one content spine:

| Surface | What it does | Value |
| --- | --- | --- |
| **The Library** (game) | Scenario campaigns: identify the thinker behind a quote, fact or proof. | Teaching through play; stars, streaks, hints, collectibles. |
| **The Atlas** (reference) | Long-form thinker and idea articles, plus an interactive mind map. | Serious browsable resource; search, cross-links, primary-source notes. |
| **Verse Relay** (social) | Four-player real-time next-verse guessing. | Party-game replayability that pulls people into the other two surfaces. |
| **The Collage Desk** (creative) | Draw random cards from a shuffled deck and arrange them into a thought or poem. | An unscored, untimed break from the quizzes; details in §11. |

The loop: play a scenario → unlock deep article notes and quote sets → read and trace the mind map →
return to play with more context. The atlas is **never blank** for a visitor; deeper material is a
reward, not a wall.

### Player journeys

- **Reader:** hub → The Atlas → Pythagoras article (summary open) → "Trace in the mind map" →
  follow an edge to "The Arche" → "Open in campaign" → King of Elements.
- **Player:** hub → Ancient Greece → The Geometer's Court → eight rounds → stars → deeper notes on
  Archimedes unlock.
- **Host:** Verse Relay → create room → four seats → invite link → ready → eight rounds → results.
- **Owner (content):** sends a new campaign/scenario → registry entry + MDX/quote files → integrity
  tests → live without engine changes.

---

## 2. Campaign architecture

A **campaign** is a container (era/theme). A **scenario** is one playable mission inside it. Both are
declared in `lib/campaign/registry.ts` (ADR-0010):

```ts
interface ScenarioDef {
  id: string;                 // stable kebab-case slug, used in URL + unlock records
  campaignId: string;
  title: string;
  subtitle: string;
  roster: string[];           // thinker/person ids
  quotePool: string[];        // ids from lib/content/quotes
  kinds: QuestionKind[];
  rounds: number;
  timePerRound: number;       // seconds
  periodStart?: number;       // CE year, shown in HUD and driving the map period filter
  periodEnd?: number;
  hintTokens: number;
  unlocks: string[];          // deep article block ids granted at 2+ stars
  collectibles: string[];     // sidebar chips
}
```

Routing is generic: `app/campaign/[scenario]/page.tsx` reads the registry, so adding a scenario
never touches page code. The registry integrity test verifies unique ids, resolvable roster ids,
non-empty pools, and valid unlock targets.

### Owner-supplied content workflow

1. Owner sends campaign name + scenarios + rosters (as they have done here).
2. Create registry entries and verify each attribution against a source note.
3. Add quotes with caveats; add or extend long-form articles for any new thinker/idea.
4. Add graph edges derived from article `related` links.
5. Run content integrity + unlock tests; ship.

---

## 3. Phase 1 campaigns & scenarios

### 3.1 Ancient Greece — The King of Elements (philosophy)

The first-principle tournament. Eight rounds, 20s each, four options. Roster: Heraclitus,
Anaximenes, Thales, Anaximander, Aristotle (+ Pythagoras as the sixth collectible). Framed as
*"from the first elements to the first system"* so Aristotle's later date is honest.

| # | Quote (short form) | Answer | Caveat shown on reveal |
| --- | --- | --- | --- |
| 1 | "All things are water." | Thales | Reported by Aristotle, *Metaphysics* A. |
| 2 | "The boundless is the first principle." | Anaximander | Aristotle, *Physics*; fragment via Simplicius. |
| 3 | "Air is the first principle." | Anaximenes | Reported by Aristotle/Theophrastus. |
| 4 | "Everything is number." | Pythagoras | Reported by Aristotle, *Metaphysics* A. |
| 5 | "You cannot step twice into the same river." | Heraclitus | Via Plato's *Cratylus*. |
| 6 | "The way up and the way down is one and the same." | Heraclitus | Fragment 60, via Hippolytus. |
| 7 | "Man is by nature a political animal." | Aristotle | *Politics* I.2. |
| 8 | "Happiness is an activity of soul in accordance with virtue." | Aristotle | *Nicomachean Ethics* I.7. |

### 3.2 Ancient Greece — The Geometer's Court (mathematics)

Roster supplied: **Pythagoras, Aristotle, Thales, Eudoxus, Archimedes, Euclid**. Collectible chips:
golden ratio, method of exhaustion, the Elements, sphere & cylinder, theory of proportions.

| Prompt | Answer | Note |
| --- | --- | --- |
| "Everything is number." | Pythagoras | Reported by Aristotle; number as arche. |
| "The first principle is water." | Thales | Also credited with geometry in Egypt (via Herodotus). |
| "Equal ratios: a relation of size between magnitudes." | Eudoxus | Definition preserved in Euclid, *Elements* V. |
| "The method of exhaustion" | Eudoxus / Archimedes | Eudoxus originates the lemma; Archimedes perfects it — accept both, teach the distinction. |
| "A straight line falling on two lines..." (parallel postulate) | Euclid | *Elements* I, postulates. |
| "Extreme and mean ratio" (golden ratio) | Euclid | *Elements* II.11 / VI.30. |
| "Give me a place to stand and I will move the Earth." | Archimedes | Attributed by Pappus, not a surviving writing. |
| "Quantity is discrete or continuous." | Aristotle | *Categories* 6; the philosopher classifies the mathematician's objects. |

### 3.3 Ancient Greece — The Measure of the World (natural discovery)

Roster supplied: **Aristotle, Eratosthenes, Claudius Ptolemy**, plus others. Suggested additions
(marked as optional): Anaximander (first map), Theophrastus (botany), Hipparchus (star catalogue /
precession), Herodotus (geography), Strabo, Galen, Dioscorides.

| Prompt | Answer | Note |
| --- | --- | --- |
| Measuring Earth's circumference from the sun's angle at Syene and Alexandria | Eratosthenes | Preserved by Cleomedes; remarkably close estimate. |
| *Almagest* and the geocentric system | Claudius Ptolemy | Ptolemy of Alexandria, c. 150 CE — not the dynasty. |
| Geocentrism and classifying living things | Aristotle | *Physics* VIII / *History of Animals*. |
| The first map of the known world | Anaximander | Fragment reported by later geographers. |
| *Historia Plantarum* | Theophrastus | Aristotle's successor at the Lyceum. |
| A catalogue of fixed stars and the discovery of precession | Hipparchus | Reported by Ptolemy. |

### 3.4 Rome — Politicizing Philosophizing

Roster supplied: **Cicero, Marcus Aurelius, Seneca, Epictetus**. Optional additions: Cato the
Elder, Lucretius, Horace, Virgil, Plotinus, Boethius. Collectible role chips: senator, emperor,
tutor, advisor.

| Prompt | Answer | Note |
| --- | --- | --- |
| "The safety of the people is the highest law." | Cicero | *De Legibus* III; note the Roman law context. |
| "Some things are in our control and others are not." | Epictetus | *Enchiridion* 1; former slave, teacher of Stoic discipline. |
| "The impediment to action advances action." | Marcus Aurelius | *Meditations* 4.49; emperor-philosopher. |
| "It is not that we have a short time to live, but that we waste much of it." | Seneca | *De Brevitate Vitae*; paraphrase flagged. |
| "O tempora, o mores!" | Cicero | *In Catilinam* I. |
| "Wherever there is a human being, there is a chance for kindness." | Seneca | *De Beneficiis*; paraphrase flagged. |

### 3.5 Asian Thought (owner-supplied campaign #1)

**CONFIRMED:** one campaign, three scenarios. Campaign id `asian-thought`; scenario ids
`hundred-schools`, `upanishads`, `long-bridge`. Titles: *Hundred Schools of Thought*,
*Indian Upanishads*, *The Long Bridge*. These are the first entries added through the
owner-supplied content workflow in §2 and are fully designed.

**Status:** all three scenarios are **playable** (8 verified quotes each; person records, plus a
`works` record for Huangdi Neijing). Asian Thought is the first owner-supplied campaign to be
fully implemented.

#### Scenario A — Hundred Schools of Thought

Roster: **Mozi, Confucius, Mencius, Li Kui, Laozi, Huangdi Neijing**. Collectible chips: ren
(humaneness), jian ai (universal love), wu wei, fa (law), yin-yang & the five phases, the Inner Canon.

| Prompt | Answer | Note |
| --- | --- | --- |
| "Lead with virtue and ritual, not laws and punishment." | Confucius | *Analects* 2.3; paraphrase flagged. |
| "Impartial care for all — condemn aggressive war." | Mozi | *Jian ai* / *Fei Gong*; the Mohist challenge to Confucian graded love. |
| "The people are of supreme importance; the ruler least." | Mencius | *Mencius* 7B14; human nature is good. |
| "The Canon of Laws (Fajing)" | Li Kui | Legalist codifier in Wei; reports survive in later Han sources, so flag as reported. |
| "The way that can be spoken is not the constant way." | Laozi | *Dao De Jing* 1; also `wu wei` for a second round. |
| "Which work?" — a medical classic grounding yin-yang and the five phases | Huangdi Neijing | **A text, not a person.** Compiled over centuries and attributed to the Yellow Emperor. |

**Modeling note:** `Huangdi Neijing` is registered as a **work** node and a `which-work` question,
not as a thinker. It is the first scenario to use the `which-work` question kind in a round plan.
`Konada` is recorded as an accepted alias for **Kanada** (Kaṇāda) in the answer-matching config.

#### Scenario B — Indian Upanishads

Roster: **Uddalaka Aruni, Yajnavalkya, Kanada (Kaṇāda), Gautama Buddha, Nagarjuna, Adi Shankara**.
Collectible chips: tat tvam asi, neti neti, atoms (anu), emptiness (sunyata), Brahman, the middle way.

| Prompt | Answer | Note |
| --- | --- | --- |
| "That thou art" — taught to Svetaketu | Uddalaka Aruni | *Chandogya Upanishad* 6; dialogue, not a treatise. |
| "Not this, not that" | Yajnavalkya | *Brihadaranyaka Upanishad*; the debate at Janaka's court. |
| "Ultimate particulars are atoms; reality is enumerated by categories." | Kanada | *Vaisheshika Sutra*; `padarthas` and `anu`. |
| "All conditioned things are impermanent." | Gautama Buddha | Oral tradition fixed in later canons; flag as received text. |
| "Whatever is dependently arisen, that is emptiness." | Nagarjuna | *Mulamadhyamakakarika* 24.18; Madhyamaka. |
| "Brahman alone is real; the self is nothing other than Brahman." | Adi Shankara | Advaita Vedanta; the popular verse form is of disputed attribution — flag it. |

#### Scenario C — The Long Bridge

Roster: **Zarathustra, Hypatia, Al-Farabi, Avicenna**. Collectible chips: asha & druj, the virtuous
city, the Necessary Existent, the Second Teacher, the floating man, the Canon of Medicine.
Frame: how Greek thought passed through late antiquity into the Islamic Golden Age and on to
medieval scholasticism.

| Prompt | Answer | Note |
| --- | --- | --- |
| "Good thoughts, good words, good deeds" / the choice between asha and druj | Zarathustra | Gathas are oral and their dating is debated; flag as received formula. |
| **Spot the fake** — four Hypatia lines, one spurious | Find the impostor | No writings of Hypatia survive. The famous "fables as fables" line is a later fabrication; use it as the fake to teach source criticism. |
| "The virtuous city" and the title "Second Teacher" | Al-Farabi | *Al-Madina al-Fadila*; harmonising Plato and Aristotle. |
| The floating man, created without sensation yet affirming its own existence | Avicenna | *Kitab al-Shifa*; also the Necessary Existent and *The Canon of Medicine* for other rounds. |

**Content-integrity rule:** every line above is either a translation, a paraphrase, or a report by a
later author. Each needs a `caveat` and `verified: true` before shipping; the Hypatia fake is
excluded from the verified quote set and marked `isFake: true` in the question pool.

### 3.6 Dark Ages, Bright Thought (owner-supplied campaign #2)

**CONFIRMED:** campaign id `dark-ages-bright-thought`, overall span **500–1400**, four scenarios.
This replaces the old "Medieval & Scholastic" placeholder card in the campaign hub. **Rosters
approved 2026-12-16.** Extending them needs no engine change (ADR-0010); the accuracy rules in
§3.8 are binding.

| Scenario | Id | Period |
| --- | --- | --- |
| The Morning of Night | `morning-of-night` | 500–900 |
| Christian Philosophers | `christian-philosophers` | 1000–1400 |
| Laic Europe | `laic-europe` | 1000–1400 |
| No Europe | `no-europe` | 1000–1400 |

The 900–1000 gap is a short transition; late Carolingian/Ottonian material can fold into The
Morning of Night or become a future bridging scenario. The registry gains `periodStart` /
`periodEnd` so the HUD, map period filter and article timeline all read from one source.

#### Scenario A — The Morning of Night (500–900)

**Proposed roster:** Boethius, Cassiodorus, Isidore of Seville, Pseudo-Dionysius, John Scotus
Eriugena, Alcuin of York. Optional: Maximus the Confessor, the Venerable Bede.
**Chips:** the Consolation, the Vivarium, the Etymologies, the Periphyseon, the trivium, negative
theology. **Frame:** preserving and reassembling ancient learning.

| Prompt | Answer | Note |
| --- | --- | --- |
| Fortune's wheel and *The Consolation of Philosophy* | Boethius | Written awaiting execution; translated Aristotle's logic — "last Roman, first scholastic". |
| *Institutiones* and the Vivarium | Cassiodorus | The monastic programme of copying and preserving texts. |
| *Etymologies*, the encyclopaedic compilation | Isidore of Seville | Medieval encyclopedism; `which-work` round. |
| "God is beyond being" / negative theology | Pseudo-Dionysius | Syrian corpus c. 500, falsely attributed to Paul's Athenian convert — flag as pseudonymous. |
| *Periphyseon*, the division of nature | John Scotus Eriugena | Carolingian Neoplatonism, later condemned — flag. |
| Trivium, quadrivium and the palace school | Alcuin of York | Educational reform at Charlemagne's court. |

#### Scenario B — Christian Philosophers (1000–1400)

**Proposed roster:** Anselm of Canterbury, Peter Abelard, Hildegard of Bingen, Bonaventure,
Thomas Aquinas, John Duns Scotus, William of Ockham, Meister Eckhart. Optional: Bernard of Clairvaux.
**Chips:** faith seeking understanding, Sic et Non, the Five Ways, haecceity, Ockham's razor, the
Itinerarium. **Frame:** the universities and the synthesis with Aristotle.

| Prompt | Answer | Note |
| --- | --- | --- |
| "That than which nothing greater can be conceived" | Anselm of Canterbury | *Proslogion* 2–3; *fides quaerens intellectum*. |
| *Sic et Non*, the concordance of contradictions | Peter Abelard | Dialectic; also the ethics of intention in *Scito te ipsum*. |
| *Scivias*, visionary cosmology and music | Hildegard of Bingen | Flag as visionary genre, not scholastic disputation. |
| The mind's journey into God | Bonaventure | *Itinerarium mentis in Deum*; Franciscan Augustinianism. |
| The Five Ways and *actus purus* | Thomas Aquinas | *Summa Theologiae* Ia q2 a3; Aristotle synthesis. |
| Haecceity and the univocity of being | John Duns Scotus | "Thisness" and the formal distinction. |
| "Do not multiply entities beyond necessity" | William of Ockham | The familiar Latin formula is later than Ockham — flag as attributed formula. |
| Detachment and the birth of the Word in the soul | Meister Eckhart | German mysticism; some propositions condemned in 1329 — flag. |

#### Scenario C — Laic Europe (1000–1400)

**Framing note:** "laic" here means **secular subjects and institutions** — natural philosophy,
translation, Roman law, medicine, political theory and vernacular letters — not strict clerical
status. Several proposed figures were clerics, but their work in this scenario is non-theological.
This is stated plainly in the mission note.

**Proposed roster:** Adelard of Bath, William of Conches, Bernard of Chartres, Gerard of Cremona,
Irnerius, John of Salisbury, Dante Alighieri, Marsilius of Padua. Optional: Thierry of Chartres,
Roger Bacon, Christine de Pizan.
**Chips:** Quaestiones Naturales, shoulders of giants, the Toledo translations, Roman law glosses,
Policraticus, Defensor pacis, De Monarchia. **Frame:** schools of Chartres, Toledo, Bologna and the courts.

| Prompt | Answer | Note |
| --- | --- | --- |
| "I learned from my Arab masters to take reason as a guide" | Adelard of Bath | *Quaestiones Naturales*; paraphrase flagged. |
| Glosses on the *Timaeus* and naturalistic cosmology | William of Conches | School of Chartres; explain nature without constant miracle — paraphrase flagged. |
| "We are dwarfs on the shoulders of giants" | Bernard of Chartres | Line recorded by John of Salisbury in *Metalogicon* — flag as reported. |
| Translation of the *Almagest* and Avicenna's *Canon* | Gerard of Cremona | Toledo, some 87 works; `which-work` round. |
| Revival of Roman law and the Bologna glossators | Irnerius | *Corpus Iuris Civilis*. |
| *Policraticus*, the body politic and tyrannicide | John of Salisbury | Cleric and later bishop of Chartres — flag clerical status. |
| *De Monarchia* and the *Convivio* | Dante Alighieri | Lay vernacular poet-philosopher; `which-work` round. |
| *Defensor pacis*, the people as legislator | Marsilius of Padua | Secular political theory, condemned by John XXII — flag. |

#### Scenario D — No Europe (1000–1400)

**Proposed roster:** Al-Ghazali, Averroes, Ibn Tufayl, Maimonides, Judah Halevi, Ibn Khaldun,
Ramanuja, Zhu Xi, Zhou Dunyi, Dogen. Optional: Cheng Yi, Madhva, Abhinavagupta.
**Chips:** the Incoherence, the Incoherence of the Incoherence, Guide for the Perplexed, Hayy ibn
Yaqdhan, li and qi, Vishishtadvaita, the Muqaddimah. **Frame:** the same centuries outside Europe.

| Prompt | Answer | Note |
| --- | --- | --- |
| Against necessary causal connection / *Tahafut al-Falasifa* | Al-Ghazali | Attacks Avicenna and Al-Farabi — cross-links to The Long Bridge articles. |
| *The Incoherence of the Incoherence*, "the Commentator" | Averroes | Cordoba in al-Andalus: geographically Europe, intellectually the Islamic tradition — flag the boundary. |
| *Hayy ibn Yaqdhan*, the autodidact on the island | Ibn Tufayl | Andalusian philosophical tale; `which-work` round. |
| *The Guide for the Perplexed* and negative theology | Maimonides | Born Cordoba, worked in Egypt; Judeo-Arabic. |
| *The Kuzari*, the God of Abraham vs the God of the philosophers | Judah Halevi | Dialogue defending particularism. |
| *The Muqaddimah*, asabiyyah and dynastic cycles | Ibn Khaldun | Philosophy of history; died 1406 but active in the 14th c. — flag. |
| Vishishtadvaita, qualified non-dualism | Ramanuja | *Sri Bhashya* on the Brahma Sutras; India. |
| Li, qi and the investigation of things | Zhu Xi | Neo-Confucian synthesis; China. |
| The Supreme Ultimate / *Taijitu shuo* | Zhou Dunyi | Neo-Confucian cosmology; China. |
| "To study the self is to forget the self" | Dogen | *Shobogenzo*, Japanese Zen, 13th c.; paraphrase flagged. |

**Overlap rule:** Al-Farabi, Avicenna, Adi Shankara, Nagarjuna, Zarathustra and Hypatia already have
articles from The Long Bridge and Asian Thought. Those articles are reused as graph nodes,
distractors and cross-links — never duplicated. Averroes answering Al-Ghazali and Zhu Xi building on
earlier Confucians give natural cross-campaign edges.

**Roster status:** APPROVED. Every translated, paraphrased, pseudonymous or reported line needs a
`caveat` and `verified: true` before shipping (§3.8, ADR-0012).

### 3.7 Campaigns still to come

The owner will send more. Each gets the same treatment: campaign container + scenarios + roster +
quote pool + unlock grants + at least one long-form article for any new thinker or idea. Do not
pre-build speculative campaigns in code. Asian Thought, Dark Ages, Bright Thought and the eight
campaigns in §3.9 are the reference examples for this workflow.

### 3.8 Content accuracy policy (binding)

The owner approved the Dark Ages rosters **and** the accuracy notes raised with them. These are now
binding rules, formalised in ADR-0012; every future campaign inherits them.

| Rule | Enforcement |
| --- | --- |
| Every translated, paraphrased, pseudonymous, oral-canon or reported line carries a `caveat` | `content-integrity.test.ts` |
| `verified: true` required on all shipped quotes | frontmatter/schema validation |
| Fabricated lines live only in `spot-the-fake` pools as `isFake: true` | schema + test that fakes never appear in article quote sets |
| Accepted spellings/transliterations live in `aliases` | matching engine + variant tests |
| One article per thinker/idea/school/work, keyed by `slug` | unique-slug test |
| `country`, `region`, `periodStart`/`periodEnd` are orientation metadata only | map caption, mission notes, caveats on edge figures |
| "Laic" means secular subjects and institutions, not clerical status | Laic Europe mission note |
| The "Dark Ages" label is disclosed as contested, with the 500–1400 scope explained | Dark Ages mission note |
| Article quote cards show a Source note panel and a Verified attribution badge | `SourceNote`, `VerifiedBadge` MDX components |

**Applied specifics** (previously advisory, now fixed):

- Pseudo-Dionysius is pseudonymous; Eriugena, Eckhart and Marsilius were later condemned;
  Ockham's "razor" Latin formula is later; "shoulders of giants" is reported by John of Salisbury;
  the Hypatia "fables" line is spurious and used as a fake; Adelard's "Arab masters" line and
  Al-Ghazali's causal critique are paraphrases. All carry caveats.
- Averroes in Cordoba is flagged as geographically Europe but intellectually Islamic; Ibn Khaldun
  (d. 1406) is flagged as an edge figure for the 1400 cutoff.
- Al-Farabi, Avicenna, Adi Shankara, Nagarjuna, Zarathustra and Hypatia keep their existing
  articles; new campaigns add edges and distractors, never duplicates.
- Designed references: `spot-the-fake-round` (source criticism as play) and `article-source-caveat`
  (visible provenance on a quote card).

**Approved rosters:** the four Dark Ages, Bright Thought rosters in §3.6 are **APPROVED**, no longer
proposals. They can still be extended, but the listed names are fixed.

### 3.9 Approved campaign set #3 (8 campaigns, 27 scenarios)

The owner approved all eight proposed campaigns. Rosters below are **approved**; every name gets
one atlas article (or reuses an existing one), a graph node, and a place/period check. All 27
scenario screens and 8 campaign hubs are designed in Stitch.

| Campaign | Span | Scenarios |
| --- | --- | --- |
| Renaissance & Reformation | 1400–1650 | 3 |
| Enlightenment Salon | 1600–1800 | 4 |
| The Long 19th Century | 1789–1914 | 3 |
| The 20th Century | 1900–2000 | 4 |
| Contemporary & Global | 1945– | 4 |
| Women in the Library | cross-era | 3 |
| Philosophy in Literature | 1300–2000 | 3 |
| Ways of Knowing | 300 BCE–1970 | 3 |

#### Renaissance & Reformation (1400–1650)

| Scenario | Approved roster |
| --- | --- |
| The Humanists | Ficino, Pico della Mirandola, Erasmus, Thomas More, Juan Luis Vives, Montaigne |
| The New Heavens | Copernicus, Tycho, Bruno, Telesio, Patrizi, Kepler, Galileo |
| Faith, Power & the City | Machiavelli, Luther, Calvin, Bodin, Suárez, Grotius |

Kepler and Galileo are edge figures for the 1650 boundary and are flagged in their caveats. This
campaign adds a Europe 1400–1650 map preset, `which-work` rounds, and an excellent `spot-the-fake`
candidate: "the ends justify the means" is **not** Machiavelli's wording.

#### Enlightenment Salon (1600–1800)

| Scenario | Approved roster |
| --- | --- |
| The Rationalists | Descartes, Spinoza, Leibniz, Malebranche, Wolff |
| The Empiricists | Bacon, Locke, Berkeley, Hume, Thomas Reid |
| The Salon | Voltaire, Rousseau, Montesquieu, Diderot, Condorcet, du Châtelet, Wollstonecraft |
| The Critical Turn | Kant, Hamann, Herder, Mendelssohn, Lessing, Fichte |

Exercises `chronology` and `which-school` rounds and the salon as a narrative frame.

#### The Long 19th Century (1789–1914)

| Scenario | Approved roster |
| --- | --- |
| German Idealism & Its Shadow | Fichte, Schelling, Hegel, Schopenhauer, Feuerbach, Kierkegaard |
| Masters of Suspicion | Marx, Engels, Nietzsche, Stirner, Proudhon, Bakunin, Sorel |
| Useful Minds | Bentham, J.S. Mill, Comte, Spencer, Peirce, William James, Dewey |

Adds dense `opposed` graph edges (Hegel ↔ Schopenhauer ↔ Kierkegaard).

#### The 20th Century (1900–2000)

| Scenario | Approved roster |
| --- | --- |
| The Linguistic Turn | Frege, Russell, Wittgenstein, Carnap, Quine, Austin, Kripke |
| Existence & Phenomenology | Husserl, Heidegger, Sartre, Merleau-Ponty, de Beauvoir, Camus, Levinas |
| Structures and Their Undoing | Lévi-Strauss, Althusser, Foucault, Derrida, Deleuze, Lyotard, Baudrillard |
| Critical Theory | Horkheimer, Adorno, Benjamin, Marcuse, Fromm, Habermas, Arendt |

Establishes the analytic/continental graph split. **Rights gate applies** (ADR-0013): most of these
works are copyrighted, so rounds use short cited lines or non-quoting question kinds.

#### Contemporary & Global (1945–)

| Scenario | Approved roster |
| --- | --- |
| Minds and Machines | Turing, Putnam, Searle, Dennett, Nagel, Chalmers, Andy Clark |
| Justice, Power, Difference | Rawls, Nozick, Arendt, Fanon, bell hooks, Judith Butler, Iris Marion Young, Sen, Nussbaum, Charles Mills |
| Decentering Philosophy | Nishida Kitarō, Tanabe Hajime, Nishitani Keiji, Sri Aurobindo, Radhakrishnan, Ambedkar, Muhammad Iqbal, al-Afghani |
| The Decolonial Turn | Anton Wilhelm Amo, Nkrumah, Senghor, Dussel, Zea, Gloria Anzaldúa |

Widens the concept graph and the map to a genuinely global view.

#### Women in the Library (cross-era)

| Scenario | Approved roster |
| --- | --- |
| The Forgotten Shelf | Hypatia*, Hildegard*, Christine de Pizan*, Margaret Cavendish, Mary Astell, Sor Juana Inés de la Cruz, Émilie du Châtelet |
| The Public Voice | Harriet Taylor Mill, Rosa Luxemburg, Edith Stein, Simone Weil, Hannah Arendt, Simone de Beauvoir, Susanne Langer |
| Rewriting the Canon | Elizabeth Anscombe, Philippa Foot, Iris Murdoch, Mary Midgley, bell hooks, Judith Butler, Martha Nussbaum |

`*` = existing article reused per the one-article-per-entity rule. This is the largest reuse stress
test; unlock grants point backwards into earlier campaigns.

#### Philosophy in Literature (1300–2000)

| Scenario | Approved roster |
| --- | --- |
| The Stage & the Self | Shakespeare, Calderón, Racine, Goethe, Ibsen |
| The Novel as Argument | Dostoevsky, Tolstoy, Kafka, Musil, Thomas Mann, Borges |
| The Poem Thinks | Dante, Donne, Hölderlin, Dickinson, Rilke, Eliot, Celan |

Intended to grow Verse Relay passage packs, but **copyright sharply limits this**: Borges, Kafka,
Celan, Eliot and Beckett-era works are restricted (ADR-0013), so only public-domain editions become
verse rounds. The campaign still yields `which-work` rounds and atlas articles.

#### Ways of Knowing (300 BCE–1970)

| Scenario | Approved roster |
| --- | --- |
| The Sceptics | Pyrrho, Sextus Empiricus, Cicero*, Montaigne*, Hume*, Descartes* |
| The Logicians | Aristotle*, Chrysippus, Boethius*, Ockham*, Frege, Russell, Tarski, Gödel (flagged as a logician) |
| What Is a Fact? | Bacon, Galileo, Hume, Kant, Duhem, Poincaré, Popper, Kuhn, Lakatos, Feyerabend |

Reuse-heavy: it mostly adds graph edges and is the campaign that uses `chronology` rounds properly.

**Design text is illustrative.** The lines shown in the 27 generated screens are placeholders for
layout purposes; every shipped line passes the ADR-0012 caveat/verified process **and** the
ADR-0013 rights gate before it enters a question pool or article.

**Map presets:** Renaissance Europe, Enlightenment Europe, 19th-century Europe & America, 20th-century
global and contemporary global, plus a cross-era preset for the three thematic campaigns. These are
logged as pending screens in `.stitch/metadata.json`.

---

## 4. The Atlas

### 4.1 Long-form article template

Every article uses one `ArticleLayout` (ADR-0007) so reading feels identical across entries.

**Open to everyone:** title, one-line definition/summary, lifespan (thinkers), era/school tags,
"At a glance" claim, and the first key idea.

**Deep sections (unlockable):**
1. Life & context
2. Core claim
3. Key ideas (3–5 subsections)
4. Works & sources (with translation/public-domain notes)
5. Reception & later influence
6. In dialogue with (links to other articles and graph nodes)
7. Quotes (full verified set with caveats)
8. Further reading & notes

Target length: thinkers 1000–1500 words; ideas 800–1200. Pull quotes, definition cards, and
footnotes come from the approved MDX component set.

### 4.2 Hybrid access rules

- Summary and metadata are server-rendered and indexable.
- Deep sections render an `UnlockPanel` naming the scenario and stars required — never a blank.
- Unlocks are computed server-side from `campaign_progress` (ADR-0009).
- Two stars in a scenario unlocks that scenario's declared deep blocks and quote sets.
- Guests use local progress in Phase 1; accounts sync in Phase 2.

### 4.3 Interactive mind map

- **Nodes:** thinker, idea, school, work — derived from frontmatter (ADR-0008).
- **Edges:** `influenced`, `opposed`, `taught`, `wrote`, `developed-from`, `instance-of`.
- **Interactions:** drag to pan, scroll/buttons to zoom, filter by era/school/kind, search,
  select node → detail panel → "Read full article" / "Open in campaign"; shareable `?node=slug`.
- **Accessibility:** node kinds differ by shape/border as well as color; keyboard node selection;
  reduced-motion mode disables force animation.
- **Phase 1 seed:** ~20 nodes around the four scenarios; graph grows with each new article.

### 4.4 Initial article set

- **Thinkers (Greek, Roman):** Pythagoras, Thales, Anaximander, Anaximenes, Heraclitus, Aristotle,
  Euclid, Archimedes, Eudoxus, Eratosthenes, Claudius Ptolemy, Cicero, Seneca, Epictetus,
  Marcus Aurelius.
- **Thinkers (Asian Thought, article set for Phase 2):** Confucius, Mozi, Mencius, Li Kui, Laozi,
  Uddalaka Aruni, Yajnavalkya, Kanada, Gautama Buddha, Nagarjuna, Adi Shankara, Zarathustra,
  Hypatia, Al-Farabi, Avicenna.
- **Works:** Huangdi Neijing (Inner Canon), Fajing, Vaisheshika Sutra, Mulamadhyamakakarika,
  Al-Madina al-Fadila, Kitab al-Shifa, The Canon of Medicine.
- **Ideas:** The Arche, The Apeiron, Flux, Number as Principle, Method of Exhaustion, Geocentrism,
  Measuring the Earth, Stoic Duty, The Good Life, The Commonwealth, Virtue, Ren, Jian Ai, Wu Wei,
  Fa, Yin-Yang & Five Phases, Tat Tvam Asi, Neti Neti, Anu (atoms), Sunyata, Brahman, The Middle
  Way, Asha & Druj, The Necessary Existent.
- **Thinkers (Dark Ages, approved article set for Phase 2):** Boethius, Cassiodorus, Isidore of
  Seville, Pseudo-Dionysius, John Scotus Eriugena, Alcuin of York, Anselm, Abelard, Hildegard,
  Bonaventure, Aquinas, Duns Scotus, Ockham, Eckhart, Adelard of Bath, William of Conches,
  Bernard of Chartres, Gerard of Cremona, Irnerius, John of Salisbury, Dante, Marsilius of Padua,
  Al-Ghazali, Averroes, Ibn Tufayl, Maimonides, Judah Halevi, Ibn Khaldun, Ramanuja, Zhu Xi,
  Zhou Dunyi, Dogen.
- **Works:** Consolation of Philosophy, Institutiones, Etymologies, Periphyseon, Proslogion,
  Sic et Non, Summa Theologiae, Itinerarium, Quaestiones Naturales, Metalogicon, Policraticus,
  Defensor pacis, De Monarchia, Tahafut al-Falasifa, Hayy ibn Yaqdhan, Guide for the Perplexed,
  Muqaddimah, Shobogenzo.
- **Schools:** Stoicism (first school article), then Confucianism, Mohism, Daoism, Legalism,
  Vaisheshika, Madhyamaka, Advaita Vedanta, Pythagoreanism, Pre-Socratic thought, Scholasticism,
  the School of Chartres, Neo-Confucianism, Vishishtadvaita, German Idealism, Pragmatism, Logical
  Positivism, Phenomenology, Critical Theory, Structuralism, Deconstruction, Decolonial thought.
- **Campaign set #3:** every name in the §3.9 rosters gets one article (or reuses an existing one),
  a graph node, and `place` / `country` / `period` / `rightsStatus` metadata. That is roughly 130
  additional long-form entries, scheduled across Phases 2–3.

### 4.5 Geographic Map of Thought

The owner supplied `countBreadedDice/world_map`. It is a geographic country-level renderer, so it
does **not** replace the concept graph. Both live in one Atlas page with a
**Map / Concept Graph** switch (ADR-0011).

- **Library:** `@world-map/core`, vendored into `vendor/world-map` and built locally — it is not on
  npm, `dist/` is gitignored, and there is no `prepare` script. Pin the commit and document the
  build step in the setup instructions.
- **Renderer:** SVG only in Phase 1; dark theme, `themeColors.primary` set to DESIGN.md Antique
  Gold `#e8c176`; SSR static SVG for first paint, client component for interaction.
- **Scope now spans the Mediterranean, Asia *and* the medieval world.** The map must support a
  Mediterranean view (Greece, Italy, Egypt, Turkey), an Asia view (China, India, Iran, Central
  Asia, Iraq), a medieval-world view (Europe, North Africa, Near East, India, China) and a
  whole-world fit. Use `scope: { type: "world" }` with `fit: "world"` or a custom area of ISO2
  codes, and offer view presets in the filter panel. Designed references: `thought-map-desktop`
  (Mediterranean), `thought-map-asia` (Asia & subcontinent) and `thought-map-medieval`
  (500–1400 with a period filter).
- **Period filter:** a `500–900` / `1000–1400` control in the left panel, driven by each
  `ScenarioDef`'s `periodStart`/`periodEnd`, dims thinkers outside the chosen range. The medieval
  map screen demonstrates it. With campaign set #3 the control becomes a general period slider
  covering 500 BCE to the present, with presets for each campaign in §3.9.
- **Rights display:** the Source note panel on quote cards shows `rightsStatus` alongside the
  attribution caveat (ADR-0013); `article-source-caveat` is the visual reference.
- **Data:** each thinker article's frontmatter gains `place` (city), `country` (ISO2), `region` and
  `campaignId`. The map derives `{ [ISO2]: { value, tooltip, href } }` counts — thinkers per
  country — with tooltips and links to filtered article lists. Modern ISO2 codes are an orientation
  aid only, never a historical boundary claim (e.g. Avicenna → IR/UZ, Al-Farabi → IQ/KZ, Hypatia
  → EG, Confucius → CN, Yajnavalkya → IN).
- **Phase 1 limitation:** the library has no point-marker API and uses **modern borders**, so Phase 1
  ships country-level choropleths with the caption "modern borders for orientation only". City pins
  (Miletus, Athens, Alexandria, Rome…) require a projection-aligned overlay layer and are a
  follow-up.
- **Attribution:** `docs/THIRD_PARTY_NOTICES.md` carries the MIT, Natural Earth (public domain),
  world-atlas (ISC) and world-countries (ODbL 1.0) notices and must ship with the app.
- **Deferred:** globe and pixel renderers, city-pin overlay, and switching the map to historical
  boundaries.

---

## 5. Verse Relay — 4 players

Room lifecycle is unchanged from the earlier plan but the seat count is **fixed at four** for
Phase 1. No expansion to eight until Phase 3.

1. Host creates room → Postgres row + six-character code + Realtime channel `room:<code>`.
2. Guests join by code or link; presence shows name, avatar, ready state, and seat 1–4.
3. Host starts → server picks a passage and four candidate lines with a deterministic seed →
   `round:start`.
4. Players lock answers → server records `received_at` → `answer:accepted` (avatar appears on the
   chosen option; correctness hidden).
5. Timer or all-locked → `round:reveal` with correct line and score deltas.
6. Eight rounds → `match:end`, results persisted, rematch available.

Scoring: 100 base + up to 100 speed bonus; order bonus +40/+25/+10/0; wrong lock −30; streak
multiplier capped at 1.5×. Fairness comes from server receipt time and server-driven phases.

Passage packs: *Odyssey* (Pope / Lang-Myers-Butler), *Othello*, *Inferno* (Longfellow), *Aeneid*
(Dryden), *Paradise Lost*, *Hamlet*/*Macbeth*/*Sonnets*, *Ozymandias*, *The Raven*. The Frost
couplet in the generated mockup is illustrative only — verify or replace before shipping.

---

## 6. Content models

```ts
type EraId = 'ancient-greece' | 'rome' | 'asian-thought' | 'long-bridge'
           | 'medieval' | 'enlightenment' | 'existentialist' | 'eastern';
type RegionId = 'mediterranean' | 'china' | 'india' | 'persia' | 'central-asia'
              | 'islamic-golden-age' | 'europe';

interface FrontmatterBase {
  slug: string;
  kind: 'thinker' | 'idea' | 'school' | 'work';
  title: string;
  summary: string;          // public
  era: EraId;
  campaignId?: string;      // scenario/campaign this entry belongs to
  region?: RegionId;
  place?: string;           // city name
  country?: string;         // ISO2, orientation only
  school?: string;
  tags: string[];
  aliases?: string[];       // transliteration variants, e.g. Kanada / Konada
  related: string[];        // slugs -> graph edges
  deepUnlockedBy: string[]; // scenario ids
  verified: boolean;
}
interface ThinkerFrontmatter extends FrontmatterBase {
  kind: 'thinker';
  lifespan?: string;
  role?: string;            // senator, emperor, tutor, advisor...
}
interface IdeaFrontmatter extends FrontmatterBase {
  kind: 'idea';
  alsoKnownAs?: string[];
}
interface GraphNode { id: string; kind: 'thinker'|'idea'|'school'|'work'; label: string; slug?: string; }
type EdgeKind = 'influenced'|'opposed'|'taught'|'wrote'|'developed-from'|'instance-of';
interface GraphEdge { source: string; target: string; kind: EdgeKind; label?: string; }

interface Quote {
  id: string;
  text: string;
  attribution: { personId: string; label: string; caveat?: string };
  source: { work: string; reference?: string; year?: number };
  translation?: string;
  rightsStatus: 'public-domain'|'cleared'|'excerpt-with-citation'|'restricted';
  translationYear?: number;
  jurisdictionNotes?: string;
  era: EraId;
  scenarioIds: string[];
  difficulty: 1|2|3|4|5;
  kinds: QuestionKind[];
  aliases?: string[];       // accepted answer spellings / transliterations
  distractors?: string[];
  isFake?: boolean;         // explicitly fabricated item for spot-the-fake rounds
  verified: boolean;
  notes?: string;
}
```

Quotes stay typed TS (ADR-0004); articles stay MDX (ADR-0007); graph data is generated from both.

### Collage types (ADR-0014)

```ts
type CardKind = 'thinker' | 'idea' | 'word' | 'fragment';
interface CollageCard {
  id: string;
  text: string;                 // from the verified content library
  kind: CardKind;
  sourceRef: string;            // article or work slug for the source chip
  rightsStatus: RightsStatus;   // inherited; 'restricted' is excluded by the integrity test
  caveat?: string;
  era?: EraId;
  school?: string;
}
interface CollageDeck { cards: CollageCard[]; seed: number; filters: { era?: EraId; school?: string; kind?: CardKind }; }
interface Collage {
  id: string;
  title: string;
  placed: Array<{ cardId: string; x: number; y: number; rotation?: number }>;
  line: string[];               // assembled reading order
  createdAt: string;
}
```

The deck is derived at build time from the content library; `lib/collage/` holds shuffle, export and
versioned `localStorage` helpers.

---

## 7. Data & persistence

Build-time: MDX frontmatter → article pages + graph nodes/edges; registry → routes and unlock metadata.
Runtime (Supabase Postgres): `profiles`, `campaign_progress` (scenario id, stars, best score,
unlocked deep-block ids, missed quotes), `rooms`, `room_players` (max 4), `rounds`, `answers`,
`match_results`.

Detailed columns, indexes, and RLS policies must be designed with the Supabase Postgres
best-practices skill **before SQL is written**. Guests must never read another room's rows; score
writes go through a server path.

**The Collage Desk writes nothing to Supabase.** Saved collages live in a versioned `localStorage`
key with text/SVG export (ADR-0014). If sharing is added later, it needs its own table, auth, and
moderation design.

---

## 8. Test strategy

| Layer | Tool | Coverage |
| --- | --- | --- |
| Engine | Vitest (node) | rounds, timer, scoring, streaks, hint economy, idempotent reducers |
| Content | Vitest (node) | MDX frontmatter schema, unique slugs, resolvable `related`, verified flags |
| Rights | Vitest (node) | `rightsStatus` on every modern item, no restricted/uncleared item in a passage pack |
| Registry | Vitest (node) | unique scenario ids, roster/pool resolution, valid unlock targets |
| Graph | Vitest (node) | no dangling edges, every node has a source article or work |
| Unlocks | Vitest (node) | 2-star grants, no self-grant from client input |
| Matching | Vitest (node) | aliases, accents, case, transliteration variants (Kanada/Konada), near-miss rejection |
| Realtime | Vitest (node) | replay of start → answer → reveal, duplicate/out-of-order events |
| Collage | Vitest (node) | seeded shuffle reproducibility, no restricted cards in deck, assembled-line ordering, text/SVG export |
| Components | Vitest (jsdom) | ArticleLayout gate, GraphCanvas selection, QuoteCard, AnswerOption, CollageCard keyboard placement |
| Manual E2E | Browser | four-browser room join/play, article unlock after a scenario |

---

## 9. Phased delivery

### Phase 0 — Planning & design ✅
- [x] Constitution, 116 Stitch screens, design system, 14 ADRs, 12 campaigns / 38 scenarios, four surfaces, this plan.
- **Exit:** owner approves docs and screens.

### Phase 1a — Foundation ✅ (vertical slice shipped 2026-12-16)
- Scaffold Next.js + TS + Vitest + Tailwind; map DESIGN.md tokens to the app theme.
- Build the registry, content schemas, MDX pipeline, and pure engine with full unit coverage.
- **Exit:** `npm test` green; a token-driven component gallery renders. ✅ Achieved (9 suites /
  56 tests, clean typecheck and build, all five routes returning 200). The vertical slice also
  proved one scenario, one MDX article, one concept graph and one geographic map page end to end.

### Phase 1b — Four scenarios ✅ (shipped 2026-12-16)
- Implement the generic scenario page and all four Phase 1 scenarios with explanations and chips.
- Local progress + unlock computation; `/campaign` hub.
- **Exit:** each scenario is completable with stars and grants the right deep blocks. ✅ Achieved
  (32 additional verified quotes, 11 person records, 57 passing tests). The other three scenarios
  have no unlock grants yet because their atlas articles are still unauthored.

### Phase 1c — Four-player Verse Relay ✅ (code complete 2026-12-16)
- Supabase schema/RLS, room Route Handlers, Realtime channels, lobby, live round, results, rematch.
- **Exit:** four browsers join by code and complete eight synchronized rounds. ✅ Verified over HTTP
  with the production server (90 passing tests, scripted 4-player 8-round match). A live Supabase
  project is still required for real Realtime Broadcast, Replay and RLS verification
  (`docs/SUPABASE_SETUP.md`, ADR-0017).

### Phase 1d — The Atlas ✅ (shipped 2026-12-16)
- Author the initial long-form articles, idea entries and the first school article; build
  ArticleLayout and ScholarsNotes (hybrid access).
- Build the concept graph (custom SVG) with filters, node detail, and article links.
- Vendor and build `@world-map/core`; ship the geographic Map of Thought with themed country
  values, tooltips, article links and the Map / Concept Graph switch. Include third-party notices.
- **Exit:** a reader can browse an article, trace a connection on the concept graph, locate the
  thinker on the geographic map, and follow an unlock into play. ✅ Achieved (6 articles,
  65 passing tests, notices shipped via `prebuild`).

### Phase 1e — The Collage Desk ✅ (shipped 2026-12-16)
- Build the client-only creative mode: seeded deck derived from the verified library, drag and
  keyboard placement, reading-order line, versioned local save, and text/SVG export.
- Apply the ADR-0013 rights gate to the card pool and the ADR-0012 source-chip convention.
- **Exit:** a player can draw five cards, arrange a thought, save it in the browser and export it,
  with no network calls and no scoring. ✅ Achieved (106 passing tests, `/collage` live, 0 `fetch`
  calls in the client component).

### Phase 2 — Depth
- Auth and cloud progress, friend leaderboards, daily challenge, school/work articles, mobile
  variants, accessibility audit.
- **Owner-supplied campaign #1:** implement Asian Thought's three scenarios from their registry
  entries, author articles for the 15 new thinkers, add work nodes and graph edges, and expose the
  Asia map preset. No engine change needed — this is the registry workflow working as designed.
- **Owner-supplied campaign #2:** implement Dark Ages, Bright Thought's four approved scenarios,
  author ~32 new thinker articles and work nodes, apply the §3.8 accuracy rules, add the
  period-scoped map preset, and wire cross-campaign graph edges to The Long Bridge and Asian Thought.
- **Campaign set #3 (start):** register the 8 campaigns in §3.9, implement Renaissance and
  Enlightenment Salon first (they complete the placeholder hub cards), then the Long 19th Century.
- **Exit:** 70+ long-form articles, 150+ verified quotes, 20+ passages, full a11y pass, and the
  first 18 scenarios playable.

### Phase 3 — Polish & reach
- Power-ups, achievements, shelf customization, sound, multilingual packs, content tool,
  eight-player rooms, Quote Duel / Two Truths modes.
- **Campaign set #3 (finish):** implement the 20th Century, Contemporary & Global and the three
  thematic campaigns; author the remaining ~130 articles; add the general period slider and all
  campaign map presets; apply ADR-0013 rights clearance to every modern item.
- **Exit:** content editor usable by a non-developer; all 38 scenarios playable; concept graph and
  geographic map both cover the full chronological and global range.

---

## 10. Risks & open questions

1. **Attribution accuracy** — many famous lines are paraphrases or later reports. Every quote and
   article claim carries a caveat and `verified` flag; integrity tests enforce it.
2. **Translation rights** — public domain varies by jurisdiction; record edition and year, and
   replace the illustrative Frost passage before shipping.
3. **Long-form authoring volume** — 15 thinkers × 1000+ words is a real content cost. Mitigation:
   ship Pythagoras, The Arche and a few core entries in Phase 1d; expand in Phase 2.
4. **Graph scaling** — large node sets hurt performance; Phase 1 caps at ~20 nodes and adds
   clustering/culling later.
5. **Hybrid UX** — locked sections must feel like an invitation, not a paywall; `UnlockPanel`
   always names the exact scenario and reward.
6. **Owner content cadence** — new campaigns arrive over time; the registry and tests make each
   addition a small, safe change.
7. **Scope discipline** — four scenarios and one relay mode in Phase 1; resist building speculative
   campaigns before the owner supplies them.
8. **Geographic map anachronism** — `@world-map/core` uses modern country borders and has no
   point-marker API. Mitigation: caption it as orientation only, ship country-level values first,
   and treat city pins as a later projection-overlay feature (ADR-0011).
9. **Vendored dependency** — the map library is not published and needs a local build. Mitigation:
   pin the commit, document the build step, and keep the client import behind a lazy boundary.
10. **Transliteration and non-Western sources** — Chinese and Sanskrit names have many romanisations
    (Kanada/Konada, Kaṇāda; Uddālaka Āruṇi), and many lines survive only in translations or oral
    canons. Mitigation: normalised `aliases` in the content schema, a `caveat` on every translated
    or reported line, and matching tests for transliteration variants.
11. **Map coverage beyond the Mediterranean** — Asian Thought adds China, India, Persia and Central
    Asia. Mitigation: world/Asia scope presets in the map and `region` tags in frontmatter; ISO2
    codes remain orientation-only, not historical claims.
12. **Period boundaries and disputed labels** — "Dark Ages" is a contested term, and 900–1000 plus
    the 1400 edge (Ibn Khaldun d. 1406) are fuzzy. Mitigation: the campaign is titled as the owner
    gave it but the mission note explains the period scope; `periodStart`/`periodEnd` are metadata,
    not hard gates; edge figures are flagged in their caveats.
13. **Pseudonymous and condemned works** — Pseudo-Dionysius, Eriugena, Eckhart, Marsilius and
    Ockham's "razor" involve misattribution or later censure. Mitigation: `caveat` on every item, a
    `spot-the-fake` round where useful, and `verified` enforced by the integrity test.
14. **"Laic" ambiguity** — several proposed "laic" figures were clerics. Mitigation: define the
    scenario by secular subjects and institutions rather than clerical status, and say so in the
    mission note.
15. **Modern copyright** — 19th–21st century philosophy and literature is largely in copyright, and
    public-domain status varies by translation and jurisdiction. Mitigation: `rightsStatus` on every
    item, relay passages restricted to cleared texts, short cited excerpts only in articles, and the
    "exclude when uncertain" default (ADR-0013).
16. **Content volume** — campaign set #3 implies ~130 more long-form articles. Mitigation: spread
    across Phases 2–3, prioritise Renaissance/Enlightenment/19th century, and reuse existing
    articles wherever the roster overlaps (Women in the Library, Ways of Knowing).
17. **Graph and map scale** — 38 scenarios produce hundreds of nodes and a global map. Mitigation:
    clustering/culling in the graph, period and region presets in the map, and `campaignId` filters
    in the atlas index.
18. **Local-only collage storage** — browser storage can be cleared, so collages are lost and cannot
    sync across devices. Mitigation: prominent export, a clear "saved in this browser" note, and
    deferred share-link design (ADR-0014).
19. **Uneven collage decks** — the rights gate leaves modern eras with mostly names and idea terms
    rather than quotable fragments. Mitigation: era/school/kind filters, thinker/idea/school card
    kinds as first-class, and a seeded shuffle to keep hands varied.

---

## 11. The Collage Desk (free creative mode)

**CONFIRMED (ADR-0014):** a fourth surface — unscored, untimed, client-only. Deal cards from a
shuffled deck, arrange them into a philosophical thought or poem, save locally, export.

### Player loop

1. Enter The Collage Desk from the header (or the hub's creative gateway).
2. Optionally filter the deck by era, school or card kind, then **Draw a card** or **Draw five**.
3. Drag cards onto the canvas — or place them by keyboard — rotate and scatter them, and optionally
   draw a thin connecting line between two cards.
4. Reading order of placed cards becomes **"Your line so far"**; reorder or remove slots to edit the
   thought.
5. Title the composition, **Save to this browser**, and **Export as text** (plain/Markdown with the
   source list) or **Export as image** (SVG/canvas raster). Copy the line to clipboard.
6. **Start a new collage** shuffles a fresh seeded deck.

### Card pool

Derived at build time from the typed content library (ADR-0004/0007): idea names, school names,
work titles, terms and short cleared quote fragments, plus public-domain verse lines and fixed
connectors. Six card kinds — `idea`, `word`, `fragment`, `school`, `work`, `connector` (ADR-0026
removed thinker-name cards: names are labels rather than language, and the source chips already
carry attribution). Every card carries a **source chip** linking to its atlas article or work, plus inherited
`rightsStatus` and any `caveat`. `restricted` items never enter the deck (content-integrity test).
Cards therefore double as a discovery route into the atlas: a player who likes a word can follow its
chip to the long-form article.

### What it deliberately is not

- No timer, score, streak, hints, stars, unlock grants or leaderboard.
- No account, no Supabase writes, no share links, no collaborative canvas, no moderation.
- No freehand doodling and no blank/writeable cards in this version.
- It does **not** use the pure game engine (ADR-0006); it has its own `lib/collage/` helpers.

### Designed screens

| Slug | Screen |
| --- | --- |
| `collage-desk` | Main canvas: deck, filters, dragged card, composition strip, saved collages |
| `collage-draw` | Dealt hand fanned out with an empty drop-zone canvas |
| `collage-finished` | Titled composition with assembled line, Sources panel and export actions |
| `collage-mobile` | Mobile canvas with a scrolling card tray and sticky actions |
| `collage-saved-preview` | Saved-collage preview modal with thumbnail, assembled line and source chips |
| `collage-filter-sheet` | Mobile filter chip sheet for era, school and card kind |
| `collage-export-preview` | Export preview modal with Image / Text switch and filename field |
| `collage-three-cards` | Exactly three cards placed with connecting lines and three filled slots |
| `collage-reordering` | Composition strip in editing mode with a lifted slot and insertion marker |
| `collage-empty` | Empty new-collage desk with a dashed drop zone and full deck |
| `collage-delete-confirm` | Delete-confirmation dialog with an "Export before deleting" escape hatch |
| `collage-export-text` | Export modal with Text tab active, .md preview and numbered source list |
| `collage-card-popover` | Inspection popover: kind, source, rights/status line, Open article / Add to line / Remove |
| `collage-saved-preview-mobile` | Mobile saved-collage bottom sheet |
| `collage-export-preview-mobile` | Mobile export bottom sheet |
| `collage-three-cards-mobile` | Mobile three-cards-placed state |
| `collage-reordering-mobile` | Mobile reordering strip in editing mode |
| `collage-empty-mobile` | Mobile empty desk with a prominent Draw five |
| `collage-delete-confirm-mobile` | Mobile delete-confirmation dialog |
| `collage-export-text-mobile` | Mobile export sheet, Text tab active |
| `collage-card-popover-mobile` | Mobile card-inspection panel |
| `collage-saved-empty-mobile` | Mobile saved-collages empty state |
| `collage-copied` | Export modal with a "Copied!" toast |
| `collage-empty-after-delete` | Desk with empty saved list after deletion |
| `collage-dealt-hand-mobile` | Mobile dealt hand above an empty drop zone |

All follow-up suggestions from the first three collage passes are designed. Remaining pending items:
a "How saving works" info modal, a save-collage confirmation modal, a mobile Saved Collages sheet
with items, a desktop Saved Collages empty state, a mobile "Copied!" state, a mobile Image export
tab, a mobile post-deletion state, the desk after "Start a new collage", and a post-deletion toast.

### Accessibility & performance

Every drag action has a keyboard equivalent; the assembled line is an ordered list for screen
readers; reduced-motion disables the deal animation. The seeded PRNG makes shuffle reproducible in
tests, and the deck is a build-time array with no runtime network cost.
