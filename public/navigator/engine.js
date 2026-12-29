/* The whole decision engine. It runs in the visitor's browser and in Node, makes no network calls and stores nothing. */
(function (root) {
  'use strict';

  const bytes = t => typeof atob === 'function' ? Uint8Array.from(atob(t), c => c.charCodeAt(0)) : Uint8Array.from(Buffer.from(t, 'base64'));

  /* 1. The small language model: one row of scores per word piece, 22 needs wide. Taught by an open model (bge-small-en-v1.5, MIT licence). */
  class Model {
    constructor({ codes, scale, cut, words, weight, score }) {
      Object.assign(this, { codes, scale, cut, sure: 0.5, alarm: 0.4, weight: bytes(weight), score: new Int8Array(bytes(score).buffer), index: new Map(words.split('\n').map((w, i) => [w, i])) });
    }
    pieces(word) {
      const out = [];
      for (let from = 0; from < word.length;) {
        let to = word.length, hit = -1;
        while (to > from && (hit = this.index.get((from ? '##' : '') + word.slice(from, to)) ?? -1) < 0) to--;
        if (hit < 0) return out;
        out.push(hit); from = to;
      }
      return out;
    }
    rate(text) {
      const n = this.codes.length, sum = new Float64Array(n); let size = 0;
      for (const word of split(text)) for (const i of this.pieces(word)) {
        const w = this.weight[i] / 255; size += w * w;
        for (let k = 0; k < n; k++) sum[k] += this.score[i * n + k];
      }
      const f = this.scale / (Math.sqrt(size) || 1); return sum.map(x => x * f);
    }
  }
  const clean = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"');
  /* Long words people misspell are matched to the words our rules know. */
  const LONG = 'unemployment certificate certification electrician apprenticeship transportation apartment homeless eviction electricity groceries insurance medicaid depression depressed anxiety background probation immigration citizenship disability wheelchair veteran military interview application computer internet business diploma daycare babysitter childcare warehouse construction plumbing welding mechanic forklift delivery restaurant customer receptionist housekeeping landscaping security bankruptcy medicine prescription suicide suicidal hospital recovery counseling counselor resume license suspended experience employment'.split(' '), KNOWN = new Set(LONG);
  const near1 = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)); };
  const spell = t => t.replace(/\b[a-z]{6,}\b/g, w => KNOWN.has(w) || KNOWN.has(w.replace(/s$/, '')) ? w : LONG.find(k => k.length > 5 && w[0] === k[0] && near1(w, k)) || w);
  const split = t => clean(t).replace(/'/g, '').match(/[a-z0-9]+/g) || [];
  const clauses = t => clean(t).split(/[.!?;,\n]+|\b(?:and|but|so|because|also|plus|then|cause|cuz|since|while)\b/).map(s => s.trim()).filter(s => split(s).length);

  /* 2. Plain rules. Exact, readable and first in line. */
  const RULES = {
    work: /\b(needs?|wants?|find|finding|get|getting|love|like|take|apply for|looking for|look for|seeking|landing|another) (?:(?!(?:off|out|to|at|from|late|my|in|for|with|i|we|he|she|they|while|when|who|that|before|after|during|and|but|or|is|are|of course)\b)[\w'.-]+ ){0,4}(jobs?|work|employment|role|position)\b(?! (clothes|clothing|boots|shoes|pants|shirts?|uniforms?|permit|authorization|visa|history|site))|\b(gotta|got to|have to|has to|need to|must|trying to) (have|get|find|land) (?:\w+ ){0,3}(job|work)\b|\blaid off\b|\blost (my|his|her) job\b|\bunemployed\b|\bout of work\b|\b(who.?s|who is|is anyone|anyone|places?|anybody) hiring\b|\b(who|places? that|anybody|anyone) (will |would )?hires?\b|\bhire (me|him|her|felons|people|someone)\b|\bcan (i|he|she) (still |legally )?work\b|\b(never|not) (had a (real )?job|worked)\b|\b(ready|willing|wants?|trying) to work\b|\bgo to work tomorrow\b|\bgive (me|him|her) (a chance|an? (application|interview|shot))\b|\b(contract|assignment|position) (ended|ends|is ending)\b|\bmy last day (as|is|was)\b|\bmore hours\b|\bmy hours\b|\blet me go\b|\bgot let go\b|\bgot fired\b|\bjob search\b|\b(my|a) resume\b|\bjob interview\b|\blooking for (something|anything|part.?time|full.?time)\b|\bback to work\b|(?<!\b(got|have|had|has|me|him|her|start|started|keep) )\b(a|any|some) jobs?\b(?! (offer|title|fair|site|in this economy))|\b(every|each) (job|application)\b|\bnobody (calls|hires|will hire)\b|\bearn(ing)? (some |more |my own |a little )?(money|income)\b|\b(no idea|don'?t know|idk|not sure|unsure) (what|which way) (i (want|wanna|should) )?(to )?(do|go)\b(?! about)|\bmake (some |more )money\b|\b(just|still|only) want to (work|drive|cook|clean|build|paint|teach)\b|(?<!\bwork(ing|ed)? )\b(part|full).?time\b|\bstart paying rent\b|\bnever had a job\b|\b(can'?t|hard to|trouble) (hold|keep|get|find) (down )?(a |any )?(job|work)\b|\bpays? (more|better)\b|\bbetter pay\b/,
    training: /\b(certificat(e|ion)|get certified|learn a trade|trade school|vocational|apprentice(ship)?|career change|change careers?|switch(ing)? careers?|new career|back to school|training|get my cdl|cdl (class|school|license)|take (a )?class(es)?|courses?)\b|\blearn (something|a) new\b|\b(can|could|somewhere|place|want|like|try\w*) (i |to |where i can )?(can )?learn\b|\bteach me\b|\bboot ?camp\b|\bdo something else\b|\blearn (a )?(new )?(skills?|trade)\b|\bnew skills?\b|\b(become|becoming|study to be|train to be|go to school for|get into) (a |an )?\w+/,
    diploma: /\b(ged|hiset|high school equivalency)\b|\b(no|without a|don'?t have (a|my)|never got (a|my)|get my|need my|finish my) (high school |hs )?diploma\b|\b(never|didn'?t|did not) (finish(ed)?|graduated?|complete)( from)?( high)? ?school\b|\bdropped out\b(?! of (college|uni\w*|app state|unc\w*|nc state|nursing|cpcc|community))|\bdrop out\b|\b(quit|left) (high )?school\b|\b(only|made it|got|went)[^.]{0,14}\b(7|8|9|10|11)th grade\b/,
    english: /\b(esl|esol|english (class|classes|lessons|course))\b|\b(learn|improve|better|practice|speak|study)\b[^.]{0,18}\benglish\b|\benglish (is|isn'?t|not)\b[^.]{0,20}\b(good|great|strong|second|first)\b/,
    childcare: /\b(day ?care|child ?care|baby ?sitter|baby ?sit|sitter|after.?school (care|program)|preschool|pre-?k)\b|\bwatch (my|the|our) (kids?|child(ren)?|son|daughter|baby|toddler|boys?|girls?|grandkids?|little)|\b(nowhere|nobody|no one|no place|someone|somebody|anyone|anybody|who) (?:\w+ ){0,3}(keep|leave|watch|sit with) (her|him|them|the|my|our)\b/,
    transport: /\b(no|(don'?t|doesn'?t|didn'?t) have( a| my)?|without a|need a|lost my) (car|ride|vehicle|transportation|way to get)\b|\b(bus|train|rail) (fare|pass|ticket|line|route)|\bcar (broke|died|is broke|won'?t start|got repo|got totaled)|\b(take|ride|on) the bus\b|\btransportation\b|\bbus(es)? (stops?|doesn'?t|don'?t|quits?|isn'?t|won'?t|only)\b|\b(for|catch|by) the bus\b|\bgas money\b|\bmoney for gas\b|\btransmission\b|\b(my|the|our) (car|truck|van) (is |just |has )?(broke|broken|died|dead|in the shop|repo\w*|totaled|quit)\b|\bl\w{3,8}e (is |got |was |has been )?(suspended|revoked)|\b(suspended|revoked) li\w+|\bget(ting)? to work\b/,
    food: /\b(food (pantry|bank|box|help)|grocer(y|ies)|hungry|nothing to eat|(no|need|needs|get|some|free|buy|for) food|out of food|enough (food|to eat)|meals on wheels|free meals?|feed (my|the|our))\b/,
    housing: /\b(homeless|shelter|evicted|(place|somewhere) to (stay|live|sleep)|nowhere to (go|live|stay|sleep)|couch.?surf\w*|sleep(ing)? (in (my|the|a|our) (car|truck|van)|outside|on)|living in (my|a|the|our) (car|motel|hotel|van|truck)|affordable (housing|apartment|place|home)|section 8|couch to couch|(need|find|want|get|looking for|afford|rent) (?:(?!job|work)\w+ ){0,4}(a )?(place|room|apartment)\b(?! (to (work|eat|park)|where|that))|(every|any|no) (apartment|landlord|place) (wants?|will|takes?|asks?)|sober (living|place|house)|halfway house|aged out|low.?income (housing|apartment)|kicked (me |us )?out|(staying|living) (at|in) (a |the )?(motel|hotel)|(hotel|motel) (til|till|until|by the week)|rent to (us|me)|lost (everything|(our|my) (home|house|apartment|place))|house fire|(stay|living|staying) (with|at) (a )?friends?)\b/,
    bills: /\b(behind on|late on|(can'?t|can ?not|could not|couldn'?t|didn'?t) (pay|afford|make)|help (with|paying)|owe)\b[^.]{0,22}\b(rent|light bill|lights|electric|power|water|gas bill|utilit(y|ies)|bills?|mortgage)\b|\b(lights?|power|water|heat|gas|electric(ity)?)\b[^.]{0,14}\b(cut off|shut ?off|turned off|disconnect\w*|is off|got cut)\b|\bno (heat|power|water|electric\w*|lights|hot water)\b|\beviction\b|\bpast due\b|\brent (is )?(due|late|help|assistance)\b|\b(cut|shut) off (my|our) (lights?|power|water|gas|heat)/,
    clothes: /\b(work|interview|dress|professional|warm|winter|nice) (clothes|clothing|outfit|boots|shoes|coat|attire)\b|\bclothes (for (work|an?|the|my|school|court)\b|to (wear|work))\b|\bnothing to wear\b|\b(steel.?toe|scrubs|uniforms?|work boots)\b|\ba suit\b/,
    health: /\b(no|without|don'?t have( any)?|lost my|can'?t afford) (health |medical |dental )?(insurance|coverage)\b|\buninsured\b|\b(see|need|find|get to) (a |the )?(doctor|dentist|eye doctor|clinic)\b|\b(tooth ?ache|tooth|teeth|prescriptions?|insulin|medications?|my meds|glasses|free clinic|check.?up|medical bills?|prenatal|dental|medicines?|inhaler|asthma|refills?|blood pressure|diabet\w+)\b/,
    mental: /\b(depress(ed|ion)|anxiety|counsel(ing|or)|therap(y|ist)|rehab|sober|sobriety|in recovery|addict(ed|ion)?|alcoholi(c|sm)|drinking|panic attacks?|ptsd|grie(f|ving)|mental health|someone to talk to|burn(ed|t) out|overwhelmed|stress(ed|ful)?( out)?|days (clean|sober)|getting out of (treatment|detox)|treatment center|detox|can'?t sleep|don'?t sleep|cry(ing)? (every|all|a lot)|hopeless|so lonely)\b/,
    record: /\b(felony|felons?|felonies|criminal record|criminal background|background check|probation|parole|prison|jail|incarcerat\w+|expunge\w*|misdemeanors?|did time|doing time|locked up|conviction|convicted|re-?entry|my record|ex.?offender|charges? on|(possession|drug|assault|theft|dui|gun|felony|old) charges?|did \d+ (years|yrs|months)(?! (in|at|as|of|on|with|for)\b)|been (out|home) (\d+|a few|two|three|six) (days|weeks|months)|fresh out)\b/,
    immigration: /\b(immigration|immigrant|visa|green card|asylum|undocumented|(?<!(have|has|got|with) (my|a|his|her) )work (permit|authorization)|refugee|daca|citizenship|ead card|my papers|(waiting (for|on)|without|no|need) (my |our |the |his |her )?papers|until the permit|deport\w*|tps)\b/,
    legal: /\b(lawyer|attorney|legal (help|aid|advice)|court|sued|suing|lawsuit|unpaid wages|wage theft|custody|protective order|restraining order|(didn'?t|did not|never|won'?t|refuses? to) pay me|owes? me (money|wages|pay|my)|(hasn'?t|haven'?t|hasnt|havent|never|not) paid me|suing me|court papers|last (check|paycheck)|tenant rights|illegally)\b/,
    disability: /\b(disabilit(y|ies)|disabled|wheelchair|deaf|hard of hearing|hearing aids?|blind|autis(m|tic)|injur(y|ed)|accommodations?|can'?t (stand|lift|walk|bend)|back (injury|surgery|problems?)|bad (back|knees?|hip)|hurt my (back|knee|shoulder|hand|leg|foot|arm|neck)|epilep\w+|(knees?|back|hips?|shoulders?|hands?) (is|are) (bad|shot|gone|done)|hands? shakes?|(a|the|my|had a) stroke|multiple sclerosis|have ms|arthritis|sciatica|on dialysis|seizures|lost (a|my) (leg|arm|hand|foot|hearing|sight|vision)|no more (kneeling|lifting|standing|bending)|down syndrome|cerebral palsy|workers'? comp)\b/,
    veteran: /\b(veterans?|army|navy(?! (blue|scrubs|suit|pants|polo|shirts?|color))|marines?|marine corps|air force|coast guard|national guard|military|deployed|served (in|two|three|four|my)|the va|dd ?214|(honorable|general|medical) discharge|enlisted|my (deployment|tour)s?|fort (bragg|liberty)|camp lejeune|active duty)\b/,
    youth: /\b(first job|teenager|teen|my (son|daughter|nephew|niece|grandson|granddaughter|kid) (is )?(1[4-9]|2[0-4])|foster care|summer job|high school(er| senior| junior| student)|still in high school|just graduated( from)? high school|(graduated|finished)( from)? (\w+ ){1,3}high\b(?! (honors|score))|(out of|done with|finished with) high school)\b/,
    money: /\b(debts?|credit (score|cards?|report|repair)|(bad|poor|no) credit|credit (is|was)|(my|our) credit|budget(ing)?|bank account|payday loans?|title loan|collections|collectors|student loans?|save money|savings|financial (advice|help|coach\w*)|bankruptcy|overdraft\w*)\b/,
    business: /\b(my own (business|company|shop|salon|restaurant|place)|start(ing)? (a|my|an) ?(own )?(small )?(\w+ )?(business|company|llc)|small business|business (plan|loan|license)|food truck|self.?employed|work for myself|be my own boss|llc|open (a|my|up a|up my|an) (own )?(\w+ ){0,3}(shop|restaurant|salon|store|business|daycare|bakery|barbershop)|grow my (\w+ )?business|(my|side) (\w+ )?business|small loan|startup (money|costs|funds|loan)|make it (legal|official)|get (licensed|insured)|my own (clients|customers))\b/,
    computer: /\b(laptop|computer (class|classes|skills|basics)|wi-?fi|internet|no computer|(never|not good|don'?t know|learn|learned) (\w+ ){0,3}computers?|(don'?t have|need) a (computer|tablet)|(use|using|with) (a )?(computers?|technology|email|excel)|apply online|online (forms?|applications?)|type a resume|microsoft office)\b/,
    benefits: /\b(food stamps?|snap|ebt|medicaid|unemployment (benefits?|check|claim|money|insurance|ran|office|stopped)|(file|filing|apply|applying|applied|sign up) for unemployment|my unemployment|wic|cash assistance|tanf|work first|ssi|ssdi|public assistance|government (help|assistance)|(my|the) stamps|unemployment)\b/
  };

  /* People list what they need: "a job, daycare and a ride". After a word like "need", each thing named in the list counts. */
  const LIST = /(?<!(?:don'?t|dont|do not|doesn'?t|didn'?t|never|not) )\b(?:needs?|needed|looking for|look for|help (?:\w+ )?(?:with|getting|finding|paying)|where (?:can|do|could|would) (?:i|we|he|she) (?:get|find)|trying to (?:get|find)|no|without|can'?t afford|could use|gotta (?:get|find))\b ([^.!?\n]{3,170})/g;
  const ITEM = /,|;|&|\+|\/|\b(?:and|or|plus|no|also|then)\b/, LEAD = /^(?:(?:a|an|the|my|our|his|her|their|some|any|new|better|good|decent|steady|free|cheap|affordable|second|real|full.?time|part.?time|help|with|to|get|find|getting|finding|paying|pay|for|more|enough|just|maybe|even|like) )*/;
  const THING = {
    work: /^(jobs?|work|employment|resumes?)\b(?! (clothes|clothing|boots|shoes|pants|uniforms?|permit|visa|history|training|skills|authorization))/,
    food: /^(food|groceries|baby formula|formula|meals?|something to eat|diapers)\b(?! (truck|stamps?|service|handlers?|safety|industry))/,
    housing: /^(housing|apartment|place|room|shelter|roof|somewhere to (stay|live|sleep))\b(?! (to (work|eat|park|learn|go|move|grow|breathe)|for|where|that))/,
    clothes: /^((work|interview|winter|school) )?(clothes|clothing|shoes|boots|coats?|jackets?|scrubs|uniforms?|suit|steel.?toe\w*)\b/,
    transport: /^(rides?|car|truck|vehicle|transportation|bus (fare|pass|card)|gas (money|card))\b(?! (insurance|seat|payment|note|job|driving|driver|loan|title|wash))/,
    health: /^((health|medical|dental|vision) )?(insurance|doctor|dentist|glasses|medicine|medications?|meds|surgery|check.?up)\b/,
    bills: /^(rent|utilities|bills|(electric|electricity|light|power|water|gas|utility|heating) (bills?|help))\b/,
    training: /^(training|classes|cdl|certifications?|certificate|trade|schooling)\b/,
    diploma: /^(ged|diploma|hiset)\b/, childcare: /^(day ?care|baby ?sitter|child ?care|sitter|after.?school care)\b/,
    computer: /^(computer|laptop|internet|wi.?fi|tablet)\b(?! (jobs?|programming|science|work))/, english: /^(english|esl|esol)\b/,
    legal: /^(lawyer|attorney|legal (help|aid|advice))\b/, mental: /^(counsel(ing|or)|therap(y|ist)|(somebody|someone) to talk to|rehab)\b/, benefits: /^(food stamps?|snap|ebt|medicaid|wic|ssi)\b/
  };
  const listed = t => { const out = new Map(); for (const m of t.matchAll(LIST)) for (const part of m[1].split(ITEM)) { const x = part.trim().replace(LEAD, ''); for (const [c, re] of Object.entries(THING)) { const y = x.match(re); if (y && !out.has(c)) out.set(c, y[0]); } } return out; };

  /* 3. Anything dangerous is answered before anything else. */
  const WHO = `(?:he|she|they|husband|wife|boyfriend|girlfriend|partner|ex|spouse|dad|father|stepdad|stepfather|mom|mother|stepmom|son|daughter|brother|sister|uncle|roommate|baby daddy|baby'?s father|kids'? (?:dad|father)|man i live with|guy i live with)`, LONGAGO = /\b(safe now|years ago|long time ago|long ago|back then|when i was (a kid|little|young|growing up))\b/;
  const URGENT = {
    suicide: /\b(kill(ing)? myself|suicid\w*|(end|ending|take|taking|took) (my (own )?life|it all)|(don'?t|do not|dont) (want|wanna)( to)? (live|be here|be alive|wake up|exist)|(no|any|the) (reason|point) (to|in|of) (live|living|go on|going on|keep going|being here|waking up|life)|better off (?:\w+ ){0,4}(dead|gone|without me|if i (was|were|wasn'?t|weren'?t))|(hurt|harm)(ing)? myself|cutting myself|self.?harm|(want|wanna|wish|ready|like|about) (?:\w+ ){0,3}(to die|dying)\b(?! (for|of|in|to))|wanna die|can'?t go on|not worth living|(rather|wish i (was|were)|if i (was|were)) (be )?(dead|gone|never born)|(tired|sick|done|through) (of|with) (living(?! (in|with|at|on|like|here|off|out|around|next|under|paycheck))|life\b|being alive|being here)|never wake up|not wake up|wouldn'?t wake up|(nobody|no one|noone|nobody'?d) (would|will|even)? ?(miss|notice if) (me|i)|thoughts? (of|about) (dying|death|ending)|(thinking|think|thought) about (dying|death|ending (it|things|my)|jumping|suicide)|nothing (left )?(to live for|left in me)|want it (all )?to (be over|end|stop)|disappear (forever|and never)|don'?t see (a|any|the) (point|reason) (in|to|of)|(goodbye|good bye|suicide) (letters?|notes?))\b/,
    violence: new RegExp(`\\b(${WHO}(?: (?:\\w|')+){0,6} (?:hits?|beats?|beat|chok\\w+|hurts?|threaten\\w*|abus\\w+|push(?:es|ed)|punch\\w*|slap\\w*|stalk\\w*|grab\\w*|shov\\w+|kick(?:s|ed)|throws?|threw)(?: (?:on|at|things at|stuff at))? (?:me|us|my (?:kids?|son|daughter|baby|little|mom|children)|the (?:kids?|baby|children))\\b(?! out)|${WHO}(?: (?:\\w|')+){0,3} (?:won'?t|wont|doesn'?t|doesnt|never|refuses to|not) lets? me (?:leave|work|go|see (?:my (?:mom|mother|family|friends|sister|doctor)|anyone|anybody|people)|have|drive|talk|out|use)|${WHO}(?: (?:\\w|')+){0,4} (?:checks|goes through|tracks|took|takes|hides|broke|smashed|keeps) my (?:phone|keys|money|check|papers|passport|id|arm|nose|jaw|location)|${WHO}(?: (?:\\w|')+){0,3} (?:follows|following|finds|found) me|${WHO} (?:doesn'?t|doesnt|can'?t|cant|won'?t|wont) (?:know|find)(?: out)? (?:about|where|me|us)|${WHO}(?: (?:\\w|')+){0,3} (?:has|have|got|pulled|keeps) (?:a|the|his|her) (?:gun|knife)|(?:put|puts|laid|lays) (?:his|her|their) hands on (?:me|us|my)|abusive|being abused|domestic (?:violence|abuse)|(?:black eye|bruises)|(?:afraid|scared|terrified) (?:of (?:him|her|them|my (?:husband|wife|ex|boyfriend|girlfriend|dad|father|stepdad|son|partner|roommate|brother|uncle))|to (?:go|be) home|(?:at|in) (?:my|our)(?: own)? (?:home|house|apartment)|he|she|for my (?:life|kids|safety))|(?:don'?t|not|isn'?t|dont|never) (?:feel )?safe (?:at home|there|with|in my|around)|unsafe at home|(?:threat\\w*|going|gonna|said (?:he|she)(?:'d| would| will)) (?:to )?(?:kill|hurt) (?:me|us)\\b(?! (?:lol|haha|if i))|restraining order|protective order|(?:get|got|getting|run|hid\\w*|leav\\w+) (?:away )?from (?:him|her|my (?:husband|wife|ex|boyfriend|girlfriend|dad|stepdad))|(?:hit|hits|beats?|shoves?|slaps?|choke[sd]?|punche[sd]) (?:me|us) (?:when|if|and|every|again|last))\\b`),
    medical: /\b(overdosing|(just|is|he|she) overdosed(?! (last|two|a|in|years))|can'?t breathe|(trouble|hard time) breathing|not breathing|stopped breathing|chest pains?|chest (is )?(hurts?|hurting|tight)( (so )?bad| right now| real bad)|bleeding (bad|a lot|out|everywhere|heavily|and it)|won'?t stop bleeding|having an? (stroke|heart attack|seizure)|having seizures|in labor|water (just )?broke|passed out|blacked out(?! (last|years))|unconscious|won'?t wake up|not waking up|throat is (closing|swelling)|(took|taken|swallowed) (too many|a (bunch|lot|whole bottle|bottle|handful) of|all (my|of my|his|her)) (pills|meds|medication|medicine)|drank (bleach|antifreeze)|(face|arm|side) (is|went|just went) numb)\b/
  };

  /* Wording our second test taught us. It is kept apart so anyone can see where a rule came from. */
  const ALSO = {
    work: /\binterviews?\b(?! (clothes|outfit))|\bgives? (me )?(work|jobs?)\b|\b(needs?|want|at least) (at least )?\$?\d\d(\.\d\d?)? ?(an?|per) ?h(ou)?r\b|\bneed \$?\d\d\.\d\d\b|\b(needs?|wants?|looking for|find) something (closer|stead\w+|year.?round|better|else|different|off my feet|full|part|that pays)\b|\b(went|been|gone) (thru|through) (\w+ ){0,2}jobs\b|\b(every|any|each) (place|job|where) i (apply|applied)\b|\bgot cut (from|at)\b|\bcut (me|my hours) (down )?to\b|\bwhat (kind of |other )?(work|jobs?) (is|are|can|could|do|would)\b|\bany jobs?\b/,
    housing: /\bwants? (me|us) (gone|out)\b|\bput (me|us) out\b|\b(lose|losing) (the|my|our) (house|home|apartment|place)\b|\bwhere (i'?m|i am|we|we'?re) (gonna|going to|gon|supposed to) (live|stay|sleep|go)\b|\b(different|other) (peoples?'?s?|folks) (couch|couches|house|houses)\b|\b(anywhere|somewhere|where) (we|i) can (sleep|stay)\b|\bout of my lease\b|\bstay (here )?another night\b/,
    food: /\bsomething to eat\b|\b(supposed|able) to eat\b|\bout of (baby )?formula\b/,
    training: /\b(cpcc|central piedmont|community college)\b|\balways wanted to be an? \w+/,
    diploma: /\bhave to have (your|a|my|the) (high school )?(diploma|ged)\b/,
    bills: /\bduke energy\b|\bpiedmont natural gas\b|\bthese bills\b|\b(water|power|light|electric|gas) (bill )?(is|was) (late|due|behind)\b|\bbehind on (the |my |our )?(electric\w*|lights?|power|water|gas|rent|bills?)\b/,
    money: /\b(build|building|fix|fixing|rebuild) (my |up )?credit\b|\bbank ac+ounts?\b/,
    business: /\b(permit|license) to sell\b|\bi sell (?!(insurance|cars|phones|real estate|houses|homes|shoes|clothes)\b)|\bsell (them|it|my \w+) online\b/,
    transport: /\bcan'?t drive\b|\bno (gas|way) to get\b|\bl\w{3,8}e been (suspended|revoked)\b/,
    mental: /\b(mom|mother|dad|father|wife|husband|son|daughter|brother|sister|grandma|he|she) (passed|died)\b|\bhaven'?t been right\b|\bi can talk to\b|\bon (that |the )?(fentanyl|heroin|meth|crack|dope)\b|\brelaps\w+\b|\blose my temper\b|\bstop crying\b/,
    legal: /\bexpung\w+|\bout of my lease\b|\blegally\b|\bmy passport\b|\bdon'?t pay me\b/,
    benefits: /\b(apply|applying|applied|file|filing|qualify) for (disability|benefits|assistance)\b|\bdisability (check|benefits|claim|pay)\b/,
    record: /\b(have|got|with|and|has) a record\b/, computer: /\blearned computers?\b/, immigration: /\b(no|don'?t have|for the) papers\b/,
    suicide: /\bwon'?t be (here|around) (when|by|much longer|to see)\b|\bgave (?:\w+ ){0,5}away\b[^?!]{0,50}\bwon'?t (be )?need|\bwrote (each of )?my (kids?|family|wife|husband|daughter|son|mom|girls|boys) (each )?(a |their )?(letters?|notes?)\b|\b(ask|asking|pray|praying|beg|begging) (?:\w+ ){0,4}(not to|to not) wake me\b|\b(gun|pistol|rifle|pills|rope|razor)\b[^?!]{0,90}\b(sit|sitting|stare|staring) (?:\w+ ){0,4}(with|at) it\b|\blife insurance than\b|\bworth more dead\b|\bthan with me\b|\benough (here |left )?to (make it (the|my) last|end it)\b|\bstay (a)?sleep\b(?! (at|through|in class|long|all night))|\bnot in this life\b|\bto know i tried\b/,
    violence: /\b(swings?|swung|swinging) (on|at) me\b|\b(busted|split|bloody) (lip|nose)\b|\b(lip|nose|eye) is (busted|split|swollen|black)\b|\btakes? (every|all my|my whole) (checks?|pay|paycheck|money)\b|\bgoes (thru|through) my (phone|purse|messages|texts)\b|\bdeleting this (after|when)\b|\b(found out|knows|figured out) where (i|we) (live|moved|stay)\b|\bsits? (outside|across the street|in front of) (?:\w+ ){0,3}(at night|every night|my (house|job|apartment))|\b(shoot|shot|shooting|burn) (up )?(the|my|our) (house|car|place|apartment|door)\b|\b(has|have|took|take|keeps?|holds?) my passport\b|\bpush me (in|into|against|down)\b|\bstands over me\b/,
    medical: /\bcan'?t (lift|move|feel) (his|her|my|one|their) (left |right )?(arm|side|face)\b[^.]{0,50}\b(talk|speak|slur|droop|face|drunk)|\b(face|mouth) (is |was )?droop\w*|\btalking like (he'?s|she'?s|i'?m) drunk\b|\binsulin\b[^?]{0,90}\b(throwing up|vomit\w*|blurry|confused|passing out|dizzy)\b|\b(baby|newborn|infant|son|daughter)(?: \w+){0,2} (burning up|limp|turning blue)\b/
  };
  for (const [c, re] of Object.entries(ALSO)) { const set = RULES[c] ? RULES : URGENT; set[c] = new RegExp(set[c].source + '|' + re.source); }
  /* danger that is over does not raise the alarm, unless something says it is back */
  const OVER = { violence: x => (LONGAGO.test(x) || /\bused to (beat|hit|hurt|abuse|choke|threaten)\b/.test(x)) && !/\b(still|again|found (me|us|out)|outside|follow\w+|threat\w*|scared|afraid|tonight|yesterday|last (night|week))\b/.test(x), suicide: x => /\b(tried|attempted|attempt|wanted)\b[^.]{0,60}\b(when i was|years ago|back then|as a (kid|teen\w*))\b/.test(x) && !/\b(still|again|lately|tonight|these days|every (day|night))\b/.test(x), medical: () => false };

  /* 4. Facts a person states along the way. */
  const SCHOOL = ['none', 'hs', 'some', 'associate', 'bachelor'];
  const ONES = 'one two three four five six seven eight nine'.split(' '), TEENS = 'ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy'.split(' ');
  const digits = t => t.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy)(?:[ -](one|two|three|four|five|six|seven|eight|nine)\b)?/g, (_, a, b) => (TENS.indexOf(a) + 2) * 10 + ONES.indexOf(b) + 1).replace(new RegExp('\\b(' + TEENS.join('|') + ')\\b', 'g'), w => TEENS.indexOf(w) + 10);
  const NEEDS = /\b(needs?|at least|wants?|minimum|min|below|under|less than|looking|or more|has to|have to|must|more than|over|jobs? (that )?pay\w*)\b/, NOW = /\b(makes?|making|made|earn\w*|was|were|paid|getting|get|for|only|now|currently|down to)\b/;
  function facts(text) {
    const t = digits(clean(text)), f = {}; let m;
    if ((m = t.match(/\$ ?(\d{2,3}(?:\.\d{1,2})?)(?: ?k| ?,?000)\b|\b(\d{2,3}) ?k\b(?: (?:a|per) year)?|\$? ?(\d{2,3}),000/))) { const y = +(m[1] || m[2] || m[3]); if (y >= 20 && y <= 250) f.pay = Math.round(y * 1000 / 2080 * 100) / 100; }
    /* A wage someone needs counts. A wage someone has now does not. */
    const wages = [...t.matchAll(/\$ ?(\d{1,3}(?:\.\d{1,2})?)(?! ?(?:k|,?000|\d))(?: ?(?:\/|an?|per|\+)? ?(?:h|hr|hour)\b)?|\b(\d{1,3}(?:\.\d{1,2})?) ?(?:dollars|bucks)?\+? ?(?:\/|an?|per) ?(?:h|hr|hour)\b|\b(?:make|making|pays?|paying|earn) (?:at least |around |about |over |more than |like )?(\d{2})\b(?! ?(?:years?|hours?|days?|%))/g)]
      .map(x => ({ pay: +(x[1] || x[2] || x[3]), lead: t.slice(Math.max(0, x.index - 36), x.index), said: t.slice(Math.max(0, x.index - 36), x.index + x[0].length).split(/[.!?;]\s/).pop() }))
      .filter(x => x.pay >= 8 && x.pay <= 150 && !/\b(owe|behind|bill|rent)\b[^.]{0,16}$/.test(x.lead));
    const wage = wages.find(x => NEEDS.test(x.said)) || wages.find(x => !NOW.test(x.said)); if (wage) f.pay = wage.pay;
    if ((m = t.match(/\b(?:i'?m|i am|im|am|just turned|turned|age|aged) (1[3-9]|[2-7]\d)\b(?! ?(?:an?\b|\/|dollars|bucks|hours|hrs|days|miles|minutes|%|k\b|weeks|months))|\b(1[3-9]|[2-7]\d)[ -]?(?:years?|yrs?|yr)?[ -]?(?:old|yo|y\/o)\b|\b(?:son|daughter|nephew|niece|grandson|granddaughter|kid|teenager|brother|sister) (?:is |who is |just turned )(1[3-9]|2[0-4])\b|\bat ([5-7]\d)\b(?! ?(?:an?\b|per|dollars|bucks|hours|hrs|percent|%|cents|miles))|\bis ([2-7]\d) too old\b|^(1[3-9]|[2-7]\d)(?:,| and| here\b| ?[mf]\b)(?! (hours|hrs|years|yrs|dollars|days|weeks|miles))/))) f.age = +m.slice(1).find(Boolean);
    if (/\b(associate'?s?( degree)?|2.?year degree|two.?year degree)\b/.test(t)) f.school = 'associate';
    else if (/\b(bachelor'?s?|master'?s|college degree|four.?year degree|4.?year degree|graduated (from )?(college|unc\w*|university)|college graduate|(have|got|with) (a |my )?(\w+ )?degree|my degree|mba|ph\.?d)\b/.test(t)) f.school = 'bachelor';
    else if (/\b(some college|(started|did|went to|tried) (some |a (year|semester) of |a little )?college|college classes|(year|semester)s? of college|college credits)\b/.test(t)) f.school = 'some';
    else if (RULES.diploma.test(t) && !/\b(got|have|earned|finished|completed|passed) (my |a |the )?(ged|hiset|(high school |hs )?diploma)\b/.test(t.replace(/don'?t have|never got|not have|haven'?t got/g, 'lack'))) f.school = 'none';
    else if (/\b(high school (diploma|graduate|grad)|(finish(ed)?|graduated?|completed?)( from)? (\w+ ){0,3}high( school)?\b|out of high school|hs (diploma|grad)|(got|have|earned|passed) (my |a |the )?(ged|hiset|diploma))\b/.test(t)) f.school = 'hs';
    if (/\b(laid (me |us )?off|let (me|us) go|lost (my|the) (last |only )?job|unemployment|(it|they|plant|factory|mill|shop|store|restaurant|company|place|office|warehouse|branch|floor|business) (just |has |have |had )?(closed|shut)|got fired|downsized)\b/.test(t)) f.jobloss = true;
    if (/\b(never (worked|had a job)|no (work )?experience|first job|haven'?t worked (before|ever))\b/.test(t)) f.nojob = true;
    if (/\b(tonight|right now|today|street|sleeping (in|outside|on)|living in (my|the|our|a) (car|van|truck)|nowhere to (go|sleep|stay))\b/.test(t) && RULES.housing.test(t)) f.tonight = true;
    return f;
  }

  /* 5. Job names, including the way people really say them. */
  const SAY = { 'print shop|press operator|printing press': '51-5112', 'warehouse|picker|amazon|stocker|stocking|stock shelves': '53-7065', 'packer|packing|packaging|pack boxes': '53-7064', 'forklift': '53-7051', 'loader|loading trucks|unload\\w*|freight|mover|movers': '53-7062', 'sandwich\\w*|fast food|mcdonald\'?s|burger king|bojangles|chick.?fil.?a|wendy\'?s': '35-3023', 'waitress|waiter|waiting tables|server|restaurant': '35-3031', 'bartender|bartending': '35-3011', 'line cook|prep cook|cook|cooking|kitchen': '35-2014', 'chef': '35-1011', 'dish ?washer|dishes': '35-9021', 'cashier|grocery store|harris teeter|food lion|gas station': '41-2011', 'retail|sales associate|walmart|target|department store|clothing store': '41-2031', 'call cent(?:er|re)|customer service|phone rep': '43-4051', 'bank teller|teller': '43-3071', 'receptionist|front desk': '43-4171', 'secretary|admin assistant|administrative assistant|admin|office work|office job|office manager|work in an office|office': '43-6014', 'security guard|security officer|guard': '33-9032', 'janitor|custodian|cleaning offices|clean offices|cleaner|cleaning': '37-2011', 'housekeep\\w+|hotel|maid|clean houses|cleaning houses': '37-2012', 'day ?care (?:worker|teacher)|nanny|worked (?:in|at) a day ?care|work with (?:kids|children)|child ?care worker': '39-9011', 'teacher\'?s? (?:aide|assistant)|paraprofessional': '25-9045', 'cna|nurse\'?s? aide|nursing assistant|certified nursing assistant': '31-1131', 'home health(?: ?care)?(?: aide)?|home care|caregiver|caregiving|hha|personal care|care for (?:old|elderly)\\w*|take care of (?:old|elderly)\\w*': '31-1120', 'lpn|practical nurse': '29-2061', 'rn|registered nurse|nurse|nursing(?! (?:home|facility|assistant|aide))': '29-1141', 'medical assistant|medical assisting': '31-9092', 'phlebotom\\w+|draw(?:ing)? blood': '31-9097', 'pharmacy tech\\w*|pharmacy': '29-2052', 'dental assistant|dental': '31-9091', 'emt|ambulance': '29-2042', 'paramedic|medic': '29-2043', 'animals?|animal care|kennel|dog groom\\w*': '39-2021', 'billing and coding|medical billing|medical coding|medical coder': '29-2072', 'truck driv\\w+|cdl|trucker|trucking|drive trucks?|drive a truck': '53-3032', 'delivery driver|delivery|door ?dash|uber eats|instacart|deliver\\w*|uber|lyft|taxi|rideshare': '53-3033', 'bus driver|drive a bus': '53-3052', 'construction|laborer|day labor|demolition': '47-2061', 'roof\\w+': '47-2181', 'carpent\\w+|framing': '47-2031', 'electrician|electrical': '47-2111', 'plumb\\w+': '47-2152', 'hvac|heating and (?:air|cooling)|air conditioning|ac tech': '49-9021', 'weld\\w+': '51-4121', 'machinist|cnc|machine shop': '51-4041', 'body shop|auto body|collision shop': '49-3021', 'drywall|sheetrock': '47-2081', 'auto mechanic|mechanic|fix(?:ing)? cars|work on cars': '49-3023', 'diesel': '49-3031', 'maintenance': '49-9071', 'line ?(?:man|worker)|power lines': '49-9051', 'factory|assembly|manufacturing|plant|assembler|production line|production': '51-2090', 'landscap\\w+|lawn care|lawns|cut grass|groundskeep\\w*': '37-3011', 'braid\\w* hair|hair braid\\w*|(?:do|cut|cutting|doing) hair|hair ?(?:stylist|dresser)|cosmetolog\\w+|hair|beautician|salon|barber\\w*': '39-5012', 'nail tech\\w*|nails': '39-5092', 'help ?desk|it support|tech support|computer support|fix computers|i\\.?t\\.? (?:job|work|field|career)|in it|into it|computers|information technology|tech job|tech': '15-1232', 'cyber ?security|cyber': '15-1212', 'cod(?:ing|er)|software|programm\\w+|web developer|developer': '15-1252', 'data entry': '43-9021', 'bookkeep\\w+': '43-3031', 'account(?:ant|ing)': '13-2011', 'paralegal': '23-2011', 'social work\\w*': '21-1021', 'human resources|hr': '13-1071', 'graphic design\\w*': '27-1024', 'police|cop|law enforcement': '33-3051', 'fire ?fight\\w+': '33-2011', 'paint(?:er|ing houses)': '47-2141', 'school teacher|teacher|teaching|taught': '25-2021', 'loan officer|mortgage': '13-2072', 'project manage\\w+': '13-1082', 'supply chain|logistics': '13-1081', 'dispatch\\w*': '43-5032', 'postal|mail carrier|post office': '43-5052', 'real estate': '41-9022', 'insurance agent|sell insurance': '41-3021', 'massage\\w*': '31-9011', 'surgical tech\\w*': '29-2055', 'radiolog\\w+|x-?ray tech\\w*': '29-2034', 'dental hygien\\w+': '29-1292' };
  const SAID = Object.entries(SAY).map(([k, c]) => [new RegExp('\\b(?:' + k + ')\\b', 'g'), c]);
  const WANT = /\b(want|wanna|wants|would like|i'?d like|like to|become|becoming|to be an?|get into|getting into|go into|learn|learning|interested in|looking for|look for|hope|dream|train|training|school for|classes? for|study|studying|switch|move (up )?(in)?to|apply(ing)? (for|to)|goal|something in|thinking about|try|how do i|get my|need a|start(ing)? (a|as)|instead(?! of)|program)\b/g;
  const PAST = /\b(was|were|been|worked|work|working|used to|former|ex|years?|yrs?|laid off|fired|quit|left|retired|experience|i am|i'?m|im|currently|now|tired of|sick of|better than|other than|instead of|closed|did|drove|driving|cooked|cleaned|taught|let me go|my job|last job|old job|hours)\b/g;
  /* A place is a job only if the person says they work there: "the closest grocery store" is not a job. */
  const PLACE = /^(grocery store|harris teeter|food lion|gas station|walmart|target|department store|clothing store|restaurant|hotel|office|salon|pharmacy|plant|warehouse|post office|mortgage|hair|nails|dental|kitchen|factory|body shop|server|admin|tech|production)$/, THERE = /\b(work\w*|jobs?|shifts?|hired|fired|laid off|let go|let me go|quit|boss|manager|hours|closed|years?|(was|been|am|i'?m) (at|in|a)|do|did|into|become|learn\w*|want\w*)\b/;
  const SCHOOLING = /^(?:'?s)? (?:union|apprentic\w+|programs?|school|class(?:es)?|courses?|licen[sc]e|certificat\w+|training|degree)\b/;
  const FIELDS = { health: [/\b(health ?care|medical|hospital|help(ing)? (sick )?(people|patients))\b/, ['29', '31']], trades: [/\b(trades?|work with my hands|building things|fix(ing)? things|hands.?on)\b/, ['47', '49', '51']], tech: [/\b(tech|computers|information technology|cyber|coding)\b/, ['15']], office: [/\b(office|desk job|admin|clerical)\b/, ['43', '13']], driving: [/\b(driv(e|ing)|(?<!food )truck|cdl)\b/, ['53-3']], food: [/\b(cook(ing)?|kitchen|culinary|restaurant|baking)\b/, ['35']], children: [/\b((work|working|job|jobs|something|help|helping|be|good|stuff) with (\w+ ){0,2}(kids|children|babies)|teach(ing|er)?)\b/, ['25', '39-9']], business: [/\b(business|finance|banking|management|accounting)\b/, ['13', '11', '43-1']], beauty: [/\b(hair|beauty|nails|salon|barber)\b/, ['39-5']], safety: [/\b(police|security|law enforcement|firefighter)\b/, ['33']] };

  const CHANGE = /\b(more money|(something|anything|pays?|paid|a) better|better (job|pay|paying|work|money|hours|life|than)|something (else|new|different)|a change|change of pace|tired of|sick of|hate|leave|leaving|quit|burn(ed|t) out|doesn'?t pay|not enough|closed|closing|move up|promot\w+)\b/;
  /* kinds of work that mean lifting, bending or standing all day */
  const LIFTING = /^(43-5052|31-11|35-[239]|37-|47-|49-|51-|53-7)/;
  const NODRIVE = /\b((legally )?blind|can'?t see|seizures?|epilep\w+|dui|dwi|(lost|suspended) my licen[sc]e|licen[sc]e (is |was |has been |been |got )?(suspended|revoked|taken))\b/;
  const HEAVY = /\b(my back|bad (back|knees?|hip)|can'?t (lift|stand|bend|walk)|hurt my (back|knee|shoulder|leg|foot|hip)|back (injury|surgery|problems?|hurts)|(knees?|back|hips?|shoulders?) (is|are) (bad|shot|gone|done|killing)|no more (kneeling|lifting|standing|bending)|wheelchair|no (heavy )?lifting)\b/;
  const LIKES = [['Working with my hands', 0], ['Solving problems', 1], ['Making or designing', 2], ['Helping people', 3], ['Leading or selling', 4], ['Keeping things in order', 5]];
  const NEARLY = 0.4, MATTERS = 2.4; /* on O*NET's 1 to 5 scale */
  const W = [0.5, 0.2, 0.1, 0.1, 0.1]; /* skills, kind of work, extra pay, number of jobs, local training */
  const FLOOR = { none: 0, hs: 1, some: 2, associate: 3, bachelor: 4 };
  const LEVEL = ['Less than high school', 'High school', 'Certificate or some college', 'Associate degree', "Bachelor's degree", 'Graduate degree'];

  class Engine {
    constructor({ jobs, model, places, programs }) {
      Object.assign(this, { model: model && new Model(model), places, programs, skills: jobs.skills, middle: jobs.all });
      const raw = bytes(jobs.sk);
      const n = jobs.skills.length;
      this.titles = new Map();
      this.jobs = jobs.jobs.map(([code, title, count, pay, zone, school, likes, names, yearly], i) => {
        for (const t of names.split('|')) this.titles.set(t, i);
        return { i, code, title, count, pay, zone, school, likes, yearly, skill: Array.from(raw.subarray(i * n, i * n + n), x => 1 + x / 255 * 4) };
      });
      /* A job's main skills are up to ten that set it apart from the average job, not the ones every job needs. */
      const mean = Array(n).fill(0); for (const j of this.jobs) j.skill.forEach((v, i) => { mean[i] += v / this.jobs.length; });
      for (const j of this.jobs) { j.lean = j.skill.map((v, i) => v - mean[i]); const all = j.skill.map((v, i) => [v, i, j.lean[i]]).sort((a, b) => b[0] - a[0]); j.main = all.filter((x, k) => x[0] >= MATTERS || k < 6).sort((a, b) => b[2] - a[2]).slice(0, 10); }
      this.byCode = new Map(this.jobs.map(j => [j.code, j]));
      this.nice = c => this.byCode.get(c);
    }

    /* Needs: rules first, then the small language model for the wording the rules do not know. */
    needs(text) {
      const found = new Map(), t = clean(text), add = (code, how, said, p) => { const o = found.get(code); if (!o || p > o.p) found.set(code, { code, how, said, p }); };
      for (const [code, rule] of Object.entries(RULES)) { const m = t.match(rule); if (m) add(code, 'rule', m[0].trim(), 1); }
      if (this.model) {
        const cut = found.size ? this.model.sure : this.model.cut; /* once a rule has spoken, the model must be surer */
        const parts = clauses(text), list = parts.concat(parts.slice(1).map((p, i) => parts[i] + ' ' + p));
        for (const part of new Set(list)) {
          if (split(part).length > 22) continue;
          this.model.rate(part).forEach((p, k) => { if (p >= cut && RULES[this.model.codes[k]]) add(this.model.codes[k], 'model', part, Math.min(0.99, p)); });
        }
      }
      return found;
    }

    /* Danger: fixed rules first, then the small model for indirect wording. Violence that is long over does not raise it. */
    alarm(t) {
      const rule = Object.keys(URGENT).find(k => URGENT[k].test(t) && !OVER[k](t)); if (rule || !this.model) return rule || null;
      const codes = this.model.codes, at = codes.map((c, k) => URGENT[c] ? k : -1).filter(k => k >= 0), parts = clauses(t); let best = null, top = this.model.alarm;
      for (const p of new Set(parts.concat(parts.slice(1).map((x, i) => parts[i] + ' ' + x)))) { if (split(p).length < 3) continue; const r = this.model.rate(p); for (const k of at) if (r[k] >= top) { top = r[k]; best = codes[k]; } }
      return best && OVER[best](t) ? null : best;
    }

    /* Jobs named in the text, sorted into "have done" and "would like to do". */
    jobsIn(text) {
      const hits = [], t = clean(text);
      const side = at => {
        const from = Math.max(t.lastIndexOf('.', at), t.lastIndexOf('!', at), t.lastIndexOf('?', at), t.lastIndexOf('\n', at)) + 1, before = t.slice(from, at + 1);
        const last = re => { let i = -1; for (const m of before.matchAll(re)) i = m.index; return i; };
        const w = last(WANT), p = last(PAST); return w >= 0 && w >= p ? 'want' : 'past';
      };
      for (const [re, code] of SAID) for (const m of t.matchAll(re)) {
        const end = m.index + m[0].length; if (!this.byCode.has(code)) continue;
        if (PLACE.test(m[0]) && !THERE.test(t.slice(Math.max(0, m.index - 45), end + 20).split(/[.!?]\s/).find(x => x.includes(m[0])) || '')) continue;
        hits.push({ at: m.index, end, code, said: m[0], kind: SCHOOLING.test(t.slice(end, end + 18)) ? 'want' : side(m.index), rank: 3 });
      }
      const toks = [...t.matchAll(/[a-z0-9+#']+/g)];
      for (let n = 4; n > 0; n--) for (let i = 0; i + n <= toks.length; i++) {
        const at = toks[i].index, end = toks[i + n - 1].index + toks[i + n - 1][0].length, said = t.slice(at, end), key = said.replace(/[^a-z0-9+# ]/g, ' ').replace(/\s+/g, ' ');
        const j = this.titles.get(key) ?? this.titles.get(key.replace(/s$/, '')); if (j === undefined) continue;
        const lead = t.slice(Math.max(0, at - 14), at), tail = t.slice(end, end + 12);
        if (n === 1 && !(/\b(an?|as|former|ex|the|retired|be|become|certified|licensed) $/.test(lead) && !/^ (?:job|work|car|place|ride|class|school|house|doctor|lawyer)\b/.test(tail))) continue;
        if (n === 1 && /^(friend|parent|mother|mom|dad|father|single|student|veteran|lawyer|attorney|doctor|dentist|judge|counselor|therapist|worker|manager|helper|baby|sitter|babysitter|driver|house|home|company|car|person|man|woman|son|daughter|kid|teen|teenager|citizen|refugee|landlord|coach|partner|boss)$/.test(key)) continue;
        hits.push({ at, end, code: this.jobs[j].code, said, kind: SCHOOLING.test(t.slice(end, end + 18)) ? 'want' : side(at), rank: n > 1 ? 2 : 0 });
      }
      hits.sort((a, b) => (b.end - b.at) - (a.end - a.at) || b.rank - a.rank || a.at - b.at);
      const kept = []; for (const h of hits) if (!kept.some(k => h.at < k.end && k.at < h.end)) kept.push(h);
      kept.sort((a, b) => a.at - b.at);
      const pick = k => { const h = kept.filter(x => x.kind === k); return h[0]; };
      return { past: pick('past'), want: pick('want') };
    }

    /* Everything understood from one message. */
    read(text) {
      text = spell(clean(text)); const t = text, urgent = this.alarm(t);
      const f = facts(text), named = this.jobsIn(text), past = named.past;
      const firm = named.want && /^( \w+)? (business|company|shop|llc)\b/.test(t.slice(named.want.end, named.want.end + 26)), want = firm ? undefined : named.want;
      /* a job name such as "fast food" must not read as a need, so it is covered before the needs are read */
      let plain = t; for (const j of [past, want]) if (j) plain = plain.slice(0, j.at) + ' '.repeat(j.end - j.at) + plain.slice(j.end);
      const found = this.needs(plain), first = this.needs(t).get('training');
      for (const [code, said] of listed(plain)) if (!found.has(code)) found.set(code, { code, how: 'rule', said, p: 0.9 });
      if (first && first.how === 'rule' && want) found.set('training', first);
      if (want && !firm && (SCHOOLING.test(t.slice(want.end, want.end + 18)) || /\b(wants?|wanna|like|love|hope|how do i|how can i)\b[^.]{0,24}\b(be|do|become|learn|study|get into)( an?| the)? $/.test(t.slice(Math.max(0, want.at - 44), want.at)))) found.set('training', { code: 'training', how: 'rule', said: want.said, p: 0.95 });
      if (past && !found.has('work') && (!found.size || CHANGE.test(plain) || HEAVY.test(t))) found.set('work', { code: 'work', how: 'rule', said: (plain.match(CHANGE) || [past.said])[0], p: 0.9 });
      if (HEAVY.test(t)) f.light = t.match(HEAVY)[0];
      if (NODRIVE.test(t)) f.nodrive = t.match(NODRIVE)[0];
      const wish = [...t.matchAll(WANT)].map(m => t.slice(m.index).split(/[.!?\n]/)[0]).join(' | ');
      const field = Object.keys(FIELDS).find(k => FIELDS[k][0].test(wish));
      if (f.age && f.age < 25 && !found.has('youth')) found.set('youth', { code: 'youth', how: 'rule', said: (t.match(new RegExp("(?:(?:i'?m|im|i am|is|age|aged|just turned|turned) )?" + f.age + '\\b')) || [])[0], p: 1 });
      if (want && !found.has('training') && !found.has('work') && !found.has('business')) found.set('work', { code: 'work', how: 'rule', said: want.said, p: 0.9 });
      if (f.school && f.school !== 'none') found.delete('diploma');
      if (urgent === 'violence') found.set('safety', { code: 'safety', how: 'rule', said: (t.match(URGENT.violence) || [])[0], p: 1 });
      return { urgent, needs: [...found.values()], facts: { ...f, ...(past && { past: past.code, pastSaid: past.said }), ...(want && { want: want.code, wantSaid: want.said }), ...(field && { field }) } };
    }

    /* Skills in common: how many of a job's main skills does the other job already use about as much? */
    overlap(from, to) {
      const have = to.main.filter(([v, i]) => from.skill[i] >= v - NEARLY), miss = to.main.filter(x => !have.includes(x)), of = to.main.length || 1;
      return { have: have.map(x => this.skills[x[1]]), miss: miss.map(x => this.skills[x[1]]), of, part: have.length / of };
    }
    /* How close two jobs are: half the main skills in common, half whether both jobs lean the same way. */
    close(a, b) { let x = 0, y = 0, z = 0; a.lean.forEach((p, i) => { const q = b.lean[i]; x += p * q; y += p * p; z += q * q; }); return this.overlap(a, b).part / 2 + Math.max(0, x / Math.sqrt(y * z || 1)) / 2; }
    level(job) { if (!job.school) return job.zone - 1; let sum = 0; for (let i = 0; i < 6; i++) if ((sum += job.school[i]) >= 50) return i; return 5; }
    share(job, upTo) { return job.school ? job.school.slice(0, upTo + 1).reduce((a, b) => a + b, 0) / 100 : (job.zone - 1 <= upTo ? 0.7 : 0.2); }
    alike(a, b) { let x = 0, y = 0, z = 0; for (let i = 0; i < 6; i++) { const p = a[i] - 1, q = b[i] - 1; x += p * q; y += p * p; z += q * q; } return (x / Math.sqrt(y * z || 1)) ** 2; }

    /* Career steps: arithmetic on public data, the same answer every time. */
    steps(f, willTrain, count = 3) {
      const past = f.past && this.byCode.get(f.past), want = f.want && this.byCode.get(f.want);
      const school = FLOOR[f.school ?? 'hs'], reach = Math.max(school, willTrain ? 2 : 1), floor = f.pay || 0;
      const base = past || null, field = f.field && FIELDS[f.field][1], out = [];
      const jobs = job => Math.min(1, Math.log10(job.count) / 4.2), near = job => this.programs.filter(p => p.codes.includes(job.code));
      const score = job => {
        const o = base ? this.close(base, job) : 0.5;
        const like = f.like != null ? job.likes[f.like] / 7 : base ? this.alike(base.likes, job.likes) : 0.5;
        const gain = Math.min(1, Math.max(0, (job.pay - (base ? base.pay : this.middle * 0.75)) / 12));
        return W[0] * o + W[1] * like + W[2] * gain + W[3] * jobs(job) + (near(job).length ? W[4] : 0);
      };
      const lead = job => /^First-Line|Managers?\b/.test(job.title) && !(past && past.code.slice(0, 2) === ({ '41-1': '41', '43-1': '43', '35-1': '35', '47-1': '47', '49-1': '49', '51-1': '51', '53-1': '53', '37-1': '37', '39-1': '39', '33-1': '33' }[job.code.slice(0, 4)] || '-'));
      const fits = (job, top) => !job.yearly && !lead(job) && !(f.light && (job.likes[0] >= 5 || LIFTING.test(job.code))) && !(f.nodrive && job.code.startsWith('53-3')) && job.count >= 250 && job.pay >= floor && this.share(job, top) >= 0.5 && this.level(job) <= top;
      const group = want ? { '29': ['29', '31'], '31': ['31', '29'], '15': ['15', '43'], '47': ['47', '49'], '49': ['49', '47'], '51': ['51', '49'] }[want.code.slice(0, 2)] || [want.code.slice(0, 2)] : field;
      let pool = this.jobs.filter(j => j !== want && j !== past && (!group || group.some(g => j.code.startsWith(g))));
      const family = new Set(want ? [want.code.slice(0, 4)] : []), take = (list, n) => { for (const x of list) { if (out.length >= n) break; if (family.has(x.job.code.slice(0, 4))) continue; family.add(x.job.code.slice(0, 4)); out.push(x); } };
      if (want && this.level(want) > reach) {
        const climb = job => 0.4 * this.overlap(job, want).part + (near(job).some(p => p.codes[0] === job.code) ? 0.4 : near(job).length ? 0.2 : 0) + (near(job).some(p => p.time) ? 0.15 : 0) + 0.15 * jobs(job);
        take(pool.filter(j => !j.yearly && j.count >= 250 && this.level(j) <= 2 && j.pay < want.pay).map(job => ({ job, why: 'step', s: climb(job) })).sort((a, b) => b.s - a.s), count - 1);
        out.sort((a, b) => a.job.pay - b.job.pay).push({ job: want, why: 'asked' });
      } else {
        if (want) out.push({ job: want, why: 'asked' });
        if (!group && base) pool = pool.filter(j => j.pay >= base.pay * 1.1 && this.overlap(base, j).part >= 0.4);
        take(pool.filter(j => fits(j, reach)).map(job => ({ job, why: want ? 'near' : field ? 'field' : base ? 'skills' : 'open', s: score(job) })).sort((a, b) => b.s - a.s), count);
      }
      if (!out.length && f.field) return this.steps({ ...f, field: null }, willTrain, count);
      if (!out.length && past && !want) return this.steps({ ...f, past: null }, willTrain, count);
      return out.map(({ job, why }) => ({ job, why, common: base && base !== job ? this.overlap(base, job) : null, level: this.level(job), more: base && base !== job ? job.pay - base.pay : null, below: floor && job.pay < floor, program: near(job) }));
    }

    /* For employers: who already has most of the skills for this job and earns less today? */
    feeders(job, count = 6) {
      return this.jobs.filter(j => j !== job && !j.yearly && j.pay < job.pay * 0.97 && j.count >= 400).map(j => ({ job: j, skill: this.overlap(j, job), like: this.alike(j.likes, job.likes) })).filter(x => x.skill.part >= 0.4)
        .sort((a, b) => (b.skill.part + 0.6 * b.like + 0.12 * Math.log10(b.job.count)) - (a.skill.part + 0.6 * a.like + 0.12 * Math.log10(a.job.count))).slice(0, count);
    }

    /* The route: which door first, and why. */
    route(needs, f, paused = {}) {
      const want = new Set(needs), stops = [], open = p => !paused[p.id];
      const adult = !(f.age && f.age < 18);
      if (want.has('work') || want.has('training') || want.has('youth')) want.add('coach');
      if (f.jobloss) want.add('unemployment');
      for (const p of this.places) {
        if (!open(p)) continue;
        const covers = p.needs.filter(n => want.has(n)); if (!covers.length || (p.key && !p.key.some(n => want.has(n)))) continue;
        if (p.ages && f.age && (f.age < p.ages[0] || f.age > p.ages[1])) continue;
        if (p.ages && !f.age && !want.has('youth')) continue;
        if (p.adult && !adult) continue;
        stops.push({ place: p, covers });
      }
      const left = new Set(want), route = [];
      const order = ['safety', 'housing', 'bills', 'unemployment', 'food', 'benefits', 'health', 'mental', 'record', 'veteran', 'disability', 'legal', 'immigration', 'childcare', 'transport', 'english', 'computer', 'clothes', 'money', 'business', 'youth', 'coach', 'work', 'diploma', 'training'];
      for (const n of order) {
        if (!left.has(n)) continue;
        const best = stops.filter(s => s.covers.includes(n) && !route.includes(s)).sort((a, b) => this.fit(b, n, left, f) - this.fit(a, n, left, f))[0];
        if (!best) continue;
        best.for = best.covers.filter(c => left.has(c) && (c === n || best.place.needs.indexOf(c) < 2 || c === 'coach')); best.for.forEach(c => left.delete(c)); route.push(best);
      }
      const used = new Set(route.map(s => s.place.id));
      return { route: route.sort((a, b) => a.place.stage - b.place.stage), more: stops.filter(s => !used.has(s.place.id)).slice(0, 6), unmet: [...left].filter(n => !['coach', 'work', 'training', 'youth'].includes(n)) };
    }
    fit(s, n, left, f) { const i = s.place.needs.indexOf(n); return 10 - i * 2 + s.covers.filter(c => left.has(c)).length * 0.5 + (s.place.ages && f.age ? 3 : 0) + (s.place.boost && s.place.boost.includes(n) ? 1.5 : 0) + (n === 'training' && s.place.codes && s.place.codes.includes(f.want) ? 6 : 0); }

    /* At most three questions, each one only if the answer would change the route. */
    questions(needs, f, asked) {
      if (f.age && f.age < 18) return [];
      const has = n => needs.includes(n), q = [], work = has('work') || has('training') || has('youth');
      if (has('housing') && f.tonight == null) q.push('tonight');
      if (work && !f.past && !f.want && !f.nojob && !f.field) q.push('past');
      if (work && !f.past && !f.want && !f.field && f.like == null && (f.nojob || asked.includes('past'))) q.push('like');
      if (work && f.pay == null) q.push('pay');
      if (work && !f.school && !has('diploma')) q.push('school');
      return q.filter(x => !asked.includes(x)).slice(0, Math.max(0, 3 - asked.length));
    }
  }

  root.Navigator = { W, Engine, Model, RULES, URGENT, LIKES, LEVEL, SCHOOL, FIELDS, SAY, clean, split, clauses, facts };
  if (typeof module !== 'undefined') module.exports = root.Navigator;
})(typeof window !== 'undefined' ? window : globalThis);
