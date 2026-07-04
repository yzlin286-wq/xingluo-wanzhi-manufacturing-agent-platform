import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILTIN_SKILLS_DIR = path.join(ROOT, 'crates', 'aionui-app', 'assets', 'builtin-skills');

const EXPECTED_SKILLS = [
  'cad-skills',
  'freecad',
  'cadquery',
  'openscad',
  'solvespace',
  'occt',
  'dfm-manufacturing-checks',
  'cnc-machining-checks',
  'solidworks-expert',
  'fusion360-expert',
  'cnc-operator',
  'cad-cam-assistant',
  'manufacturing-expert',
  'production-scheduling',
  'odoo-manufacturing-advisor-v2',
  'maintenance-engineer',
  'automotivemanufacturing',
  'pfmea',
  'controlplan',
  'spc',
  'msa',
  'os-09-manufacturing-and-industrial-production',
  'robot-09-machine-tending-robot',
];

const EXPECTED_ASSISTANTS = [
  'manufacturing-cad-router',
  'parametric-cad-workbench',
  'dfm-cnc-reviewer',
  'commercial-cad-cam-advisor',
  'manufacturing-ops-planner',
  'quality-apqp-agent',
  'maintenance-reliability-agent',
  'machine-tending-cell-agent',
];

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

const fail = (message) => {
  throw new Error(message);
};

const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));

const assertSkill = (slug) => {
  const dir = path.join(BUILTIN_SKILLS_DIR, slug);
  const skillPath = path.join(dir, 'SKILL.md');
  const provenancePath = path.join(dir, 'source.provenance.json');
  if (!statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
    fail(`missing skill directory: ${slug}`);
  }
  if (!existsSync(skillPath)) {
    fail(`missing SKILL.md: ${slug}`);
  }
  if (!existsSync(provenancePath)) {
    fail(`missing source.provenance.json: ${slug}`);
  }

  const skill = readFileSync(skillPath, 'utf8');
  const provenance = readJson(provenancePath);
  if (!skill.startsWith(`---\nname: ${slug}\n`)) {
    fail(`frontmatter name mismatch for ${slug}`);
  }
  if (provenance.slug !== slug) {
    fail(`provenance slug mismatch for ${slug}`);
  }
  if (!/^https:\/\/github\.com\/.+\/.+$/.test(provenance.repo)) {
    fail(`invalid repo in provenance for ${slug}`);
  }
  if (!/^[0-9a-f]{40}$/i.test(provenance.commit)) {
    fail(`invalid commit in provenance for ${slug}`);
  }
  if (!/^[0-9a-f]{64}$/i.test(provenance.source_sha256)) {
    fail(`invalid source sha256 in provenance for ${slug}`);
  }
  if (provenance.packaged_skill_sha256 !== sha256(skill)) {
    fail(`packaged SKILL.md hash mismatch for ${slug}`);
  }
  if (!provenance.license?.file || !provenance.license?.sha256) {
    fail(`missing license provenance for ${slug}`);
  }
};

const assertAssistants = () => {
  const manifestPath = path.join(ROOT, 'crates', 'aionui-app', 'assets', 'builtin-assistants', 'assistants.json');
  const manifest = readJson(manifestPath);
  const ids = manifest.assistants.map((assistant) => assistant.id);
  for (const id of EXPECTED_ASSISTANTS) {
    if (!ids.includes(id)) {
      fail(`missing manufacturing assistant: ${id}`);
    }
    const assistant = manifest.assistants.find((item) => item.id === id);
    if (assistant.agent_ref !== 'aionrs') {
      fail(`assistant ${id} must use aionrs`);
    }
    if (!Array.isArray(assistant.models) || assistant.models.length !== 0) {
      fail(`assistant ${id} must not expose explicit models`);
    }
    for (const skill of assistant.enabled_skills ?? []) {
      if (!existsSync(path.join(BUILTIN_SKILLS_DIR, skill, 'SKILL.md'))) {
        fail(`assistant ${id} references missing skill ${skill}`);
      }
    }
    const ruleFile = assistant.rule_file;
    if (!ruleFile || !existsSync(path.join(ROOT, 'crates', 'aionui-app', 'assets', 'builtin-assistants', ruleFile))) {
      fail(`assistant ${id} references missing rule file ${ruleFile}`);
    }
  }
};

const main = () => {
  const duplicateSlugs = EXPECTED_SKILLS.filter((slug, index) => EXPECTED_SKILLS.indexOf(slug) !== index);
  if (duplicateSlugs.length > 0) {
    fail(`duplicate expected skills: ${duplicateSlugs.join(', ')}`);
  }

  for (const slug of EXPECTED_SKILLS) {
    assertSkill(slug);
  }
  assertAssistants();

  const skillDirs = readdirSync(BUILTIN_SKILLS_DIR).filter((entry) =>
    EXPECTED_SKILLS.includes(entry) && statSync(path.join(BUILTIN_SKILLS_DIR, entry)).isDirectory()
  );
  console.log(`verified manufacturing skills: ${skillDirs.length}`);
  console.log(`verified manufacturing assistants: ${EXPECTED_ASSISTANTS.length}`);
};

try {
  main();
} catch (error) {
  console.error(error);
  process.exit(1);
}
