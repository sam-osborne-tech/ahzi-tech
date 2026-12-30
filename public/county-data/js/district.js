// Who Represents This Address: the district, the city or community, and what follows from it.
import { GIS, $, h, ask, rows, say, number, addressField, read_choices, keep_choices, sorry } from './lib.js';
import { TileMap } from './map.js';

const LAYERS = `${GIS}LACounty_Dynamic/Political_Boundaries/MapServer`;
const DISTRICTS = 27, CITIES = 19, COMMUNITIES = 23;
const EXAMPLE = '600 East Mariposa Street, Altadena, 91001';

const first = read_choices(), answer = $('#answer'), map = new TileMap($('#map'));
let place, turn = 0;

const at = (what, layer, point, extra, needed) => ask(what, `${LAYERS}/${layer}/query`, {
  geometry: `${point[0]},${point[1]}`, geometryType: 'esriGeometryPoint', inSR: 4326, spatialRel: 'esriSpatialRelIntersects', outFields: '*', returnGeometry: false, ...extra,
}, needed);

async function search() {
  const mine = ++turn, { at: point } = place;
  answer.setAttribute('aria-busy', 'true');
  keep_choices({ address: place.own ? '' : place.name });
  try {
    const [all, city, community] = await Promise.all([
      ask('The outlines of the five districts', `${LAYERS}/${DISTRICTS}/query`, { where: '1=1', outFields: 'DISTRICT,AREA_SQMI', returnGeometry: true, outSR: 4326, maxAllowableOffset: 0.0006 }, true),
      at('The city of this address', CITIES, point),
      at('The community of this address', COMMUNITIES, point, { returnGeometry: true, outSR: 4326, maxAllowableOffset: 0.0004 }),
    ]);
    // Every place in the County lies in a city or in an unincorporated area. A point in neither is outside.
    const district = city.features.length ? rows(await at('The district of this address', DISTRICTS, point, {}, true))[0] : null;
    if (mine !== turn) return;
    draw(all, district, rows(city)[0], community.features[0]);
  } catch { if (mine === turn) { map.show({ here: point }); sorry(answer, search); } }
  finally { if (mine === turn) answer.removeAttribute('aria-busy'); }
}

const telephone = (digits) => `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;

function draw(all, district, city, community) {
  const near_link = `../#${new URLSearchParams({ address: place.own ? '' : place.name })}`, where = place.own ? 'Your location' : place.name.replace(/, \d{5}$/, '');
  if (!district) {
    answer.replaceChildren(h('div', { class: 'plain' }, h('h2', {}, 'Outside Los Angeles County'), h('p', {}, `${where} is not in one of the County's five districts.`)));
    map.show({ here: place.at, outlines: outlines(all) });
    return;
  }
  const n = district.DISTRICT, free = city?.CITY_TYPE === 'Unincorporated', local = community?.attributes.COMMUNITY;
  answer.replaceChildren(
    h('div', { class: 'big' }, h('h2', {}, 'Supervisorial District ', h('b', {}, n)),
      h('p', {}, `${where} is in District ${n}, one of five. It covers ${number(Math.round(district.AREA_SQMI))} square miles. Its voters elect one of the five members of the Board of Supervisors, which governs the County.`),
      h('p', {}, h('a', { href: 'https://lacounty.gov/government/board-of-supervisors/', rel: 'noopener' }, 'See Who Serves on the Board Today'))),
    free ? h('div', { class: 'plain' }, h('h2', {}, `${local || 'This Place'} Has No City Hall`),
      h('p', {}, `${local || 'This place'} is unincorporated: it belongs to no city. The Board of Supervisors represents its residents directly, and County departments provide the local services.`),
      h('p', {}, h('a', { href: 'https://lacounty.gov/muas/', rel: 'noopener' }, 'Open the County\'s Guide to Services in Unincorporated Areas')))
      : h('div', { class: 'plain' }, h('h2', {}, `${city.CITY_LABEL} Has Its Own City Hall`),
        h('p', {}, `The city government runs the local services${local && local !== city.CITY_NAME ? ` in ${local}` : ''}. The County serves this address too, with elections, tax collection, public health, social services and flood control.`),
        h('p', { class: 'ways' }, city.URL && h('a', { href: `https://${city.URL.replace(/^https?:\/\//, '')}`, rel: 'noopener' }, `City of ${city.CITY_LABEL}`), /^\d{10}$/.test(city.PHONE) && h('a', { href: `tel:+1${city.PHONE}` }, telephone(city.PHONE)))),
    h('div', { class: 'plain' }, h('h2', {}, 'What Is Close By'), h('p', {}, h('a', { href: near_link }, 'Find Libraries, Clinics and Other Services Near This Address'))));
  map.show({ here: place.at, outlines: [...outlines(all, n), ...(community?.geometry ? [{ rings: community.geometry.rings, kind: 'home', fit: true }] : [])] });
  say(`${where} is in Supervisorial District ${n}. ${free ? `${local || 'It'} is unincorporated.` : `The city is ${city.CITY_LABEL}.`}`);
}
const outlines = (all, n) => all.features.map(({ attributes, geometry }) => ({ rings: geometry.rings, kind: attributes.DISTRICT === n ? 'mine' : '' })).sort((a, b) => a.kind.localeCompare(b.kind));

const field = addressField((chosen) => { place = chosen; $('#example').hidden = true; search(); });
field.input.value = first.address || EXAMPLE;
field.go(field.input.value).then(() => { $('#example').hidden = !!first.address; });
