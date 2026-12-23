/** Metadata only: the full texts are loaded on demand from content/poems/*.json. */
export interface PoemManifestEntry {
  id: string;
  title: string;
  author: string;
  translator?: string;
  translationYear?: number;
}

export const poemManifest: PoemManifestEntry[] = [
  { id: "odyssey", title: "The Odyssey", author: "Homer", translator: "Alexander Pope", translationYear: 1725 },
  { id: "inferno", title: "Inferno", author: "Dante Alighieri", translator: "Henry Wadsworth Longfellow", translationYear: 1867 },
  { id: "othello", title: "Othello", author: "William Shakespeare" },
  { id: "gilgamesh", title: "Gilgamesh", author: "Anonymous", translator: "Morris Jastrow and Albert T. Clay", translationYear: 1920 },
  { id: "eminescu-letter-iii", title: "Scrisoarea III (Letter III)", author: "Mihai Eminescu", translator: "Petre Grimm", translationYear: 1938 },
  { id: "mahabharata-gita", title: "Mahabharata: Bhagavad Gita", author: "Vyasa (traditional)", translator: "Sir Edwin Arnold", translationYear: 1885 },
  { id: "aeneid", title: "The Aeneid", author: "Virgil", translator: "John Dryden", translationYear: 1697 },
  { id: "tain-bo-cuailnge", title: "Táin Bó Cúailnge", author: "Anonymous", translator: "Joseph Dunn", translationYear: 1914 },
  { id: "beowulf", title: "Beowulf", author: "Anonymous", translator: "Francis B. Gummere", translationYear: 1910 },
  { id: "song-of-roland", title: "The Song of Roland", author: "Anonymous", translator: "C. K. Scott-Moncrieff", translationYear: 1919 },
  { id: "nibelungenlied", title: "The Nibelungenlied", author: "Anonymous", translator: "William Nanson Lettsom", translationYear: 1901 },
  { id: "paradise-lost", title: "Paradise Lost", author: "John Milton" },
  { id: "iliad", title: "The Iliad", author: "Homer", translator: "Alexander Pope", translationYear: 1715 },
  { id: "metamorphoses", title: "Metamorphoses", author: "Ovid", translator: "J. J. Howard", translationYear: 1807 },
  { id: "miorita", title: "Miorița", author: "Anonymous", translator: "Sophie Jewett", translationYear: 1913 },
  { id: "shahnameh", title: "Shahnameh", author: "Ferdowsi", translator: "James Atkinson", translationYear: 1832 },
];
