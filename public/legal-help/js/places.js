// The 33 counties with the self-help page of their court district, the 23 tribes named in the State's survey of August 2025, and the federal poverty guidelines of 2026.
const D = { first: 'Los Alamos|Rio Arriba|Santa Fe', second: 'Bernalillo', third: 'Doña Ana', fourth: 'Guadalupe|Mora|San Miguel', fifth: 'Chaves|Eddy|Lea', sixth: 'Grant|Hidalgo|Luna', seventh: 'Catron|Sierra|Socorro|Torrance', eighth: 'Colfax|Taos|Union', ninth: 'Curry|Roosevelt', tenth: 'De Baca|Harding|Quay', eleventh: 'McKinley|San Juan', twelfth: 'Lincoln|Otero', thirteenth: 'Cibola|Sandoval|Valencia' };
export const COUNTY = Object.fromEntries(Object.entries(D).flatMap(([d, names]) => names.split('|').map(n => [n, d])).sort((a, b) => a[0].localeCompare(b[0], 'es')));
export const COUNTIES = Object.keys(COUNTY);
export const selfHelp = county => `https://${COUNTY[county]}district.nmcourts.gov/self-representation/`;
export const TRIBES = ['Acoma Pueblo', 'Cochiti Pueblo', 'Fort Sill Apache Tribe', 'Isleta Pueblo', 'Jemez Pueblo', 'Jicarilla Apache Nation', 'Laguna Pueblo', 'Mescalero Apache Tribe', 'Nambé Pueblo', 'Navajo Nation', 'Ohkay Owingeh', 'Picuris Pueblo', 'Pojoaque Pueblo', 'San Felipe Pueblo', 'San Ildefonso Pueblo', 'Sandia Pueblo', 'Santa Ana Pueblo', 'Santa Clara Pueblo', 'Santo Domingo Pueblo', 'Taos Pueblo', 'Tesuque Pueblo', 'Zia Pueblo', 'Zuni Pueblo'];
export const HELP = { phone: '1-855-268-7804', tel: 'tel:+18552687804', page: 'https://selfrepresentation.nmcourts.gov/new-mexico-courts-helpline/', lawyer: 'https://www.sbnm.org/For-Public/Find-a-Lawyer' };
/** Yearly poverty guideline of 2026 for the 48 states, in dollars. */
export const guideline = people => 15960 + 5680 * (Math.max(1, people) - 1);
export const percent = (monthly, people) => Math.round(monthly * 12 / guideline(people) * 100);
