const dateFormat = new Intl.DateTimeFormat('en-US', {dateStyle: 'long', timeZone: 'UTC'});
const displayDate = date => date.length === 10 ? dateFormat.format(new Date(date)) : date;
const timestamp = seconds => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');

export function videoId(url) {
  const link = new URL(url);
  return link.hostname === 'www.youtube.com' && link.pathname === '/watch'
    ? link.searchParams.get('v') : null;
}

export function clipUrl(url, {start, end}) {
  const id = videoId(url);
  if (!id || !Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end <= start) {
    throw new Error('Invalid YouTube clip for ' + url);
  }
  return 'https://www.youtube.com/embed/' + id + '?start=' + start + '&end=' + end;
}

export function renderMedia(stories, sources, {esc, link}) {
  const cards = stories.map(s => {
    const photo = s.stockPhoto ? sources.stockPhotos[s.stockPhoto] : null;
    if (s.stockPhoto && !photo) throw new Error('Unknown stock photo: ' + s.stockPhoto);
    const img = photo ? {path: '/media/stock/' + s.stockPhoto + '.webp', width: 576, height: 360, lazy: true, alt: 'Stock photo: ' + photo.alt} : s.image;
    const image = img ? '<img src="' + esc(img.path) + '" width="' + img.width + '" height="' + img.height + '" alt="' + esc(img.alt) + '"' + (img.lazy ? ' loading="lazy"' : '') + '>' : '';
    const date = '<time datetime="' + esc(s.date) + '">' + esc(s.dateLabel || displayDate(s.date)) + '</time>';
    let description = esc(s.description);
    for (const {title, language} of s.citedTitles ?? []) {
      description = description.replace(esc(title), '<cite' + (language ? ' lang="' + esc(language) + '"' : '') + '>' + esc(title) + '</cite>');
    }
    const related = [
      s.uploadDate && 'Recording released ' + displayDate(s.uploadDate) + '.',
      ...(s.links ?? []).map(l => link(l.url, l.name))
    ].filter(Boolean).join(' · ');
    const clips = s.clips?.map(c => '<li>' + link(clipUrl(s.url, c), c.name) + ' <span>' + timestamp(c.start) + '–' + timestamp(c.end) + '</span></li>').join('');
    return `<article class="media-story" id="${esc(s.id)}">
      ${image}
      <div><p class="media-byline">${esc(s.byline)} · ${s.dateKind === 'modified' ? 'Updated ' : ''}${date}</p>
        <h3>${link(s.url, s.title)}</h3>
        <p>${description}</p>
        ${related ? '<p class="media-related">' + related + '</p>' : ''}
        ${clips ? '<details class="media-clips"><summary>Clips featuring the lab</summary><ul>' + clips + '</ul></details>' : ''}
      </div></article>`;
  }).join('\n');
  return `<aside class="media-kit-callout" aria-label="For journalists">
    <div><h2>For journalists</h2><p>Find the lab’s description, logos, and interview contacts.</p></div>
    <a class="media-action" href="/media/press-kit/">Open the press kit</a>
  </aside>
  <section class="media-stories" id="selected-appearances" aria-labelledby="coverage">
    <h2 id="coverage">In the media</h2>${cards}
  </section>
  <p class="sources">Archive sources: the lab’s ${link(sources.index, 'original media index')} and ${link(sources.clips, 'documentary guide')}.</p>`;
}
