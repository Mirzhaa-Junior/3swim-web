// 1. Mobile Navigation Toggle & Auto-close
const navEl = document.getElementById('nav');
const menuToggle = document.getElementById('menuToggle');

if (menuToggle && navEl) {
  menuToggle.addEventListener('click', () => {
    const isOpen = navEl.classList.toggle('open');
    menuToggle.textContent = isOpen ? '✕' : '☰';
  });

  document.querySelectorAll('#navMenu a').forEach(link => {
    link.addEventListener('click', () => {
      navEl.classList.remove('open');
      menuToggle.textContent = '☰';
    });
  });
}

// 2. Auto-select Package dari tombol Price List
document.querySelectorAll('.select-pkg').forEach(btn => {
  btn.addEventListener('click', () => {
    const pkgValue = btn.getAttribute('data-pkg');
    const selectEl = document.getElementById('paket');
    if (selectEl && pkgValue) {
      selectEl.value = pkgValue;
    }
  });
});

// 3. Koneksi ke Database Supabase & Kirim Form
const supabaseUrl = 'https://ilsnpvifozwlgcsfnfuw.supabase.co';
const supabaseKey = 'sb_publishable_Lc5OrckyF2jC_o78v_WzFQ_VVHUuy5E';
const db = supabase.createClient(supabaseUrl, supabaseKey);

const regForm = document.getElementById('registrationForm');
if (regForm) {
  regForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const box = document.getElementById('formMessage');
    const d = new FormData(this);
    const nama = d.get('nama').trim();
    const usia = Number(d.get('usia'));
    const kategori = d.get('kategori');
    const paket = d.get('paket');
    const kontak = d.get('kontak').trim();

    box.classList.remove('error');

    if (!nama || !usia || usia < 1 || !kategori || !paket) {
      box.textContent = '⚠️ Mohon lengkapi nama, usia, kategori program, dan pilihan paket terlebih dahulu.';
      box.classList.add('error');
      box.style.display = 'block';
      return;
    }

    if (!/^(08|\+628)[0-9]{7,12}$/.test(kontak.replace(/[\s-]/g, ''))) {
      box.textContent = '⚠️ Format nomor WhatsApp tidak valid. Gunakan awalan 08 atau +628.';
      box.classList.add('error');
      box.style.display = 'block';
      return;
    }

    const btn = this.querySelector('button[type="submit"]');
    const originalText = btn.textContent;
    btn.textContent = 'Menyimpan data...';
    btn.disabled = true;

    const { error } = await db.from('Pendaftaran').insert([{
      nama: nama,
      usia: usia,
      kategori: kategori,
      paket: paket,
      kontak: kontak,
      pengalaman: d.get('pengalaman'),
      catatan: d.get('catatan').trim() || null
    }]);

    btn.textContent = originalText;
    btn.disabled = false;

    if (error) {
      box.textContent = '❌ Gagal menyimpan: ' + error.message;
      box.classList.add('error');
      box.style.display = 'block';
      return;
    }

    box.innerHTML = `✅ Terima kasih, <strong>${nama}</strong>! Data pendaftaran untuk <strong>${kategori}</strong> (${paket}) berhasil tersimpan di database 3SWIM.`;
    box.style.display = 'block';
    this.reset();
  });
}

// 4. Scroll Reveal Animation
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll('.reveal').forEach(el => observer.observe(el));