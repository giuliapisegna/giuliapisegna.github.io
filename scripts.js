// Global state
let allPublications = [];
let showingSelected = true;

// Labels for the link types a publication can have in publications.json
const LINK_LABELS = {
  paper: 'Paper',
  arxiv: 'arXiv',
  pdf: 'PDF',
  code: 'Code',
  project: 'Project page',
  video: 'Video'
};

document.addEventListener('DOMContentLoaded', () => {
  loadPublications();

  // Staggered fade-in for sections
  document.querySelectorAll('section').forEach((section, index) => {
    section.style.animationDelay = `${index * 0.08}s`;
  });

  const toggleButton = document.getElementById('toggle-publications');
  if (toggleButton) toggleButton.addEventListener('click', togglePublications);

  setupThemeToggle();
  setupModal();
});

/* ---------- Publications ---------- */

function loadPublications() {
  fetch('publications.json')
    .then(response => {
      if (!response.ok) throw new Error(`Network response was not ok: ${response.status}`);
      return response.json();
    })
    .then(data => {
      allPublications = data.publications || [];
      renderPublications(true);
    })
    .catch(error => {
      console.error('Error loading publications:', error);
      document.getElementById('publications-container').textContent =
        'Publications could not be loaded. Please see Google Scholar below.';
    });
}

function togglePublications() {
  showingSelected = !showingSelected;
  renderPublications(showingSelected);

  const toggleButton = document.getElementById('toggle-publications');
  toggleButton.textContent = showingSelected ? 'Show all' : 'Show selected';
  toggleButton.setAttribute('aria-expanded', showingSelected ? 'false' : 'true');
  document.getElementById('toggle-header').textContent =
    showingSelected ? 'Selected Publications' : 'All Publications';
}

// Pull a 4-digit year out of a venue string like "Nature Physics (2023)"
function extractYear(venue) {
  const match = venue && venue.match(/\((\d{4})\)/);
  return match ? match[1] : null;
}

function renderPublications(selectedOnly) {
  const container = document.getElementById('publications-container');
  container.innerHTML = '';

  const pubs = (selectedOnly
    ? allPublications.filter(pub => pub.selected === 1)
    : allPublications.slice()
  ).sort((a, b) => (Number(extractYear(b.venue)) || 0) - (Number(extractYear(a.venue)) || 0));

  let lastYear = null;
  pubs.forEach(pub => {
    const year = extractYear(pub.venue);
    if (year && year !== lastYear) {
      const yearHeader = document.createElement('div');
      yearHeader.className = 'pub-year-header';
      yearHeader.textContent = year;
      container.appendChild(yearHeader);
      lastYear = year;
    }
    container.appendChild(createPublicationElement(pub));
  });
}

function createPublicationElement(pub) {
  const item = document.createElement('article');
  item.className = 'publication-item';

  // Thumbnail: a real button, so it works with the keyboard too
  if (pub.thumbnail) {
    const thumb = document.createElement('button');
    thumb.type = 'button';
    thumb.className = 'pub-thumbnail';
    thumb.setAttribute('aria-label', `Enlarge figure: ${pub.title}`);
    thumb.addEventListener('click', () => openModal(pub.thumbnail, pub.title));

    const img = document.createElement('img');
    img.src = pub.thumbnail;
    img.alt = '';
    img.loading = 'lazy';
    thumb.appendChild(img);
    item.appendChild(thumb);
  }

  const content = document.createElement('div');
  content.className = 'pub-content';

  // Title (linked to the paper when there is a link)
  const title = document.createElement('h3');
  title.className = 'pub-title';
  const mainLink = pub.links && (pub.links.paper || pub.links.arxiv || pub.links.pdf);
  if (mainLink) {
    const a = document.createElement('a');
    a.href = mainLink;
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = pub.title;
    title.appendChild(a);
  } else {
    title.textContent = pub.title;
  }
  content.appendChild(title);

  // Authors, with my own name highlighted
  const authors = document.createElement('div');
  authors.className = 'pub-authors';
  pub.authors.forEach((author, index) => {
    if (author.includes('Pisegna')) {
      const span = document.createElement('span');
      span.className = 'highlight-name';
      span.textContent = author;
      authors.appendChild(span);
    } else {
      authors.appendChild(document.createTextNode(author));
    }
    if (index < pub.authors.length - 1) authors.appendChild(document.createTextNode(', '));
  });
  content.appendChild(authors);

  // Venue and optional badge
  const venueContainer = document.createElement('div');
  venueContainer.className = 'pub-venue-container';
  const venue = document.createElement('div');
  venue.className = 'pub-venue';
  venue.textContent = pub.venue;
  venueContainer.appendChild(venue);
  if (pub.award) {
    const award = document.createElement('span');
    award.className = 'pub-award';
    award.textContent = pub.award;
    venueContainer.appendChild(award);
  }
  content.appendChild(venueContainer);

  // Link buttons
  if (pub.links && Object.keys(pub.links).length) {
    const links = document.createElement('div');
    links.className = 'pub-links';
    Object.entries(pub.links).forEach(([type, url]) => {
      if (!url) return;
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = LINK_LABELS[type] || type;
      links.appendChild(a);
    });
    content.appendChild(links);
  }

  item.appendChild(content);
  return item;
}

/* ---------- Image modal ---------- */

let lastFocused = null;

function setupModal() {
  const modal = document.getElementById('imageModal');
  modal.querySelector('.modal-close').addEventListener('click', closeModal);
  modal.addEventListener('click', event => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && modal.classList.contains('show')) closeModal();
  });
}

function openModal(imageSrc, caption) {
  const modal = document.getElementById('imageModal');
  const modalImg = document.getElementById('modalImage');
  lastFocused = document.activeElement;
  modalImg.src = imageSrc;
  modalImg.alt = caption ? `Figure: ${caption}` : '';
  modal.style.display = 'flex';
  requestAnimationFrame(() => modal.classList.add('show'));
  modal.querySelector('.modal-close').focus();
}

function closeModal() {
  const modal = document.getElementById('imageModal');
  modal.classList.remove('show');
  setTimeout(() => { modal.style.display = 'none'; }, 300);
  if (lastFocused) lastFocused.focus();
}

/* ---------- Light / dark toggle ---------- */

function setupThemeToggle() {
  const button = document.getElementById('theme-toggle');
  if (!button) return;
  const root = document.documentElement;
  const media = window.matchMedia('(prefers-color-scheme: dark)');

  const currentTheme = () =>
    root.getAttribute('data-theme') || (media.matches ? 'dark' : 'light');

  const updateIcon = () => {
    const dark = currentTheme() === 'dark';
    button.innerHTML = `<i class="fa-solid ${dark ? 'fa-sun' : 'fa-moon'}" aria-hidden="true"></i>`;
    button.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  };

  button.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('theme', next); } catch (e) {}
    updateIcon();
  });

  if (media.addEventListener) media.addEventListener('change', updateIcon);
  updateIcon();
}
