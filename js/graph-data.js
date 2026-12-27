/* Graph content, shared by the 2D map (index.html) and the 3D scene (js/graph-3d.js).
   Every node keeps: id, label, category (parent), content (element shown in the panel) and link.
   TODO: immagini per i pannelli (nessuna nei dati).
   TODO: le foglie BCG, Anthropic, Learnn e Notion raggruppano più certificati ma aprono solo il primo. */
window.GRAPH_DATA = (() => {
  // [id, i18n key, Italian label]
  const MAIN = [
    ['about', 'nav.about', 'About'],
    ['experience', 'nav.experience', 'Percorso'],
    ['portfolio', 'nav.portfolio', 'Progetti'],
    ['certs', 'nav.certs', 'Certificazioni'],
    ['skills', 'nav.skills', 'Skills'],
    ['languages', 'nav.languages', 'Lingue'],
    ['contact', 'nav.contact', 'Contatti'],
    ['education', 'nav.education', 'Formazione'],
  ];
  // [id, label, parent, element to show in the panel, or a link]
  const SUB = [
    ['ab-profile', 'Business + Informatica', 'about', '[data-i18n="about.body1"]'],
    ['ab-hack', 'Hackathon 1° · 2°', 'about', '[data-i18n="about.body3"]'],
    ['ab-interests', 'Interessi', 'about', '[data-i18n="about.body5"]'],
    ['ab-stage', 'Cerco uno stage', 'about', '[data-i18n="about.body4"]'],
    ['sfc', 'SFC MoRe', 'experience', '#exp-sfc'],
    ['jemore', 'JEMORE', 'experience', '#exp-jemore'],
    ['mmr', 'MoRe Modena Racing', 'experience', '#exp-mmr'],
    ['errevi', 'Errevi System', 'experience', '#exp-errevi'],
    ['unimore', 'UNIMORE', 'education', '#edu-unimore'],
    ['datalab', 'Data Lab', 'education', '#edu-datalab'],
    ['pascal', 'Blaise Pascal', 'education', '#edu-pascal'],
    ['bluewet', 'BLUEWET · 1°', 'portfolio', '#pf-bluewet'],
    ['cyclemind', 'CycleMind · 2°', 'portfolio', '#pf-cyclemind'],
    ['ma', 'M&A', 'portfolio', '#pf-ma'],
    ['gambling', 'Business of Gambling', 'portfolio', '#pf-gambling'],
    ['echosmic', 'Echosmic', 'portfolio', '#pf-echosmic'],
    ['stormy', 'Stormy', 'portfolio', '#pf-stormy'],
    ['skillgara', 'Gara delle skill', 'portfolio', '#pf-skill'],
    ['meta', 'Metamorfosi', 'portfolio', null, 'metamorfosi.html'],
    ['bcg', 'BCG', 'certs', '[data-cert="bcg-strategy"]'],
    ['anthropic', 'Anthropic', 'certs', '[data-cert="claude-cowork"]'],
    ['learnn', 'Learnn', 'certs', '[data-cert="learnn-design"]'],
    ['notion', 'Notion', 'certs', '[data-cert="notion-advanced"]'],
    ['b2', 'English B2', 'certs', '[data-cert="english-b2"]'],
    ['fin', 'Corporate Finance', 'skills', '#sk-fin'],
    ['data', 'Excel · SQL · Power BI', 'skills', '#sk-data'],
    ['code', 'Java · C++ · JS', 'skills', '#sk-code'],
    ['digital', 'Digital & AI', 'skills', '#sk-dig'],
    ['lang-it', 'Italiano', 'languages', '#lang-it'],
    ['lang-en', 'English', 'languages', '#lang-en'],
    ['lang-es', 'Español', 'languages', '#lang-es'],
    ['lang-de', 'Deutsch', 'languages', '#lang-de'],
    ['linkedin', 'LinkedIn', 'contact', null, 'https://linkedin.com/in/francesco-de-simone06'],
    ['email', 'Email', 'contact', null, 'mailto:desimonefrancesco1717@gmail.com'],
    ['github', 'GitHub', 'contact', null, 'https://github.com/desimonefrancesco-tech'],
  ];
  // Connections across sections, drawn dashed: [from, to], the 3D map sends signals along them in that direction
  const CROSS = [
    ['sfc', 'ma'], ['sfc', 'fin'], ['bcg', 'fin'], ['jemore', 'notion'],
    ['datalab', 'data'], ['pascal', 'code'], ['errevi', 'code'],
    ['bluewet', 'cyclemind'], ['unimore', 'b2'], ['b2', 'lang-en'], ['unimore', 'about'],
    ['ab-hack', 'bluewet'], ['ab-hack', 'cyclemind'], ['ab-interests', 'digital'], ['pascal', 'ab-profile'],
    ['unimore', 'gambling'], ['errevi', 'echosmic'], ['pascal', 'stormy'], ['stormy', 'code'],
  ];
  return { MAIN, SUB, CROSS };
})();
