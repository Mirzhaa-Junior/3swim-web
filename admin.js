// 1. Konfigurasi Supabase
const supabaseUrl = 'https://ilsnpvifozwlgcsfnfuw.supabase.co';
const supabaseKey = 'sb_publishable_Lc5OrckyF2jC_o78v_WzFQ_VVHUuy5E';
const db = supabase.createClient(supabaseUrl, supabaseKey);

const $ = id => document.getElementById(id);
let allData = [];

// 2. Cek Sesi Login Otomatis saat halaman dibuka
async function checkSession() {
  const { data: { session } } = await db.auth.getSession();
  if (session) {
    showDashboard(session.user);
  }
}

// 3. Proses Login Owner
$('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errBox = $('loginError');
  const btn = $('loginBtn');
  errBox.style.display = 'none';
  btn.textContent = 'Memeriksa akun...';
  btn.disabled = true;

  const { data, error } = await db.auth.signInWithPassword({
    email: $('email').value.trim(),
    password: $('password').value
  });

  btn.textContent = 'Masuk Dashboard';
  btn.disabled = false;

  if (error) {
    errBox.textContent = '⚠️ Login gagal: Email atau password salah.';
    errBox.style.display = 'block';
    return;
  }

  showDashboard(data.user);
});

// 4. Logout
$('logoutBtn').addEventListener('click', async () => {
  await db.auth.signOut();
  location.reload();
});

function showDashboard(user) {
  $('loginPanel').classList.add('hidden');
  $('dashboard').classList.remove('hidden');
  if (user && user.email) {
    $('adminEmailLabel').textContent = `Login sebagai: ${user.email} • Sinkronisasi Supabase Aktif`;
  }
  loadRegistrations();
}

// 5. Ambil Data dari Tabel 'Pendaftaran'
async function loadRegistrations() {
  $('tableArea').innerHTML = '<div class="empty">Mengambil data terbaru dari Supabase...</div>';

  const { data, error } = await db
    .from('Pendaftaran')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    $('tableArea').innerHTML = `<div class="empty" style="color:#fda4af;">❌ Gagal memuat data: ${esc(error.message)}<br><small>Pastikan RLS Policy SELECT untuk role authenticated sudah aktif.</small></div>`;
    return;
  }

  allData = data || [];
  updateStats();
  renderTable();
}

function updateStats() {
  $('totalCount').textContent = allData.length;
  $('kidsCount').textContent = allData.filter(x => x.kategori === 'Kids Swimming').length;
  $('seniorCount').textContent = allData.filter(x => x.kategori === 'Senior Swimming').length;
}

// 6. Render Tabel + Pencarian & Filter
function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatDate(isoStr) {
  if (!isoStr) return '-';
  const d = new Date(isoStr);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
         '<br><small class="muted">' + d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + '</small>';
}

function formatWaLink(rawPhone, nama, kategori, paket) {
  let clean = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (clean.startsWith('0')) clean = '62' + clean.slice(1);
  const text = encodeURIComponent(`Halo Kak ${nama}, terima kasih telah mendaftar program ${kategori} (${paket}) di 3SWIM Swimming Club. Berikut informasi jadwal dan lokasi latihan kami:`);
  return `https://wa.me/${clean}?text=${text}`;
}

function renderTable() {
  const q = $('searchInput').value.toLowerCase().trim();
  const cat = $('filterKategori').value;

  const filtered = allData.filter(item => {
    const matchCat = cat === 'ALL' || item.kategori === cat;
    const matchQuery = !q ||
      (item.nama || '').toLowerCase().includes(q) ||
      (item.kontak || '').toLowerCase().includes(q) ||
      (item.paket || '').toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  $('showingCount').textContent = `Menampilkan ${filtered.length} dari ${allData.length} pendaftar`;

  if (!filtered.length) {
    $('tableArea').innerHTML = '<div class="empty">Tidak ada data pendaftar yang cocok.</div>';
    return;
  }

  let html = `
    <table>
      <thead>
        <tr>
          <th>Waktu Daftar</th>
          <th>Peserta</th>
          <th>Kategori</th>
          <th>Paket Pilihan</th>
          <th>Pengalaman & Catatan</th>
          <th>Aksi</th>
        </tr>
      </thead>
      <tbody>
  `;

  filtered.forEach(x => {
    const isKids = x.kategori === 'Kids Swimming';
    const pillClass = isKids ? 'kids' : 'senior';
    const waUrl = formatWaLink(x.kontak, x.nama, x.kategori, x.paket);

    html += `
      <tr>
        <td>${formatDate(x.created_at)}</td>
        <td>
          <strong style="color:#fff; font-size:0.95rem;">${esc(x.nama)}</strong><br>
          <span class="muted">Usia: ${esc(x.usia)} thn • ${esc(x.kontak)}</span>
        </td>
        <td><span class="pill ${pillClass}">${esc(x.kategori)}</span></td>
        <td>${esc(x.paket)}</td>
        <td>
          <span style="color:#e0f2fe;">${esc(x.pengalaman || '-')}</span>
          ${x.catatan ? `<br><small class="muted">Catatan: ${esc(x.catatan)}</small>` : ''}
        </td>
        <td>
          <div class="actions">
            <a class="btn btn-wa" href="${waUrl}" target="_blank" rel="noopener">💬 Chat WA</a>
            <button class="btn-del" onclick="deleteRow(${x.id}, '${esc(x.nama)}')">Hapus</button>
          </div>
        </td>
      </tr>
    `;
  });

  $('tableArea').innerHTML = html + '</tbody></table>';
}

// 7. Hapus Data Pendaftar
window.deleteRow = async function(id, nama) {
  if (!confirm(`Hapus data pendaftaran atas nama "${nama}"?`)) return;
  const { error } = await db.from('Pendaftaran').delete().eq('id', id);
  if (error) {
    alert('Gagal menghapus data: ' + error.message);
    return;
  }
  allData = allData.filter(item => item.id !== id);
  updateStats();
  renderTable();
};

// 8. Export ke CSV
$('exportBtn').addEventListener('click', () => {
  if (!allData.length) {
    alert('Belum ada data untuk diunduh.');
    return;
  }
  const cols = ['created_at', 'nama', 'usia', 'kategori', 'paket', 'kontak', 'pengalaman', 'catatan'];
  const csv = [
    cols.join(','),
    ...allData.map(r => cols.map(k => '"' + String(r[k] ?? '').replace(/"/g, '""') + '"').join(','))
  ].join('\n');

  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = `data-pendaftar-3swim-${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$('refreshBtn').addEventListener('click', loadRegistrations);
$('searchInput').addEventListener('input', renderTable);
$('filterKategori').addEventListener('change', renderTable);

checkSession(); 
