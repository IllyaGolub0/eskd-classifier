import { SynonymExpansion } from '../types';

export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[’'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function collapseDoubleLetters(word: string): string {
  return word.replace(/([бвгджзклмнпрстфхцчшщ])\1+/g, '$1');
}

/**
 * Connecting stop-words (Ukrainian & Russian prepositions/conjunctions) stripped ONLY when
 * there are other meaningful words in the query.
 * IMPORTANT: "без" is intentionally NOT a stop-word because ESKD classes 71–76 distinguish
 * "без резьбы", "без отверстия", "без уступов"!
 */
const STOP_WORDS = new Set([
  'з', 'із', 'зі', 'с', 'со', 'для', 'на', 'в', 'у', 'во', 'до', 'від', 'от',
  'по', 'та', 'і', 'и', 'або', 'или', 'чи', 'про', 'при', 'під', 'под', 'над',
  'що', 'який', 'яка', 'яке', 'які', 'который', 'которая', 'которое', 'которые',
  'тип', 'типу', 'типа', 'вид', 'виду', 'вида',
]);

const SUFFIXES = [
  'ами', 'ями', 'ими', 'ыми', 'ого', 'его', 'ому', 'ему',
  'ої', 'ій', 'их', 'ых', 'им', 'ым', 'ою', 'ею', 'ах', 'ях',
  'ов', 'ев', 'ей', 'ів', 'їв', 'ий', 'ый', 'ая', 'яя', 'ое', 'ее', 'ие', 'ые',
  'ам', 'ям', 'ом', 'ем', 'у', 'ю', 'а', 'я', 'о', 'е', 'и', 'ы', 'і', 'ї',
];

export function stemCyrillic(word: string): string {
  const w = normalizeText(word);
  if (w.length <= 4) return w;
  for (const suf of SUFFIXES) {
    if (w.endsWith(suf) && w.length - suf.length >= 4) {
      return w.slice(0, -suf.length);
    }
  }
  return w;
}

/**
 * Multi-word phrase rules checked BEFORE word-by-word tokenization.
 * Gives laser-accurate results for real-world Ukrainian & Russian engineering queries
 * where ESKD uses a formal standard phrase.
 */
interface PhraseRule {
  pattern: RegExp;
  label: string;
  clauses: string[][];
  note: string;
  /** Optional class preference boost (additive score boost, never hides other classes!) */
  preferredClasses?: string[];
}

const PHRASE_RULES: PhraseRule[] = [
  {
    pattern: /(?:блок|джерел\p{L}*|источник\p{L}*)\s+(?:живлен\p{L}*|питан\p{L}*|електроживлен\p{L}*|электропитан\p{L}*)/iu,
    label: 'блок / джерело живлення',
    clauses: [
      ['вторичного', 'электропитан'],
      ['источник', 'питан'],
      ['блок', 'питан'],
    ],
    note: 'У ЄСКД блоки й джерела живлення розташовані переважно у підкласі 436 (вторинне електроживлення) та класі 56',
    preferredClasses: ['43', '56'],
  },
  {
    pattern: /(?:друкован\p{L}*\s+плат\p{L}*|плат\p{L}*\s+друкован\p{L}*|печатн\p{L}*\s+плат\p{L}*|плат\p{L}*\s+печатн\p{L}*)/iu,
    label: 'друкована плата',
    clauses: [['плат', 'печатн']],
    note: 'У ЄСКД друковані плати як деталі — групи 7587/7588, як складальні одиниці — підгрупи 68724–68726',
    preferredClasses: ['75', '68'],
  },
  {
    pattern: /(?:датчик\p{L}*|сенсор\p{L}*|перетворювач\p{L}*)\s+(?:температур\p{L}*)/iu,
    label: 'датчик температури',
    clauses: [
      ['термопреобразовател'],
      ['термопар'],
      ['температур', 'преобразовател'],
      ['температур', 'датчик'],
      ['температур', 'термометр'],
    ],
    note: 'У ЄСКД датчики температури класифікуються у підкласі 405 (4052.. термоперетворювачі, 4051.. термометри)',
    preferredClasses: ['40'],
  },
  {
    pattern: /(?:датчик\p{L}*|сенсор\p{L}*|перетворювач\p{L}*)\s+(?:тиск\p{L}*|давлен\p{L}*)/iu,
    label: 'датчик тиску',
    clauses: [
      ['давлен', 'датчик'],
      ['давлен', 'преобразовател'],
    ],
    note: 'У ЄСКД датчики та прилади вимірювання тиску — підклас 406 (групи 4061–4063)',
    preferredClasses: ['40'],
  },
  {
    pattern: /(?:генератор\p{L}*)\s+(?:сигнал\p{L}*|імпульс\p{L}*|импульс\p{L}*|частот\p{L}*)/iu,
    label: 'генератор сигналів',
    clauses: [
      ['генератор', 'сигнал'],
      ['генератор', 'импульс'],
      ['генератор', 'измерительн'],
      ['генератор', 'колебан'],
    ],
    note: 'У ЄСКД вимірювальні та радіоелектронні генератори сигналів — класи 41, 43 та 46',
    preferredClasses: ['41', '46', '43'],
  },
  {
    pattern: /(?:стабілізатор\p{L}*|стабилизатор\p{L}*)\s+(?:напруг\p{L}*|напряжен\p{L}*)/iu,
    label: 'стабілізатор напруги',
    clauses: [
      ['стабилизатор', 'напряжен'],
      ['стабилизирующ', 'напряжен'],
    ],
    note: 'Стабілізатори напруги: мікросхеми 431422, вторинне живлення 436, електромагнітні 671',
    preferredClasses: ['43', '67', '41'],
  },
];

/**
 * Curated Ukrainian -> Russian engineering & ESKD terminology dictionary.
 * Ordered MOST SPECIFIC FIRST so compound words like "світлодіод" or "електродвигун"
 * never get accidentally truncated by shorter prefixes like "світл" or "електр"!
 */
interface TermRule {
  pattern: RegExp;
  clauses: string[][];
  note?: string;
  preferredClasses?: string[];
}

const UK_TO_RU_MAP: TermRule[] = [
  // Specific measurement instruments (Classes 40, 41, 42)
  { pattern: /^вольтметр/, clauses: [['напряжен', 'измерен']], note: 'У ЄСКД (кл. 41) вольтметри — прилади вимірювання напруги (411114–411116, 411134–411136)', preferredClasses: ['41'] },
  { pattern: /^амперметр/, clauses: [['силы тока']], note: 'У ЄСКД (кл. 41) амперметри — прилади вимірювання сили струму (411111–411113, 411131–411133)', preferredClasses: ['41'] },
  { pattern: /^омметр/, clauses: [['сопротивлен', 'измерен'], ['мосты', 'измерительн']], note: 'У ЄСКД (кл. 41) омметри класифікуються за вимірюванням опору / параметрів кіл', preferredClasses: ['41'] },
  { pattern: /^ватт?метр/, clauses: [['мощност', 'измерен']], note: 'У ЄСКД (кл. 41) ватметри — прилади вимірювання потужності (411118, 41115.)', preferredClasses: ['41'] },
  { pattern: /^частотом[еі]р/, clauses: [['частотомер'], ['частот', 'измерен']], note: 'У ЄСКД (кл. 41) частотоміри — 411117, 41114.', preferredClasses: ['41'] },
  { pattern: /^мультиметр|^тестер/, clauses: [['комбинирован', 'измерен']], note: 'У ЄСКД (кл. 41) мультиметри — комбіновані прилади (41118., 41125.)', preferredClasses: ['41'] },
  { pattern: /^осцилогр/, clauses: [['осциллограф']], preferredClasses: ['41'] },
  { pattern: /^манометр/, clauses: [['манометр'], ['приборы', 'давлен']], note: 'У ЄСКД манометри — підклас 406 (датчики й прилади тиску 4061–4063) та арматура 49454', preferredClasses: ['40', '49'] },
  { pattern: /^вакуумметр/, clauses: [['вакуумметр'], ['разрежен', 'давлен']], preferredClasses: ['40'] },
  { pattern: /^термопар/, clauses: [['термопар']], preferredClasses: ['40'] },
  { pattern: /^терморезистор/, clauses: [['терморезистор'], ['термопреобразовател', 'сопротивлен']], preferredClasses: ['40', '43'] },
  { pattern: /^термометр/, clauses: [['термометр']], preferredClasses: ['40'] },
  { pattern: /^гігрометр|^гигрометр/, clauses: [['влажност', 'измерен'], ['гигрометр']], preferredClasses: ['41', '40'] },
  { pattern: /^тахометр/, clauses: [['тахометр'], ['частоты вращен']], preferredClasses: ['40'] },
  { pattern: /^витратом[іи]р/, clauses: [['расходомер'], ['расход', 'измерен']], preferredClasses: ['40'] },
  { pattern: /^р[іи]внем[іи]р/, clauses: [['уровнемер'], ['уровн', 'измерен']], preferredClasses: ['40'] },

  // Compound electronics & optoelectronics (MUST come before short prefixes like світл-, електр-, тепл-!)
  { pattern: /^св[іи]тлод[іи]од|^светодиод/, clauses: [['оптоэлектрон'], ['излучен', 'полупроводник'], ['диод', 'свет']], note: 'У ЄСКД світлодіоди належать до напівпровідникових оптоелектронних приладів (підгрупа 43222)', preferredClasses: ['43'] },
  { pattern: /^фотод[іи]од|^фоторезистор|^фототранзистор/, clauses: [['фоточувствительн'], ['приемники оптического излучения'], ['оптоэлектрон']], preferredClasses: ['43'] },
  { pattern: /^стаб[іи]л[іи]трон/, clauses: [['стабилитрон'], ['диод']], preferredClasses: ['43'] },
  { pattern: /^тиристор|^сим[іи]стор/, clauses: [['тиристор']], preferredClasses: ['43'] },
  { pattern: /^транзистор/, clauses: [['транзистор']], preferredClasses: ['43'] },
  { pattern: /^д[іи]од/, clauses: [['диод']], preferredClasses: ['43'] },
  { pattern: /^м[іи]кросхем|^м[іи]кроконтрол/, clauses: [['микросхем']], preferredClasses: ['43'] },
  { pattern: /^резистор/, clauses: [['резистор']], preferredClasses: ['43'] },
  { pattern: /^конденсатор/, clauses: [['конденсатор']], preferredClasses: ['67', '06'] },
  { pattern: /^трансформатор/, clauses: [['трансформатор']], preferredClasses: ['67'] },
  { pattern: /^дросел/, clauses: [['дроссел'], ['реактор']], preferredClasses: ['67'] },
  { pattern: /^електродвигун/, clauses: [['электродвигател'], ['машины электрические'], ['двигател', 'электрическ']], preferredClasses: ['52', '65'] },
  { pattern: /^електромагн[іи]т/, clauses: [['электромагнит']], preferredClasses: ['67'] },
  { pattern: /^електрол[іи]чильник/, clauses: [['счетчик', 'энерги']], preferredClasses: ['41'] },
  { pattern: /^теплообм[іи]н/, clauses: [['теплообмен']], preferredClasses: ['06'] },
  { pattern: /^теплов[іи]дв[іи]д|^рад[іи]атор/, clauses: [['радиатор'], ['охладител']], preferredClasses: ['43', '75', '06'] },
  { pattern: /^трубопров/, clauses: [['трубопровод']], preferredClasses: ['49'] },
  { pattern: /^в[іи]дцентров/, clauses: [['центробеж']], preferredClasses: ['06'] },
  { pattern: /^друкован/, clauses: [['печатн']], preferredClasses: ['75', '68'] },
  { pattern: /^джгут/, clauses: [['жгут']], preferredClasses: ['68'] },
  { pattern: /^кнопк/, clauses: [['кнопочн'], ['кнопк']], preferredClasses: ['64', '30'] },
  { pattern: /^тумблер/, clauses: [['рычажные', 'переключател'], ['тумблер']], preferredClasses: ['64'] },
  { pattern: /^запоб[іи]жник/, clauses: [['предохранител']], preferredClasses: ['64', '67'] },
  { pattern: /^запоб[іи]жн/, clauses: [['предохранительн']], preferredClasses: ['49'] },
  { pattern: /^роз['’]?[єе]м|^штекер/, clauses: [['соединител', 'электрическ'], ['соединител'], ['разъем']], preferredClasses: ['43', '68'] },
  { pattern: /^з['’]?[єе]днувач/, clauses: [['соединител']], preferredClasses: ['43', '68'] },
  { pattern: /^клемник|^колодк/, clauses: [['колодк'], ['зажим', 'контактн']], preferredClasses: ['68', '43', '64'] },

  // General Ukrainian -> Russian engineering stems
  { pattern: /^прилад/, clauses: [['прибор'], ['средств', 'измерен']] },
  { pattern: /^пристр[оі][йяю]/, clauses: [['устройств']] },
  { pattern: /^зас[оі]б|^засоб/, clauses: [['средств']] },
  { pattern: /^вим[іи]рюв|^вим[іи]р/, clauses: [['измерен'], ['измерительн']] },
  { pattern: /^л[іи]чильник/, clauses: [['счетчик']] },
  { pattern: /^покажчик/, clauses: [['указател']] },
  { pattern: /^перетворювач/, clauses: [['преобразовател']] },
  { pattern: /^датчик/, clauses: [['датчик'], ['преобразовател', 'измерительн'], ['термопреобразовател']] },
  { pattern: /^сенсор/, clauses: [['датчик'], ['чувствительн']] },
  { pattern: /^тиск/, clauses: [['давлен']] },
  { pattern: /^витрат/, clauses: [['расход']] },
  { pattern: /^р[іи]вн|^р[іи]вен/, clauses: [['уровн']] },
  { pattern: /^ваг[аиуо]/, clauses: [['весы'], ['массы']] },
  { pattern: /^час[уом]?$/, clauses: [['времен']] },
  { pattern: /^кут[аиоу]|^кутов/, clauses: [['угл']] },
  { pattern: /^л[іи]н[іи]йн/, clauses: [['линейн']] },
  { pattern: /^розм[іи]р/, clauses: [['размер']] },
  { pattern: /^швидк[іи]ст/, clauses: [['скорост']] },
  { pattern: /^прискорен/, clauses: [['ускорен']] },
  { pattern: /^оберт/, clauses: [['вращен'], ['оборот']] },
  { pattern: /^волог/, clauses: [['влажност']] },
  { pattern: /^густин/, clauses: [['плотност']] },
  { pattern: /^в['’]?язк/, clauses: [['вязкост']] },
  { pattern: /^тепл[оау]|^теплов/, clauses: [['теплов'], ['температур']] },
  { pattern: /^пожеж/, clauses: [['пожарн']] },
  { pattern: /^охорон/, clauses: [['охранн']] },
  { pattern: /^сигнал[іи]з/, clauses: [['сигнализац']] },
  { pattern: /^керуван/, clauses: [['управлен']] },
  { pattern: /^регулюв/, clauses: [['регулирован']] },
  { pattern: /^випром[іи]н/, clauses: [['излучен']] },
  { pattern: /^оптичн/, clauses: [['оптическ'], ['оптик']] },
  { pattern: /^св[іи]тл/, clauses: [['свет']] },
  { pattern: /^лазер/, clauses: [['лазер'], ['квантов', 'электроник']] },
  { pattern: /^медичн/, clauses: [['медицинск']] },

  // Electrical
  { pattern: /^струм/, clauses: [['ток']] },
  { pattern: /^напруг/, clauses: [['напряжен']] },
  { pattern: /^оп[оі]р/, clauses: [['сопротивлен'], ['резистор']] },
  { pattern: /^потужн/, clauses: [['мощност']] },
  { pattern: /^пост[іи]йн/, clauses: [['постоянн']] },
  { pattern: /^зм[іи]нн/, clauses: [['переменн']] },
  { pattern: /^електричн/, clauses: [['электрическ']] },
  { pattern: /^електронн/, clauses: [['электронн']] },
  { pattern: /^нап[іи]впров[іи]д/, clauses: [['полупроводник']] },
  { pattern: /^п[іи]дсилювач/, clauses: [['усилител']] },
  { pattern: /^випрямляч/, clauses: [['выпрямител']] },
  { pattern: /^живлен/, clauses: [['питан'], ['электропитан']] },
  { pattern: /^перемикач/, clauses: [['переключател']], preferredClasses: ['64', '42'] },
  { pattern: /^вимикач/, clauses: [['выключател']], preferredClasses: ['64', '67'] },
  { pattern: /^пров[іи]д|^дрот|^др[іи]т/, clauses: [['провод'], ['проволоч']] },
  { pattern: /^кабел/, clauses: [['кабел']], preferredClasses: ['68', '35'] },
  { pattern: /^котушк/, clauses: [['катушк']] },
  { pattern: /^обмотк/, clauses: [['обмотк']] },
  { pattern: /^двигун/, clauses: [['двигател']] },
  { pattern: /^акумулятор/, clauses: [['аккумулятор']] },
  { pattern: /^джерел/, clauses: [['источник']] },
  { pattern: /^св[іи]тильник/, clauses: [['светильник'], ['светов']] },
  { pattern: /^антен/, clauses: [['антенн']] },
  { pattern: /^зв['’]?яз[оа]к|^зв['’]?язк/, clauses: [['связ']] },
  { pattern: /^обчислюв/, clauses: [['вычислительн']] },
  { pattern: /^комп['’]?ютер/, clauses: [['вычислительн'], ['эвм']] },
  { pattern: /^високовольт/, clauses: [['высоковольтн']] },
  { pattern: /^комутац/, clauses: [['коммутацион']] },
  { pattern: /^магн[іи]т/, clauses: [['магнит']] },
  { pattern: /^[іи]золятор|^[іи]золяц/, clauses: [['изолятор'], ['изолир'], ['изоляц']] },
  { pattern: /^[іи]ндикатор|^дисплей/, clauses: [['индикатор'], ['отображен']] },
  { pattern: /^екран/, clauses: [['экран']] },
  { pattern: /^стаб[іи]л[іи]затор/, clauses: [['стабилизатор']] },
  { pattern: /^[іи]нвертор/, clauses: [['инвертор'], ['преобразовател', 'постоянного тока']] },

  // Mechanical parts & details
  { pattern: /^п[іи]дшипник/, clauses: [['подшипник']], preferredClasses: ['31'] },
  { pattern: /^кулько[в]?/, clauses: [['шариков']], preferredClasses: ['31'] },
  { pattern: /^шестерн/, clauses: [['шестерн'], ['колеса', 'зубчат']], preferredClasses: ['72', '30'] },
  { pattern: /^зубчаст/, clauses: [['зубчат']], preferredClasses: ['72'] },
  { pattern: /^к[іи]льц|^к[іи]лец/, clauses: [['кольц'], ['колец']], preferredClasses: ['71'] },
  { pattern: /^вал$|^вал[иіуоа]/, clauses: [['вал']], preferredClasses: ['71', '30'] },
  { pattern: /^стрижен|^стержен/, clauses: [['стержн'], ['стержен']] },
  { pattern: /^в[іи]с[ьі]|^осей/, clauses: [['оси'], ['осей'], ['ось']] },
  { pattern: /^ступ[іи]нчаст/, clauses: [['ступенчат']] },
  { pattern: /^отв[іи]р|^отвор/, clauses: [['отверсти'], ['отв.']] },
  { pattern: /^наскр[іи]зн/, clauses: [['сквозн']] },
  { pattern: /^р[іи]зьб/, clauses: [['резьб']] },
  { pattern: /^зовн[іи]шн/, clauses: [['наружн'], ['нар.']] },
  { pattern: /^внутр[іи]шн/, clauses: [['внутренн'], ['внутр.']] },
  { pattern: /^поверхн/, clauses: [['поверхност']] },
  { pattern: /^цил[іи]ндр/, clauses: [['цилиндр']] },
  { pattern: /^кон[іи]чн/, clauses: [['коническ'], ['конич.']] },
  { pattern: /^кривол[іи]н/, clauses: [['криволин']] },
  { pattern: /^прямол[іи]н/, clauses: [['прямолин']] },
  { pattern: /^площин|^плоск/, clauses: [['плоскост'], ['плоск']] },
  { pattern: /^ємн[іи]с|^ємност/, clauses: [['емкостн'], ['емкост']] },
  { pattern: /^кришк/, clauses: [['крышк']] },
  { pattern: /^гвинт/, clauses: [['винт']], preferredClasses: ['75', '30'] },
  { pattern: /^кр[іи]пильн|^кр[іи]плен/, clauses: [['крепежн'], ['креплен']] },
  { pattern: /^ущ[іи]льн/, clauses: [['уплотнительн'], ['уплотнен']] },
  { pattern: /^важ[іи]л/, clauses: [['рычаг'], ['рычажн']] },
  { pattern: /^вантаж/, clauses: [['грузов']] },
  { pattern: /^захисн/, clauses: [['защитн']] },
  { pattern: /^стр[іи]лк/, clauses: [['стрелк']] },
  { pattern: /^флан[еє]ц|^фланц/, clauses: [['фланц']] },
  { pattern: /^засувк/, clauses: [['задвижк']], preferredClasses: ['49'] },
  { pattern: /^пасов|^ремен/, clauses: [['ремен']] },
  { pattern: /^ланцюг/, clauses: [['цеп']] },
  { pattern: /^шк[іи]в/, clauses: [['шкив']] },
  { pattern: /^гальм/, clauses: [['тормоз']] },
  { pattern: /^зчеплен/, clauses: [['сцеплен']] },

  // Equipment & manufacturing
  { pattern: /^верстат/, clauses: [['станок'], ['станки'], ['станков']] },
  { pattern: /^шл[іи]фув/, clauses: [['шлифовальн']] },
  { pattern: /^свердлильн/, clauses: [['сверлильн']] },
  { pattern: /^зварюв/, clauses: [['сварочн'], ['сварк']] },
  { pattern: /^ливарн/, clauses: [['литей']] },
  { pattern: /^пресов/, clauses: [['прессов']] },
  { pattern: /^р[іи]жуч|^р[іи]зан/, clauses: [['режущ'], ['резан']] },
  { pattern: /^оснастк|^оснащен/, clauses: [['оснастк']] },
  { pattern: /^пристосув/, clauses: [['приспособлен']] },
  { pattern: /^прес-?форм/, clauses: [['пресс-форм']] },
  { pattern: /^[іи]нструмент/, clauses: [['инструмент']] },
  { pattern: /^свердл/, clauses: [['сверл']] },
  { pattern: /^р[іи]з[еє]ц|^р[іи]зц/, clauses: [['резц'], ['резец']] },
  { pattern: /^компресор/, clauses: [['компрессор']] },
  { pattern: /^кондиц/, clauses: [['кондиционирован']] },
  { pattern: /^охолодж|^холодиль/, clauses: [['охлажден'], ['холодильн']] },
  { pattern: /^котел|^котл|^котельн/, clauses: [['котельн'], ['котл']] },
  { pattern: /^турб[іи]н/, clauses: [['турбин']] },
  { pattern: /^судн|^судов/, clauses: [['суда'], ['судов']] },
  { pattern: /^автомоб[іи]л/, clauses: [['автомобил']] },
  { pattern: /^залізнич|^рейков/, clauses: [['рельсов'], ['железнодорож']] },
  { pattern: /^п[іи]дйом|^п[іи]д[йі]ом/, clauses: [['подъемн']] },
  { pattern: /^конве[єе]р/, clauses: [['конвейер']] },
  { pattern: /^с[іи]льськ/, clauses: [['сельско']] },
  { pattern: /^харчов|^продовольч/, clauses: [['продовольствен']] },
  { pattern: /^пакувальн|^упаков/, clauses: [['упаковочн']] },
  { pattern: /^буд[іи]вельн/, clauses: [['строительн']] },
  { pattern: /^дорожн/, clauses: [['дорожн']] },
  { pattern: /^г[іи]рнич/, clauses: [['горно']] },
  { pattern: /^нафт/, clauses: [['нефт']] },
  { pattern: /^мебл/, clauses: [['мебел']] },
  { pattern: /^побутов/, clauses: [['бытов']] },
  { pattern: /^текстиль/, clauses: [['текстильн']] },
  { pattern: /^склян/, clauses: [['стеклян'], ['стекольн']] },
  { pattern: /^паперов/, clauses: [['бумаг'], ['бумагодел']] },
  { pattern: /^пол[іи]мер|^пластмас/, clauses: [['полимер'], ['пластмасс']] },
  { pattern: /^гумов/, clauses: [['резинов']] },
  { pattern: /^дерев['’]?ян/, clauses: [['деревян']] },
  { pattern: /^металев|^метал/, clauses: [['металл']] },
  { pattern: /^складальн/, clauses: [['сборочн']] },
  { pattern: /^вуз[оа]л|^вузл/, clauses: [['сборочн'], ['узл']] },
  { pattern: /^вир[оі]б|^вироб/, clauses: [['издели']] },
  { pattern: /^обладнан/, clauses: [['оборудован']] },
];

export interface QueryToken {
  raw: string;
  primaryVariants: string[];
  synonymClauses: string[][];
}

export interface BuiltQuery {
  tokens: QueryToken[];
  expansions: SynonymExpansion[];
  preferredClasses: Set<string>;
  strippedStopWords: string[];
}

export function buildQueryTokens(rawQuery: string, useSynonyms: boolean): BuiltQuery {
  const cleaned = normalizeText(rawQuery)
    .replace(/[^\p{L}\p{N}.-]+/gu, ' ')
    .trim();
  if (!cleaned) {
    return { tokens: [], expansions: [], preferredClasses: new Set(), strippedStopWords: [] };
  }

  const tokens: QueryToken[] = [];
  const expansions: SynonymExpansion[] = [];
  const preferredClasses = new Set<string>();
  const strippedStopWords: string[] = [];

  let working = cleaned;

  // 1. Check phrase-level ESKD concepts first
  if (useSynonyms) {
    for (const rule of PHRASE_RULES) {
      const m = working.match(rule.pattern);
      if (m) {
        const matchedPhrase = m[0].trim();
        tokens.push({
          raw: matchedPhrase,
          primaryVariants: [matchedPhrase],
          synonymClauses: rule.clauses,
        });
        expansions.push({
          original: matchedPhrase,
          mapped: rule.clauses.map((c) => c.join(' + ')),
          note: rule.note,
        });
        rule.preferredClasses?.forEach((c) => preferredClasses.add(c));
        working = working.replace(rule.pattern, ' ').replace(/\s+/g, ' ').trim();
      }
    }
  }

  // 2. Tokenize remaining words & strip stop-words if meaningful words remain
  const rawWords = working ? working.split(/\s+/).filter((w) => w.length >= 1) : [];
  const nonStopWords = rawWords.filter((w) => !STOP_WORDS.has(w));
  const finalWords = nonStopWords.length > 0 || tokens.length > 0 ? nonStopWords : rawWords;
  if (finalWords.length !== rawWords.length) {
    for (const w of rawWords) {
      if (STOP_WORDS.has(w)) strippedStopWords.push(w);
    }
  }

  for (const w of finalWords) {
    const primary = new Set<string>([w]);
    const stemmed = stemCyrillic(w);
    if (stemmed.length >= 3) primary.add(stemmed);
    const collapsed = collapseDoubleLetters(w);
    if (collapsed !== w && collapsed.length >= 4) primary.add(collapsed);
    const collapsedStem = collapseDoubleLetters(stemmed);
    if (collapsedStem !== stemmed && collapsedStem.length >= 4) primary.add(collapsedStem);

    const orthRu = w.replace(/і/g, 'и').replace(/ї/g, 'и').replace(/є/g, 'е');
    if (orthRu !== w) {
      primary.add(orthRu);
      const orthStem = stemCyrillic(orthRu);
      if (orthStem.length >= 4) primary.add(orthStem);
    }

    let synonymClauses: string[][] = [];
    if (useSynonyms) {
      for (const rule of UK_TO_RU_MAP) {
        if (rule.pattern.test(w)) {
          synonymClauses = rule.clauses;
          rule.preferredClasses?.forEach((c) => preferredClasses.add(c));
          // Show transparent expansion only if synonym differs from raw input
          const mappedDisplay = rule.clauses.map((c) => c.join(' + '));
          const isTrivialSame =
            mappedDisplay.length === 1 &&
            (w.startsWith(mappedDisplay[0]) || mappedDisplay[0] === w);
          if (!isTrivialSame || rule.note) {
            expansions.push({ original: w, mapped: mappedDisplay, note: rule.note });
          }
          break;
        }
      }
    }

    tokens.push({
      raw: w,
      primaryVariants: Array.from(primary),
      synonymClauses,
    });
  }

  return { tokens, expansions, preferredClasses, strippedStopWords };
}
