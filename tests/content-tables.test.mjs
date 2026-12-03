import test from 'node:test';
import assert from 'node:assert/strict';
import {readAlumni, readPublications} from '../scripts/content-tables.mjs';
import {graduateList} from '../scripts/alumni.mjs';

test('roster edits preserve year ordering, optional fields, and private source notes', () => {
  const roster = `## BS
| Year | Name | Field | Organization | Job title |
| --- | --- | --- | --- | --- |
| 2020 | A. Able | CS | [Employer](https://example.org/) | |
| 2025 | Z. Zed | CogSci | | Researcher |
| 2025 | [K. King](https://example.org/king) |  | [R&D](https://example.org/lab) | Engineer |
## Source notes
### K. King
- Maintainer's source.
`;
  const html = graduateList(readAlumni(roster), 'BS');
  assert.deepEqual([...html.matchAll(/<tr class="graduate" id="([^"]+)">/g)].map(m => m[1]),
    ['k-king', 'z-zed', 'a-able']);
  assert.match(html, /href="https:\/\/example\.org\/king"/);
  assert.ok(html.includes('<a href="https://example.org/lab">R&amp;D</a> — Engineer'));
  assert.ok(html.includes('<a href="https://example.org/">Employer</a></td>'));
  assert.ok(html.includes('<td>Researcher</td>'));
  assert.match(html, /title="Computer Science">\*<\/sup>/);
  assert.match(html, /title="Cognitive Science">†<\/sup>/);
  assert.doesNotMatch(html, /Maintainer/);
});

test('alumni without years sort last, and each degree has its own permalink', () => {
  const header = '| Year | Name | Field | Organization | Job title |\n| --- | --- | --- | --- | --- |';
  const roster = readAlumni([
    '## PhD', header, '| 2014 | J. Taylor | CS | | |',
    '## BS', header, '| | A. Able | | | |', '| 2005 | J. Taylor | CS | | |',
    '## Other', header, '| | A. Researcher | | | |',
  ].join('\n'));
  assert.equal(roster[1].year, null);
  assert.match(graduateList(roster, 'PhD'), /id="j-taylor"/);
  const bs = graduateList(roster, 'BS');
  assert.match(bs, /id="j-taylor-bs".*id="a-able".*class="graduation-year"><\/td>/);
  assert.match(graduateList(roster, 'Other'), /Other alumni.*A\. Researcher/);
});

const papers = `## 2026
| Title | Authors | Venue |
| --- | --- | --- |
`;

test('papers can be added with a plain title, an escaped pipe, or a direct link', () => {
  const rows = readPublications(papers +
    '| An A \\| B Logic | A. Researcher | Journal |\n' +
    '| [Second paper](https://example.org/item(2)) | B. Researcher | Workshop |');
  assert.deepEqual(rows.map(p => [p.year, p.title, p.url]), [
    [2026, 'An A | B Logic', undefined], [2026, 'Second paper', 'https://example.org/item(2)']
  ]);
});

test('malformed edits identify the source location during the build', () => {
  for (const row of ['| Title | Missing venue |', '| [Title](javascript:alert(1)) | A | B |']) {
    assert.throws(() => readPublications(papers + row), /publications\.md:4:/);
  }
});
