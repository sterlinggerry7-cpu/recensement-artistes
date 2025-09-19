<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Recensement des artistes haïtiens</title>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-gray-50 p-6">

<div class="max-w-6xl mx-auto">
  <header class="flex items-center justify-between mb-6">
    <h1 class="text-3xl font-bold">Recensement des artistes haïtiens</h1>
    <div class="flex items-center gap-3">
      <button id="exportCSV" class="px-3 py-1 rounded bg-indigo-600 text-white">Export CSV</button>
      <button id="toggleAdmin" class="px-3 py-1 rounded border">Mode admin</button>
    </div>
  </header>

  <main class="grid grid-cols-1 md:grid-cols-3 gap-6">
    <!-- Formulaire + filtres -->
    <section class="md:col-span-1 bg-white p-4 rounded shadow">
      <h2 class="text-xl font-semibold mb-3">Inscription artiste</h2>
      <form id="artistForm" class="space-y-3">
        <div>
          <label class="text-sm">Nom complet *</label>
          <input name="name" class="w-full rounded border p-2" required />
        </div>
        <div>
          <label class="text-sm">Pseudonyme</label>
          <input name="pseudonym" class="w-full rounded border p-2" />
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="text-sm">Pays *</label>
            <input name="country" class="w-full rounded border p-2" required />
          </div>
          <div>
            <label class="text-sm">Ville</label>
            <input name="city" class="w-full rounded border p-2" />
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2">
          <div>
            <label class="text-sm">Latitude (optionnel)</label>
            <input name="lat" class="w-full rounded border p-2" />
          </div>
          <div>
            <label class="text-sm">Longitude (optionnel)</label>
            <input name="lng" class="w-full rounded border p-2" />
          </div>
        </div>

        <div>
          <label class="text-sm">Mediums / pratiques</label>
          <div id="mediums" class="flex flex-wrap gap-2 mt-2"></div>
        </div>

        <div>
          <label class="text-sm">Biographie courte</label>
          <textarea name="bio" class="w-full rounded border p-2" rows="3"></textarea>
        </div>

        <div>
          <label class="text-sm">Liens</label>
          <div class="flex gap-2 mt-2">
            <input name="linkInput" placeholder="https://..." class="flex-1 rounded border p-2" />
            <button type="button" id="addLink" class="px-3 py-1 rounded border">Ajouter</button>
          </div>
          <div id="linksList" class="flex flex-wrap gap-2 mt-2"></div>
        </div>

        <div>
          <label class="text-sm">Image / photo (optionnel)</label>
          <input type="file" id="imageInput" accept="image/*" class="block mt-2" />
          <img id="previewImage" class="mt-2 w-32 h-32 object-cover rounded hidden" />
        </div>

        <div class="flex justify-end">
          <button type="submit" class="px-4 py-2 rounded bg-green-600 text-white">S'inscrire</button>
        </div>
      </form>

      <hr class="my-4" />

      <h3 class="font-medium">Filtres</h3>
      <div class="mt-2 space-y-2">
        <input id="searchInput" type="search" placeholder="Rechercher par nom, ville, medium..." class="w-full rounded border p-2" />
        <select id="countryFilter" class="w-full rounded border p-2"><option>Tous</option></select>
        <select id="mediumFilter" class="w-full rounded border p-2"><option>Tous</option></select>
      </div>
    </section>

    <!-- Liste artistes -->
    <section class="md:col-span-2">
      <div class="bg-white p-4 rounded shadow">
        <h2 class="text-xl font-semibold mb-3">Liste des artistes (<span id="artistCount">0</span>)</h2>
        <div id="artistList" class="space-y-3"></div>
      </div>
    </section>
  </main>

  <footer class="text-center text-sm text-gray-500 mt-6">
    Prototype — données stockées localement dans votre navigateur.
  </footer>
</div>

<script>
const STORAGE_KEY = 'recensement_artistes_haitiens_v1';
let artists = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let adminMode = false;
let currentLinks = [];
let currentImage = '';

const SAMPLE_ARTIST = {
  id: 'a1',
  name: 'Jean Pierre',
  pseudonym: 'JP Art',
  country: 'Haïti',
  city: 'Port-au-Prince',
  lat: '',
  lng: '',
  mediums: ['Peinture'],
  bio: 'Peintre et illustrateur basé à Port-au-Prince.',
  links: ['https://instagram.com/jp_art'],
  image: ''
};

if (artists.length === 0) {
  artists.push(SAMPLE_ARTIST);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(artists));
}

const COMMON_MEDIUMS = ['Peinture','Sculpture','Photographie','Musique','Danse','Littérature','Art numérique','Performance'];

function saveArtists() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(artists));
}

function generateId() {
  return Math.random().toString(36).slice(2,9);
}

function renderMediumButtons() {
  const container = document.getElementById('mediums');
  container.innerHTML = '';
  COMMON_MEDIUMS.forEach(m => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = m;
    btn.className = 'px-2 py-1 rounded border';
    btn.addEventListener('click', ()=>{
      btn.classList.toggle('bg-indigo-600');
      btn.classList.toggle('text-white');
    });
    container.appendChild(btn);
  });
}

function renderArtists() {
  const list = document.getElementById('artistList');
  const count = document.getElementById('artistCount');
  const search = document.getElementById('searchInput').value.toLowerCase();
  const countryFilter = document.getElementById('countryFilter').value;
  const mediumFilter = document.getElementById('mediumFilter').value;

  list.innerHTML = '';
  let filtered = artists.filter(a => {
    let text = (a.name + ' ' + a.pseudonym + ' ' + a.city + ' ' + a.country + ' ' + (a.mediums||[]).join(' ')).toLowerCase();
    if (search && !text.includes(search)) return false;
    if (countryFilter !== 'Tous' && a.country !== countryFilter) return false;
    if (mediumFilter !== 'Tous' && !(a.mediums||[]).includes(mediumFilter)) return false;
    return true;
  });

  count.textContent = filtered.length;
  if (filtered.length === 0) {
    list.innerHTML = '<div class="text-sm text-gray-500">Aucun artiste trouvé.</div>';
    return;
  }

  filtered.forEach(a => {
    const card = document.createElement('div');
    card.className = 'border rounded p-3 flex gap-3 items-start';

    const imgDiv = document.createElement('div');
    imgDiv.className = 'w-24 h-24 bg-gray-100 rounded overflow-hidden flex-shrink-0';
    if (a.image) {
      const img = document.createElement('img');
      img.src = a.image;
      img.className = 'w-full h-full object-cover';
      imgDiv.appendChild(img);
    } else {
      imgDiv.textContent = 'No image';
      imgDiv.classList.add('flex','items-center','justify-center','text-xs','text-gray-500');
    }

    const info = document.createElement('div');
    info.className = 'flex-1';
    info.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="font-semibold text-lg">${a.name} ${a.pseudonym ? ' ('+a.pseudonym+')' : ''}</div>
          <div class="text-sm text-gray-600">${a.city ? a.city+', ' : ''}${a.country}</div>
        </div>
        <div class="text-right text-sm">
          <div>${(a.mediums||[]).join(', ')}</div>
          ${a.lat && a.lng ? '<div class="text-xs text-gray-500">'+a.lat+', '+a.lng+'</div>' : ''}
        </div>
      </div>
      ${a.bio ? '<p class="mt-2 text-sm">'+a.bio+'</p>' : ''}
      ${a.links && a.links.length>0 ? '<div class="mt-2 flex flex-wrap gap-2">'+a.links.map((l,i)=>`<a href="${l}" target="_blank" class="text-xs underline">Lien ${i+1}</a>`).join('')+'</div>' : ''}
    `;
    if (adminMode) {
      const delBtn = document.createElement('button');
      delBtn.textContent = 'Supprimer';
      delBtn.className = 'mt-3 px-2 py-1 text-sm border rounded text-red-600';
      delBtn.addEventListener('click', () => {
        artists = artists.filter(x => x.id !== a.id);
        saveArtists();
        renderArtists();
      });
      info.appendChild(delBtn);
    }
    card.appendChild(imgDiv);
    card.appendChild(info);
    list.appendChild(card);
  });

  // Filtres dynamiques
  const countrySelect = document.getElementById('countryFilter');
  const mediumSelect = document.getElementById('mediumFilter');
  const countries = Array.from(new Set(artists.map(a=>a.country).filter(Boolean)));
  const mediums = Array.from(new Set(artists.flatMap(a => a.mediums || []).filter(Boolean)));
  countrySelect.innerHTML = '<option>Tous</option>' + countries.map(c=>`<option>${c}</option>`).join('');
  mediumSelect.innerHTML = '<option>Tous</option>' + mediums.map(m=>`<option>${m}</option>`).join('');
}

// Événements formulaire
document.getElementById('artistForm').addEventListener('submit', (e)=>{
  e.preventDefault();
  const form = e.target;
  const selectedMediums = Array.from(document.querySelectorAll('#mediums button.bg-indigo-600')).map(b=>b.textContent);
  const links = currentLinks;
  const artist = {
    id: generateId(),
    name: form.name.value.trim(),
    pseudonym: form.pseudonym.value.trim(),
    country: form.country.value.trim(),
    city: form.city.value.trim(),
    lat: form.lat.value.trim(),
    lng: form.lng.value.trim(),
    mediums: selectedMediums,
    bio: form.bio.value.trim(),
    links,
    image: currentImage
  };
  artists.unshift(artist);
  saveArtists();
  renderArtists();
  form.reset();
  currentLinks = [];
  currentImage = '';
  document.getElementById('linksList').innerHTML = '';
  document.getElementById('previewImage').classList.add('hidden');
  document.querySelectorAll('#mediums button').forEach(b=>b.classList.remove('bg-indigo-600','text-white'));
});

document.getElementById('addLink').addEventListener('click', ()=>{
  const input = document.querySelector('input[name="linkInput"]');
  if(input.value.trim()==='') return;
  currentLinks.push(input.value.trim());
  const linksDiv = document.getElementById('linksList');
  const span = document.createElement('span');
  span.textContent = input.value.trim();
  span.className = 'text-sm border rounded px-2 py-1';
  linksDiv.appendChild(span);
  input.value='';
});

document.getElementById('imageInput').addEventListener('change', (e)=>{
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=> {
    currentImage = reader.result;
    const img = document.getElementById('previewImage');
    img.src = currentImage;
    img.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
});

document.getElementById('searchInput').addEventListener('input', renderArtists);
document.getElementById('countryFilter').addEventListener('change', renderArtists);
document.getElementById('mediumFilter').addEventListener('change', renderArtists);
document.getElementById('toggleAdmin').addEventListener('click', ()=>{
  adminMode = !adminMode;
  document.getElementById('toggleAdmin').textContent = adminMode ? 'Quitter admin' : 'Mode admin';
  renderArtists();
});
document.getElementById('exportCSV').addEventListener('click', ()=>{
  if(artists.length===0) return;
  const headers = ['id','name','pseudonym','country','city','lat','lng','mediums','bio','links'];
  const rows = [headers.join(',')];
  artists.forEach(a=>{
    const line = [
      a.id,
      `"${(a.name||'').replace(/"/g,'""')}"`,
      `"${(a.pseudonym||'').replace(/"/g,'""')}"`,
      `"${(a.country||'').replace(/"/g,'""')}"`,
      `"${(a.city||'').replace(/"/g,'""')}"`,
      a.lat || '',
      a.lng || '',
      `"${(a.mediums||[]).join(';').replace(/"/g,'""')}"`,
      `"${(a.bio||'').replace(/"/g,'""')}"`,
      `"${(a.links||[]).join(';')}"`
    ];
    rows.push(line.join(','));
  });
  const blob = new Blob([rows.join('\n')], {type:'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'artistes_haitiens.csv';
  a.click();
  URL.revokeObjectURL(url);
});

// Initialisation
renderMediumButtons();
renderArtists();
</script>

</body>
</html>
