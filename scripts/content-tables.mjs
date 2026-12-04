import {fields} from './fields.mjs';

// Read the Markdown tables used by the two directories. Prose above the first
// table and the alumni source notes are for maintainers, not public page copy.
function readTables(markdown, file, columns, isSection, readRow) {
  const records = [];
  let section, headerLines = 0;
  for (const [i, raw] of markdown.split(/\r?\n/).entries()) {
    const line = raw.trim();
    const fail = message => { throw new Error(`${file}:${i + 1}: ${message}`); };
    if (!line) continue;
    if (line.startsWith('## ')) {
      if (section && headerLines < 2) fail(`Missing table under ${section}`);
      const heading = line.slice(3).trim();
      if (file === 'alumni.md' && heading === 'Source notes') section = null;
      else if (isSection(heading)) section = heading;
      else fail(`Unexpected section "${heading}"`);
      headerLines = 0;
      continue;
    }
    if (!section) {
      if (section === undefined && line.startsWith('|')) fail('Table needs a section heading');
      continue;
    }
    if (!line.startsWith('|') || !line.endsWith('|')) fail('Expected a Markdown table row');
    const cells = line.slice(1, -1).split(/(?<!\\)\|/).map(cell => cell.trim().replaceAll('\\|', '|'));
    if (cells.length !== columns.length) fail(`Expected ${columns.length} columns: ${columns.join(', ')}`);
    if (headerLines === 0) {
      if (cells.some((c, j) => c !== columns[j])) fail(`Expected header: ${columns.join(', ')}`);
      headerLines++;
    } else if (headerLines === 1) {
      if (!cells.every(c => /^:?-{3,}:?$/.test(c))) fail('Expected Markdown table separator');
      headerLines++;
    } else {
      records.push(readRow(section, cells, fail));
    }
  }
  if (section === undefined || (section && headerLines < 2)) throw new Error(`${file}: missing table`);
  return records;
}

function linkedLabel(cell, fail) {
  if (!cell) fail('Missing name or title');
  const link = cell.match(/^\[(.+)\]\((\S+)\)$/);
  if (!link) {
    if (cell.includes('](')) fail('Malformed Markdown link');
    return {label: cell};
  }
  if (!/^https?:\/\//i.test(link[2]) || !URL.canParse(link[2])) fail('Use a full http or https URL');
  return {label: link[1], url: link[2]};
}

export const degrees = ['PhD', 'MS', 'BS', 'Other'];

export function readAlumni(markdown) {
  return readTables(markdown, 'alumni.md', ['Year', 'Name', 'Field', 'Organization', 'Job title'], h => degrees.includes(h),
    (degree, [year, cell, field, employer, title], fail) => {
      if (year && !/^\d{4}(?: \(expected\))?$/.test(year)) fail('Expected a four-digit graduation year, optionally followed by (expected), or a blank');
      const codes = field ? field.split(',').map(code => code.trim()) : [];
      if (codes.some(code => !Object.hasOwn(fields, code))) fail('Field must be CS, CogSci, or blank');
      const {label: name, url} = linkedLabel(cell, fail);
      const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
      const organization = employer ? linkedLabel(employer, fail) : null;
      return {degree, year: year ? Number(year.slice(0, 4)) : null, ...(year.endsWith('(expected)') ? {expected: true} : {}),
        name, slug, url, fields: codes, organization, title};
    });
}

export function readPublications(markdown) {
  return readTables(markdown, 'publications.md', ['Title', 'Authors', 'Venue'], h => /^\d{4}$/.test(h),
    (year, [cell, authors, venue], fail) => {
      const {label: title, url} = linkedLabel(cell, fail);
      if (!authors || !venue) fail('Fill in both Authors and Venue');
      return {year: Number(year), title, url, authors, venue};
    });
}
