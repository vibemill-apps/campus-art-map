let map;
let markers = {};
let allPoints = [];
let currentHighlight = null;

function initMap() {
    map = L.map('map').setView([38.0336, -78.5080], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 19
    }).addTo(map);

    fetchPoints();
}

function fetchPoints(category) {
    let url = '/api/points';
    if (category && category !== 'all') {
        url += '?category=' + encodeURIComponent(category);
    }
    fetch(url)
        .then(res => res.json())
        .then(points => {
            allPoints = points;
            updateMap();
            updateList();
        })
        .catch(err => console.error('Failed to fetch points:', err));
}

function updateMap() {
    // Clear existing markers
    for (let id in markers) {
        map.removeLayer(markers[id]);
    }
    markers = {};

    allPoints.forEach(p => {
        const marker = L.marker([p.lat, p.lng])
            .addTo(map)
            .bindPopup(`<h3>${escapeHtml(p.name)}</h3><p><strong>Artist:</strong> ${escapeHtml(p.artist)}</p><p>${escapeHtml(p.description || '')}</p><p><em>${p.category} · ${p.accessibility}</em></p>`);
        marker.on('click', () => {
            highlightInList(p.id);
        });
        markers[p.id] = marker;
    });
}

function updateList() {
    const container = document.getElementById('list-container');
    container.innerHTML = allPoints.map(p => {
        const activeClass = (currentHighlight === p.id) ? ' active' : '';
        return `<div class="point-card${activeClass}" data-id="${p.id}" onclick="focusOnPoint(${p.id})">
            <h3>${escapeHtml(p.name)}</h3>
            <div class="meta">
                <span class="artist">🎨 ${escapeHtml(p.artist)}</span>
                <span>📂 ${p.category}</span>
                <span>♿ ${p.accessibility}</span>
            </div>
        </div>`;
    }).join('');
}

function focusOnPoint(id) {
    const p = allPoints.find(pt => pt.id === id);
    if (!p) return;
    map.setView([p.lat, p.lng], 17);
    if (markers[p.id]) {
        markers[p.id].openPopup();
    }
    highlightInList(id);
}

function highlightInList(id) {
    currentHighlight = id;
    document.querySelectorAll('.point-card').forEach(card => {
        card.classList.toggle('active', parseInt(card.dataset.id) === id);
    });
}

function filterPoints() {
    const category = document.getElementById('category-filter').value;
    currentHighlight = null;
    fetchPoints(category);
}

function addArtwork() {
    const name = document.getElementById('new-name').value.trim();
    const artist = document.getElementById('new-artist').value.trim() || 'Unknown';
    const description = document.getElementById('new-description').value.trim();
    const category = document.getElementById('new-category').value;
    const accessibility = document.getElementById('new-accessibility').value;

    if (!name) {
        alert('Please enter a name for the artwork.');
        return;
    }

    // Get map center as default location
    const center = map.getCenter();
    const lat = center.lat;
    const lng = center.lng;

    fetch('/api/points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            lat: lat,
            lng: lng,
            name: name,
            artist: artist,
            description: description,
            category: category,
            accessibility: accessibility
        })
    })
    .then(res => {
        if (res.status === 201) {
            document.getElementById('new-name').value = '';
            document.getElementById('new-artist').value = '';
            document.getElementById('new-description').value = '';
            // Refresh points
            fetchPoints(document.getElementById('category-filter').value);
        } else {
            alert('Failed to add artwork. Please try again.');
        }
    })
    .catch(err => {
        console.error('Error adding artwork:', err);
        alert('Network error. Check console.');
    });
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', initMap);
