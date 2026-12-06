// Postacie na mapie: ręcznie rysowane siatki pikseli (klatka 24×32), z cieniowaniem i własnym obrysem
// każdej postaci. Widok z przodu i z tyłu zapisany jako lewa połowa (odbijana lustrzanie), widok z boku
// (w lewo) w całości; w prawo = odbicie. Nogi rysowane osobno dla każdej klatki chodu, ręce (klucze
// z ARM) przesuwane w rytm kroku. Dodatkowe pozy: sen, jedzenie, skok, nokaut, kij bejsbolowy.
import { makeCanvas, outline, flipH } from '../engine/pix.js';

export const FW = 24, FH = 32;
const ARM_F = 'aAmM'; // piksele ręki (przesuwane przy chodzie)

const mirror = (rows) => rows.map((r) => r + [...r].reverse().join(''));

// =============================================================================================
// BLAZER: długie, tłuste blond włosy, okrągła twarz z zarostem, za krótki poplamiony podkoszulek,
// wylewający się brzuch, szorty, klapki
// =============================================================================================
const BLAZER = {
  armBg: 'c',
  out: '#3a2416',
  pal: {
    y: '#efcd5e', Y: '#c49433', w: '#fff1a6', v: '#a8782a',
    s: '#f5caa2', S: '#d99d78', p: '#f0a890', t: '#dfb08a', B: '#b4842e',
    e: '#2a1a14', W: '#ffffff', r: '#9a4a3a',
    c: '#f4f2ea', C: '#cbc6b6', k: '#d0812e', K: '#a85a26',
    a: '#f5caa2', A: '#d99d78',
    n: '#6f7787', N: '#545b69', f: '#3b6fd1', F: '#2a52a0', o: '#3a2416',
  },
  front: mirror([
    '............',
    '........yyyy',
    '......yyywwy',
    '.....yywwyyy',
    '....yywyyyyy',
    '....yyyyyyyy',
    '...yyyyYyyYy',
    '...yyyYsYssY',
    '...yyyYsssss',
    '...yyyYsBBBs',
    '...yyyYsWess',
    '...yyyYpSSss',
    '...yyyYsssss',
    '...yyyYtsssS',
    '...yyyYttsrr',
    '...yyYyYtttt',
    '...yyYyySSSS',
    '..aayYyyYsss',
    '.aaayYyyYccc',
    '.aaAyYyyYccc',
    '.aaAyYyYcccc',
    '.aaAyYyYcccc',
    '.aaAvYvCcccC',
    '.aaACcCCcccc',
    '..aACSssssss',
    '..aaSsssssss',
    '....Sssssss.',
    '....nnnnnnnn',
    '....nnnnnnnN',
  ]),
  frontPatch: [[13, 20, 'k'], [14, 20, 'k'], [14, 21, 'K'], [8, 23, 'k'], [9, 15, 't'], [11, 24, 'S'], [12, 24, 'S'], [9, 3, 'w'], [10, 2, 'w']],
  back: mirror([
    '............',
    '........yyyy',
    '......yyyyyy',
    '.....yywyyyy',
    '....yyyywyyy',
    '....yyyyyyyy',
    '...yyyyyyYyy',
    '...yyYyyyYyy',
    '...yyYyyyYyy',
    '...yyYyyyYyy',
    '...yyYyyyYyy',
    '...yyYyyyYyy',
    '..syyYyyyYyy',
    '...yyYyyyYyy',
    '...yyYyyyYyy',
    '...yyYyyyYyy',
    '...yyYyyyYyy',
    '..ayyYyyyYyy',
    '.aaayYyyyYyy',
    '.aaAyYyyyYyy',
    '.aaAyYyyyYyy',
    '.aaAcYyyyYyy',
    '.aaAcvYvyYvy',
    '.aaACcCcvccv',
    '..aACccccccc',
    '..aaSSssssss',
    '....SSSsssss',
    '....nnnnnnnn',
    '....nnnnnnnn',
  ]),
  side: [
    '........................',
    '..........yyyyy.........',
    '........yywwwyyyy.......',
    '.......yywwyyyyyyy......',
    '......yyyyyyyyyyyyy.....',
    '......yyyyyyyyyyyyyy....',
    '.....yyYyyyyyyyyyyyy....',
    '.....yYssYyyyyyyYyyy....',
    '.....yssssYyyyyyyyyy....',
    '.....sBBsssYyyyyYyyy....',
    '.....WessssSYyyyyyy....',
    '....ssSssssSSYyyyyYy....',
    '....sSpsssSsYyyyyyyY....',
    '.....tsssssYyyyyyYyY....',
    '.....rtsssYyyyyyyyYY....',
    '......ttsssYyyyyyYYv....',
    '......SSSSsYyyyyyyYv....',
    '.......sssYYyyyyyYv.....',
    '.....ccccccYyyyyyYv.....',
    '....cccccccvYyyyyv......',
    '...ccckccccaaYyyYv......',
    '...cccccccaaaAvYv.......',
    '...cccccccaaaAvv........',
    '...CsssCCCaaaA..........',
    '...sssssSSaaaA..........',
    '....SsssssSSaa..........',
    '.....SSSSSSS............',
    '......nnnnnnn...........',
    '.......nnnnnN...........',
  ],
  legs: { skin: true, x: [7, 13], w: 4, col: ['s', 'S'], foot: ['f', 'F'] },
};

// =============================================================================================
// RYUKI: sąsiad-pedant. Krótkie, gładko zaczesane na bok ciemne włosy z siwiejącymi skrońmi,
// prostokątne okulary, gęsty wąs, bordowa koszulka polo w spodniach, pasek, beżowe chinosy
// =============================================================================================
const RYUKI = {
  armBg: 'p',
  out: '#24161a',
  pal: {
    h: '#4a3426', H: '#2f2018', j: '#6e5040', g: '#a8a096',
    s: '#efc39c', S: '#cf9a74', e: '#1e1414', r: '#8a4636', b: '#2f2018',
    G: '#26262c', L: '#cde6f2', U: '#3a281e',
    p: '#8e2e3a', P: '#6a1f2a', q: '#b24a56', c: '#a83c48',
    m: '#8e2e3a', M: '#6a1f2a', a: '#efc39c', A: '#cf9a74',
    u: '#d8b040', l: '#3a2a20',
    n: '#cdb98e', N: '#a48f66', f: '#4a3020', F: '#2e1e14', x: '#8a6e44', X: '#5e4a2c', z: '#b8b8be',
  },
  front: mirror([
    '............',
    '............',
    '........hhhh',
    '......hhhhhj',
    '.....hhhhjjh',
    '.....hhhhhhh',
    '.....gHhhhhh',
    '.....gssssss',
    '.....sbbbsss',
    '.....GGGGGGG',
    '....sGLeGsss',
    '....SGGGGsss',
    '.....ssssssS',
    '.....sssUUUs',
    '.....SssssSr',
    '......Ssssss',
    '.......SSSSS',
    '......qqcsss',
    '....pppqqcpp',
    '...mppppPppp',
    '..mmmpppPppp',
    '..mMppppPppp',
    '..aApppppppP',
    '..aAPppppppp',
    '..aaPppppppp',
    '....llllullu',
    '....nnnnnnnN',
    '....nnnnnnnN',
  ]),
  frontPatch: [[11, 2, 'j'], [10, 3, 'H'], [7, 5, 'j'], [13, 6, 'j']],
  back: mirror([
    '............',
    '............',
    '........hhhh',
    '......hhhhhh',
    '.....hhhjhhh',
    '.....hhhhhhh',
    '.....hhhhhhh',
    '.....ghhhhhh',
    '.....ghhhhhh',
    '....shhhHhhh',
    '....shhhhhhh',
    '.....hhhhhhh',
    '.....HHhhhhh',
    '......Hsssss',
    '.......Sssss',
    '.......SSSSS',
    '......qqqqqq',
    '.....ppqqqqq',
    '....pppppppp',
    '...mppppPppp',
    '..mmmPpppppp',
    '..mMpppppPpp',
    '..aAPppppppp',
    '..aApppppPpp',
    '..aaPppppppp',
    '....llllllll',
    '....nnnnnnnn',
    '....nnnnnnNn',
  ]),
  side: [
    '........................',
    '........................',
    '.........hhhhhh.........',
    '.......hhhjjhhhhh.......',
    '......hhjjhhhhhhhh......',
    '......hhhhhhhhhhhhH.....',
    '.....hhhhhhhhhhhhhH.....',
    '.....ssssssgghhhhhH.....',
    '.....sbbssssgghhhhH.....',
    '....GGGGGGGGGsShhhH.....',
    '....GLLeGsssssSShhH.....',
    '...sGGGGGssssssSShH.....',
    '...SSssssssssssSSH......',
    '....UUUUsssssssSs.......',
    '....rUUsssssssSS........',
    '.....SsssssssSSS........',
    '......SSSsssssS.........',
    '.......cqqqqssqq........',
    '.....cpppppppppppP......',
    '....pppppppppppppPP.....',
    '....ppppppppmmmpPPP.....',
    '....pppppppmmmMpPPP.....',
    '....ppppppppmmMpPPP.....',
    '....pppppppaaAAPPPP.....',
    '....PpppppaaaAAPPP......',
    '....PPpppppaaAPPPP......',
    '.....lllluulllllll......',
    '.....nnnnnnnnnnnN.......',
  ],
  legs: { skin: false, x: [8, 12], w: 4, col: ['n', 'N'], foot: ['f', 'F'] },
};

// =============================================================================================
// RUDY: elegancki znajomy (wcale nie rudy: ciemne włosy). Kaszkiet w jodełkę, tweedowa marynarka,
// biała koszula, bordowy krawat, ciemne spodnie, wyczyszczone buty. W ręce hot-dog.
// =============================================================================================
const RUDY = {
  armBg: 'm',
  out: '#1e1612',
  pal: {
    k: '#7a6650', K: '#584838', j: '#9a8468', h: '#2e2420', H: '#1c1512',
    s: '#f0c49e', S: '#d09c78', e: '#1e1414', r: '#a0503e', b: '#2e2420',
    m: '#7c5a3a', M: '#5a4028', l: '#9c7a52', w: '#f4f2ec', W: '#ffffff', t: '#8a2630', T: '#661a22',
    a: '#7c5a3a', A: '#5a4028', d: '#f0c49e',
    n: '#3c3e48', N: '#2a2c34', f: '#2a1c14', F: '#140e0a',
  },
  front: mirror([
    '............',
    '............',
    '........kkkk',
    '......kkkkjj',
    '.....kkkjjkk',
    '.....kkkkkkk',
    '....KKKKKKKK',
    '.....hhsssss',
    '.....hsbbsss',
    '.....hssssss',
    '.....hsseess',
    '.....Sssssss',
    '.....ssssssS',
    '.....Sssssrr',
    '......SSssss',
    '........ssss',
    '......llwwwt',
    '....mmllwwwt',
    '...mmmmlwwwt',
    '..ammmmmlwwT',
    '..aAmmmmMlwt',
    '..aAmmmmmMlw',
    '..aAmmmmmmMm',
    '..dAmmmmmmmm',
    '..ddMmmmmmmm',
    '....MMmmmmmm',
    '....nnnnnnnN',
    '....nnnnnnnN',
  ]),
  frontPatch: [],
  back: mirror([
    '............',
    '............',
    '........kkkk',
    '......kkkkkk',
    '.....kkkjkkk',
    '.....kkkkkkk',
    '....KKkkkkkk',
    '.....hhhhhhh',
    '.....hhhhhhh',
    '....shhhhhhh',
    '....shhhhhhh',
    '.....Hhhhhhh',
    '......HHHHHH',
    '.......sssss',
    '.......SSSSS',
    '......wwwwww',
    '.....mmmmmmm',
    '....mmmmmmmm',
    '...mmmmmmmmm',
    '..ammmmMmmmm',
    '..aAmmmmmmmm',
    '..aAmmmmMmmm',
    '..aAmmmmmmmm',
    '..dAmmmmmmmm',
    '..ddMmmmmmmm',
    '....MMMmmmmm',
    '....nnnnnnnn',
    '....nnnnnnNn',
  ]),
  side: [
    '........................',
    '........................',
    '..........kkkkk.........',
    '........kkkjjkkkk.......',
    '.......kkjjkkkkkkk......',
    '.......kkkkkkkkkkk......',
    '...KKKKKKKKKKKKKKK......',
    '......sssssshhhhh.......',
    '......sbbssshhhhh.......',
    '......ssssssShhhH.......',
    '.....WessssSShhH.......',
    '....sSssssssSShH........',
    '....SSssssssssH.........',
    '.....ssssssssS..........',
    '.....rrssssSS...........',
    '......SssssS............',
    '.......SSSSs............',
    '.......wtwmm............',
    '......lwtmmmm...........',
    '......lwtmmmMM..........',
    '......lwmmaaMM..........',
    '......lmmmaAMM..........',
    '......mmmmaAMM..........',
    '......mmmmdAMM..........',
    '......MmmmddM...........',
    '......MMmmmMM...........',
    '......nnnnnnN...........',
    '......nnnnnnN...........',
  ],
  legs: { skin: false, x: [8, 12], w: 4, col: ['n', 'N'], foot: ['f', 'F'] },
};


// =============================================================================================
// ASHER: wiecznie wstawiony przyjaciel Rudego. Zielona czapka z pomponem, rozczochrane włosy,
// broda, czerwony nos, granatowy dres w trzy paski, flanelowa koszula, białe adidasy. W ręce piwo.
// =============================================================================================
const ASHER = {
  armBg: 't',
  out: '#1a1420',
  pal: {
    k: '#2f6a5a', K: '#1e4a3e', j: '#4a8a76', y: '#e8c34a', o: '#f2d060',
    h: '#7a5a36', H: '#553c22', s: '#efbf9c', S: '#d39672', e: '#1e1414', R: '#e0675a',
    b: '#6a4c2c', B: '#4a3420',
    t: '#2c3c78', T: '#1c285a', w: '#f2f2ea', c: '#b8402e', C: '#7a2a1e',
    m: '#2c3c78', M: '#1c285a', a: '#efbf9c', A: '#d39672', d: '#efbf9c',
    n: '#2c3c78', N: '#1c285a', f: '#f0f0e8', F: '#b8b8b0',
  },
  front: mirror([
    '...........o',
    '........kkko',
    '......kkkjjk',
    '.....kkkjjkk',
    '.....kkkkkkk',
    '.....yyyyyyy',
    '....KkKkKkKk',
    '....hhssssss',
    '....hsssssss',
    '....hsHHHsss',
    '....hsSeesss',
    '....SssssssR',
    '....SbsssssR',
    '....bbbbBbbb',
    '.....bbbbbee',
    '......bbbbbb',
    '.......BBbbb',
    '.....ttwttcc',
    '....tttwtwcC',
    '...tttwttwcc',
    '..mmtwtttwCc',
    '..mMwttttwcc',
    '..mMtttttwcC',
    '..aAttttTwcc',
    '..aAtttttwTc',
    '..aaTttttttt',
    '....nnnnnnnN',
    '....wnnnnnnN',
  ]),
  frontPatch: [[13, 10, 'S'], [14, 10, 'e'], [15, 10, 'e'], [12, 9, 's']],
  back: mirror([
    '...........o',
    '........kkko',
    '......kkkkkk',
    '.....kkkjkkk',
    '.....kkkkkkk',
    '.....yyyyyyy',
    '....KkKkKkKk',
    '....hhhhhhhh',
    '....hhhhhhhh',
    '....hhhHhhhh',
    '....shhhhhhh',
    '....Shhhhhhh',
    '.....hHhhhhh',
    '......Hhhhhh',
    '.......sssss',
    '.......SSSSS',
    '......tttttt',
    '.....ttttttt',
    '....tttttttt',
    '...ttttttttt',
    '..mmtttttttt',
    '..mMtttttttt',
    '..mMtttttttt',
    '..aAtttttttt',
    '..aAtttTtttt',
    '..aaTttttttt',
    '....nnnnnnnn',
    '....wnnnnnnn',
  ]),
  side: [
    '..............o.........',
    '..........kkkkoo........',
    '........kkkjjkkkk.......',
    '.......kkjjkkkkkkk......',
    '.......kkkkkkkkkkkk.....',
    '.......yyyyyyyyyyyy.....',
    '......KkKkKkKkKkKkK.....',
    '.......sssssshhhhhhh....',
    '.......sHHssssshhhhhh...',
    '.......sSeesssShhhhhh...',
    '.....RRssssssSShhhhh....',
    '.....RRsssssssSShhh.....',
    '......bbbbsssSSShh......',
    '......eebbbbbbbbh.......',
    '......bbbbbbbbbB........',
    '.......bBbbbbbB.........',
    '........BBBBBB..........',
    '.......ccttttttt........',
    '......cctttttttTT.......',
    '.....ccttttmmmtTT.......',
    '.....ctttttmmMtTTT......',
    '.....ctttwwmmMwTTT......',
    '.....cttttmmMtTTTT......',
    '.....ctttttaaATTTT......',
    '.....TttttaaaATTT.......',
    '.....TTttttaaATTT.......',
    '......nnnnnnnnnnN.......',
    '......nnnnnnnnnwN.......',
  ],
  legs: { skin: false, x: [8, 12], w: 4, col: ['n', 'N'], foot: ['f', 'F'] },
  hold: 'bottle',
};

// kot Mruczek (rudy pręgowany) — prosta siatka 3 kierunków
const CAT = {
  out: '#2a160e',
  pal: { o: '#e48a3a', O: '#b8622a', l: '#f6b06a', w: '#fff4e6', e: '#1d1416', n: '#e06a7a', g: '#7ac04a' },
  front: [
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................',
    '.........o....o.........',
    '.........oo..oo.........',
    '.........oooooo.........',
    '........ooOooOoo........',
    '........ogeoogeo........',
    '........oooonooo........',
    '.........owwwwo.........',
    '.........oowwoo.........',
    '........ooowwooo........',
    '........ooOwwOoo........',
    '........oooooooo.....o..',
    '........oo.oo.oo....o...',
    '........ww.ww.ww...o....',
  ],
  back: [
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................',
    '.........o....o.........',
    '.........oo..oo.........',
    '.........oooooo.........',
    '........oooooooo........',
    '........oOOooOOo........',
    '........oooooooo........',
    '.........oOOOOo.........',
    '.........oooooo.........',
    '........oOooooOo........',
    '........oooOOooo........',
    '........oooooooo........',
    '........oo.oo.oo........',
    '..........oo............',
  ],
  side: [
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................', '........................', '........................', '........................',
    '........................', '........................',
    '....o..o................',
    '....oooo.............o..',
    '...ooooo.............o..',
    '...ogoooo............o..',
    '..noooooooooooooooo.o...',
    '...owwooOooOooOoooooo...',
    '....wwoooOooOooOooo.....',
    '.....oooooooooooooo.....',
    '.....wwoooooooooooo.....',
    '......oo.oo..oo.oo......',
    '......oo.oo..oo.oo......',
    '......ww.ww..ww.ww......',
  ],
  legs: null,
};

// =============================================================================================
// ZOMBIE: mieszkańcy osiedla po przemianie (te same proporcje co bohaterowie): szarozielona skóra,
// świecące żółte oczy, zakrwawione, wyblakłe ubrania. Każdy typ na innej sylwetce.
// =============================================================================================
const ZSKIN = { s: '#97ac8a', S: '#748c68', a: '#97ac8a', A: '#748c68', d: '#97ac8a', p: '#8a9a7a', t: '#7f9470', e: '#e8ff60', W: '#d8e070', r: '#5a0a10', R: '#7a9a6a', Z: '#7a0a10', Q: '#4a060a' };
function zombify(def, pal, blood) {
  return { ...def, fat: def === BLAZER, pal: { ...def.pal, ...ZSKIN, ...pal }, hold: null, frontPatch: [...(def.frontPatch || []).filter(([, , k]) => k !== 'w'), ...blood], out: '#141a12' };
}
const ZOMBIES = {
  // w koszulce polo i spodniach od garnituru (sylwetka jak Ryuki)
  zombie_a: zombify(RYUKI, { h: '#5a5a50', H: '#3a3a34', j: '#6a6a60', p: '#3e5a8a', P: '#2c4066', q: '#5a76a8', c: '#33507a', m: '#3e5a8a', M: '#2c4066', n: '#4a4a44', N: '#34342e', f: '#2a2420', F: '#1a1410', G: '#2a2a2a', L: '#9aa8a0' },
    [[9, 18, 'Z'], [10, 18, 'Z'], [10, 19, 'Q'], [14, 21, 'Z'], [15, 22, 'Z'], [11, 14, 'Z']]),
  // w czapce i kurtce dresowej (sylwetka jak Asher)
  zombie_b: zombify(ASHER, { k: '#7a2a2a', K: '#5a1a1a', j: '#9a3a3a', y: '#d0c0a0', o: '#e0d0b0', h: '#3a2a1a', H: '#2a1a10', t: '#5a5a2a', T: '#40401e', m: '#5a5a2a', M: '#40401e', w: '#b0a890', c: '#6a2a1a', C: '#4a1a10', n: '#2a2a3a', N: '#1c1c28', f: '#6a6a60', F: '#4a4a40' },
    [[8, 19, 'Z'], [9, 20, 'Z'], [9, 21, 'Q'], [14, 18, 'Z'], [12, 14, 'Z']]),
  // w kaszkiecie i marynarce (sylwetka jak Rudy)
  zombie_c: zombify(RUDY, { k: '#4a4a4a', K: '#343434', j: '#5e5e5e', h: '#2a2a2a', H: '#1a1a1a', m: '#6a3a5a', M: '#4a2a40', l: '#8a5a7a', w: '#b0a890', t: '#3a5a3a', T: '#2a402a', n: '#3a3a30', N: '#2a2a22', f: '#1a1410', F: '#100a08' },
    [[10, 17, 'Z'], [11, 17, 'Z'], [11, 18, 'Q'], [13, 22, 'Z'], [14, 23, 'Z']]),
  // obdartus w podkoszulku (sylwetka jak Blazer)
  zombie_d: zombify(BLAZER, { y: '#9a948c', Y: '#706a64', w: '#c0bab0', v: '#5a544e', B: '#6a7a5a', c: '#8a7a5a', C: '#6a5a40', k: '#7a0a10', K: '#4a060a', n: '#4a4438', N: '#34302a', f: '#3a3a3a', F: '#2a2a2a', o: '#141a12' },
    [[13, 20, 'Z'], [14, 20, 'Z'], [14, 21, 'Q'], [8, 23, 'Z'], [9, 24, 'Z'], [10, 17, 'Z']]),
  // pacjent zero: menel z zaułka w czerwonej czapce (sylwetka jak Asher, płaszcz)
  zombie_menel: zombify(ASHER, { k: '#7a2630', K: '#5c1a22', j: '#9a3a44', y: '#7a2630', o: '#9a3a44', h: '#9b948c', H: '#706a64', b: '#9b948c', B: '#706a64', t: '#5a4632', T: '#43341f', m: '#5a4632', M: '#43341f', w: '#8a8070', c: '#7a0a10', C: '#4a060a', n: '#3e3a44', N: '#2a2830', f: '#2a2220', F: '#1a1210' },
    [[7, 12, 'Z'], [8, 13, 'Z'], [8, 14, 'Q'], [15, 19, 'Z'], [16, 20, 'Z']]),
};

export const CHARS = { blazer: BLAZER, ryuki: RYUKI, rudy: RUDY, rudy_hd: { ...RUDY, hold: true }, asher: ASHER, asher_nb: { ...ASHER, hold: null }, cat: CAT, ...ZOMBIES };

// =============================================================================================
// rysowanie
// =============================================================================================
function put(g, x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }

/** Siatka na płótno; armShift przesuwa piksele rąk (przód: lewa w dół / prawa w górę; bok: w poziomie). */
function drawRows(g, x0, y0, rows, pal, { arm = 0, side = false, bob = 0, maxRow = 99, patch = [], armBg = null } = {}) {
  const P = new Map(patch.map(([x, y, k]) => [`${x},${y}`, k]));
  const arms = [];
  for (let y = 0; y < rows.length && y < maxRow; y++) {
    const r = rows[y];
    for (let x = 0; x < r.length; x++) {
      const k = P.get(`${x},${y}`) || r[x];
      if (k === '.' || k === ' ') continue;
      const col = pal[k];
      if (!col) continue;
      if (arm && (ARM_F.includes(k) || k === 'd')) {
        arms.push([x, y, col]);
        if (side && armBg) put(g, x0 + x, y0 + y + bob, pal[armBg]);
        continue;
      }
      put(g, x0 + x, y0 + y + bob, col);
    }
  }
  for (const [x, y, col] of arms) {
    const dx = side ? arm : 0, dy = side ? 0 : (x < 12 ? arm : -arm);
    put(g, x0 + x + dx, y0 + y + dy + bob, col);
  }
}

/** Nogi dla klatki fr (0: lewa do przodu, 1: stoi, 2: prawa do przodu). */
function drawLegs(g, x0, y0, def, dir, fr) {
  const L = def.legs; if (!L) return;
  const P = def.pal, [c, cd] = L.col.map((k) => P[k]), [f, fd] = L.foot.map((k) => P[k]);
  const top = def === BLAZER || def.fat ? 29 : 28;
  if (dir === 0 || dir === 3) {
    const st = fr === 0 ? 1 : fr === 2 ? -1 : 0;
    L.x.forEach((lx, i) => {
      const d = i === 0 ? st : -st; // +1 = noga z przodu (niżej), -1 = z tyłu (wyżej)
      const len = 31 - top + (d > 0 ? 1 : d < 0 ? -1 : 0);
      for (let y = 0; y < len; y++) for (let x = 0; x < L.w; x++) put(g, x0 + lx + x, y0 + top + y, (i === 0 ? x === L.w - 1 : x === 0) ? cd : c);
      const fy = y0 + top + len;
      for (let x = -0; x < L.w + 1; x++) put(g, x0 + lx + x - (i === 0 ? 1 : 0), fy, x === (i === 0 ? 0 : L.w) ? fd : f);
      if (!L.skin) for (let x = 0; x < L.w; x++) put(g, x0 + lx + x, fy - 1, f);
    });
  } else {
    const s = fr === 1 ? 0 : fr === 0 ? 1 : -1;
    const cx = def === BLAZER || def.fat ? 8 : 9;
    const pos = [[cx + 3 * s, cd, fd], [cx - 3 * s, c, f]]; // [tylna, przednia]
    for (const [lx, col, fc] of pos) {
      for (let y = top; y < 31; y++) for (let x = 0; x < 3; x++) put(g, x0 + lx + x, y0 + y, col);
      for (let x = -1; x < 3; x++) put(g, x0 + lx + x, y0 + 31, fc);
      if (!L.skin) for (let x = -1; x < 3; x++) put(g, x0 + lx + x, y0 + 30, fc);
    }
  }
}

function frame(g, x0, y0, def, dir, fr) {
  const arm = fr === 0 ? 1 : fr === 2 ? -1 : 0;
  const bob = fr === 1 ? 0 : -1;
  if (def.legs) drawLegs(g, x0, y0, def, dir, fr);
  if (def === CAT) {
    // kot: chód = przesunięcie łap (prosto)
    const rows = dir === 0 ? def.front : dir === 3 ? def.back : def.side;
    const r2 = rows.map((r, y) => (y >= 27 && fr !== 1 ? (fr === 0 ? '.' + r.slice(0, -1) : r.slice(1) + '.') : r));
    drawRows(g, x0, y0, r2.map((r, y) => (y >= 27 ? r : rows[y])), def.pal, {});
    return;
  }
  const rows = dir === 0 ? def.front : dir === 3 ? def.back : def.side;
  drawRows(g, x0, y0, rows, def.pal, { arm: dir === 1 ? arm * 2 : arm, side: dir === 1, bob, patch: dir === 0 ? def.frontPatch : [], armBg: def.armBg });
  if (def.hold === 'bottle') {
    if (dir === 1) BOTTLE(g, x0 + 9 + arm * 2, y0 + 20 + bob);
    else if (dir === 0) BOTTLE(g, x0 + 2, y0 + 22 + arm + bob);
  } else if (def.hold) {
    if (dir === 1) HOTDOG(g, x0 + 6 + arm * 2, y0 + 21 + bob);
    else if (dir === 0) HOTDOG(g, x0 + 1, y0 + 24 + arm + bob);
  }
}

/** Arkusz: kolumny = klatki (0, 1, 2), wiersze = kierunki (dół, lewo, prawo, góra) + pozy. */
export function buildSheet(name) {
  const def = CHARS[name];
  const poses = POSES[name] || POSES[name.split('_')[0]] || {};
  const pnames = Object.keys(poses);
  const { c, g } = makeCanvas(FW * 3, FH * 4);
  for (const dir of [0, 1, 3]) for (let fr = 0; fr < 3; fr++) frame(g, fr * FW, dir * FH, def, dir, fr);
  for (let fr = 0; fr < 3; fr++) flipH(c, fr * FW, FH, FW, FH, c, fr * FW, 2 * FH);
  outline(c, def.out);
  // pozy: osobne płótna (dowolny rozmiar, punkt zaczepienia względem kafelka)
  const P = {};
  for (const pn of pnames) P[pn] = poses[pn]();
  // lustrzane wersje póz skierowanych w lewo (…L → …R) i kij na ramieniu w prawo
  for (const pn of Object.keys(P)) if (pn.endsWith('L') && !P[pn.slice(0, -1) + 'R']) P[pn.slice(0, -1) + 'R'] = flipPose(P[pn]);
  if (P.bat) P.batR = flipPose(P.bat);
  return { c, fw: FW, fh: FH, poses: P };
}

// =============================================================================================
// pozy
// =============================================================================================
function single(def, dir, fr, mod) {
  const { c, g } = makeCanvas(FW, FH);
  if (dir === 2) { const t = makeCanvas(FW, FH); frame(t.g, 0, 0, def, 1, fr); if (mod) mod(t.g, true); flipH(t.c, 0, 0, FW, FH, c, 0, 0); }
  else { frame(g, 0, 0, def, dir, fr); if (mod) mod(g, false); }
  return c;
}
function rotate(src, cw) {
  const { c, g } = makeCanvas(src.height, src.width);
  g.translate(cw ? src.height : 0, cw ? 0 : src.width);
  g.rotate(cw ? Math.PI / 2 : -Math.PI / 2);
  g.drawImage(src, 0, 0);
  return c;
}
function flipPose(p) {
  const { c } = makeCanvas(p.w, p.h);
  flipH(p.c, 0, 0, p.w, p.h, c, 0, 0);
  return { c, w: p.w, h: p.h, ox: 16 - p.ox - p.w, oy: p.oy };
}
const finish = (c, out, ox = 0, oy = 0) => { outline(c, out); return { c, w: c.width, h: c.height, ox, oy }; };
function pix(g, list) { for (const [x, y, col] of list) put(g, x, y, col); }

const HOTDOG = (g, x, y) => pix(g, [
  [x, y, '#e0a860'], [x + 1, y, '#e0a860'], [x + 2, y, '#e0a860'], [x + 3, y, '#e0a860'],
  [x - 1, y + 1, '#b8502a'], [x, y + 1, '#f0d040'], [x + 1, y + 1, '#b8502a'], [x + 2, y + 1, '#f0d040'], [x + 3, y + 1, '#b8502a'], [x + 4, y + 1, '#b8502a'],
  [x, y + 2, '#c88a48'], [x + 1, y + 2, '#c88a48'], [x + 2, y + 2, '#c88a48'], [x + 3, y + 2, '#c88a48'],
]);

const BOTTLE = (g, x, y) => pix(g, [
  [x + 1, y - 3, '#d8b040'], [x + 1, y - 2, '#5a3412'], [x, y - 1, '#6a3c14'], [x + 1, y - 1, '#8a5a20'], [x + 2, y - 1, '#6a3c14'],
  [x, y, '#6a3c14'], [x + 1, y, '#e8d8a0'], [x + 2, y, '#6a3c14'], [x, y + 1, '#6a3c14'], [x + 1, y + 1, '#e8d8a0'], [x + 2, y + 1, '#5a3412'],
  [x, y + 2, '#5a3412'], [x + 1, y + 2, '#6a3c14'], [x + 2, y + 2, '#4a2a10'],
]);
/** Sznur oplatający postać na krześle (dwa zwoje przez tułów i ręce). */
const ROPES = (g, ys) => { for (const y of ys) for (let x = 1; x < 23; x++) { const k = g.getImageData(x, y, 1, 1).data[3]; if (k > 0) put(g, x, y, (x + y) % 3 ? '#b89a5a' : '#8a6a3a'); } };
const POSES = {
  blazer: {
    // śpi w łóżku (widok z góry): głowa na poduszce, kołdra do brody
    sleep: () => {
      const { c, g } = makeCanvas(FW, FH + 8);
      drawRows(g, 0, 0, BLAZER.front, BLAZER.pal, { maxRow: 17, patch: [[8, 10, 'S'], [9, 10, 'S'], [14, 10, 'S'], [15, 10, 'S'], [8, 9, 'y'], [9, 9, 'y'], [14, 9, 'y'], [15, 9, 'y'], [10, 14, 't'], [11, 14, 'r'], [12, 14, 'r'], [13, 14, 't']] });
      // rozsypane włosy na poduszce
      for (let y = 4; y < 20; y++) { put(g, 2, y, BLAZER.pal.y); put(g, 21, y, BLAZER.pal.y); }
      // kołdra z wypukłym brzuchem
      const q = '#4d7a9a', Q = '#3d6a8a', Ql = '#6a96b6';
      for (let y = 16; y < FH + 8; y++) for (let x = 1; x < 23; x++) put(g, x, y, (x === 1 || x === 22) ? Q : q);
      for (let x = 1; x < 23; x++) { put(g, x, 16, '#efeee6'); put(g, x, 17, '#d9d5c8'); }
      for (let y = 20; y < 32; y++) for (let x = 5; x < 19; x++) { const dx = (x - 12) / 7, dy = (y - 26) / 6; if (dx * dx + dy * dy < 1) put(g, x, y, dx * dx + dy * dy < 0.35 && dx < 0 ? Ql : q); }
      for (let y = 22; y < 38; y += 5) put(g, 6, y, Q);
      return finish(c, BLAZER.out, 4, 1);
    },
    // je hot-doga (przód), dwie klatki żucia
    eat0: () => finish(single(BLAZER, 0, 1, (g) => { HOTDOG(g, 10, 14); }), BLAZER.out, -4, -16),
    eat1: () => finish(single(BLAZER, 0, 1, (g) => { HOTDOG(g, 10, 15); put(g, 11, 14, BLAZER.pal.r); put(g, 12, 14, BLAZER.pal.r); }), BLAZER.out, -4, -16),
    // w locie (rzut ciałem): widok z boku obrócony poziomo
    diveL: () => finish(rotate(single(BLAZER, 1, 0), false), BLAZER.out, -8, -8),
    diveR: () => finish(rotate(single(BLAZER, 2, 0), true), BLAZER.out, -8, -8),
    // nokaut: leży na plecach, oczy jak krzyżyki
    ko: () => {
      const s = single(BLAZER, 0, 1, (g) => pix(g, [[8, 9, '#2a1a14'], [9, 10, '#2a1a14'], [9, 9, '#f5caa2'], [8, 10, '#2a1a14'], [9, 11, '#2a1a14'], [8, 11, '#f5caa2'], [14, 9, '#2a1a14'], [15, 10, '#2a1a14'], [14, 11, '#2a1a14'], [15, 9, '#f5caa2'], [14, 10, '#2a1a14'], [15, 11, '#f5caa2'], [11, 14, '#5a2018'], [12, 14, '#5a2018'], [11, 15, '#5a2018']]));
      return finish(rotate(s, false), BLAZER.out, -8, -2);
    },
    // siedzi na trawie po rzucie
    sitL: () => finish(single(BLAZER, 1, 1), BLAZER.out, -4, -14),
    // przywiązany sznurem do krzesła: tyłem (patrzy w telewizor) i przodem
    tied: () => {
      const { c, g } = makeCanvas(FW, FH);
      drawRows(g, 0, 0, BLAZER.back, BLAZER.pal, { maxRow: 27 });
      ROPES(g, [19, 20, 23, 24]);
      return finish(c, BLAZER.out, -4, -18);
    },
    tiedF: () => {
      const { c, g } = makeCanvas(FW, FH);
      drawRows(g, 0, 0, BLAZER.front, BLAZER.pal, { maxRow: 27, patch: [[10, 14, 'r'], [11, 14, 'r'], [12, 14, 'r'], [13, 14, 'r']] });
      ROPES(g, [19, 20, 23, 24]);
      return finish(c, BLAZER.out, -4, -18);
    },
    tiedS: () => {
      const { c, g } = makeCanvas(FW, FH);
      drawRows(g, 0, 0, BLAZER.back, BLAZER.pal, { maxRow: 27 });
      ROPES(g, [19, 20, 23, 24]);
      // odchyla się w bok, próbując nie patrzeć
      const t = makeCanvas(FW, FH); t.g.drawImage(c, 0, 0); g.clearRect(0, 0, FW, FH); g.drawImage(t.c, 0, 0, FW, 14, -2, 0, FW, 14); g.drawImage(t.c, 0, 14, FW, FH - 14, 0, 14, FW, FH - 14);
      return finish(c, BLAZER.out, -4, -18);
    },
  },
  asher: {
    // śpi na ławce: leży na boku, czapka zsunięta, butelka na brzuchu
    bench: () => {
      const s = single(ASHER_NB(), 0, 1, (g) => { pix(g, [[6, 10, '#d39672'], [7, 10, '#d39672'], [8, 10, '#1e1414'], [15, 10, '#1e1414'], [16, 10, '#d39672'], [17, 10, '#d39672'], [10, 14, '#3a1a14'], [11, 14, '#3a1a14'], [12, 14, '#3a1a14'], [13, 14, '#3a1a14']]); BOTTLE(g, 14, 21); });
      return finish(rotate(s, false), ASHER.out, 0, -9);
    },
    // pije z butelki (przód)
    drink: () => finish(single(ASHER_NB(), 0, 1, (g) => { BOTTLE(g, 14, 12); pix(g, [[13, 10, '#1e1414'], [14, 10, '#1e1414'], [15, 10, '#1e1414']]); }), ASHER.out, -4, -16),
    // siedzi na ławce (przód)
    sit: () => {
      const { c, g } = makeCanvas(FW, FH);
      drawRows(g, 0, 0, ASHER.front, ASHER.pal, { maxRow: 28, patch: ASHER.frontPatch });
      for (let x = 6; x < 18; x++) for (let y = 28; y < 30; y++) put(g, x, y, ASHER.pal.n);
      for (const lx of [6, 13]) for (let x = 0; x < 5; x++) put(g, lx + x, 30, ASHER.pal.f);
      BOTTLE(g, 2, 22);
      return finish(c, ASHER.out, -4, -20);
    },
  },
  ryuki: {
    // pochwycony przez pnącze: ręce w górze, nogi w powietrzu, przerażenie
    grab: () => {
      const { c, g } = makeCanvas(FW, FH + 4);
      frame(g, 0, 4, RYUKI, 0, 1);
      // ręce uniesione
      for (const x of [2, 3, 20, 21]) for (let y = 4; y < 16; y++) put(g, x, y, y < 7 ? RYUKI.pal.s : RYUKI.pal.p);
      pix(g, [[10, 18, '#5a2018'], [11, 18, '#5a2018'], [12, 18, '#5a2018'], [13, 18, '#5a2018'], [11, 19, '#5a2018'], [12, 19, '#5a2018']]);
      // pnącze owinięte w pasie
      for (let x = 3; x < 21; x++) { put(g, x, 28, '#2e7a24'); put(g, x, 29, (x % 3) ? '#4aa83a' : '#1e5a18'); }
      return finish(c, RYUKI.out, -4, -20);
    },
    // kij bejsbolowy na ramieniu (przód)
    bat: () => finish(single(RYUKI, 0, 1, (g) => { for (let i = 0; i < 12; i++) { put(g, 19 - Math.floor(i / 3), 23 - i, i < 3 ? '#3a2a20' : '#c89a5a'); put(g, 20 - Math.floor(i / 3), 23 - i, i < 3 ? '#3a2a20' : '#e0b878'); } }), RYUKI.out, -4, -16),
    // zamach (bok w lewo): kij uniesiony za głową
    windL: () => {
      const { c, g } = makeCanvas(FW + 8, FH + 6);
      frame(g, 4, 6, RYUKI, 1, 1);
      for (let i = 0; i < 14; i++) { put(g, 17 + Math.floor(i / 2), 26 - i * 1.6 | 0, '#c89a5a'); put(g, 18 + Math.floor(i / 2), 26 - i * 1.6 | 0, '#e0b878'); }
      return finish(c, RYUKI.out, -8, -22);
    },
    // uderzenie (bok w lewo): kij poziomo przed sobą
    hitL: () => {
      const { c, g } = makeCanvas(FW + 12, FH);
      frame(g, 12, 0, RYUKI, 1, 0);
      for (let i = 0; i < 14; i++) { put(g, 16 - i, 18, i > 10 ? '#3a2a20' : '#c89a5a'); put(g, 16 - i, 19, i > 10 ? '#3a2a20' : '#a87a40'); }
      put(g, 1, 17, '#e0b878'); put(g, 2, 17, '#e0b878');
      return finish(c, RYUKI.out, -16, -16);
    },
  },
  rudy: {
    // powalony: leży na plecach, bez kaszkietu, oczy wirujące
    down: () => {
      const s = single(RUDY, 0, 1, (g) => {
        for (let y = 0; y < 7; y++) for (let x = 0; x < 24; x++) g.clearRect(x, y, 1, 1);
        for (let x = 6; x < 18; x++) { put(g, x, 6, RUDY.pal.h); put(g, x, 7, RUDY.pal.h); put(g, x, 5, RUDY.pal.h); }
        pix(g, [[8, 10, '#1e1414'], [9, 10, '#f0c49e'], [14, 10, '#1e1414'], [15, 10, '#f0c49e'], [9, 9, '#1e1414'], [15, 9, '#1e1414'], [11, 13, '#5a2018'], [12, 13, '#5a2018']]);
      });
      return finish(rotate(s, true), RUDY.out, -8, -2);
    },
    // kaszkiet leżący na chodniku
    cap: () => {
      const { c, g } = makeCanvas(10, 6);
      for (let y = 1; y < 5; y++) for (let x = 1; x < 9; x++) put(g, x, y, (x + y) % 2 ? RUDY.pal.k : RUDY.pal.j);
      for (let x = 0; x < 4; x++) put(g, x, 4, RUDY.pal.K);
      return finish(c, RUDY.out, 3, 8);
    },
  },
};

const ASHER_NB = () => ({ ...ASHER, hold: null });

/** Hot-dog jako osobny obraz (lot w powietrzu). */
export function hotdogImage() {
  const { c, g } = makeCanvas(8, 5);
  HOTDOG(g, 2, 1);
  outline(c, '#3a2416');
  return { c, w: 8, h: 5, ox: 4, oy: 4 };
}
