export interface Section {
  id: string;
  name: string;
  t: number;
  width: number;
  roof: number;
  shoulder: number;
  roofRatio: number;
}

export interface Project {
  format: 'caetech-bodyworks';
  version: 2;
  units: 'mm';
  axes: 'X-longitudinal_Y-up_Z-lateral';
  name: string;
  length: number;
  wheelbase: number;
  floor: number;
  wheelArches: { enabled: boolean; radius: number; depth: number };
  sections: Section[];
}

export function createProject(): Project {
  const rows = [
    ['Frente', 0, 1360, 680, 550, .75],
    ['Capô', .12, 1800, 820, 690, .78],
    ['Base do para-brisa', .32, 1860, 910, 780, .78],
    ['Cabine dianteira', .45, 1840, 1420, 830, .65],
    ['Cabine traseira', .65, 1840, 1400, 830, .66],
    ['Traseira superior', .82, 1820, 940, 780, .75],
    ['Traseira', 1, 1500, 760, 620, .78],
  ] as const;
  return {
    format: 'caetech-bodyworks', version: 2, units: 'mm',
    axes: 'X-longitudinal_Y-up_Z-lateral', name: 'Estudo 01',
    length: 4400, wheelbase: 2700, floor: 260,
    wheelArches: { enabled: true, radius: 380, depth: 240 },
    sections: rows.map(([name, t, width, roof, shoulder, roofRatio], i) => ({
      id: `section-${i + 1}`, name, t, width, roof, shoulder, roofRatio,
    })),
  };
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Projeto inválido.');
  return value as Record<string, unknown>;
}
function number(value: unknown, min: number, max: number, field: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
    throw new Error(`${field}: valor fora do intervalo ${min}–${max}.`);
  return value;
}
function label(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim() || value.length > 80) throw new Error(`${field}: nome inválido.`);
  return value;
}

// Reconstrói apenas os campos conhecidos; arquivos nunca são mesclados ao estado.
export function parseProject(input: unknown): Project {
  const p = record(input);
  if (p.format !== 'caetech-bodyworks' || ![1,2].includes(p.version as number) || p.units !== 'mm' || p.axes !== 'X-longitudinal_Y-up_Z-lateral')
    throw new Error('Formato, versão ou convenção de eixos não suportados.');
  const length = number(p.length, 2500, 6500, 'Comprimento');
  const floor = number(p.floor, 150, 450, 'Base da carroceria');
  // A V1 não tinha recortes: migrar sem alterar a forma salva pelo usuário.
  const arches = p.version === 1 ? { enabled: false, radius: 380, depth: 240 } : record(p.wheelArches);
  if (typeof arches.enabled !== 'boolean') throw new Error('Ativação dos arcos inválida.');
  const wheelArches = { enabled: arches.enabled,
    radius: number(arches.radius,340,500,'Raio dos arcos'),
    depth: number(arches.depth,100,400,'Profundidade dos arcos') };
  if (!Array.isArray(p.sections) || p.sections.length < 4 || p.sections.length > 40)
    throw new Error('O projeto precisa ter entre 4 e 40 seções.');
  const sections = p.sections.map((value, i) => {
    const s = record(value);
    const roof = number(s.roof, floor + 150, 2400, 'Altura');
    return {
      id: label(s.id, 'ID'), name: label(s.name, 'Seção'),
      t: number(s.t, 0, 1, 'Posição'), width: number(s.width, 300, 2600, 'Largura'),
      roof, shoulder: number(s.shoulder, floor + 60, roof - 40, 'Ombro'),
      roofRatio: number(s.roofRatio, .3, .95, 'Largura superior'),
    };
  });
  if (sections[0].t !== 0 || sections.at(-1)!.t !== 1 || new Set(sections.map(s => s.id)).size !== sections.length)
    throw new Error('Extremidades ou identificadores de seção inválidos.');
  if (sections.some((s, i) => i > 0 && s.t - sections[i - 1].t < .015 - 1e-9))
    throw new Error('As seções precisam estar ordenadas e separadas.');
  return {
    format: 'caetech-bodyworks', version: 2, units: 'mm', axes: 'X-longitudinal_Y-up_Z-lateral',
    name: label(p.name, 'Projeto'), length, floor, wheelArches,
    wheelbase: number(p.wheelbase, 1400, length - 600, 'Entre-eixos'), sections,
  };
}

export function readProject(text: string): Project {
  if (text.length > 1_000_000) throw new Error('Arquivo de projeto excede 1 MB.');
  return parseProject(JSON.parse(text));
}
export function serializeProject(project: Project): string {
  return JSON.stringify(parseProject(project), null, 2) + '\n';
}

export function insertSection(p: Project, afterId: string, id: string): Project {
  if (p.sections.length >= 40) throw new Error('Limite de 40 seções atingido.');
  const index = p.sections.findIndex(s => s.id === afterId);
  const a = p.sections[index], b = p.sections[index + 1];
  if (!a || !b || b.t - a.t < .03) throw new Error('Não há espaço para inserir uma seção aqui.');
  const section: Section = {
    id, name: 'Nova seção', t: (a.t + b.t) / 2, width: (a.width + b.width) / 2,
    roof: (a.roof + b.roof) / 2, shoulder: (a.shoulder + b.shoulder) / 2,
    roofRatio: (a.roofRatio + b.roofRatio) / 2,
  };
  return parseProject({ ...p, sections: [...p.sections.slice(0, index + 1), section, ...p.sections.slice(index + 1)] });
}
