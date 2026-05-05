/* =========================================================================
   陪伴日记 · 业务逻辑
   保留 CRUD、localStorage、状态管理；重写视图渲染以匹配新设计
   ========================================================================= */

const STORAGE_KEYS = {
    PETS: 'petMemory_pets',
    RECORDS: 'petMemory_records',
    COLLECTIONS: 'petMemory_collections',
    EXPENSES: 'petMemory_expenses'
};

const USER_MOODS = [
    { value: 'happy',     emoji: '😊', label: '开心' },
    { value: 'blessed',   emoji: '🥰', label: '幸福' },
    { value: 'sad',       emoji: '😢', label: '难过' },
    { value: 'angry',     emoji: '😤', label: '生气' },
    { value: 'anxious',   emoji: '😰', label: '焦虑' },
    { value: 'thoughtful',emoji: '🤔', label: '思考' }
];

const PET_MOODS = [
    { value: 'happy',    emoji: '🐕', label: '开心' },
    { value: 'sleepy',   emoji: '🐈', label: '犯困' },
    { value: 'excited',  emoji: '🐾', label: '兴奋' },
    { value: 'resting',  emoji: '💤', label: '休息' },
    { value: 'curious',  emoji: '🤔', label: '好奇' },
    { value: 'grumpy',   emoji: '😾', label: '不满' }
];

const STICKERS = ['🎀','🎈','🌟','💖','🎉','✨','🌈','🦋','🍪','🎁','🌸','🍃'];

const EXPENSE_CATEGORIES = [
    { value: 'food',          label: '饮食', icon: '🍖' },
    { value: 'medical',       label: '医疗', icon: '💊' },
    { value: 'entertainment', label: '娱乐', icon: '🎾' },
    { value: 'other',         label: '其他', icon: '📦' }
];

const PAGE_META = {
    home: {
        title: '陪伴日记',
        subtitle: '慢慢记下，那些值得珍藏的瞬间',
        eyebrow: ''
    },
    pets: {
        title: '我的伙伴',
        subtitle: '记得每一个名字，每一次陪伴',
        eyebrow: 'Companions'
    },
    collections: {
        title: '记忆合集',
        subtitle: '把相关的回忆，收拢成册',
        eyebrow: 'Collections'
    },
    expenses: {
        title: '日常开销',
        subtitle: '记录养宠路上的每一笔投入',
        eyebrow: 'Spending'
    }
};

let state = {
    currentPage: 'home',
    currentPetId: null,
    currentCollectionId: null,
    filterPetId: '',
    filterDate: '',
    editingRecord: null
};

let uploadedImages = [];

/* -------------------------------------------------------------------------
   Storage helpers
   ------------------------------------------------------------------------- */
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}
function getData(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; }
}
function setData(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
function getPets()        { return getData(STORAGE_KEYS.PETS); }
function getRecords()     { return getData(STORAGE_KEYS.RECORDS); }
function getCollections() { return getData(STORAGE_KEYS.COLLECTIONS); }
function getExpenses()    { return getData(STORAGE_KEYS.EXPENSES); }

/* -------------------------------------------------------------------------
   Format helpers
   ------------------------------------------------------------------------- */
function calculateAge(birthday) {
    if (!birthday) return '';
    const birth = new Date(birthday);
    const now = new Date();
    const totalMonths = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
    if (totalMonths < 12) return `${Math.max(totalMonths, 0)} 个月`;
    const y = Math.floor(totalMonths / 12);
    const m = totalMonths % 12;
    return m ? `${y} 岁 ${m} 个月` : `${y} 岁`;
}
function relativeDate(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const days = Math.floor((now - date) / 86400000);
    if (days === 0) return '今天';
    if (days === 1) return '昨天';
    if (days < 7)  return `${days} 天前`;
    return `${date.getMonth() + 1} 月 ${date.getDate()} 日`;
}
function formatDateTime(timestamp) {
    const d = new Date(timestamp);
    return `${d.getMonth() + 1} 月 ${d.getDate()} 日 · ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
function getTodayEyebrow() {
    const d = new Date();
    const weekdays = ['SUN','MON','TUE','WED','THU','FRI','SAT'];
    const months   = ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'];
    return `${weekdays[d.getDay()]} · ${months[d.getMonth()]} ${d.getDate()}`;
}
function escapeHtml(str) {
    if (!str) return '';
    return String(str)
        .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
        .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

/* -------------------------------------------------------------------------
   Toast & Modal
   ------------------------------------------------------------------------- */
let toastTimer = null;
function showToast(msg) {
    const toast = document.getElementById('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function openModal(html) {
    document.getElementById('modalContent').innerHTML = html;
    document.getElementById('modalOverlay').classList.add('show');
}
function closeModal(event) {
    // If called from overlay click, only close when clicking the overlay itself
    if (event && event.target !== event.currentTarget) return;
    document.getElementById('modalOverlay').classList.remove('show');
    uploadedImages = [];
}

/* -------------------------------------------------------------------------
   Page navigation
   ------------------------------------------------------------------------- */
function switchPage(page) {
    state.currentPage = page;
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

    document.getElementById(`${page}Page`)?.classList.add('active');
    document.querySelector(`.nav-item[data-page="${page}"]`)?.classList.add('active');

    // Update header
    const meta = PAGE_META[page] || PAGE_META.home;
    document.getElementById('pageTitle').textContent      = meta.title;
    document.getElementById('pageSubtitle').textContent   = meta.subtitle;
    document.getElementById('headerEyebrow').textContent  =
        page === 'home' ? getTodayEyebrow() : meta.eyebrow;

    // FAB visibility
    const fab = document.getElementById('fabBtn');
    fab.style.display = (page === 'home' || page === 'pets') ? 'flex' : 'none';

    // Filter button visibility (home only)
    const filterBtn = document.getElementById('filterBtn');
    filterBtn.style.display = page === 'home' ? 'flex' : 'none';
    if (page !== 'home') {
        document.getElementById('filterBar').style.display = 'none';
    }

    // Render
    if (page === 'home')        { renderRecords(); renderPetOptions(); }
    if (page === 'pets')        renderPets();
    if (page === 'collections') renderCollections();
    if (page === 'expenses')    renderExpenses();

    // Scroll to top
    window.scrollTo(0, 0);
}

function toggleFilter() {
    const bar = document.getElementById('filterBar');
    bar.style.display = bar.style.display === 'none' ? 'flex' : 'none';
}
function clearFilter() {
    state.filterPetId = '';
    state.filterDate = '';
    document.getElementById('filterPet').value = '';
    document.getElementById('filterDate').value = '';
    renderRecords();
}
function applyFilter() {
    state.filterPetId = document.getElementById('filterPet').value;
    state.filterDate  = document.getElementById('filterDate').value;
    renderRecords();
}
function renderPetOptions() {
    const pets = getPets();
    const sel = document.getElementById('filterPet');
    sel.innerHTML = '<option value="">全部</option>' +
        pets.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
}

/* -------------------------------------------------------------------------
   Records · Magazine-style timeline rendering
   ------------------------------------------------------------------------- */
function renderRecordImages(images) {
    if (!images || images.length === 0) return '';
    if (images.length === 1) {
        return `<div class="record-image-wrap"><img src="${images[0]}" alt=""></div>`;
    }
    let cls = 'count-many';
    if (images.length === 2) cls = 'count-2';
    else if (images.length === 3) cls = 'count-3';
    else if (images.length === 4) cls = 'count-4';
    const display = images.slice(0, images.length === 3 ? 3 : (images.length === 4 ? 4 : (images.length === 2 ? 2 : 6)));
    const more = images.length > display.length
        ? `<div class="record-image-more">+${images.length - display.length}</div>` : '';
    return `<div class="record-image-wrap" style="aspect-ratio:auto">
        <div class="record-image-grid ${cls}">
            ${display.map(img => `<img src="${img}" alt="">`).join('')}
        </div>
        ${more}
    </div>`;
}

function renderRecordCard(record, pets) {
    const recordPets = record.petIds.map(id => pets.find(p => p.id === id)).filter(Boolean);
    const userMood   = USER_MOODS.find(m => m.value === record.userMood);
    const petMood    = PET_MOODS.find(m => m.value === record.petMood);

    const petsLine = recordPets.length
        ? `<span class="record-pets-inline">${recordPets.map(p => escapeHtml(p.name)).join(' · ')}</span>`
        : '';

    const stickersHtml = record.stickers && record.stickers.length
        ? `<div class="record-stickers">${record.stickers.slice(0,3).map(s => `<span>${s}</span>`).join('')}</div>`
        : '';

    const imagesHtml = renderRecordImages(record.images);

    const moodChips = [
        userMood && `<span class="mood-chip">${userMood.emoji} ${userMood.label}</span>`,
        petMood  && `<span class="mood-chip">${petMood.emoji} ${petMood.label}</span>`
    ].filter(Boolean).join('');

    const tagsHtml = record.tags && record.tags.length
        ? record.tags.slice(0, 3).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')
        : '';

    const text = (record.text || '').trim();
    const textCls = text.length < 30 ? 'short' : '';
    const textHtml = text
        ? `<p class="record-text ${textCls}">${escapeHtml(text)}</p>`
        : '';

    const footerHtml = (moodChips || tagsHtml)
        ? `<div class="record-footer">${moodChips}${tagsHtml}</div>`
        : '';

    return `
        <article class="record-card" onclick="viewRecord('${record.id}')">
            ${imagesHtml ? `<div style="position:relative">${imagesHtml}${stickersHtml}</div>` : ''}
            <div class="record-body">
                <div class="record-meta">
                    <span>${relativeDate(record.createdAt)}</span>
                    ${petsLine ? '<span class="dot"></span>' : ''}
                    ${petsLine}
                </div>
                ${textHtml}
                ${footerHtml}
            </div>
        </article>
    `;
}

function renderRecords() {
    const records = getRecords();
    const pets    = getPets();
    let filtered  = [...records].sort((a,b) => b.createdAt - a.createdAt);

    if (state.filterPetId) {
        filtered = filtered.filter(r => r.petIds.includes(state.filterPetId));
    }
    if (state.filterDate) {
        filtered = filtered.filter(r => {
            const d = new Date(r.createdAt).toISOString().split('T')[0];
            return d === state.filterDate;
        });
    }

    const list  = document.getElementById('recordsList');
    const empty = document.getElementById('emptyRecords');
    if (filtered.length === 0) {
        list.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';
    list.innerHTML = filtered.map(r => renderRecordCard(r, pets)).join('');
}

/* -------------------------------------------------------------------------
   Pets list
   ------------------------------------------------------------------------- */
function renderPets() {
    const pets    = getPets();
    const records = getRecords();
    const list    = document.getElementById('petsList');
    const empty   = document.getElementById('emptyPets');

    if (pets.length === 0) {
        list.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';

    list.innerHTML = pets.map(pet => {
        const count   = records.filter(r => r.petIds.includes(pet.id)).length;
        const age     = calculateAge(pet.birthday);
        const breed   = pet.breed || (pet.gender === 'female' ? '女孩' : '男孩');
        const meta    = [breed, age].filter(Boolean);

        const avatar = pet.avatar
            ? `<img src="${pet.avatar}" alt="${escapeHtml(pet.name)}">`
            : `<span>${pet.name?.charAt(0) || '🐾'}</span>`;

        return `
            <div class="pet-card" onclick="viewPet('${pet.id}')">
                <div class="pet-avatar">${avatar}</div>
                <div class="pet-info">
                    <h3 class="pet-name">${escapeHtml(pet.name)}</h3>
                    <div class="pet-tags">
                        ${meta.map((m, i) => `${i > 0 ? '<span class="dot"></span>' : ''}<span>${escapeHtml(m)}</span>`).join('')}
                        ${count > 0 ? `<span class="dot"></span><span>${count} 条记录</span>` : ''}
                    </div>
                </div>
                <svg class="pet-arrow" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M9 6l6 6-6 6"/>
                </svg>
            </div>
        `;
    }).join('');
}

function viewPet(petId) {
    const pet = getPets().find(p => p.id === petId);
    if (!pet) return;
    state.currentPetId = petId;

    const records = getRecords().filter(r => r.petIds.includes(petId)).sort((a,b) => b.createdAt - a.createdAt);
    const allPets = getPets();
    const expenses = getExpenses();
    // expenses don't track pet directly, so just count records & expenses approximated by record count
    const totalSpend = expenses.reduce((s, e) => s + (e.amount || 0), 0);

    const avatar = pet.avatar
        ? `<img src="${pet.avatar}" alt="${escapeHtml(pet.name)}">`
        : `<span>${pet.name?.charAt(0) || '🐾'}</span>`;

    const meta = [
        pet.gender === 'female' ? '♀ 女孩' : '♂ 男孩',
        pet.breed,
        calculateAge(pet.birthday)
    ].filter(Boolean);

    const profile = `
        <button class="pet-profile-back" onclick="switchPage('pets')" aria-label="返回">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                <path d="M15 6l-6 6 6 6"/>
            </svg>
        </button>
        <div class="pet-profile">
            <div class="pet-profile-avatar">${avatar}</div>
            <h2 class="pet-profile-name">${escapeHtml(pet.name)}</h2>
            <div class="pet-profile-meta">
                ${meta.map((m, i) => `${i > 0 ? '<span class="dot"></span>' : ''}<span>${escapeHtml(m)}</span>`).join('')}
            </div>
            <div class="pet-profile-stats">
                <div class="pet-stat">
                    <span class="pet-stat-num">${records.length}</span>
                    <span class="pet-stat-label">Records</span>
                </div>
                <div class="pet-stat">
                    <span class="pet-stat-num">${pet.arrivalDate ? Math.max(0, Math.floor((Date.now() - new Date(pet.arrivalDate)) / 86400000)) : '—'}</span>
                    <span class="pet-stat-label">Days</span>
                </div>
            </div>
            <div class="pet-profile-actions">
                <button class="btn-secondary" onclick="editPet('${pet.id}')">编辑档案</button>
                <button class="btn-danger" onclick="deletePet('${pet.id}')">删除</button>
            </div>
        </div>
    `;

    document.getElementById('petProfile').innerHTML = profile;
    const recList = document.getElementById('petRecordsList');
    recList.innerHTML = records.length
        ? records.map(r => renderRecordCard(r, allPets)).join('')
        : `<div class="empty-state"><div class="empty-mark">·</div><h3>还没有记录</h3><p>点击右下角按钮，记录你和它的故事</p></div>`;

    // switch view
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('petDetailPage').classList.add('active');
    document.getElementById('pageTitle').textContent     = pet.name;
    document.getElementById('pageSubtitle').textContent  = '它的成长，由你写下';
    document.getElementById('headerEyebrow').textContent = 'Profile';
    document.getElementById('fabBtn').style.display      = 'flex';
    document.getElementById('filterBtn').style.display   = 'none';
    document.getElementById('filterBar').style.display   = 'none';
    window.scrollTo(0, 0);
}

/* -------------------------------------------------------------------------
   Pet · Add / Edit / Delete
   ------------------------------------------------------------------------- */
let petAvatarTemp = null;

function showAddPetModal(petId = null) {
    const pet = petId ? getPets().find(p => p.id === petId) : null;
    petAvatarTemp = pet?.avatar || null;

    openModal(`
        <div class="modal-header">
            <h2>${pet ? '编辑档案' : '添加伙伴'}</h2>
            <button class="modal-close" onclick="closeModal()" aria-label="关闭">×</button>
        </div>
        <div class="modal-body">
            <div class="avatar-uploader">
                <div class="avatar-uploader-circle" id="avatarCircle" onclick="document.getElementById('petAvatarInput').click()">
                    ${petAvatarTemp ? `<img src="${petAvatarTemp}" alt="">` : '+'}
                </div>
                <span class="avatar-uploader-label">上传头像</span>
                <input type="file" id="petAvatarInput" accept="image/*" style="display:none" onchange="handleAvatarUpload(event)">
            </div>
            <div class="form-group">
                <label>名字</label>
                <input type="text" id="petName" placeholder="给它一个名字" value="${escapeHtml(pet?.name || '')}">
            </div>
            <div class="form-group">
                <label>性别</label>
                <div class="chip-grid">
                    <div class="chip ${(!pet || pet.gender === 'male') ? 'selected' : ''}" data-gender="male" onclick="selectChip(this, '[data-gender]')">♂ 男孩</div>
                    <div class="chip ${pet?.gender === 'female' ? 'selected' : ''}" data-gender="female" onclick="selectChip(this, '[data-gender]')">♀ 女孩</div>
                </div>
            </div>
            <div class="form-group">
                <label>品种</label>
                <input type="text" id="petBreed" placeholder="如：柯基 / 布偶猫" value="${escapeHtml(pet?.breed || '')}">
            </div>
            <div class="form-group">
                <label>生日</label>
                <input type="date" id="petBirthday" value="${pet?.birthday || ''}">
            </div>
            <div class="form-group">
                <label>到家日期</label>
                <input type="date" id="petArrival" value="${pet?.arrivalDate || ''}">
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn-secondary" onclick="closeModal()">取消</button>
            <button class="btn-primary" onclick="savePet('${petId || ''}')">保存</button>
        </div>
    `);
}

function selectChip(el, selector) {
    el.parentElement.querySelectorAll(selector).forEach(c => c.classList.remove('selected'));
    el.classList.add('selected');
}

function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
        compressImage(ev.target.result, 400, dataUrl => {
            petAvatarTemp = dataUrl;
            document.getElementById('avatarCircle').innerHTML = `<img src="${dataUrl}" alt="">`;
        });
    };
    reader.readAsDataURL(file);
}

function compressImage(dataUrl, maxSize, callback) {
    const img = new Image();
    img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;
        if (width > height && width > maxSize) {
            height = (height * maxSize) / width;
            width = maxSize;
        } else if (height > maxSize) {
            width = (width * maxSize) / height;
            height = maxSize;
        }
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        callback(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.src = dataUrl;
}

function savePet(petId) {
    const name = document.getElementById('petName').value.trim();
    if (!name) { showToast('请输入名字'); return; }

    const genderEl = document.querySelector('[data-gender].selected');
    const data = {
        name,
        gender: genderEl?.dataset.gender || 'male',
        breed: document.getElementById('petBreed').value.trim(),
        birthday: document.getElementById('petBirthday').value,
        arrivalDate: document.getElementById('petArrival').value,
        avatar: petAvatarTemp
    };

    const pets = getPets();
    if (petId) {
        const idx = pets.findIndex(p => p.id === petId);
        if (idx >= 0) pets[idx] = { ...pets[idx], ...data };
    } else {
        pets.push({ id: generateId(), ...data });
    }
    setData(STORAGE_KEYS.PETS, pets);
    closeModal();
    showToast(petId ? '档案已更新' : '已添加伙伴');
    if (state.currentPage === 'petDetail' || document.getElementById('petDetailPage').classList.contains('active')) {
        if (petId) viewPet(petId); else switchPage('pets');
    } else {
        renderPets();
    }
}

function editPet(petId) { showAddPetModal(petId); }
function deletePet(petId) {
    if (!confirm('确定要删除这个宠物的档案吗？相关记录不会被删除，但将失去关联。')) return;
    setData(STORAGE_KEYS.PETS, getPets().filter(p => p.id !== petId));
    showToast('档案已删除');
    switchPage('pets');
}

/* -------------------------------------------------------------------------
   Records · Add / Edit
   ------------------------------------------------------------------------- */
function showCreateModal() {
    if (getPets().length === 0) {
        showToast('请先添加宠物');
        switchPage('pets');
        setTimeout(() => showAddPetModal(), 320);
        return;
    }
    uploadedImages = [];
    state.editingRecord = null;
    showRecordModal();
}

function showRecordModal(record = null) {
    state.editingRecord = record;
    if (record) uploadedImages = record.images ? [...record.images] : [];

    const pets = getPets();

    openModal(`
        <div class="modal-header">
            <h2>${record ? '编辑记录' : '记下此刻'}</h2>
            <button class="modal-close" onclick="closeModal()" aria-label="关闭">×</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>照片</label>
                <div class="image-upload-grid" id="imageUploadGrid"></div>
                <input type="file" id="recordImageInput" accept="image/*" multiple style="display:none" onchange="handleImageUpload(event)">
            </div>

            <div class="form-group">
                <label>这一刻</label>
                <textarea id="recordText" placeholder="写下你想留下的话…" maxlength="1000">${escapeHtml(record?.text || '')}</textarea>
            </div>

            <div class="form-group">
                <label>陪伴的伙伴</label>
                <div class="chip-grid" id="petsChips">
                    ${pets.map(p => `
                        <div class="chip chip-pet ${record?.petIds.includes(p.id) ? 'selected' : ''}" data-pet="${p.id}" onclick="this.classList.toggle('selected')">
                            <span class="pet-avatar-mini">${p.avatar ? `<img src="${p.avatar}" alt="">` : (p.name?.charAt(0) || '🐾')}</span>
                            <span>${escapeHtml(p.name)}</span>
                        </div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label>你的心情</label>
                <div class="chip-grid">
                    ${USER_MOODS.map(m => `
                        <div class="chip ${record?.userMood === m.value ? 'selected' : ''}" data-user-mood="${m.value}" onclick="selectChip(this, '[data-user-mood]')">${m.emoji} ${m.label}</div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label>它的心情</label>
                <div class="chip-grid">
                    ${PET_MOODS.map(m => `
                        <div class="chip ${record?.petMood === m.value ? 'selected' : ''}" data-pet-mood="${m.value}" onclick="selectChip(this, '[data-pet-mood]')">${m.emoji} ${m.label}</div>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label>装饰贴纸</label>
                <div class="sticker-grid" id="stickerGrid">
                    ${STICKERS.map(s => `
                        <button type="button" class="sticker-btn ${record?.stickers?.includes(s) ? 'selected' : ''}" data-sticker="${s}" onclick="this.classList.toggle('selected')">${s}</button>
                    `).join('')}
                </div>
            </div>

            <div class="form-group">
                <label>标签</label>
                <div class="tag-input-wrap">
                    <input type="text" id="tagInput" placeholder="按回车添加">
                    <button type="button" onclick="addTag()">添加</button>
                </div>
                <div class="tag-list" id="tagList"></div>
            </div>

            <div class="form-group">
                <label>地点</label>
                <input type="text" id="recordLocation" placeholder="（可选）" value="${escapeHtml(record?.location || '')}">
            </div>

            <div class="form-group">
                <label>健康状态</label>
                <div class="health-slider-wrap">
                    <div class="health-value"><span id="healthValue">${record?.healthStatus ?? 100}</span><span class="pct">%</span></div>
                    <input type="range" id="healthSlider" min="0" max="100" value="${record?.healthStatus ?? 100}" oninput="document.getElementById('healthValue').textContent = this.value">
                </div>
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn-secondary" onclick="closeModal()">取消</button>
            <button class="btn-primary" onclick="saveRecord()">${record ? '更新' : '发布'}</button>
        </div>
    `);

    // init tags
    currentTags = record?.tags ? [...record.tags] : [];
    renderTagList();
    renderImageUploadGrid();

    // tag input enter
    document.getElementById('tagInput').addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); addTag(); }
    });
}

let currentTags = [];
function renderTagList() {
    document.getElementById('tagList').innerHTML = currentTags.map((t, i) => `
        <span class="tag-pill">#${escapeHtml(t)}<button type="button" onclick="removeTag(${i})">×</button></span>
    `).join('');
}
function addTag() {
    const input = document.getElementById('tagInput');
    const v = input.value.trim();
    if (!v) return;
    if (currentTags.length >= 8) { showToast('最多 8 个标签'); return; }
    if (!currentTags.includes(v)) currentTags.push(v);
    input.value = '';
    renderTagList();
}
function removeTag(i) {
    currentTags.splice(i, 1);
    renderTagList();
}

function renderImageUploadGrid() {
    const grid = document.getElementById('imageUploadGrid');
    if (!grid) return;
    grid.innerHTML = uploadedImages.map((img, i) => `
        <div class="image-upload-item">
            <img src="${img}" alt="">
            <button class="remove" type="button" onclick="removeImage(${i})">×</button>
        </div>
    `).join('') + (uploadedImages.length < 9
        ? `<button class="image-upload-add" type="button" onclick="document.getElementById('recordImageInput').click()">+</button>`
        : '');
}
function removeImage(i) {
    uploadedImages.splice(i, 1);
    renderImageUploadGrid();
}
function handleImageUpload(e) {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    files.forEach(file => {
        if (uploadedImages.length >= 9) return;
        const reader = new FileReader();
        reader.onload = ev => {
            compressImage(ev.target.result, 1200, dataUrl => {
                uploadedImages.push(dataUrl);
                renderImageUploadGrid();
            });
        };
        reader.readAsDataURL(file);
    });
    e.target.value = '';
}

function saveRecord() {
    const petIds = Array.from(document.querySelectorAll('[data-pet].selected')).map(el => el.dataset.pet);
    if (petIds.length === 0) { showToast('请选择至少一个宠物'); return; }

    const userMood = document.querySelector('[data-user-mood].selected')?.dataset.userMood || '';
    const petMood  = document.querySelector('[data-pet-mood].selected')?.dataset.petMood   || '';
    const stickers = Array.from(document.querySelectorAll('[data-sticker].selected')).map(el => el.dataset.sticker);
    const text     = document.getElementById('recordText').value.trim();
    const location = document.getElementById('recordLocation').value.trim();
    const health   = parseInt(document.getElementById('healthSlider').value, 10);

    const records = getRecords();
    if (state.editingRecord) {
        const idx = records.findIndex(r => r.id === state.editingRecord.id);
        if (idx >= 0) {
            records[idx] = {
                ...records[idx],
                images: [...uploadedImages], text, petIds,
                userMood, petMood, stickers, tags: [...currentTags],
                location, healthStatus: health,
                updatedAt: Date.now()
            };
        }
    } else {
        records.push({
            id: generateId(),
            images: [...uploadedImages],
            text, petIds, userMood, petMood, stickers,
            tags: [...currentTags], location, healthStatus: health,
            expenseId: null,
            createdAt: Date.now(), updatedAt: Date.now()
        });
    }
    setData(STORAGE_KEYS.RECORDS, records);

    state.editingRecord = null;
    uploadedImages = [];
    currentTags = [];
    closeModal();
    showToast(state.editingRecord ? '记录已更新' : '已发布');

    // re-render current view
    if (document.getElementById('petDetailPage').classList.contains('active')) {
        viewPet(state.currentPetId);
    } else {
        renderRecords();
    }
}

/* -------------------------------------------------------------------------
   Record detail / edit / delete
   ------------------------------------------------------------------------- */
function viewRecord(recordId) {
    const record = getRecords().find(r => r.id === recordId);
    if (!record) return;
    const pets = getPets();
    const recordPets = record.petIds.map(id => pets.find(p => p.id === id)).filter(Boolean);
    const userMood = USER_MOODS.find(m => m.value === record.userMood);
    const petMood  = PET_MOODS.find(m => m.value === record.petMood);
    const collections = getCollections().filter(c => !c.recordIds.includes(recordId));

    const imagesHtml = record.images && record.images.length
        ? `<div style="display:flex; flex-direction:column; gap:8px; margin-bottom:24px;">
             ${record.images.map(img => `<img src="${img}" style="width:100%; border-radius:14px; display:block;" alt="">`).join('')}
           </div>` : '';

    let html = `
        <div class="modal-header">
            <h2>记录</h2>
            <button class="modal-close" onclick="closeModal()" aria-label="关闭">×</button>
        </div>
        <div class="modal-body">
            ${imagesHtml}
            ${record.text ? `<p style="font-family: var(--serif); font-size: 22px; line-height: 1.5; color: var(--ink); margin: 0 0 24px; letter-spacing: -0.005em;">${escapeHtml(record.text)}</p>` : ''}

            <div class="form-group">
                <label>陪伴的伙伴</label>
                <div style="display:flex; flex-wrap:wrap; gap:8px;">
                    ${recordPets.map(p => `<span class="mood-chip">🐾 ${escapeHtml(p.name)}</span>`).join('')}
                </div>
            </div>

            ${(userMood || petMood) ? `
                <div class="form-group">
                    <label>心情</label>
                    <div style="display:flex; flex-wrap:wrap; gap:8px;">
                        ${userMood ? `<span class="mood-chip">${userMood.emoji} ${userMood.label}</span>` : ''}
                        ${petMood  ? `<span class="mood-chip">${petMood.emoji} ${petMood.label}</span>`  : ''}
                    </div>
                </div>` : ''}

            ${record.tags?.length ? `
                <div class="form-group">
                    <label>标签</label>
                    <div style="display:flex; flex-wrap:wrap; gap:6px;">
                        ${record.tags.map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join('')}
                    </div>
                </div>` : ''}

            ${record.stickers?.length ? `
                <div class="form-group">
                    <label>装饰</label>
                    <div style="font-size:24px; letter-spacing:6px;">${record.stickers.join('')}</div>
                </div>` : ''}

            ${record.location ? `
                <div class="form-group">
                    <label>地点</label>
                    <p>${escapeHtml(record.location)}</p>
                </div>` : ''}

            ${typeof record.healthStatus === 'number' ? `
                <div class="form-group">
                    <label>健康状态</label>
                    <p>${record.healthStatus}%</p>
                </div>` : ''}

            <div class="form-group">
                <label>时间</label>
                <p>${formatDateTime(record.createdAt)}</p>
            </div>

            ${collections.length ? `
                <div class="form-group">
                    <label>添加到合集</label>
                    <div class="collection-selector">
                        ${collections.map(c => `
                            <div class="collection-option" onclick="addToCollection('${c.id}', '${recordId}')">${escapeHtml(c.name)}</div>
                        `).join('')}
                    </div>
                </div>` : ''}

            <div class="record-detail-actions">
                <button class="btn-secondary" onclick="editRecord('${record.id}')">编辑</button>
                <button class="btn-danger"   onclick="deleteRecord('${record.id}')">删除</button>
            </div>
        </div>
    `;
    openModal(html);
}

function editRecord(recordId) {
    const record = getRecords().find(r => r.id === recordId);
    if (record) showRecordModal(record);
}
function deleteRecord(recordId) {
    if (!confirm('确定要删除这条记录吗？此操作不可撤销。')) return;
    setData(STORAGE_KEYS.RECORDS, getRecords().filter(r => r.id !== recordId));
    const collections = getCollections();
    collections.forEach(c => { c.recordIds = c.recordIds.filter(id => id !== recordId); });
    setData(STORAGE_KEYS.COLLECTIONS, collections);
    closeModal();
    showToast('记录已删除');
    if (document.getElementById('petDetailPage').classList.contains('active')) {
        viewPet(state.currentPetId);
    } else {
        renderRecords();
    }
}

/* -------------------------------------------------------------------------
   Collections
   ------------------------------------------------------------------------- */
function renderCollections() {
    const collections = getCollections().sort((a, b) => b.createdAt - a.createdAt);
    const list  = document.getElementById('collectionsList');
    const empty = document.getElementById('emptyCollections');

    if (collections.length === 0) {
        list.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';

    list.innerHTML = collections.map(c => `
        <div class="collection-card" onclick="viewCollection('${c.id}')">
            <h3 class="collection-card-name">${escapeHtml(c.name)}</h3>
            <span class="collection-card-count">${c.recordIds.length} 条记忆 · ${relativeDate(c.createdAt)}</span>
        </div>
    `).join('');
}

function showAddCollectionModal() {
    openModal(`
        <div class="modal-header">
            <h2>新建合集</h2>
            <button class="modal-close" onclick="closeModal()">×</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>名称</label>
                <input type="text" id="collectionNameInput" placeholder="如：生病恢复记录 / 第一年">
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn-secondary" onclick="closeModal()">取消</button>
            <button class="btn-primary" onclick="saveCollection()">创建</button>
        </div>
    `);
}
function saveCollection() {
    const name = document.getElementById('collectionNameInput').value.trim();
    if (!name) { showToast('请输入名称'); return; }
    const collections = getCollections();
    collections.push({ id: generateId(), name, recordIds: [], createdAt: Date.now() });
    setData(STORAGE_KEYS.COLLECTIONS, collections);
    closeModal();
    showToast('合集已创建');
    renderCollections();
}

function viewCollection(collectionId) {
    const collection = getCollections().find(c => c.id === collectionId);
    if (!collection) return;
    state.currentCollectionId = collectionId;

    const records = getRecords().filter(r => collection.recordIds.includes(r.id))
                                .sort((a, b) => b.createdAt - a.createdAt);
    const pets = getPets();

    document.getElementById('collectionHeader').innerHTML = `
        <div style="position:relative; padding-top: 8px;">
            <button class="pet-profile-back" onclick="switchPage('collections')" aria-label="返回" style="position:relative; top:auto; left:auto; margin-bottom:16px;">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M15 6l-6 6 6 6"/>
                </svg>
            </button>
            <div class="collection-detail-header">
                <h2>${escapeHtml(collection.name)}</h2>
                <div class="collection-detail-meta">${records.length} 条记忆 · 创建于 ${relativeDate(collection.createdAt)}</div>
                <div style="margin-top:16px;">
                    <button class="btn-danger" onclick="deleteCollection('${collection.id}')" style="font-size:12px; padding: 8px 14px;">删除合集</button>
                </div>
            </div>
        </div>
    `;
    document.getElementById('collectionRecordsList').innerHTML = records.length
        ? records.map(r => renderRecordCard(r, pets)).join('')
        : `<div class="empty-state"><div class="empty-mark">·</div><h3>合集是空的</h3><p>从记录中选择"添加到合集"</p></div>`;

    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('collectionDetailPage').classList.add('active');
    document.getElementById('pageTitle').textContent     = collection.name;
    document.getElementById('pageSubtitle').textContent  = '一组被珍藏的记忆';
    document.getElementById('headerEyebrow').textContent = 'Collection';
    document.getElementById('fabBtn').style.display      = 'none';
    document.getElementById('filterBtn').style.display   = 'none';
    document.getElementById('filterBar').style.display   = 'none';
    window.scrollTo(0, 0);
}

function deleteCollection(collectionId) {
    if (!confirm('确定要删除这个合集吗？记录本身不会被删除。')) return;
    setData(STORAGE_KEYS.COLLECTIONS, getCollections().filter(c => c.id !== collectionId));
    showToast('合集已删除');
    switchPage('collections');
}

function addToCollection(collectionId, recordId) {
    const collections = getCollections();
    const c = collections.find(c => c.id === collectionId);
    if (c && !c.recordIds.includes(recordId)) {
        c.recordIds.push(recordId);
        setData(STORAGE_KEYS.COLLECTIONS, collections);
        showToast('已添加到合集');
        closeModal();
    }
}

/* -------------------------------------------------------------------------
   Expenses
   ------------------------------------------------------------------------- */
function renderExpenses() {
    const expenses = getExpenses().sort((a, b) => new Date(b.date) - new Date(a.date));
    const now = new Date();
    const monthExp = expenses
        .filter(e => {
            const d = new Date(e.date);
            return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
        })
        .reduce((s, e) => s + (e.amount || 0), 0);
    const totalExp = expenses.reduce((s, e) => s + (e.amount || 0), 0);

    document.getElementById('monthExpense').textContent = monthExp.toFixed(monthExp % 1 === 0 ? 0 : 2);
    document.getElementById('totalExpense').textContent = `¥${totalExp.toFixed(totalExp % 1 === 0 ? 0 : 2)}`;

    const list  = document.getElementById('expensesList');
    const empty = document.getElementById('emptyExpenses');
    if (expenses.length === 0) {
        list.innerHTML = '';
        empty.style.display = 'block';
        return;
    }
    empty.style.display = 'none';

    list.innerHTML = expenses.map(e => {
        const cat = EXPENSE_CATEGORIES.find(c => c.value === e.category) || EXPENSE_CATEGORIES[3];
        return `
            <div class="expense-row" onclick="confirmDeleteExpense('${e.id}')">
                <div class="expense-icon">${cat.icon}</div>
                <div class="expense-info">
                    <div class="expense-desc">${escapeHtml(e.description) || cat.label}</div>
                    <div class="expense-date">${cat.label} · ${e.date}</div>
                </div>
                <div class="expense-amount">¥${e.amount.toFixed(e.amount % 1 === 0 ? 0 : 2)}</div>
            </div>
        `;
    }).join('');
}

function showAddExpenseModal() {
    openModal(`
        <div class="modal-header">
            <h2>记一笔</h2>
            <button class="modal-close" onclick="closeModal()">×</button>
        </div>
        <div class="modal-body">
            <div class="form-group">
                <label>金额</label>
                <input type="number" id="expenseAmount" placeholder="0.00" step="0.01" inputmode="decimal">
            </div>
            <div class="form-group">
                <label>类别</label>
                <div class="chip-grid">
                    ${EXPENSE_CATEGORIES.map((c, i) => `
                        <div class="chip ${i === 0 ? 'selected' : ''}" data-cat="${c.value}" onclick="selectChip(this, '[data-cat]')">${c.icon} ${c.label}</div>
                    `).join('')}
                </div>
            </div>
            <div class="form-group">
                <label>描述</label>
                <input type="text" id="expenseDesc" placeholder="如：狗粮、年度疫苗">
            </div>
            <div class="form-group">
                <label>日期</label>
                <input type="date" id="expenseDate" value="${new Date().toISOString().split('T')[0]}">
            </div>
        </div>
        <div class="modal-footer">
            <button class="btn-secondary" onclick="closeModal()">取消</button>
            <button class="btn-primary" onclick="saveExpense()">保存</button>
        </div>
    `);
    setTimeout(() => document.getElementById('expenseAmount')?.focus(), 100);
}

function saveExpense() {
    const amount = parseFloat(document.getElementById('expenseAmount').value);
    if (!amount || amount <= 0) { showToast('请输入有效金额'); return; }
    const expenses = getExpenses();
    expenses.push({
        id: generateId(),
        amount,
        category: document.querySelector('[data-cat].selected')?.dataset.cat || 'other',
        description: document.getElementById('expenseDesc').value.trim(),
        date: document.getElementById('expenseDate').value,
        recordId: null
    });
    setData(STORAGE_KEYS.EXPENSES, expenses);
    closeModal();
    showToast('已记一笔');
    renderExpenses();
}

function confirmDeleteExpense(id) {
    if (!confirm('删除这笔开销？')) return;
    setData(STORAGE_KEYS.EXPENSES, getExpenses().filter(e => e.id !== id));
    showToast('已删除');
    renderExpenses();
}

/* -------------------------------------------------------------------------
   Init
   ------------------------------------------------------------------------- */
function init() {
    // Seed demo data on first run (only if completely empty)
    if (getPets().length === 0 && getRecords().length === 0) {
        seedDemoData();
    }
    renderPetOptions();
    switchPage('home');
}

function seedDemoData() {
    const petId1 = generateId();
    const petId2 = generateId();
    const pets = [
        {
            id: petId1, name: '小桃', gender: 'female', breed: '布偶猫',
            birthday: '2023-05-12', arrivalDate: '2023-08-01', avatar: null
        },
        {
            id: petId2, name: 'Mochi', gender: 'male', breed: '柯基',
            birthday: '2022-11-03', arrivalDate: '2023-01-15', avatar: null
        }
    ];
    setData(STORAGE_KEYS.PETS, pets);

    const now = Date.now();
    const records = [
        {
            id: generateId(), images: [], text: '今天小桃终于愿意让我抱了，趴在我胳膊上呼噜了好久。这一刻，所有等待都值得。',
            petIds: [petId1], userMood: 'blessed', petMood: 'sleepy',
            tags: ['第一次抱抱'], stickers: ['💖','✨'], location: '', healthStatus: 100,
            expenseId: null, createdAt: now - 2 * 86400000, updatedAt: now - 2 * 86400000
        },
        {
            id: generateId(), images: [], text: 'Mochi 第一次见到雪，先是僵在原地，然后一头扎进雪堆里。',
            petIds: [petId2], userMood: 'happy', petMood: 'excited',
            tags: ['第一次见雪','冬日'], stickers: ['🌟'], location: '小区花园', healthStatus: 100,
            expenseId: null, createdAt: now - 7 * 86400000, updatedAt: now - 7 * 86400000
        }
    ];
    setData(STORAGE_KEYS.RECORDS, records);
}

document.addEventListener('DOMContentLoaded', init);
