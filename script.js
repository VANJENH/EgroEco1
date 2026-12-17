const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.nav');
const header = document.querySelector('.site-header');

toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  header.classList.toggle('menu-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? '✕' : '☰';
});

nav.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    header.classList.remove('menu-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.textContent = '☰';
  });
});

const projectGrid = document.querySelector('.project-carousel .experience-grid');
const projectPrev = document.querySelector('.project-arrow-prev');
const projectNext = document.querySelector('.project-arrow-next');

if (projectGrid && projectPrev && projectNext) {
  const scrollProjects = direction => {
    const card = projectGrid.querySelector('.project-card');
    const visibleCount = window.matchMedia('(max-width: 760px)').matches ? 1 : 2;
    const distance = card ? (card.getBoundingClientRect().width + 18) * visibleCount : 238;
    projectGrid.scrollBy({ left: distance * direction, behavior: 'smooth' });
  };

  projectPrev.addEventListener('click', () => scrollProjects(-1));
  projectNext.addEventListener('click', () => scrollProjects(1));
}

document.getElementById('year').textContent = new Date().getFullYear();

const scrollRevealTargets = document.querySelectorAll('[data-scroll-reveal]');

if ('IntersectionObserver' in window && scrollRevealTargets.length) {
  scrollRevealTargets.forEach(target => target.classList.add('scroll-reveal'));

  const scrollRevealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        scrollRevealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  scrollRevealTargets.forEach(target => scrollRevealObserver.observe(target));
}

const reportDownloads = document.querySelectorAll('[data-report-download]');

function createReportPdf() {
  const paragraphs = [
    'AgrEco Insights',
    'COMMUNITY OVERVIEW REPORT',
    'An overview based on information presented on the AgrEco Insights website.',
    '',
    'WHO WE ARE',
    'AgrEco Insights provides evidence-based agroecology research, field surveys,',
    'and community training across Cambodia. The organization works to strengthen',
    'climate resilience and sustainable rural livelihoods.',
    '',
    'OUR VISION',
    'A new generation of leaders and entrepreneurs contributing to the Sustainable',
    'Development Goals and innovation in their communities.',
    '',
    'OUR MISSION',
    'Inspire, connect, and enable youth-led communities to build locally rooted startup',
    'ecosystems.',
    '',
    'HOW WE WORK',
    'AgrEco Insights brings researchers, farmers, institutions, and community partners together.',
    'It supports field coordination, data collection, training, and knowledge-sharing',
    'across Cambodia. It also connects local communities to wider networks and helps',
    'make evidence and resources more accessible.',
    '',
    'WHAT GUIDES US',
    'The values described on the website include welcoming change and challenges,',
    'embracing kindness and sustainability, staying agile and continuing to learn, and',
    'recognizing that meaningful impact requires collective action.',
    '',
    'ABOUT THIS REPORT',
    'This is an informational overview written from content on the organization website.',
    'It is not an audited annual report and does not include independently verified',
    'outcomes, financial statements, or activity totals.',
    '',
    'CONTACT',
    'St 614, Romchek III village, Rotanak commune, Krong Battambang, Cambodia',
    'Website: phumimpact.net',
    'Email: info@phumimpact.net'
  ];
  const lines = paragraphs.flatMap(paragraph => {
    if (!paragraph) return [''];
    const wrapped = [];
    for (let start = 0; start < paragraph.length; start += 84) {
      wrapped.push(paragraph.slice(start, start + 84));
    }
    return wrapped;
  });
  const pages = [];
  for (let start = 0; start < lines.length; start += 46) {
    pages.push(lines.slice(start, start + 46));
  }

  const objects = [];
  const pageIds = pages.map((_, index) => 4 + index * 2);
  const fontId = 3;
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  objects[fontId] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';

  pages.forEach((pageLines, index) => {
    const pageId = pageIds[index];
    const contentId = pageId + 1;
    const textCommands = pageLines.map((line, lineIndex) => {
      const safeLine = line.replace(/[\\()]/g, '\\$&');
      return `${lineIndex === 0 ? 'BT /F1 11 Tf 50 742 Td 15 TL ' : 'T* '}(${safeLine}) Tj`;
    }).join('\n');
    const stream = `${textCommands}\nET`;
    objects[pageId] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontId} 0 R >> >> /Contents ${contentId} 0 R >>`;
    objects[contentId] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  });

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = pdf.length;
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`;
  }
  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;
  return new Blob([pdf], { type: 'application/pdf' });
}

if (reportDownloads.length) {
  reportDownloads.forEach(reportDownload => {
    reportDownload.addEventListener('click', event => {
      event.preventDefault();
      const url = URL.createObjectURL(createReportPdf());
      const download = document.createElement('a');
      download.href = url;
      download.download = reportDownload.dataset.downloadName || 'phum-impact-community-overview.pdf';
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  });
}
