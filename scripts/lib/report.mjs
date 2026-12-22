// RESULTS.md: the single deliverable of a run. Generated only from the registers,
// so it cannot say more than what was recorded.
import fs from 'node:fs';
import { p, loadState, loadCriteria, loadIdeas, loadTests, TEST_KINDS, nonEmpty, loadCost, loadProblems } from './core.mjs';

const L = {
  fr: {
    brief: 'Consigne', funnel: 'Entonnoir', generated: 'idées générées', unique: 'après dédoublonnage',
    screened: 'ont passé le test rapide', attacked: 'ont survécu à l\'attaque', finalists: 'finalistes', standing: 'encore debout après les tests',
    criteria: 'Critères (fixés avant la génération)', must: 'éliminatoire', want: 'souhaité',
    finalistsH: 'Finalistes', none: 'Aucune idée n\'a atteint ce stade.', unranked: 'non classée',
    against: 'Meilleur argument contre', tests: 'Tests', kind: 'Type', question: 'Question', kill: 'Critère d\'échec (écrit avant)', deviation: '— écart à la méthode :',
    outcome: 'Résultat', measured: 'Mesuré', planned: 'prévu, non exécuté', notTested: 'Non testé',
    demand: 'la demande (des gens paieraient-ils ?) — nécessite des retours réels fournis par toi',
    unknowns: 'Inconnues restantes du test rapide', noTests: 'Aucun test enregistré.',
    all: 'Toutes les idées', id: 'Id', idea: 'Idée', status: 'Statut', diedAt: 'Éliminée à', reason: 'Raison', sources: 'Sources',
    weak: 'extrait de recherche seulement',
    st: { new: 'non examinée', screened: 'a passé le test rapide', attacked: 'a survécu à l\'attaque', finalist: 'finaliste', killed: 'éliminée' },
    stage: { dedupe: 'doublon', screen: 'test rapide', attack: 'attaque', selection: 'sélection', test: 'test réel' },
    kinds: { data: 'données', technical: 'faisabilité technique', baseline: 'bat la solution évidente', demand: 'demande' },
    out: { pass: 'réussi', fail: 'échec', inconclusive: 'non concluant' },
    checks: { exists: 'existe déjà ?', user: 'utilisateur réel ?', fit: 'répond à la consigne ?' },
    tension: 'Tension du problème', market: 'Signal marché et technologie', tm: 'Tension / Signal',
    tl: ['0/3 — aucune trace trouvée', '1/3 — problème rapporté par un tiers', '2/3 — plainte directe d\'utilisateurs', '3/3 — des utilisateurs paient ou bricolent déjà une solution'],
    ml: ['0/2 — aucun signal trouvé', '1/2 — tendance générale', '2/2 — signal daté et nommé'],
    plain: 'En clair', customer: 'Client', product: 'Produit', payer: 'Qui paie', first: 'Premiers clients', whyNow: 'Pourquoi maintenant', vision: 'Si ça marche', hard: 'Ce qui est difficile',
    potential: 'Potentiel', ptm: 'Potentiel / Tension / Signal',
    pl: ['0/3 — confort', '1/3 — utile à une niche', '2/3 — vrai marché ou effet fort sur une population définie', '3/3 — change la façon de travailler d\'un métier ou d\'un secteur'],
    video: 'Vidéo de démo (simulée)', form: 'Forme', firstVersion: 'Première version à coder',
    moat: 'Moat', nmp: 'Besoin / Moat / Potentiel / Signal', asset: 'Ce qui s\'accumule', owner: 'Qui le détient aujourd\'hui', path: 'Comment une petite équipe l\'obtient', today: 'Ce qu\'ils font ou paient aujourd\'hui', rankWhy: 'Classement différent de l\'ordre besoin, moat, potentiel',
    mol: ['0/3 — rien ne s\'accumule, ou un autre acteur tient l\'atout', '1/3 — simple avance, copiable', '2/3 — un atout rare s\'accumule et une petite équipe peut le construire', '3/3 — même chose, et une entreprise comparable est protégée ainsi'],
    problems: 'Problèmes prouvés de départ', who: 'Qui', problem: 'Problème', need: 'Besoin', noProblems: 'Aucun problème prouvé trouvé dans cette niche.', moatLimit: 'Un moat noté ici est un mécanisme plausible, pas un avantage acquis.',
    cost: 'Coût', costCols: 'Étape | Modèle | Agents | Tokens', total: 'Total', costNote: 'Tokens déclarés par les agents à la fin de leur travail ; la session qui orchestre n\'est pas comptée.',
    limits: 'Limites', limitsText: 'Tout ce qui précède vient de recherches en ligne et de tests exécutés par des agents. Une idée « encore debout » n\'est pas une idée validée : personne n\'a été contacté sauf mention contraire.',
  },
  en: {
    brief: 'Brief', funnel: 'Funnel', generated: 'ideas generated', unique: 'after deduplication',
    screened: 'passed the quick screen', attacked: 'survived the attack', finalists: 'finalists', standing: 'still standing after tests',
    criteria: 'Criteria (fixed before generation)', must: 'eliminatory', want: 'preferred',
    finalistsH: 'Finalists', none: 'No idea reached this stage.', unranked: 'unranked',
    against: 'Strongest argument against', tests: 'Tests', kind: 'Kind', question: 'Question', kill: 'Kill criterion (written before)', deviation: '— deviation from the method:',
    outcome: 'Outcome', measured: 'Measured', planned: 'planned, not run', notTested: 'Not tested',
    demand: 'demand (would people pay?) — needs real-world feedback supplied by you',
    unknowns: 'Unknowns left by the quick screen', noTests: 'No test registered.',
    all: 'All ideas', id: 'Id', idea: 'Idea', status: 'Status', diedAt: 'Killed at', reason: 'Reason', sources: 'Sources',
    weak: 'search snippet only',
    st: { new: 'not examined', screened: 'passed the quick screen', attacked: 'survived the attack', finalist: 'finalist', killed: 'killed' },
    stage: { dedupe: 'duplicate', screen: 'quick screen', attack: 'attack', selection: 'selection', test: 'real test' },
    kinds: { data: 'data', technical: 'technical feasibility', baseline: 'beats the obvious solution', demand: 'demand' },
    out: { pass: 'pass', fail: 'fail', inconclusive: 'inconclusive' },
    checks: { exists: 'already exists?', user: 'real user?', fit: 'fits the brief?' },
    tension: 'Problem tension', market: 'Market and technology signal', tm: 'Tension / Signal',
    tl: ['0/3 — no trace found', '1/3 — problem reported by a third party', '2/3 — users complain in their own words', '3/3 — users already pay for or build a workaround'],
    ml: ['0/2 — no signal found', '1/2 — general trend', '2/2 — dated, named signal'],
    plain: 'In plain words', customer: 'Customer', product: 'Product', payer: 'Who pays', first: 'First customers', whyNow: 'Why now', vision: 'If it works', hard: 'What is hard',
    potential: 'Potential', ptm: 'Potential / Tension / Signal',
    pl: ['0/3 — a convenience', '1/3 — useful to a niche', '2/3 — real market or strong effect on a defined population', '3/3 — changes how a whole trade or sector works'],
    video: 'Demo video (simulated)', form: 'Form', firstVersion: 'First version to code',
    moat: 'Moat', nmp: 'Need / Moat / Potential / Signal', asset: 'What builds up', owner: 'Who holds it today', path: 'How a small team gets it', today: 'What they do or pay today', rankWhy: 'Ranking departs from need, moat, potential',
    mol: ['0/3 — nothing builds up, or someone else holds the asset', '1/3 — a head start only, copyable', '2/3 — a scarce asset builds up and a small team can start it', '3/3 — same, and a comparable company is protected this way'],
    problems: 'Proven problems at the start', who: 'Who', problem: 'Problem', need: 'Need', noProblems: 'No proven problem found in this niche.', moatLimit: 'A moat graded here is a plausible mechanism, not an advantage already won.',
    cost: 'Cost', costCols: 'Stage | Model | Agents | Tokens', total: 'Total', costNote: 'Tokens reported by the agents when they finished; the orchestrating session is not counted.',
    limits: 'Limits', limitsText: 'Everything above comes from online research and tests run by agents. An idea "still standing" is not a validated idea: nobody was contacted unless stated otherwise.',
  },
};

const ORDER = { new: 0, screened: 1, attacked: 2, finalist: 3 };
const reached = (i) => (i.killed?.stage === 'screen' ? 0 : ORDER[i.status === 'killed' ? i.killed?.from : i.status] ?? 0);
const cell = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s*\r?\n\s*/g, ' ').trim();

export function funnel(ideas) {
  const unique = ideas.filter((i) => i.killed?.stage !== 'dedupe');
  return {
    generated: ideas.length,
    unique: unique.length,
    unexamined: ideas.filter((i) => i.status === 'new').length,
    screened: unique.filter((i) => reached(i) >= 1).length,
    attacked: unique.filter((i) => reached(i) >= 2).length,
    finalists: unique.filter((i) => reached(i) >= 3).length,
    standing: ideas.filter((i) => i.status === 'finalist').length,
  };
}

function sourceLinks(idea, ids, t) {
  const map = new Map((idea.evidence ?? []).map((e) => [e.id, e]));
  return ids.map((id) => map.get(id)).filter((e) => e?.url)
    .map((e) => `[${e.id}](${e.url})${e.read === 'snippet' ? ` (${t.weak})` : ''}`).join(', ');
}

export function buildReport(slug) {
  const state = loadState(slug);
  const t = L[state.lang] ?? L.fr;
  const criteria = loadCriteria(slug);
  const ideas = loadIdeas(slug);
  const tests = loadTests(slug);
  const f = funnel(ideas);
  const out = [];
  const v3 = (state.schema ?? 2) >= 3;
  const v4 = (state.schema ?? 2) >= 4;
  const v6 = (state.schema ?? 2) >= 6;

  out.push(`# ${state.title}`, '', `${t.brief} : \`brief.md\` · ${new Date().toISOString().slice(0, 10)}`, '');
  out.push(`## ${t.funnel}`, '',
    `**${f.generated}** ${t.generated} → **${f.unique}** ${t.unique} → **${f.screened}** ${t.screened} → **${f.attacked}** ${t.attacked} → **${f.finalists}** ${t.finalists} → **${f.standing}** ${t.standing}`, '');

  out.push(`## ${t.finalistsH}`, '');
  const finalists = ideas.filter((i) => i.status === 'finalist')
    .sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9));
  if (!finalists.length) out.push(t.none, '');
  if (v6 && state.rank_reason) out.push(`**${t.rankWhy}** : ${cell(state.rank_reason)}`, '');
  for (const i of finalists) {
    out.push(`### ${i.rank ? `${i.rank}. ` : ''}${i.title} (${i.id}${i.rank ? '' : `, ${t.unranked}`})`, '');
    if (v4) {
      const c = i.card ?? {};
      out.push(`**${t.plain}** : ${cell(c.problem)}`, '');
      for (const [k, label] of [['customer', t.customer], ['product', t.product], ['form', t.form], ['first_version', t.firstVersion], ['payer', t.payer], ['first_customers', t.first], ['why_now', t.whyNow], ['vision', t.vision], ['hard', t.hard]]) if (cell(c[k])) out.push(`- **${label}** : ${cell(c[k])}`);
      if (v6) {
        const [n, m] = [i.screen?.tension ?? {}, i.screen?.moat ?? {}];
        out.push('', `**${t.tension}** : ${t.tl[n.level ?? 0]}. ${cell(n.note)}`);
        if (cell(n.workaround)) out.push('', `- **${t.today}** : ${cell(n.workaround)}`);
        out.push('', `**${t.moat}** : ${t.mol[m.level ?? 0]}. ${cell(m.note)}`, '');
        for (const k of ['asset', 'owner', 'path']) if (cell(m[k])) out.push(`- **${t[k]}** : ${cell(m[k])}`);
      }
      out.push('', `**${t.potential}** : ${t.pl[i.potential?.level ?? 0]}. ${cell(i.potential?.note)}`, '');
    } else out.push(i.pitch, '');
    if (v3) {
      if (!v6) out.push(`**${t.tension}** : ${t.tl[i.screen?.tension?.level ?? 0]}. ${cell(i.screen?.tension?.note)}`, '');
      out.push(`**${t.market}** : ${t.ml[i.market?.level ?? 0]}. ${cell(i.market?.note)}`, '');
    }
    const video = ['demo.mp4', 'demo.webm'].map((x) => `demo/${i.id}/${x}`).find((x) => fs.existsSync(p(slug, x)));
    if (video) out.push(`**${t.video}** : [${video}](${video})`, '');
    out.push(`**${t.against}** : ${i.attack?.strongest_against ?? '—'}`, '');
    const mine = tests.filter((x) => x.idea === i.id);
    if (mine.length) {
      out.push(`| ${t.kind} | ${t.question} | ${t.kill} | ${t.outcome} | ${t.measured} |`, '|---|---|---|---|---|');
      for (const x of mine) {
        out.push(`| ${t.kinds[x.kind] ?? x.kind} | ${cell(x.question)} | ${cell(x.kill_criteria)} | ${x.status === 'done' ? `**${t.out[x.outcome]}**` : t.planned} | ${x.status === 'done' ? `${cell(x.result)}${x.deviation ? ` ${t.deviation} ${cell(x.deviation)}` : ''} (\`${x.artifact}\`)` : '—'} |`);
      }
      out.push('');
    } else out.push(t.noTests, '');
    const done = new Set(mine.filter((x) => x.status === 'done').map((x) => x.kind));
    const missing = TEST_KINDS.filter((k) => !done.has(k)).map((k) => (k === 'demand' ? t.demand : t.kinds[k]));
    if (missing.length) out.push(`**${t.notTested}** : ${missing.join(' · ')}`, '');
    // Only the screen's own open points; tension has its own line above.
    const unknown = Object.entries(i.screen ?? {}).filter(([k, c]) => t.checks[k] && c.verdict === 'unknown').map(([k, c]) => `${t.checks[k]} ${cell(c.note)}`);
    if (unknown.length) out.push(`**${t.unknowns}** : ${unknown.join(' · ')}`, '');
  }

  if (v6) {
    const pbs = loadProblems(slug).sort((a, b) => b.level - a.level);
    out.push(`## ${t.problems}`, '');
    if (!pbs.length) out.push(t.noProblems, '');
    else {
      out.push(`| ${t.id} | ${t.problem} | ${t.who} | ${t.need} | ${t.today} | ${t.sources} |`, '|---|---|---|---|---|---|');
      for (const x of pbs) out.push(`| ${x.id} | **${cell(x.title)}** — ${cell(x.problem)} | ${cell(x.who)} | ${x.level}/3 | ${cell(x.workaround)} | ${sourceLinks(x, x.evidence.map((e) => e.id), t)} |`);
      out.push('');
    }
  }

  out.push(`## ${t.criteria}`, '');
  for (const c of criteria) out.push(`- **${c.id}** (${t[c.kind] ?? c.kind}) ${c.text}`);
  out.push('');

  out.push(`## ${t.all}`, '', `| ${t.id} | ${t.idea} | ${v3 ? `${v6 ? t.nmp : v4 ? t.ptm : t.tm} | ` : ''}${t.status} | ${t.diedAt} | ${t.reason} | ${t.sources} |`, `|---|---|${v3 ? '---|' : ''}---|---|---|---|`);
  for (const i of ideas) {
    const k = i.killed;
    let src = '';
    if (k) {
      const ids = new Set(k.evidence ?? []);
      if (k.stage === 'screen') for (const c of ['exists', 'user']) if (i.screen?.[c]?.verdict === 'fail') for (const id of i.screen[c].evidence ?? []) ids.add(id);
      src = sourceLinks(i, [...ids], t);
    }
    const reason = k ? (k.stage === 'dedupe' ? `${cell(k.reason)} (= ${k.duplicate_of})` : cell(k.reason)) : '';
    const tm = v3 ? `${i.status === 'new' || k?.stage === 'dedupe' ? '—' : v6 ? `${i.screen?.tension?.level ?? 0}/3 · ${nonEmpty(i.screen?.moat?.note) ? `${i.screen.moat.level}/3` : '—'} · ${i.potential?.level ?? 0}/3 · ${i.market?.level ?? 0}/2` : `${v4 ? `${i.potential?.level ?? 0}/3 · ` : ''}${i.screen?.tension?.level ?? 0}/3 · ${i.market?.level ?? 0}/2`} | ` : '';
    out.push(`| ${i.id} | **${cell(i.title)}** — ${cell(i.pitch)} | ${tm}${t.st[i.status]} | ${k ? t.stage[k.stage] : ''} | ${reason} | ${src} |`);
  }
  const cost = loadCost(slug);
  if (cost.length) {
    const by = {};
    for (const r of cost) { const k = `${r.stage} | ${r.model}`; by[k] = by[k] ?? [0, 0]; by[k][0]++; by[k][1] += r.tokens; }
    out.push('', `## ${t.cost}`, '', `| ${t.costCols} |`, '|---|---|---|---|');
    for (const [k, [n, tok]] of Object.entries(by)) out.push(`| ${k} | ${n} | ${tok.toLocaleString('fr-FR')} |`);
    out.push(`| ${t.total} | | ${cost.length} | ${cost.reduce((a, r) => a + r.tokens, 0).toLocaleString('fr-FR')} |`, '', t.costNote);
  }
  out.push('', `## ${t.limits}`, '', t.limitsText, '', ...(v6 ? [t.moatLimit, ''] : []));
  return out.join('\n');
}
