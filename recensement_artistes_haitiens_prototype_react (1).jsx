/*
Recensement des artistes haïtiens - Prototype React (single-file)

Instructions:
1. Créez un projet Vite React (recommandé) :
   npm create vite@latest my-app -- --template react
   cd my-app
   npm install
2. Remplacez le contenu de src/App.jsx par ce fichier.
3. Assurez-vous d'avoir Tailwind configuré dans le projet (le prototype utilise des classes Tailwind).
   Si vous n'avez pas Tailwind, soit ajoutez-le, soit remplacez les classes par du CSS simple.
4. Lancer le projet : npm run dev

Fonctionnalités incluses dans le prototype :
- Formulaire d'inscription (nom, pseudonyme, pays, ville, latitude/longitude optionnels, medium, bio, liens, image)
- Stockage local via localStorage (prototype prêt à être branché à Firebase ou API)
- Liste des artistes avec recherche et filtres (par medium, pays)
- Export CSV
- Mode admin (simple) pour supprimer des fiches
- Aperçu image (stocké en base64 dans localStorage)

Ce fichier est un point de départ : il est simple, bien structuré et commenté.
*/

import React, { useEffect, useState } from 'react';

const SAMPLE_DATA = [
  {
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
  },
];

const STORAGE_KEY = 'recensement_artistes_haitiens_v1';

function useLocalArtists() {
  const [artists, setArtists] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : SAMPLE_DATA;
    } catch (e) {
      console.error(e);
      return SAMPLE_DATA;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(artists));
    } catch (e) {
      console.error('Erreur stockage', e);
    }
  }, [artists]);

  return [artists, setArtists];
}

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

function downloadCSV(artists) {
  if (!artists || artists.length === 0) return;
  const rows = [];
  const headers = ['id', 'name', 'pseudonym', 'country', 'city', 'lat', 'lng', 'mediums', 'bio', 'links'];
  rows.push(headers.join(','));
  artists.forEach(a => {
    const line = [
      a.id,
      `"${(a.name||'').replace(/"/g, '""')}"`,
      `"${(a.pseudonym||'').replace(/"/g, '""')}"`,
      `"${(a.country||'').replace(/"/g, '""')}"`,
      `"${(a.city||'').replace(/"/g, '""')}"`,
      a.lat || '',
      a.lng || '',
      `"${(a.mediums||[]).join(';').replace(/"/g, '""')}"`,
      `"${(a.bio||'').replace(/"/g, '""')}"`,
      `"${(a.links||[]).join(';')}"`
    ];
    rows.push(line.join(','));
  });
  const csv = rows.join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'artistes_haitiens.csv';
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [artists, setArtists] = useLocalArtists();
  const [filter, setFilter] = useState({ q: '', country: 'Tous', medium: 'Tous' });
  const [adminMode, setAdminMode] = useState(false);

  function addArtist(data) {
    setArtists(prev => [data, ...prev]);
  }

  function removeArtist(id) {
    setArtists(prev => prev.filter(p => p.id !== id));
  }

  const countries = Array.from(new Set(artists.map(a => a.country).filter(Boolean)));
  const mediums = Array.from(new Set(artists.flatMap(a => a.mediums || []).filter(Boolean)));

  const filtered = artists.filter(a => {
    const q = filter.q.trim().toLowerCase();
    if (q) {
      const inText = (a.name + ' ' + (a.pseudonym||'') + ' ' + (a.city||'') + ' ' + (a.country||'') + ' ' + (a.mediums||[]).join(' ')).toLowerCase();
      if (!inText.includes(q)) return false;
    }
    if (filter.country !== 'Tous' && a.country !== filter.country) return false;
    if (filter.medium !== 'Tous' && !(a.mediums || []).includes(filter.medium)) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Recensement des artistes haïtiens</h1>
          <div className="flex items-center gap-3">
            <button
              className="px-3 py-1 rounded bg-indigo-600 text-white"
              onClick={() => downloadCSV(artists)}
            >
              Export CSV
            </button>
            <button
              className="px-3 py-1 rounded border"
              onClick={() => setAdminMode(m => !m)}
            >
              {adminMode ? 'Quitter admin' : 'Mode admin'}
            </button>
          </div>
        </header>

        <main className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <section className="md:col-span-1 bg-white p-4 rounded shadow">
            <h2 className="text-xl font-semibold mb-3">Inscription artiste</h2>
            <ArtistForm onSubmit={addArtist} />

            <hr className="my-4" />

            <h3 className="font-medium">Filtres</h3>
            <div className="mt-2 space-y-2">
              <input
                type="search"
                placeholder="Rechercher par nom, ville, medium..."
                value={filter.q}
                onChange={e => setFilter(f => ({ ...f, q: e.target.value }))}
                className="w-full rounded border p-2"
              />

              <select
                value={filter.country}
                onChange={e => setFilter(f => ({ ...f, country: e.target.value }))}
                className="w-full rounded border p-2"
              >
                <option>Tous</option>
                {countries.map(c => <option key={c}>{c}</option>)}
              </select>

              <select
                value={filter.medium}
                onChange={e => setFilter(f => ({ ...f, medium: e.target.value }))}
                className="w-full rounded border p-2"
              >
                <option>Tous</option>
                {mediums.map(m => <option key={m}>{m}</option>)}
              </select>
            </div>
          </section>

          <section className="md:col-span-2">
            <div className="bg-white p-4 rounded shadow">
              <h2 className="text-xl font-semibold mb-3">Liste des artistes ({filtered.length})</h2>
              <div className="space-y-3">
                {filtered.length === 0 && <div className="text-sm text-gray-500">Aucun artiste trouvé avec ces filtres.</div>}
                {filtered.map(a => (
                  <ArtistCard key={a.id} artist={a} adminMode={adminMode} onDelete={() => removeArtist(a.id)} />
                ))}
              </div>
            </div>
          </section>
        </main>

        <footer className="text-center text-sm text-gray-500 mt-6">Prototype — données stockées localement dans votre navigateur. Utilisez l'export CSV pour récupérer les fiches.</footer>
      </div>
    </div>
  );
}

function ArtistForm({ onSubmit }) {
  const [form, setForm] = useState({
    name: '',
    pseudonym: '',
    country: '',
    city: '',
    lat: '',
    lng: '',
    mediums: [],
    bio: '',
    linkInput: '',
    links: [],
    image: ''
  });

  function handleChange(e) {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
  }

  function toggleMedium(m) {
    setForm(f => ({ ...f, mediums: f.mediums.includes(m) ? f.mediums.filter(x => x !== m) : [...f.mediums, m] }));
  }

  function addLink() {
    if (!form.linkInput.trim()) return;
    setForm(f => ({ ...f, links: [...f.links, f.linkInput.trim()], linkInput: '' }));
  }

  function handleImageChange(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm(f => ({ ...f, image: reader.result }));
    };
    reader.readAsDataURL(file);
  }

  function submit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.country.trim()) {
      alert('Veuillez renseigner au moins le nom et le pays.');
      return;
    }
    const data = {
      id: generateId(),
      name: form.name.trim(),
      pseudonym: form.pseudonym.trim(),
      country: form.country.trim(),
      city: form.city.trim(),
      lat: form.lat.trim(),
      lng: form.lng.trim(),
      mediums: form.mediums,
      bio: form.bio.trim(),
      links: form.links,
      image: form.image
    };
    onSubmit(data);
    setForm({ name: '', pseudonym: '', country: '', city: '', lat: '', lng: '', mediums: [], bio: '', linkInput: '', links: [], image: '' });
  }

  const COMMON_MEDIUMS = ['Peinture', 'Sculpture', 'Photographie', 'Musique', 'Danse', 'Littérature', 'Art numérique', 'Performance'];

  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className="text-sm">Nom complet *</label>
        <input name="name" value={form.name} onChange={handleChange} className="w-full rounded border p-2" />
      </div>

      <div>
        <label className="text-sm">Pseudonyme</label>
        <input name="pseudonym" value={form.pseudonym} onChange={handleChange} className="w-full rounded border p-2" />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-sm">Pays *</label>
          <input name="country" value={form.country} onChange={handleChange} className="w-full rounded border p-2" />
        </div>
        <div>
          <label className="text-sm">Ville</label>
          <input name="city" value={form.city} onChange={handleChange} className="w-full rounded border p-2" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-sm">Latitude (optionnel)</label>
          <input name="lat" value={form.lat} onChange={handleChange} className="w-full rounded border p-2" />
        </div>
        <div>
          <label className="text-sm">Longitude (optionnel)</label>
          <input name="lng" value={form.lng} onChange={handleChange} className="w-full rounded border p-2" />
        </div>
      </div>

      <div>
        <label className="text-sm">Mediums / pratiques</label>
        <div className="flex flex-wrap gap-2 mt-2">
          {COMMON_MEDIUMS.map(m => (
            <button
              type="button"
              key={m}
              onClick={() => toggleMedium(m)}
              className={`px-2 py-1 rounded border ${form.mediums.includes(m) ? 'bg-indigo-600 text-white' : ''}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm">Biographie courte</label>
        <textarea name="bio" value={form.bio} onChange={handleChange} className="w-full rounded border p-2" rows={3} />
      </div>

      <div>
        <label className="text-sm">Liens</label>
        <div className="flex gap-2 mt-2">
          <input name="linkInput" value={form.linkInput} onChange={handleChange} placeholder="https://..." className="flex-1 rounded border p-2" />
          <button type="button" onClick={addLink} className="px-3 py-1 rounded border">Ajouter</button>
        </div>
        <div className="flex flex-wrap gap-2 mt-2">
          {form.links.map((l, i) => (
            <span key={i} className="text-sm border rounded px-2 py-1">{l}</span>
          ))}
        </div>
      </div>

      <div>
        <label className="text-sm">Image / photo (optionnel)</label>
        <input type="file" accept="image/*" onChange={handleImageChange} className="block mt-2" />
        {form.image && <img src={form.image} alt="preview" className="mt-2 w-32 h-32 object-cover rounded" />}
      </div>

      <div className="flex justify-end">
        <button type="submit" className="px-4 py-2 rounded bg-green-600 text-white">S'inscrire</button>
      </div>
    </form>
  );
}

function ArtistCard({ artist, adminMode, onDelete }) {
  return (
    <div className="border rounded p-3 flex gap-3 items-start">
      <div className="w-24 h-24 bg-gray-100 rounded overflow-hidden flex-shrink-0">
        {artist.image ? (
          <img src={artist.image} alt={artist.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-xs text-gray-500">No image</div>
        )}
      </div>
      <div className="flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="font-semibold text-lg">{artist.name} {artist.pseudonym && <span className="text-sm text-gray-500">({artist.pseudonym})</span>}</div>
            <div className="text-sm text-gray-600">{artist.city ? `${artist.city}, ` : ''}{artist.country}</div>
          </div>
          <div className="text-right text-sm">
            <div>{(artist.mediums||[]).join(', ')}</div>
            {artist.lat && artist.lng && <div className="text-xs text-gray-500">{artist.lat}, {artist.lng}</div>}
          </div>
        </div>

        {artist.bio && <p className="mt-2 text-sm">{artist.bio}</p>}
        {artist.links && artist.links.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {artist.links.map((l, i) => (
              <a key={i} href={l} target="_blank" rel="noreferrer" className="text-xs underline">Lien {i+1}</a>
            ))}
          </div>
        )}

        {adminMode && (
          <div className="mt-3 flex gap-2">
            <button onClick={onDelete} className="px-2 py-1 text-sm border rounded text-red-600">Supprimer</button>
          </div>
        )}
      </div>
    </div>
  );
}
