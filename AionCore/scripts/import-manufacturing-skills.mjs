import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUILTIN_SKILLS_DIR = path.join(ROOT, 'crates', 'aionui-app', 'assets', 'builtin-skills');
const LICENSE_CANDIDATES = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'COPYING', 'NOTICE'];

const SOURCES = [
  {
    slug: 'cad-skills',
    repo: 'znlgis/opengis-skills',
    sourcePath: 'cad/SKILL.md',
    description: 'CAD skill hub covering geometry kernels, parametric CAD, and manufacturing CAD routing.',
  },
  {
    slug: 'freecad',
    repo: 'znlgis/opengis-skills',
    sourcePath: 'cad/freecad/SKILL.md',
    description: 'FreeCAD mechanical, BIM, CAM, FEM, and data-exchange workflow guidance.',
  },
  {
    slug: 'cadquery',
    repo: 'znlgis/opengis-skills',
    sourcePath: 'cad/cadquery/SKILL.md',
    description: 'CadQuery Python/OCCT parametric modeling and STEP/mesh export guidance.',
  },
  {
    slug: 'openscad',
    repo: 'znlgis/opengis-skills',
    sourcePath: 'cad/openscad/SKILL.md',
    description: 'OpenSCAD script-based CSG modeling guidance for parameterized parts and STL workflows.',
  },
  {
    slug: 'solvespace',
    repo: 'znlgis/opengis-skills',
    sourcePath: 'cad/solvespace/SKILL.md',
    description: 'SolveSpace lightweight constraint-based 2D/3D CAD guidance.',
  },
  {
    slug: 'occt',
    repo: 'znlgis/opengis-skills',
    sourcePath: 'cad/occt/SKILL.md',
    description: 'OpenCascade geometry kernel guidance for BRep, STEP/IGES, and CAD engine work.',
  },
  {
    slug: 'dfm-manufacturing-checks',
    repo: 'cad-dev-skills/cad-dev-skills',
    sourcePath: 'skills/dfm-manufacturing-checks/SKILL.md',
    description: 'Manufacturing DFM checks grounded in geometry measurements and process thresholds.',
  },
  {
    slug: 'cnc-machining-checks',
    repo: 'cad-dev-skills/cad-dev-skills',
    sourcePath: 'skills/dfm-manufacturing-checks/cnc-machining-checks.md',
    description: 'CNC machining manufacturability checks for radii, deep pockets, walls, holes, and tool access.',
  },
  {
    slug: 'solidworks-expert',
    repo: 'theneoai/awesome-skills',
    sourcePath: 'skills/tool/cad/solidworks-expert/SKILL.md',
    description: 'SolidWorks expert guidance for parts, assemblies, drawings, sheet metal, simulation, and export.',
  },
  {
    slug: 'fusion360-expert',
    repo: 'theneoai/awesome-skills',
    sourcePath: 'skills/tool/cad/fusion360-expert/SKILL.md',
    description: 'Fusion 360 CAD/CAM/CAE guidance with explicit external-tool availability boundaries.',
    provenanceNote: 'Uses the licensed upstream source instead of the VECTOR mirror, whose repository has no root license.',
  },
  {
    slug: 'cnc-operator',
    repo: 'theneoai/awesome-skills',
    sourcePath: 'skills/persona/factory-worker/cnc-operator/SKILL.md',
    description: 'CNC operator and machining setup guidance for G-code, tooling, fixtures, and first article checks.',
    provenanceNote: 'Uses the licensed upstream source instead of the VECTOR mirror, whose repository has no root license.',
  },
  {
    slug: 'cad-cam-assistant',
    repo: 'TuringWorks/civstack',
    sourcePath: 'skills/09-manufacturing-and-industrial-production/roles/cad-cam-assistant/SKILL.md',
    description: 'Manufacturing CAD/CAM assistant role with DFM, CAM, and human-review boundaries.',
  },
  {
    slug: 'manufacturing-expert',
    repo: 'personamanagmentlayer/pcl',
    sourcePath: 'stdlib/domains/manufacturing-expert/SKILL.md',
    description: 'General manufacturing expert guidance for MES, ERP, CAM, PLC, IIoT, and Industry 4.0.',
  },
  {
    slug: 'production-scheduling',
    repo: 'diegosouzapw/awesome-omni-skills',
    sourcePath: 'skills/production-scheduling/SKILL.md',
    description: 'Production scheduling, bottleneck, line balancing, changeover, and disruption response guidance.',
  },
  {
    slug: 'odoo-manufacturing-advisor-v2',
    repo: 'diegosouzapw/awesome-omni-skills',
    sourcePath: 'skills/odoo-manufacturing-advisor-v2/SKILL.md',
    description: 'Odoo MRP manufacturing module advisory for BoM, work centers, routings, and production orders.',
  },
  {
    slug: 'maintenance-engineer',
    repo: 'theneoai/awesome-skills',
    sourcePath: 'skills/persona/manufacturing/maintenance-engineer/SKILL.md',
    description: 'Maintenance engineering and reliability guidance for RCM, FMEA, CMMS/EAM, TPM, OEE, and PdM.',
    provenanceNote: 'Uses the licensed upstream source instead of the VECTOR mirror, whose repository has no root license.',
  },
  {
    slug: 'automotivemanufacturing',
    repo: 'majiayu000/claude-skill-registry',
    sourcePath: 'skills/data/automotivemanufacturing/SKILL.md',
    description: 'Automotive manufacturing documentation guidance for IATF, APQP, PPAP, SOP, and inspections.',
  },
  {
    slug: 'pfmea',
    repo: 'majiayu000/claude-skill-registry',
    sourcePath: 'skills/data/Pfmea/SKILL.md',
    description: 'PFMEA guidance using AIAG-VDA seven-step analysis, AP/RPN, risks, and controls.',
    provenanceNote: 'Uses the licensed registry source instead of the registry-data mirror, whose repository has no root license.',
  },
  {
    slug: 'controlplan',
    repo: 'majiayu000/claude-skill-registry',
    sourcePath: 'skills/data/Controlplan/SKILL.md',
    description: 'Control Plan guidance mapping PFMEA risks into inspection, frequency, and reaction plans.',
  },
  {
    slug: 'spc',
    repo: 'majiayu000/claude-skill-registry',
    sourcePath: 'skills/data/Spc/SKILL.md',
    description: 'SPC guidance for control charts, Western Electric/Nelson rules, and capability studies.',
  },
  {
    slug: 'msa',
    repo: 'majiayu000/claude-skill-registry',
    sourcePath: 'skills/data/Msa/SKILL.md',
    description: 'MSA and Gage R&R guidance for variable and attribute measurement systems.',
  },
  {
    slug: 'os-09-manufacturing-and-industrial-production',
    repo: 'TuringWorks/civstack',
    sourcePath: 'skills/09-manufacturing-and-industrial-production/SKILL.md',
    description: 'Manufacturing and industrial production orchestration skill for roles, robots, safety, and operations.',
  },
  {
    slug: 'robot-09-machine-tending-robot',
    repo: 'TuringWorks/civstack',
    sourcePath: 'skills/09-manufacturing-and-industrial-production/robots/machine-tending-robot/SKILL.md',
    description: 'Machine tending robot guidance for CNC, injection, stamping, loading, unloading, and safety boundaries.',
  },
];

const sha256 = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

const resolveHead = (repo) => {
  const output = execFileSync('git', ['ls-remote', `https://github.com/${repo}.git`, 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  const [commit] = output.split(/\s+/);
  if (!/^[0-9a-f]{40}$/i.test(commit)) {
    throw new Error(`Cannot resolve HEAD for ${repo}: ${output}`);
  }
  return commit;
};

const fetchText = async (url) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GET ${url} failed with ${response.status}`);
  }
  return response.text();
};

const findLicense = async (repo, commit) => {
  const rawBase = `https://raw.githubusercontent.com/${repo}/${commit}/`;
  for (const name of LICENSE_CANDIDATES) {
    const response = await fetch(`${rawBase}${name}`);
    if (response.ok) {
      const text = await response.text();
      const firstLine = text.split(/\r?\n/).find((line) => line.trim())?.trim() ?? name;
      if (/all rights reserved/i.test(text)) {
        throw new Error(`${repo}@${commit} has an incompatible license marker in ${name}`);
      }
      return { file: name, firstLine, sha256: sha256(text) };
    }
  }
  throw new Error(`${repo}@${commit} has no root license file`);
};

const renderSkill = (source, rawText) => {
  const body = rawText.replace(/^\uFEFF/, '').trimEnd();
  const lines = [
    '---',
    `name: ${source.slug}`,
    `description: ${JSON.stringify(source.description)}`,
    '---',
    '',
    `# ${source.slug}`,
    '',
  ];
  if (source.provenanceNote) {
    lines.push(`> Provenance note: ${source.provenanceNote}`, '');
  }
  lines.push(
    'This built-in skill is imported from the upstream source recorded in `source.provenance.json`.',
    'Do not claim external CAD/CAM/MES/MRP/Odoo/Fusion/robot execution unless the required local or remote system is actually available and the operation has run successfully.',
    '',
    '## Upstream Skill Content',
    '',
    body,
    '',
  );
  return lines.join('\n');
};

const importSource = async (source) => {
  const commit = resolveHead(source.repo);
  const rawUrl = `https://raw.githubusercontent.com/${source.repo}/${commit}/${source.sourcePath}`;
  const rawText = await fetchText(rawUrl);
  const license = await findLicense(source.repo, commit);
  const targetDir = path.join(BUILTIN_SKILLS_DIR, source.slug);
  const skillText = renderSkill(source, rawText);
  const provenance = {
    slug: source.slug,
    repo: `https://github.com/${source.repo}`,
    source_path: source.sourcePath,
    commit,
    raw_url: rawUrl,
    source_sha256: sha256(rawText),
    packaged_skill_sha256: sha256(skillText),
    imported_at: new Date().toISOString(),
    license,
    notes: source.provenanceNote ? [source.provenanceNote] : [],
  };

  await rm(targetDir, { recursive: true, force: true });
  await mkdir(targetDir, { recursive: true });
  await writeFile(path.join(targetDir, 'SKILL.md'), skillText, 'utf8');
  await writeFile(path.join(targetDir, 'source.provenance.json'), `${JSON.stringify(provenance, null, 2)}\n`, 'utf8');
  console.log(`imported ${source.slug} from ${source.repo}@${commit.slice(0, 12)}`);
};

const main = async () => {
  const slugs = new Set();
  for (const source of SOURCES) {
    if (slugs.has(source.slug)) {
      throw new Error(`Duplicate skill slug in import manifest: ${source.slug}`);
    }
    slugs.add(source.slug);
  }
  for (const source of SOURCES) {
    await importSource(source);
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
