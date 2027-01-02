// What people are called. Nobody in one campaign gets a name that somebody there has already had.
const split = (text) => text.trim().split(/\s+/);
const MEN = split(`Abel Adrian Alonzo Amir Anders Anton Arlo Arturo August Barnaby Bashir Beau Benji Boyd Bram Bruno Caleb Callum Cedric Chidi Clement Cormac Cyrus Damon Dario Darnell Desmond Dimitri Dov Earl Eamon Edgar Eli Emeka Enzo Ezra Felix Finn Floyd Gareth Gideon Grady Gus Hamza Harlan Hector Henrik Hugo Ibrahim Ignacio Isaac Ivan Jamal Jasper Jerome Joaquin Jonah Kaito Kofi Lamar Lars Leon Lionel Luca Magnus Malik Marco Mateo Milo Mohan Moses Nico Nolan Omar Orrin Oscar Otis Otto Pablo Percy Quentin Rafael Ravi Reggie Roman Rufus Sami Sergei Silas Stellan Tariq Teo Tobias Tomas Ulysses Victor Walt Wendell Wyatt Xavier Yusuf Zeb`);
const WOMEN = split(`Ada Agnes Aisha Alma Amara Anika Anya Astrid Beatriz Bea Bernice Bianca Brigid Camille Carmen Cecily Celeste Chiara Clara Colette Cora Dahlia Daphne Delia Dina Dolores Edith Edda Elena Eloise Esme Estelle Etta Farah Fatima Fern Flora Freya Gemma Greta Gwen Hana Hattie Hazel Helga Imani Ines Ingrid Iris Ivy Jada Joan Josefina Juno Kamala Katya Keiko Leila Lena Leonor Lidia Linnea Lottie Lucia Mabel Maeve Magda Marisol Maude Mei Mercy Mina Mira Nadia Naomi Nessa Nora Odette Olga Opal Paloma Pearl Petra Priya Ramona Rhoda Rosa Ruth Sabine Salma Selma Sigrid Sofia Soraya Stella Sunita Tamsin Tess Thea Uma Valentina Vera Wanda Willa Yara Yolanda Zadie Zora`);
const EITHER = split(`Ari Ash Avery Blair Brook Cal Casey Corin Dara Devon Ellis Emery Farrow Frankie Greer Harper Hollis Indigo Jess Jules Kai Kestrel Kit Lane Logan Lowe Marlo Morgan Noor Oakley Owen Parker Quill Quinn Reese Ren Remy River Robin Rory Rowan Sage Sam Sasha Shay Skyler Sol Tatum Vesper Winter`);
export const NAMES = [...MEN, ...WOMEN, ...EITHER];
/** A name nobody in taken has. sex: 0 male, 1 female, or nothing for any. random: a number from 0 to 1. */
export function nameFor(sex, taken, random) {
  const used = new Set(taken), list = sex === 0 ? [...MEN, ...EITHER] : sex === 1 ? [...WOMEN, ...EITHER] : NAMES, free = list.filter((name) => !used.has(name)), pool = free.length ? free : NAMES.filter((name) => !used.has(name));
  if (pool.length) return pool[Math.floor(random * pool.length)];
  const name = list[Math.floor(random * list.length)]; let n = 2; while (used.has(`${name} ${n}`)) n++; // hundreds of people later
  return `${name} ${n}`;
}
