import { PRODUCTS, families } from './catalog-data.mjs?v=2.6';

const modelAliases = [
  [/\bct\s*-?\s*83\b/, 'ct83'], [/\bct\s*-?\s*85\b/, 'ct85'],
  [/\bct\s*-?\s*325\b/, 'mesh'], [/\bct\s*-?\s*16\b/, 'ct16'], [/\bct\s*-?\s*74\b/, 'ct74'],
  [/\bknauf\s+a\b.*(?:3000|3\s*m\b)|\bplyt\w*\s+(?:g-?k\s+)?(?:dlug\w*|3\s*m\b)/, 'a30'],
  [/\bknauf\s+a\b|\bgkb\b/, 'a26'], [/\bh2\b|\bplyt\w*\s+impregnowan/, 'h26'],
  [/\bperlfix\w*|\bklej\w*\s+(?:gipsow\w*|do (?:plyt\w*\s+g[- ]?k|suchego tynku))/, 'perlfix'],
  [/\buniflott\w*|\bmas\w* (?:\w+ )?do spoin\w*/, 'joint'],
  [/\bkurt\b|\btasm\w* (?:\w+ )?(?:spoin\w*|do spoin\w*)/, 'tape'],
  [/\bkatownik\w*.*\bua\b/, 'ua-angle'], [/\b(?:uchwyt\w*|knauf)\s+es\b|\bes\s+60\s*\/\s*120\b/, 'es'],
  [/\bprofil\w*\s+(?:knauf\s+)?cd\b|\bcd\s+60\s*\/\s*27\b/, 'cd'],
  [/\bprofil\w*\s+(?:knauf\s+)?ud\b|\bud\s+28\s*\/\s*27\b/, 'ud'],
  [/\bprofil\w*\s+(?:norgips\s+)?cw\b|\bcw\s*75\b/, 'cw'],
  [/\bprofil\w*\s+(?:norgips\s+)?uw\b|\buw\s*75\b/, 'uw'],
  [/\bprofil\w*\s+(?:(?:oscieznicow\w*|knauf)\s+)*ua\b|\bua\s*75\b/, 'ua'],
  [/\btasm\w*\s+(?:uszczelniaj\w*|akustycz\w*)/, 'seal'],
  [/\bkolek\w*\s+do szybkiego montazu|\bkolk\w*\s+(?:montaz\w*|do (?:prowadnic|profil))|\blacznik\w*\s+do mocowania prowadnic/, 'anchor'],
  [/\btn\s*-?\s*35\b/, 'tn35'], [/\btn\s*-?\s*25\b/, 'tn25'],
  [/\baku[ -]?plyt\w*\s+50\b|\bwel(?:n|e)\w*\s+(?:szklan\w*\s+)?50\s*mm\b/, 'wool50'],
  [/\baku[ -]?plyt\w*|\bwel(?:n|e)\w*\s+(?:szklan\w*\s+)?75\s*mm\b/, 'wool75'],
  [/\bmultiprotec\w*|\bpodklad\w* .*\bwinyl\w*/, 'underSpc'],
  [/\b(?:podklad|mat)\w*\s+kork\w*/, 'underLam'], [/\blistw\w*\s+przypodlog\w*/, 'skirt'],
  [/\bkronostep\w*|\bk396\b|\blaminat\w*/, 'laminate'],
  [/\barbiton\w*|\bharlow\b|\bspc\b|\bwinyl\w*/, 'vinyl'],
  [/\bbarlinek\w*|\bdes(?:ka|ki|ek|ke)\s+warstwow\w*/, 'wood'],
  [/\b(?:eps|styropian|austrotherm)\w*.*\b(?:20\s*cm|200\s*mm)\b/, 'eps20'],
  [/\b(?:eps|styropian|austrotherm)\w*.*\b(?:10\s*cm|100\s*mm)\b/, 'eps10'],
  [/\b(?:eps|styropian|austrotherm)\w*.*\b(?:15\s*cm|150\s*mm)\b/, 'eps15'],
  [/\bklej\w*\s+do\s+(?:styropian\w*|eps\b)/, 'ct83'],
  [/\bklej\w*\s+do siatk\w*|\bzapraw\w*\s+do\s+(?:zbrojenia|styropian\w*)/, 'ct85'],
  [/\bsiatk\w*\s+(?:zbroj\w*|elewac\w*|do (?:elewac\w*|ocieplen\w*))/, 'mesh'],
  [/\bgrunt\w*\s+(?:kwarcow\w*|do tynk\w*|pod tynk\w*)/, 'ct16'],
  [/\btynk\w*\s+(?:silikon\w*|baranek)|\bsilikonow\w*\s+tynk\w*/, 'ct74'],
  [/\b(?:lacznik|lacznikow|kolek|kolk)\w*.*\b(?:do\s+)?(?:styropian\w*|eps|ocieplen\w*)\b/, 'facadepin'],
  [/\blistw\w*\s+(?:startow\w*|cokolow\w*)/, 'starter'], [/\bnaroznik\w*\s+(?:z siatk\w*|elewac\w*)/, 'corner'],
  [/\bt\s*-?\s*18\b|\bblachotrapez\w*|\bblach\w*\s+trapez\w*/, 't18'],
  [/\b(?:venecj\w*|budmat\w*|blachodachow\w*)/, 'venecja'],
  [/\b(?:strotex\w*|membran\w*|mebran\w*|mebrana|foli\w*\s+dachow\w*)/, 'membrane'],
  [/\b(?:wkret\w*\s+dachow\w*|farmersk\w*|epdm)\b/, 'roofScrew'],
  [/\bobrobk\w*\s+gorn\w*\s+krawedz\w*/, 'topFlash'],
  [/\bpas\w*\s+nadrynnow\w*/, 'eaveFlash'], [/\b(?:gasior\w*|gasiory|kaleni\w*)/, 'ridgeFlash'],
  [/\bwiatrownic\w*/, 'vergeFlash'],
  [/\bdekoral\w*|\bakrylit\w*/, 'akrylit'], [/\bcaparol\w*|\bindeko\w*/, 'indeko'],
  [/\bgruntolit\w*|\bkreisel\w*|\bgrunt\w*\s+(?:wodn\w*|pod farb\w*)/, 'grunt'],
  [/\buni[ -]?mat\w*/, 'unimata'], [/\bsuper[ -]?mat\w*/, 'supermata'],
  [/\bmotive\b|\binter[- ]?s\b|\bpac[ae]\b|\bpac[yeę]\b|\bszpachel\w*/, 'motive'],
  [/\b(?:palisad\w*|obrzez\w*|kraweznik\w*)|\bbruk\b/, 'bruk'],
];

const categoryAliases = [
  [/\bplyt\w*.*\b(?:g[- ]?k|gipsowo[- ]?karton\w*|knauf)\b/, ['a26','a30','h26']],
  [/\bprofil\w*\s+(?:do (?:plyt|zabudow)\w*|knauf|stalow\w*)/, ['cd','ud','cw','uw']],
  [/\bwkret\w*.*\b(?:plyt\w*|g[- ]?k)\b/, ['tn25','tn35']],
  [/\bpodklad\w*\s+pod\s+(?:panel\w*|podlog\w*)/, ['underLam','underSpc']],
  [/\b(?:styropian\w*|eps\b|austrotherm\w*)/, ['eps10','eps15','eps20']],
  [/\b(?:wel(?:n|e)\w*|isover\w*|izolacj\w*|ociepl\w*)\b.*\b(?:poddasz\w*|dach\w*)|\b(?:poddasz\w*|dach\w*)\b.*\bwel(?:n|e)\w*/, ['unimata','supermata']],
  [/\b(?:wel(?:n|e)\w*|izolacj\w*|isover\w*)\b/, ['wool50','wool75','unimata','supermata']],
  [/\b(?:obrobk\w*|akcesor\w*)\s+dach\w*/, ['eaveFlash','ridgeFlash','vergeFlash']],
  [/\bgrunt\w*\b/, ['grunt','ct16']],
  [/\btynk\w*\b/, ['ct74']],
  [/\bblach\w*\b/, ['t18','venecja']],
  [/\b(?:narzedz\w*|walk\w*|pedzl\w*|pedzel\w*)\b/, ['motive']],
  [/\b(?:otoczen\w*\s+dom\w*|ogrod\w*)\b/, ['bruk']],
];

export const categoryProducts = {
  gk:['a26','h26','cd'], floor:['laminate','vinyl','wood'], facade:['eps15','ct83','ct74'],
  roof:['t18','venecja','membrane'], paint:['akrylit','indeko','grunt'], insulation:['wool75','unimata','supermata'],
  tools:['motive'], outdoor:['bruk'],
};
export { families };

export function catalogMatch(text) {
  const match = modelAliases.find(([pattern])=>pattern.test(text));
  if (match) return [match[1]];
  return categoryAliases.find(([pattern])=>pattern.test(text))?.[1] ??
    (text === 'chemia budowlana' ? ['ct83','ct85','grunt'] : undefined);
}

export function isTileAdhesive(text) {
  const adhesive=/\b(?:klej\w*|klei\w*|klaj\w*|zapraw\w*)\b/.test(text);
  return (adhesive && /\b(?:plyt(?:ek|k\w*)|gres\w*|glazur\w*|kafelk\w*|ceramik\w*)\b/.test(text)) ||
    ((adhesive || /\bceresit\b/.test(text)) && /\bcm[ -]?\d{2}\b/.test(text));
}

export function exactProduct(text, normalize) {
  let code, bestLength=0;
  for(const [key,item] of Object.entries(PRODUCTS)){
    const name=normalize(item.name);
    if(name.length>bestLength && text.includes(name)){
      code=key;
      bestLength=name.length;
    }
  }
  return code;
}
