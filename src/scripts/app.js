        // ===========================
        // KONSTANTA & DATA CONTOH
        // ===========================
        const STORAGE_KEY = 'jadwal_upload_pendapatan_2027_v1';
        const MONTH_NAMES = [
            'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
            'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
        ];
        const LEGACY_SAMPLE_IDS = new Set(['sample-1', 'sample-2', 'sample-3', 'sample-4', 'sample-5']);

        const STATUS_STYLES = {
            'Ide': {
                badge: 'bg-zinc-800/90 text-zinc-300 border-zinc-700',
                dot: 'bg-zinc-400'
            },
            'Render Blender': {
                badge: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
                dot: 'bg-violet-400'
            },
            'Edit & Thumbnail': {
                badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
                dot: 'bg-sky-400'
            },
            'Siap Upload': {
                badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
                dot: 'bg-amber-400'
            },
            'Sudah Tayang': {
                badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
                dot: 'bg-emerald-400'
            }
        };

        // ===========================
        // STATE APLIKASI
        // ===========================
        let entries = [];
        let currentYear = 2027;
        let currentMonth = 0; // 0 = Januari
        let currentView = 'calendar'; // 'calendar' | 'table'
        let summaryScope = 'month'; // 'month' | 'all'
        let toastTimer = null;
        let confirmCallback = null;
        let confirmAltCallback = null;

        // ===========================
        // REFERENSI DOM
        // ===========================
        const statsBar = document.getElementById('statsBar');
        const channelSummaryGrid = document.getElementById('channelSummaryGrid');
        const channelSummaryScopeHint = document.getElementById('channelSummaryScopeHint');
        const summaryScopeMonthBtn = document.getElementById('summaryScopeMonthBtn');
        const summaryScopeAllBtn = document.getElementById('summaryScopeAllBtn');

        const currentMonthLabel = document.getElementById('currentMonthLabel');
        const viewCalendarBtn = document.getElementById('viewCalendarBtn');
        const viewTableBtn = document.getElementById('viewTableBtn');
        const calendarViewContainer = document.getElementById('calendarViewContainer');
        const calendarGrid = document.getElementById('calendarGrid');
        const tableViewContainer = document.getElementById('tableViewContainer');
        const tableBody = document.getElementById('tableBody');
        const tableCount = document.getElementById('tableCount');
        const tableScopeLabel = document.getElementById('tableScopeLabel');
        const tableShowAllMonths = document.getElementById('tableShowAllMonths');
        const tableSort = document.getElementById('tableSort');
        const tableEmptyState = document.getElementById('tableEmptyState');

        const searchInput = document.getElementById('searchInput');
        const clearSearchBtn = document.getElementById('clearSearchBtn');
        const filterChannel = document.getElementById('filterChannel');
        const filterStatus = document.getElementById('filterStatus');
        const filterRevenue = document.getElementById('filterRevenue');
        const resetFiltersBtn = document.getElementById('resetFiltersBtn');
        const channelSuggestions = document.getElementById('channelSuggestions');

        // Modal Form
        const entryModal = document.getElementById('entryModal');
        const modalTitle = document.getElementById('modalTitle');
        const entryForm = document.getElementById('entryForm');
        const entryIdInput = document.getElementById('entryId');
        const entryTitleInput = document.getElementById('entryTitle');
        const entryDateInput = document.getElementById('entryDate');
        const entryRevenueInput = document.getElementById('entryRevenue');
        const entryChannelInput = document.getElementById('entryChannel');
        const entryStatusInput = document.getElementById('entryStatus');
        const entryResourceInput = document.getElementById('entryResource');
        const entryResourceMeta = document.getElementById('entryResourceMeta');
        const entryResourceActionContainer = document.getElementById('entryResourceActionContainer');
        const entryRevUpdatedMeta = document.getElementById('entryRevUpdatedMeta');
        const entryNotesInput = document.getElementById('entryNotes');
        const deleteEntryBtn = document.getElementById('deleteEntryBtn');
        const duplicateWarning = document.getElementById('duplicateWarning');
        const duplicateWarningText = document.getElementById('duplicateWarningText');

        // Modal Quick Revenue
        const quickRevenueModal = document.getElementById('quickRevenueModal');
        const quickRevenueForm = document.getElementById('quickRevenueForm');
        const quickRevId = document.getElementById('quickRevId');
        const quickRevTitle = document.getElementById('quickRevTitle');
        const quickRevDate = document.getElementById('quickRevDate');
        const quickRevLastUpdated = document.getElementById('quickRevLastUpdated');
        const quickRevAmount = document.getElementById('quickRevAmount');
        const quickRevHistoryBox = document.getElementById('quickRevHistoryBox');
        const quickRevHistoryList = document.getElementById('quickRevHistoryList');

        // Modal Confirm
        const confirmModal = document.getElementById('confirmModal');
        const confirmTitle = document.getElementById('confirmTitle');
        const confirmMessage = document.getElementById('confirmMessage');
        const confirmCancelBtn = document.getElementById('confirmCancelBtn');
        const confirmAltBtn = document.getElementById('confirmAltBtn');
        const confirmOkBtn = document.getElementById('confirmOkBtn');

        // ===========================
        // UTILITAS
        // ===========================
        function generateId() {
            return 'vid-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
        }

        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function formatRupiah(num) {
            const val = Math.round(Number(num) || 0);
            return 'Rp ' + val.toLocaleString('id-ID');
        }

        function formatDateISO(year, monthIndex, day) {
            return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        }

        function formatDateReadable(isoDate) {
            if (!isoDate) return '-';
            const [y, m, d] = isoDate.split('-').map(Number);
            if (!y || !m || !d) return isoDate;
            return `${d} ${MONTH_NAMES[m - 1]} ${y}`;
        }

        function formatTimestampShort(isoStr) {
            if (!isoStr) return '';
            const d = new Date(isoStr);
            if (isNaN(d.getTime())) return '';
            return `${d.getDate()} ${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`;
        }

        function formatTimestampFull(isoStr) {
            if (!isoStr) return '';
            const d = new Date(isoStr);
            if (isNaN(d.getTime())) return '';
            const hh = String(d.getHours()).padStart(2, '0');
            const mm = String(d.getMinutes()).padStart(2, '0');
            return `${formatTimestampShort(isoStr)}, ${hh}:${mm}`;
        }

        function isHttpUrl(str) {
            return /^https?:\/\/\S+/i.test(String(str || '').trim());
        }

        function showToast(message, type = 'success') {
            const toast = document.getElementById('toast');
            const msg = document.getElementById('toastMessage');
            const dot = document.getElementById('toastDot');
            msg.textContent = message;
            dot.className = 'w-2 h-2 rounded-full ' + (type === 'error' ? 'bg-rose-400' : 'bg-emerald-400');
            toast.className = `fixed bottom-5 right-5 z-[60] px-4 py-2.5 rounded-xl bg-zinc-900 border ${type === 'error' ? 'border-rose-500/40' : 'border-emerald-500/40'} text-xs font-semibold text-zinc-100 shadow-2xl flex items-center gap-2 animate-fade-in`;
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(() => toast.classList.add('hidden'), 2800);
        }

        function copyTextToClipboard(text) {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.focus();
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                showToast('Path file berhasil disalin ke clipboard!');
            } catch (err) {
                showToast('Gagal menyalin path file.', 'error');
            }
        }

        function buildResourceActionHtml(resource, compact = false) {
            const val = String(resource || '').trim();
            if (!val) return '';
            const cls = compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-[11px]';
            if (isHttpUrl(val)) {
                return `<a href="${escapeHtml(val)}" target="_blank" rel="noopener noreferrer" data-stop-prop="true" class="inline-flex items-center gap-1 ${cls} rounded-md bg-sky-500/15 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 font-medium transition" title="Buka tautan: ${escapeHtml(val)}">🔗 Link</a>`;
            }
            return `<button type="button" data-copy-path="${escapeHtml(val)}" class="inline-flex items-center gap-1 ${cls} rounded-md bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700 font-medium transition" title="Salin path lokal: ${escapeHtml(val)}">📋 Path</button>`;
        }

        function normalizeEntry(item) {
            return {
                id: item.id || generateId(),
                date: String(item.date || ''),
                title: String(item.title || 'Tanpa Judul').trim(),
                channel: item.channel ? String(item.channel).trim() : '',
                status: STATUS_STYLES[item.status] ? item.status : 'Ide',
                revenue: Math.max(0, Math.round(Number(item.revenue) || 0)),
                resource: item.resource ? String(item.resource).trim() : '',
                notes: item.notes ? String(item.notes).trim() : '',
                revenueUpdatedAt: item.revenueUpdatedAt || null,
                revenueHistory: Array.isArray(item.revenueHistory) ? item.revenueHistory : []
            };
        }

        // ===========================
        // PENYIMPANAN LOKAL
        // ===========================
        function loadEntries() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw === null) {
                    entries = [];
                    saveEntries();
                } else {
                    const parsed = JSON.parse(raw);
                    entries = Array.isArray(parsed)
                        ? parsed.map(normalizeEntry).filter(item => !LEGACY_SAMPLE_IDS.has(item.id))
                        : [];
                    if (Array.isArray(parsed) && parsed.length !== entries.length) saveEntries();
                }
            } catch (err) {
                entries = [];
                showToast('Gagal membaca LocalStorage.', 'error');
            }
        }

        function saveEntries() {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
            } catch (err) {
                showToast('Gagal menyimpan data ke browser.', 'error');
            }
        }

        // ===========================
        // FILTER & AUTOCOMPLETE
        // ===========================
        function syncChannelOptions() {
            const uniqueChannels = [...new Set(entries.map(e => e.channel).filter(Boolean))].sort((a, b) => a.localeCompare(b));
            const prevVal = filterChannel.value;

            filterChannel.innerHTML = `<option value="Semua">Semua Channel</option>` +
                uniqueChannels.map(ch => `<option value="${escapeHtml(ch)}">${escapeHtml(ch)}</option>`).join('');

            if (uniqueChannels.includes(prevVal)) {
                filterChannel.value = prevVal;
            } else {
                filterChannel.value = 'Semua';
            }

            channelSuggestions.innerHTML = uniqueChannels
                .map(ch => `<option value="${escapeHtml(ch)}"></option>`)
                .join('');
        }

        function getFilteredEntries() {
            const q = searchInput.value.trim().toLowerCase();
            const ch = filterChannel.value;
            const st = filterStatus.value;
            const rv = filterRevenue.value;

            return entries.filter(item => {
                if (q) {
                    const matchTitle = item.title.toLowerCase().includes(q);
                    const matchNotes = item.notes.toLowerCase().includes(q);
                    const matchChannel = item.channel.toLowerCase().includes(q);
                    if (!matchTitle && !matchNotes && !matchChannel) return false;
                }
                if (ch !== 'Semua' && item.channel !== ch) return false;
                if (st !== 'Semua' && item.status !== st) return false;
                if (rv === 'ada' && (item.revenue || 0) <= 0) return false;
                if (rv === 'belum' && (item.revenue || 0) > 0) return false;
                return true;
            });
        }

        function updateResetFilterButton() {
            const isFiltered = searchInput.value.trim() !== '' ||
                filterChannel.value !== 'Semua' ||
                filterStatus.value !== 'Semua' ||
                filterRevenue.value !== 'Semua';
            resetFiltersBtn.disabled = !isFiltered;
            clearSearchBtn.classList.toggle('hidden', searchInput.value === '');
        }

        // ===========================
        // RENDERING
        // ===========================
        function renderAll() {
            syncChannelOptions();
            currentMonthLabel.textContent = `${MONTH_NAMES[currentMonth]} ${currentYear}`;
            updateResetFilterButton();
            renderStats();
            renderChannelSummary();
            if (currentView === 'calendar') {
                renderCalendar();
            } else {
                renderTable();
            }
        }

        function renderStats() {
            const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
            const monthItems = entries.filter(e => e.date.startsWith(monthPrefix));

            const monthRevenue = monthItems.reduce((sum, e) => sum + (e.revenue || 0), 0);
            const totalRevenue = entries.reduce((sum, e) => sum + (e.revenue || 0), 0);

            const publishedCount = entries.filter(e => e.status === 'Sudah Tayang').length;
            const scheduledCount = entries.length;

            const revenueItems = entries.filter(e => (e.revenue || 0) > 0);
            const avgRevenue = revenueItems.length > 0 ? Math.round(totalRevenue / revenueItems.length) : 0;

            statsBar.innerHTML = `
                <div class="bg-gradient-to-br from-emerald-950/70 to-zinc-900 border border-emerald-500/30 rounded-2xl p-4">
                    <p class="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">Pendapatan Bulan Ini</p>
                    <p class="text-xl sm:text-2xl font-extrabold text-white mt-1">${formatRupiah(monthRevenue)}</p>
                    <p class="text-[11px] text-zinc-400 mt-1">${MONTH_NAMES[currentMonth]} ${currentYear} &bull; ${monthItems.length} video</p>
                </div>
                <div class="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4">
                    <p class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Total Pendapatan Keseluruhan</p>
                    <p class="text-xl sm:text-2xl font-extrabold text-emerald-400 mt-1">${formatRupiah(totalRevenue)}</p>
                    <p class="text-[11px] text-zinc-500 mt-1">Dari ${revenueItems.length} video berpenghasilan</p>
                </div>
                <div class="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4">
                    <p class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Video Tayang / Terjadwal</p>
                    <p class="text-xl sm:text-2xl font-extrabold text-white mt-1">${publishedCount} <span class="text-zinc-500 font-semibold text-base">/ ${scheduledCount}</span></p>
                    <p class="text-[11px] text-zinc-500 mt-1">Sudah tayang dari total jadwal</p>
                </div>
                <div class="bg-zinc-900/80 border border-zinc-800 rounded-2xl p-4">
                    <p class="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">Rata-rata per Video</p>
                    <p class="text-xl sm:text-2xl font-extrabold text-sky-400 mt-1">${formatRupiah(avgRevenue)}</p>
                    <p class="text-[11px] text-zinc-500 mt-1">Hanya video dengan hasil &gt; Rp 0</p>
                </div>
            `;
        }

        function renderChannelSummary() {
            const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
            const sourceItems = summaryScope === 'month'
                ? entries.filter(e => e.date.startsWith(monthPrefix))
                : entries;

            channelSummaryScopeHint.textContent = summaryScope === 'month'
                ? `(${MONTH_NAMES[currentMonth]} ${currentYear})`
                : '(Semua Bulan)';

            const map = {};
            sourceItems.forEach(item => {
                const key = item.channel ? item.channel.trim() : 'Tanpa Channel';
                if (!map[key]) {
                    map[key] = { name: key, rawChannel: item.channel || '', count: 0, revenue: 0 };
                }
                map[key].count += 1;
                map[key].revenue += (item.revenue || 0);
            });

            const list = Object.values(map).sort((a, b) => (b.revenue - a.revenue) || (b.count - a.count));

            if (list.length === 0) {
                channelSummaryGrid.innerHTML = `<p class="text-xs text-zinc-500 col-span-full py-1">Belum ada data video untuk periode ini.</p>`;
                return;
            }

            channelSummaryGrid.innerHTML = list.map(ch => {
                const isActive = ch.rawChannel && filterChannel.value === ch.rawChannel;
                return `
                    <button
                        type="button"
                        data-summary-channel="${escapeHtml(ch.rawChannel)}"
                        class="text-left p-3 rounded-xl border transition flex items-center justify-between gap-2 ${
                            isActive
                                ? 'bg-emerald-950/50 border-emerald-500/60 ring-1 ring-emerald-500/30'
                                : 'bg-zinc-950/60 hover:bg-zinc-800/70 border-zinc-800/90'
                        }"
                        title="${ch.rawChannel ? 'Klik untuk filter channel ini' : 'Video tanpa nama channel'}"
                    >
                        <div class="min-w-0">
                            <p class="text-xs font-bold text-zinc-100 truncate">${escapeHtml(ch.name)}</p>
                            <p class="text-[11px] text-zinc-500 mt-0.5">${ch.count} video</p>
                        </div>
                        <span class="text-xs sm:text-sm font-extrabold ${ch.revenue > 0 ? 'text-emerald-400' : 'text-zinc-500'} whitespace-nowrap">
                            ${formatRupiah(ch.revenue)}
                        </span>
                    </button>
                `;
            }).join('');
        }

        function renderCalendar() {
            const filtered = getFilteredEntries();
            const firstDay = new Date(currentYear, currentMonth, 1);
            const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
            // Konversi Minggu=0..Sabtu=6 menjadi Senin=0..Minggu=6
            const startOffset = (firstDay.getDay() + 6) % 7;
            const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

            let html = '';
            for (let i = 0; i < totalCells; i++) {
                const dayNum = i - startOffset + 1;
                if (dayNum < 1 || dayNum > daysInMonth) {
                    html += `<div class="min-h-[110px] sm:min-h-[130px] bg-zinc-950/50 p-1.5"></div>`;
                    continue;
                }

                const dateStr = formatDateISO(currentYear, currentMonth, dayNum);
                const dayItems = filtered.filter(e => e.date === dateStr);
                const dayRevTotal = dayItems.reduce((sum, e) => sum + (e.revenue || 0), 0);

                const cardsHtml = dayItems.map(item => {
                    const st = STATUS_STYLES[item.status] || STATUS_STYLES['Ide'];
                    const hasRev = (item.revenue || 0) > 0;
                    return `
                        <div
                            data-edit-id="${escapeHtml(item.id)}"
                            class="group p-1.5 rounded-lg bg-zinc-900/95 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-600 cursor-pointer transition space-y-1"
                        >
                            <div class="flex items-start justify-between gap-1">
                                <span class="w-1.5 h-1.5 rounded-full ${st.dot} mt-1.5 shrink-0" title="${escapeHtml(item.status)}"></span>
                                <p class="text-[11px] font-bold text-white leading-tight line-clamp-2 flex-1">${escapeHtml(item.title)}</p>
                            </div>
                            ${item.channel ? `<p class="text-[10px] text-zinc-400 truncate pl-2.5">${escapeHtml(item.channel)}</p>` : ''}
                            <div class="flex items-center justify-between gap-1 pt-0.5 pl-2.5">
                                <button
                                    type="button"
                                    data-quick-rev-id="${escapeHtml(item.id)}"
                                    class="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold transition ${
                                        hasRev
                                            ? 'bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300'
                                            : 'bg-zinc-950 hover:bg-emerald-600/30 text-zinc-400 hover:text-emerald-300 border border-zinc-700/80'
                                    }"
                                    title="${item.revenueUpdatedAt ? 'Terakhir update: ' + formatTimestampFull(item.revenueUpdatedAt) : 'Klik untuk update pendapatan cepat'}"
                                >
                                    ${hasRev ? formatRupiah(item.revenue) : '+ Rp'}
                                </button>
                                ${item.resource ? buildResourceActionHtml(item.resource, true) : ''}
                            </div>
                        </div>
                    `;
                }).join('');

                html += `
                    <div data-add-date="${dateStr}" class="min-h-[115px] sm:min-h-[135px] p-1.5 sm:p-2 bg-zinc-950/30 hover:bg-zinc-900/50 transition flex flex-col gap-1.5 group/cell">
                        <div class="flex items-center justify-between gap-1">
                            <span class="text-xs font-bold text-zinc-400 group-hover/cell:text-white transition">${dayNum}</span>
                            <div class="flex items-center gap-1">
                                ${dayRevTotal > 0 ? `<span class="hidden sm:inline text-[9px] font-bold text-emerald-400/90">${formatRupiah(dayRevTotal)}</span>` : ''}
                                <button
                                    type="button"
                                    data-add-date-btn="${dateStr}"
                                    class="w-5 h-5 rounded-md bg-zinc-800/80 hover:bg-emerald-600 text-zinc-400 hover:text-white text-xs font-bold flex items-center justify-center opacity-0 group-hover/cell:opacity-100 focus:opacity-100 transition"
                                    title="Tambah video tanggal ${formatDateReadable(dateStr)}"
                                >+</button>
                            </div>
                        </div>
                        <div class="space-y-1.5 flex-1">
                            ${cardsHtml}
                        </div>
                    </div>
                `;
            }

            calendarGrid.innerHTML = html;
        }

        function renderTable() {
            const showAll = tableShowAllMonths.checked;
            const monthPrefix = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}`;
            let list = getFilteredEntries();

            if (!showAll) {
                list = list.filter(e => e.date.startsWith(monthPrefix));
            }

            const sortMode = tableSort.value;
            list.sort((a, b) => {
                if (sortMode === 'date-desc') return b.date.localeCompare(a.date);
                if (sortMode === 'date-asc') return a.date.localeCompare(b.date);
                if (sortMode === 'rev-desc') return (b.revenue || 0) - (a.revenue || 0);
                if (sortMode === 'title-asc') return a.title.localeCompare(b.title);
                return 0;
            });

            tableCount.textContent = list.length;
            tableScopeLabel.textContent = showAll ? 'Semua bulan' : `${MONTH_NAMES[currentMonth]} ${currentYear}`;

            if (list.length === 0) {
                tableBody.innerHTML = '';
                tableEmptyState.classList.remove('hidden');
                return;
            }
            tableEmptyState.classList.add('hidden');

            tableBody.innerHTML = list.map(item => {
                const st = STATUS_STYLES[item.status] || STATUS_STYLES['Ide'];
                const hasRev = (item.revenue || 0) > 0;
                return `
                    <tr class="hover:bg-zinc-800/40 transition">
                        <td class="py-3 px-4 whitespace-nowrap text-xs font-medium text-zinc-300">
                            ${formatDateReadable(item.date)}
                        </td>
                        <td class="py-3 px-4">
                            <div class="font-bold text-white text-sm leading-snug">${escapeHtml(item.title)}</div>
                            <div class="flex flex-wrap items-center gap-2 mt-1">
                                ${item.resource ? buildResourceActionHtml(item.resource, true) : ''}
                                ${item.notes ? `<span class="text-xs text-zinc-500 truncate max-w-xs">${escapeHtml(item.notes)}</span>` : ''}
                            </div>
                        </td>
                        <td class="py-3 px-4 whitespace-nowrap text-xs text-zinc-300">
                            ${item.channel ? `<span class="px-2 py-0.5 rounded-md bg-zinc-800 border border-zinc-700/80">${escapeHtml(item.channel)}</span>` : '<span class="text-zinc-600">-</span>'}
                        </td>
                        <td class="py-3 px-4 whitespace-nowrap">
                            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${st.badge}">
                                <span class="w-1.5 h-1.5 rounded-full ${st.dot}"></span>
                                ${escapeHtml(item.status)}
                            </span>
                        </td>
                        <td class="py-3 px-4 whitespace-nowrap">
                            <button
                                type="button"
                                data-quick-rev-id="${escapeHtml(item.id)}"
                                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                                    hasRev
                                        ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30'
                                        : 'bg-zinc-800 hover:bg-emerald-600/20 text-zinc-400 hover:text-emerald-300 border border-zinc-700'
                                }"
                                title="Klik untuk update pendapatan cepat"
                            >
                                ${hasRev ? formatRupiah(item.revenue) : 'Rp 0 (+ Update)'}
                            </button>
                            ${item.revenueUpdatedAt ? `<div class="text-[10px] text-zinc-500 mt-1">Update: ${formatTimestampShort(item.revenueUpdatedAt)}</div>` : ''}
                        </td>
                        <td class="py-3 px-4 whitespace-nowrap text-right">
                            <div class="inline-flex items-center gap-1.5">
                                <button type="button" data-edit-id="${escapeHtml(item.id)}" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 transition">Edit</button>
                                <button type="button" data-delete-id="${escapeHtml(item.id)}" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-zinc-900 hover:bg-rose-950/70 text-rose-400 border border-zinc-800 hover:border-rose-800/60 transition">Hapus</button>
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');
        }

        // ===========================
        // DETEKSI DUPLIKAT JUDUL
        // ===========================
        function checkDuplicateTitle() {
            const title = entryTitleInput.value.trim().toLowerCase();
            const editingId = entryIdInput.value;
            if (title.length < 3) {
                duplicateWarning.classList.add('hidden');
                return;
            }
            const dup = entries.find(e => {
                if (e.id === editingId) return false;
                const existing = e.title.toLowerCase();
                return existing === title || (title.length >= 5 && (existing.includes(title) || title.includes(existing)));
            });
            if (dup) {
                duplicateWarningText.innerHTML = `Mirip dengan video <strong>"${escapeHtml(dup.title)}"</strong> (${formatDateReadable(dup.date)}${dup.channel ? ' &bull; ' + escapeHtml(dup.channel) : ''}).`;
                duplicateWarning.classList.remove('hidden');
            } else {
                duplicateWarning.classList.add('hidden');
            }
        }

        // ===========================
        // MODAL FUNCTIONS
        // ===========================
        function openAddModal(defaultDate = null) {
            entryIdInput.value = '';
            modalTitle.textContent = 'Tambah Video Baru';
            entryTitleInput.value = '';
            entryDateInput.value = defaultDate || formatDateISO(currentYear, currentMonth, 1);
            entryRevenueInput.value = '';
            entryChannelInput.value = filterChannel.value !== 'Semua' ? filterChannel.value : '';
            entryStatusInput.value = 'Ide';
            entryResourceInput.value = '';
            entryResourceMeta.classList.add('hidden');
            entryResourceActionContainer.innerHTML = '';
            entryRevUpdatedMeta.textContent = '';
            entryNotesInput.value = '';
            deleteEntryBtn.classList.add('hidden');
            duplicateWarning.classList.add('hidden');
            entryModal.classList.remove('hidden');
            setTimeout(() => entryTitleInput.focus(), 50);
        }

        function openEditModal(id) {
            const item = entries.find(e => e.id === id);
            if (!item) return;

            entryIdInput.value = item.id;
            modalTitle.textContent = 'Edit Video & Pendapatan';
            entryTitleInput.value = item.title;
            entryDateInput.value = item.date;
            entryRevenueInput.value = item.revenue > 0 ? item.revenue : '';
            entryChannelInput.value = item.channel || '';
            entryStatusInput.value = item.status;
            entryResourceInput.value = item.resource || '';
            entryNotesInput.value = item.notes || '';

            const hasRes = Boolean(item.resource);
            const hasUpd = Boolean(item.revenueUpdatedAt);
            if (hasRes || hasUpd) {
                entryResourceMeta.classList.remove('hidden');
                entryResourceActionContainer.innerHTML = hasRes ? buildResourceActionHtml(item.resource, false) : '';
                entryRevUpdatedMeta.textContent = hasUpd ? `Update pendapatan: ${formatTimestampFull(item.revenueUpdatedAt)}` : '';
            } else {
                entryResourceMeta.classList.add('hidden');
            }

            deleteEntryBtn.classList.remove('hidden');
            duplicateWarning.classList.add('hidden');
            entryModal.classList.remove('hidden');
            setTimeout(() => entryTitleInput.focus(), 50);
        }

        function closeModal() {
            entryModal.classList.add('hidden');
        }

        function openQuickRevenueModal(id) {
            const item = entries.find(e => e.id === id);
            if (!item) return;

            quickRevId.value = item.id;
            quickRevTitle.textContent = item.title;
            quickRevDate.textContent = `${formatDateReadable(item.date)}${item.channel ? ' • ' + item.channel : ''}`;

            if (item.revenueUpdatedAt) {
                quickRevLastUpdated.textContent = `Terakhir update: ${formatTimestampFull(item.revenueUpdatedAt)}`;
                quickRevLastUpdated.classList.remove('hidden');
            } else {
                quickRevLastUpdated.classList.add('hidden');
            }

            const hist = Array.isArray(item.revenueHistory) ? item.revenueHistory : [];
            if (hist.length > 0) {
                quickRevHistoryList.innerHTML = hist
                    .slice()
                    .reverse()
                    .slice(0, 6)
                    .map(h => `
                        <li class="flex items-center justify-between gap-2">
                            <span class="font-semibold text-zinc-300">${formatRupiah(h.amount)}</span>
                            <span class="text-zinc-500">${formatTimestampFull(h.updatedAt)}</span>
                        </li>
                    `).join('');
                quickRevHistoryBox.classList.remove('hidden');
            } else {
                quickRevHistoryBox.classList.add('hidden');
            }

            quickRevAmount.value = item.revenue > 0 ? item.revenue : '';
            quickRevenueModal.classList.remove('hidden');
            setTimeout(() => quickRevAmount.focus(), 50);
        }

        function closeQuickRevenueModal() {
            quickRevenueModal.classList.add('hidden');
        }

        function openConfirmModal({ title, message, okText = 'Hapus', altText = null, onOk, onAlt = null }) {
            confirmTitle.textContent = title;
            confirmMessage.textContent = message;
            confirmOkBtn.textContent = okText;
            confirmCallback = onOk;
            confirmAltCallback = onAlt;
            if (altText && onAlt) {
                confirmAltBtn.textContent = altText;
                confirmAltBtn.classList.remove('hidden');
            } else {
                confirmAltBtn.classList.add('hidden');
            }
            confirmModal.classList.remove('hidden');
        }

        function closeConfirmModal() {
            confirmModal.classList.add('hidden');
            confirmCallback = null;
            confirmAltCallback = null;
        }

        // ===========================
        // EVENT LISTENERS
        // ===========================
        document.getElementById('addVideoBtn').addEventListener('click', () => openAddModal());
        document.getElementById('closeModalBtn').addEventListener('click', closeModal);
        document.getElementById('cancelModalBtn').addEventListener('click', closeModal);
        document.getElementById('closeQuickRevBtn').addEventListener('click', closeQuickRevenueModal);
        document.getElementById('cancelQuickRevBtn').addEventListener('click', closeQuickRevenueModal);

        entryTitleInput.addEventListener('input', checkDuplicateTitle);

        // Quick increment buttons (+10rb, +25rb, +50rb, +100rb)
        document.querySelectorAll('[data-add-rev]').forEach(btn => {
            btn.addEventListener('click', () => {
                const add = Number(btn.getAttribute('data-add-rev')) || 0;
                const current = Number(quickRevAmount.value) || 0;
                quickRevAmount.value = current + add;
                quickRevAmount.focus();
            });
        });

        // Submit quick revenue
        quickRevenueForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = quickRevId.value;
            const idx = entries.findIndex(item => item.id === id);
            if (idx === -1) return;

            const oldRev = entries[idx].revenue || 0;
            const oldUpdatedAt = entries[idx].revenueUpdatedAt;
            const amount = Math.max(0, Math.round(Number(quickRevAmount.value) || 0));
            const nowIso = new Date().toISOString();

            if (!Array.isArray(entries[idx].revenueHistory)) {
                entries[idx].revenueHistory = [];
            }
            if (amount !== oldRev && oldRev > 0) {
                entries[idx].revenueHistory.push({
                    amount: oldRev,
                    updatedAt: oldUpdatedAt || nowIso
                });
            }

            entries[idx].revenue = amount;
            entries[idx].revenueUpdatedAt = nowIso;
            if (amount > 0 && entries[idx].status !== 'Sudah Tayang') {
                entries[idx].status = 'Sudah Tayang';
            }

            saveEntries();
            closeQuickRevenueModal();
            renderAll();
            showToast(`Pendapatan diupdate: ${formatRupiah(amount)}`);
        });

        // Submit full form
        entryForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const id = entryIdInput.value;
            const newRevenue = Math.max(0, Math.round(Number(entryRevenueInput.value) || 0));
            const nowIso = new Date().toISOString();

            let revenueUpdatedAt = newRevenue > 0 ? nowIso : null;
            let revenueHistory = [];

            if (id) {
                const existing = entries.find(item => item.id === id);
                if (existing) {
                    revenueHistory = Array.isArray(existing.revenueHistory) ? [...existing.revenueHistory] : [];
                    if (newRevenue !== existing.revenue) {
                        if (existing.revenue > 0) {
                            revenueHistory.push({
                                amount: existing.revenue,
                                updatedAt: existing.revenueUpdatedAt || nowIso
                            });
                        }
                        revenueUpdatedAt = nowIso;
                    } else {
                        revenueUpdatedAt = existing.revenueUpdatedAt || null;
                    }
                }
            }

            const payload = normalizeEntry({
                id: id || generateId(),
                title: entryTitleInput.value.trim(),
                date: entryDateInput.value,
                revenue: newRevenue,
                channel: entryChannelInput.value.trim(),
                status: entryStatusInput.value,
                resource: entryResourceInput.value.trim(),
                notes: entryNotesInput.value.trim(),
                revenueUpdatedAt,
                revenueHistory
            });

            if (!payload.title || !payload.date) return;

            if (id) {
                const idx = entries.findIndex(item => item.id === id);
                if (idx !== -1) entries[idx] = payload;
                showToast('Video berhasil diperbarui!');
            } else {
                entries.push(payload);
                showToast('Video baru berhasil ditambahkan!');
            }

            const [y, m] = payload.date.split('-').map(Number);
            if (y && m) {
                currentYear = y;
                currentMonth = m - 1;
            }

            saveEntries();
            closeModal();
            renderAll();
        });

        // Hapus dari dalam modal edit
        deleteEntryBtn.addEventListener('click', () => {
            const id = entryIdInput.value;
            const item = entries.find(e => e.id === id);
            if (!item) return;
            closeModal();
            openConfirmModal({
                title: 'Hapus Video?',
                message: `Yakin ingin menghapus "${item.title}" dari jadwal? Tindakan ini tidak bisa dibatalkan.`,
                okText: 'Hapus',
                onOk: () => {
                    entries = entries.filter(e => e.id !== id);
                    saveEntries();
                    renderAll();
                    showToast('Video dihapus.');
                }
            });
        });

        // Reset / Hapus semua data
        document.getElementById('clearAllBtn').addEventListener('click', () => {
            openConfirmModal({
                title: 'Reset / Hapus Semua Data',
                message: 'Pilih "Hapus Semua" untuk mengosongkan jadwal sepenuhnya, atau "Muat Contoh" untuk mengembalikan data contoh awal.',
                okText: 'Hapus Semua',
                altText: 'Muat Contoh',
                onOk: () => {
                    entries = [];
                    saveEntries();
                    renderAll();
                    showToast('Semua data telah dihapus.');
                },
                onAlt: () => {
                    entries = SAMPLE_ENTRIES.map(normalizeEntry);
                    saveEntries();
                    currentYear = 2027;
                    currentMonth = 0;
                    renderAll();
                    showToast('Data contoh berhasil dimuat ulang!');
                }
            });
        });

        confirmCancelBtn.addEventListener('click', closeConfirmModal);
        confirmOkBtn.addEventListener('click', () => {
            const cb = confirmCallback;
            closeConfirmModal();
            if (cb) cb();
        });
        confirmAltBtn.addEventListener('click', () => {
            const cb = confirmAltCallback;
            closeConfirmModal();
            if (cb) cb();
        });

        // Month Navigation
        document.getElementById('prevMonthBtn').addEventListener('click', () => {
            currentMonth--;
            if (currentMonth < 0) {
                currentMonth = 11;
                currentYear--;
            }
            renderAll();
        });

        document.getElementById('nextMonthBtn').addEventListener('click', () => {
            currentMonth++;
            if (currentMonth > 11) {
                currentMonth = 0;
                currentYear++;
            }
            renderAll();
        });

        document.getElementById('today2027Btn').addEventListener('click', () => {
            currentYear = 2027;
            currentMonth = 0;
            renderAll();
        });

        // View Toggle
        viewCalendarBtn.addEventListener('click', () => {
            currentView = 'calendar';
            viewCalendarBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-800 text-white transition';
            viewTableBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition';
            calendarViewContainer.classList.remove('hidden');
            tableViewContainer.classList.add('hidden');
            renderCalendar();
        });

        viewTableBtn.addEventListener('click', () => {
            currentView = 'table';
            viewTableBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-zinc-800 text-white transition';
            viewCalendarBtn.className = 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-400 hover:text-zinc-200 transition';
            tableViewContainer.classList.remove('hidden');
            calendarViewContainer.classList.add('hidden');
            renderTable();
        });

        // Channel Summary scope toggle & quick filter click
        summaryScopeMonthBtn.addEventListener('click', () => {
            summaryScope = 'month';
            summaryScopeMonthBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-semibold bg-zinc-800 text-white transition';
            summaryScopeAllBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 transition';
            renderChannelSummary();
        });

        summaryScopeAllBtn.addEventListener('click', () => {
            summaryScope = 'all';
            summaryScopeAllBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-semibold bg-zinc-800 text-white transition';
            summaryScopeMonthBtn.className = 'px-2.5 py-1 rounded-md text-[11px] font-semibold text-zinc-400 hover:text-zinc-200 transition';
            renderChannelSummary();
        });

        channelSummaryGrid.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-summary-channel]');
            if (!btn) return;
            const ch = btn.getAttribute('data-summary-channel');
            if (!ch) return;
            filterChannel.value = (filterChannel.value === ch) ? 'Semua' : ch;
            renderAll();
        });

        // Filters
        searchInput.addEventListener('input', renderAll);
        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            renderAll();
            searchInput.focus();
        });
        filterChannel.addEventListener('change', renderAll);
        filterStatus.addEventListener('change', renderAll);
        filterRevenue.addEventListener('change', renderAll);
        tableShowAllMonths.addEventListener('change', renderTable);
        tableSort.addEventListener('change', renderTable);

        resetFiltersBtn.addEventListener('click', () => {
            searchInput.value = '';
            filterChannel.value = 'Semua';
            filterStatus.value = 'Semua';
            filterRevenue.value = 'Semua';
            renderAll();
        });

        // Global click delegation (salin path / buka link / quick rev / edit)
        document.addEventListener('click', (e) => {
            const copyBtn = e.target.closest('[data-copy-path]');
            if (copyBtn) {
                e.stopPropagation();
                e.preventDefault();
                copyTextToClipboard(copyBtn.getAttribute('data-copy-path'));
                return;
            }
            const stopLink = e.target.closest('[data-stop-prop]');
            if (stopLink) {
                e.stopPropagation();
                return;
            }
        });

        // Calendar grid delegation
        calendarGrid.addEventListener('click', (e) => {
            const quickBtn = e.target.closest('[data-quick-rev-id]');
            if (quickBtn) {
                e.stopPropagation();
                openQuickRevenueModal(quickBtn.getAttribute('data-quick-rev-id'));
                return;
            }
            const editCard = e.target.closest('[data-edit-id]');
            if (editCard) {
                e.stopPropagation();
                openEditModal(editCard.getAttribute('data-edit-id'));
                return;
            }
            const addBtn = e.target.closest('[data-add-date-btn]');
            if (addBtn) {
                e.stopPropagation();
                openAddModal(addBtn.getAttribute('data-add-date-btn'));
                return;
            }
            const cell = e.target.closest('[data-add-date]');
            if (cell && e.target === cell) {
                openAddModal(cell.getAttribute('data-add-date'));
            }
        });

        // Table body delegation
        tableBody.addEventListener('click', (e) => {
            const quickBtn = e.target.closest('[data-quick-rev-id]');
            if (quickBtn) {
                openQuickRevenueModal(quickBtn.getAttribute('data-quick-rev-id'));
                return;
            }
            const editBtn = e.target.closest('[data-edit-id]');
            if (editBtn) {
                openEditModal(editBtn.getAttribute('data-edit-id'));
                return;
            }
            const delBtn = e.target.closest('[data-delete-id]');
            if (delBtn) {
                const id = delBtn.getAttribute('data-delete-id');
                const item = entries.find(it => it.id === id);
                if (!item) return;
                openConfirmModal({
                    title: 'Hapus Video?',
                    message: `Yakin ingin menghapus "${item.title}" dari jadwal?`,
                    okText: 'Hapus',
                    onOk: () => {
                        entries = entries.filter(it => it.id !== id);
                        saveEntries();
                        renderAll();
                        showToast('Video dihapus.');
                    }
                });
            }
        });

        // Export JSON
        document.getElementById('exportBtn').addEventListener('click', () => {
            const dataStr = JSON.stringify(entries, null, 2);
            const blob = new Blob([dataStr], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `jadwal_upload_pendapatan_2027_backup.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            showToast('Backup JSON berhasil diunduh!');
        });

        // Import JSON
        document.getElementById('importInput').addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                try {
                    const parsed = JSON.parse(String(ev.target?.result || ''));
                    if (!Array.isArray(parsed)) throw new Error('Format JSON tidak valid');
                    entries = parsed.map(normalizeEntry);
                    saveEntries();
                    renderAll();
                    showToast(`Berhasil mengimpor ${entries.length} data video!`);
                } catch (err) {
                    showToast('File JSON tidak valid atau rusak.', 'error');
                }
            };
            reader.readAsText(file);
            e.target.value = '';
        });

        // Close modal on Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeModal();
                closeQuickRevenueModal();
                closeConfirmModal();
            }
        });

        // Inisialisasi
        window.addEventListener('DOMContentLoaded', () => {
            loadEntries();
            renderAll();
        });
