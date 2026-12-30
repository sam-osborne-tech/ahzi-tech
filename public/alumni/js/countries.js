// One spelling for each country, its three-letter code, and the other spellings that the lists use.
const table = `BRA|Brazil|Brasil
MEX|Mexico|México
COL|Colombia
PER|Peru|Perú
BOL|Bolivia
KEN|Kenya
GHA|Ghana
NGA|Nigeria
CIV|Côte d’Ivoire|Ivory Coast|Cote d'Ivoire
GMB|The Gambia|Gambia, The|Gambia
SWZ|Eswatini|Swaziland
CPV|Cabo Verde|Cape Verde
MAR|Morocco
JOR|Jordan
EGY|Egypt
TUR|Türkiye|Turkey
GEO|Georgia
MDA|Moldova|Moldova, Republic of
MKD|North Macedonia|Macedonia
CZE|Czechia|Czech Republic
POL|Poland
HUN|Hungary
KOR|South Korea|Korea, South|Republic of Korea
VNM|Vietnam|Viet Nam
IDN|Indonesia
PHL|Philippines
NPL|Nepal
IND|India
BGD|Bangladesh
KAZ|Kazakhstan
LKA|Sri Lanka
TZA|Tanzania|Tanzania, United Republic of
UGA|Uganda
ZMB|Zambia
ROU|Romania
EST|Estonia
CHL|Chile
ARG|Argentina
ECU|Ecuador
JAM|Jamaica
TTO|Trinidad and Tobago|Trinidad & Tobago
PAK|Pakistan
THA|Thailand
MNG|Mongolia
FJI|Fiji
ETH|Ethiopia
MNE|Montenegro
BIH|Bosnia and Herzegovina`;

export const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').replace(/Ł/g, 'L').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/ı/g, 'i').replace(/[’‘`]/g, "'").toLowerCase().trim();

export const countryName = {};
const known = new Map();
for (const line of table.split('\n')) {
  const [code, name, ...others] = line.split('|');
  countryName[code] = name;
  for (const spelling of [code, name, ...others]) known.set(plain(spelling), code);
}

export const countryCode = (text) => known.get(plain(text)) ?? '';
export const sinceThen = { swaziland: 'the name before 2018', macedonia: 'the name before 2019' };
