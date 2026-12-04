const publishers = ['AAAI', 'AAAI Press', 'ACM', 'CEUR-WS.org', 'cognitivesciencesociety.org', 'CSREA Press',
  'EasyChair', 'IEEE', 'IJCAI/AAAI', 'ijcai.org', 'INSTICC Press', 'IOS Press', 'MIT Press', 'Morgan Kaufmann',
  'Routledge', 'SCS/ACM', 'Springer'];
const journalNames = {
  'Appl. Artif. Intell.': 'Applied Artificial Intelligence',
  'Appl. Math. Comput.': 'Applied Mathematics and Computation',
  'Artif. Intell.': 'Artificial Intelligence',
  'Cogn. Sci.': 'Cognitive Science',
  'Cogn. Syst. Res.': 'Cognitive Systems Research',
  'Digit. Soc.': 'Digital Society',
  'Frontiers Artif. Intell.': 'Frontiers in Artificial Intelligence',
  'Int. J. Softw. Informatics': 'International Journal of Software and Informatics',
  'Int. J. Unconv. Comput.': 'International Journal of Unconventional Computing',
  'J. Educ. Technol. Soc.': 'Journal of Educational Technology & Society',
  'J. Exp. Theor. Artif. Intell.': 'Journal of Experimental & Theoretical Artificial Intelligence',
  'Minds Mach.': 'Minds and Machines',
  'Synth.': 'Synthese',
  'Theory Pract. Log. Program.': 'Theory and Practice of Logic Programming',
  'Theor. Comput. Sci.': 'Theoretical Computer Science'
};
const seriesNames = ['Lecture Notes in Computer Science', 'Frontiers in Artificial Intelligence and Applications',
  'CEUR Workshop Proceedings', 'Studies in Applied Philosophy, Epistemology and Rational Ethics',
  'EPiC Series in Computing', 'Cognitive Technologies', 'Synthese Library', 'EPTCS'];

const arxivId = url => url?.match(/arxiv\.org\/abs\/([^?#]+)|doi\.org\/10\.48550\/arxiv\.([^?#]+)/i)?.slice(1).find(Boolean);

export function publicationAnchor({title, year, url}) {
  const slug = title.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  const preprint = arxivId(url);
  return 'paper-' + year + '-' + slug + (preprint ? '-arxiv-' + preprint.replace(/[^\w-]+/g, '-') : '');
}

function venueDetails(venue, url) {
  const earlyYear = venue.match(/\. First published online in (\d{4})\.$/)?.[1];
  const parts = venue.replace(/\. First published online in \d{4}\.$/, '').split(', ');
  const publisher = publishers.includes(parts.at(-1)) ? parts.pop() : undefined;
  const take = re => {
    const index = parts.findIndex(part => re.test(part));
    if (index >= 0) return parts.splice(index, 1)[0].match(re).slice(1);
    return [];
  };
  const [pageStart, pageEnd] = take(/^pp?\. ([\w]+)(?:[–-]([\w]+))?$/);
  const [articleNumber] = take(/^article (\w+)$/i);
  const [issue] = take(/^no\. (\d+(?:-\d+)?)$/);
  const [volume] = take(/^vol\. ([\w./-]+)$/);
  const series = parts.findLast(part => seriesNames.includes(part));
  const name = parts.filter(part => part !== series).join(', ');
  const preprint = /\bpreprint\b/i.test(venue) || /arxiv\.org/i.test(url ?? '') || name === 'CoRR';
  const proceedings = /Proceedings|International Conference|Workshop|Symposi|\(AGI \d{4}\)|ICAART|Robophilosophy \d{4}|ICRES \d{4}/i.test(name);
  const journal = !proceedings && !preprint && (volume || name.startsWith('Journal of '));
  const book = !journal && !preprint && (proceedings || (publisher && pageStart));
  const publisherNode = publisher ? {'@type': 'Organization', name: publisher} : undefined;
  let container = {'@type': journal ? 'Periodical' : book ? 'Book' : 'CreativeWork', name, publisher: publisherNode};
  if (journalNames[name]) container = {...container, name: journalNames[name], alternateName: name};
  if (series) container.isPartOf = {'@type': 'CreativeWorkSeries', name: series};
  if (volume && journal) container = {'@type': 'PublicationVolume', volumeNumber: volume, isPartOf: container};
  if (volume && book && series) container.isPartOf = {'@type': 'PublicationVolume', volumeNumber: volume, isPartOf: container.isPartOf};
  if (issue && journal) container = {'@type': 'PublicationIssue', issueNumber: issue, isPartOf: container};
  return {earlyYear, pageStart, pageEnd, articleNumber, container, publisherNode, preprint, proceedings, book};
}

export function publicationSchema(p, {id, recordUrl, person, project}) {
  const {earlyYear, pageStart, pageEnd, articleNumber, container, publisherNode, preprint, proceedings, book} = venueDetails(p.venue, p.url);
  const doi = p.url?.match(/^https?:\/\/(?:dx\.)?doi\.org\/(10\.\d{4,9}\/.+)$/i)?.[1];
  const arxiv = arxivId(p.url);
  const openReview = p.url?.match(/^https:\/\/openreview\.net\/forum\?id=([\w-]+)$/)?.[1];
  const pdf = p.url && new URL(p.url).pathname.endsWith('.pdf');
  const ids = Object.entries({DOI: doi, arXiv: arxiv, OpenReview: openReview, 'Article number': articleNumber})
    .filter(([, value]) => value).map(([propertyID, value]) => ({'@type': 'PropertyValue', propertyID, value}));
  const editorial = p.title === 'Organizing Committee';
  return {
    '@type': editorial ? 'CreativeWork' : book && !proceedings ? 'Chapter' : 'ScholarlyArticle',
    '@id': id, name: p.title, headline: editorial ? undefined : p.title,
    url: p.url || recordUrl,
    subjectOf: {'@type': 'WebPageElement', '@id': recordUrl + '-citation', url: recordUrl, name: p.title,
      description: p.venue},
    identifier: ids.length ? ids : undefined,
    datePublished: earlyYear || String(p.year),
    author: {'@list': p.authors.split(', ').map(person)},
    isPartOf: container, publisher: publisherNode,
    pageStart: editorial ? undefined : pageStart,
    pageEnd: editorial ? undefined : pageEnd,
    genre: preprint ? 'Preprint' : /\(poster\)$/i.test(p.title) ? 'Poster' :
      /\(Student Abstract\)$/i.test(p.title) ? 'Student abstract' : undefined,
    encoding: pdf ? {'@type': 'MediaObject', contentUrl: p.url, encodingFormat: 'application/pdf'} : undefined,
    about: project,
  };
}
