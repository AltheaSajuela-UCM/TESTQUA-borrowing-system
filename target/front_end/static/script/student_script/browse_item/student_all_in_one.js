document.addEventListener('DOMContentLoaded', () => {

    // --- 1. SIDEBAR DRAWER TOGGLE & HOVER ---
    const menuBtn = document.querySelector('.menu-btn');
    const leftEdgeHover = document.getElementById('leftEdgeHover');
    const sidebar = document.getElementById('sidebarDrawer');
    const sidebarOverlay = document.getElementById('sidebarOverlay');
    const closeSidebarBtn = document.getElementById('closeSidebarBtn');
    const SIDEBAR_STORAGE_KEY = 'webventory_sidebar_open';
    let sidebarCloseTimer = null;

    function setSidebarState(isOpen, persist = true, showOverlay = true) {
        clearTimeout(sidebarCloseTimer);
        if (sidebar) sidebar.classList.toggle('active', isOpen);
        if (sidebarOverlay) sidebarOverlay.classList.toggle('active', isOpen && showOverlay);
        if (persist) {
            try {
                localStorage.setItem(SIDEBAR_STORAGE_KEY, isOpen ? 'true' : 'false');
            } catch (err) {}
        }
    }

    function openSidebar() {
        setSidebarState(true, true, true);
    }

    function closeSidebar() {
        setSidebarState(false, true, false);
    }

    function scheduleSidebarClose() {
        clearTimeout(sidebarCloseTimer);
        sidebarCloseTimer = setTimeout(() => {
            const hoveringMenu = menuBtn && menuBtn.matches(':hover');
            const hoveringEdge = leftEdgeHover && leftEdgeHover.matches(':hover');
            const hoveringDrawer = sidebar && sidebar.matches(':hover');
            if (!hoveringMenu && !hoveringEdge && !hoveringDrawer) {
                setSidebarState(false, false, false);
            }
        }, 150);
    }

    if (menuBtn) {
        menuBtn.addEventListener('mouseenter', () => setSidebarState(true, false, false));
        menuBtn.addEventListener('mouseleave', scheduleSidebarClose);
        menuBtn.addEventListener('click', openSidebar);
    }
    if (leftEdgeHover) {
        leftEdgeHover.addEventListener('mouseenter', () => setSidebarState(true, false, false));
        leftEdgeHover.addEventListener('mouseleave', scheduleSidebarClose);
    }
    if (sidebar) {
        sidebar.addEventListener('mouseenter', () => clearTimeout(sidebarCloseTimer));
        sidebar.addEventListener('mouseleave', scheduleSidebarClose);
    }
    if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeSidebar);
    if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSidebar);

    // Keep sidebar open across page navigation when user clicks a menu link
    const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            try {
                localStorage.setItem(SIDEBAR_STORAGE_KEY, 'true');
            } catch (err) {}
        });
    });

    // Restore sidebar state on page load
    try {
        if (localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true') {
            openSidebar();
        }
    } catch (err) {}

    // --- 2. DROPDOWN ELEMENTS ---
    const notifBtn = document.getElementById('notifBtn');
    const notifDropdown = document.getElementById('notifDropdown');
    const notifTabs = document.querySelectorAll('.notif-tab');
    const notifItems = document.querySelectorAll('.notif-item');

    const userProfile = document.getElementById('userProfileBtn');
    const profileDropdown = document.getElementById('profileDropdown');

    // --- 3. NOTIFICATION POPUP TOGGLE & FILTERING ---
    if (notifBtn && notifDropdown) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            if (profileDropdown) profileDropdown.classList.remove('show');
            notifDropdown.classList.toggle('show');
        });
    }

    notifTabs.forEach(tab => {
        tab.addEventListener('click', (e) => {
            e.stopPropagation();
            notifTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');

            const filter = tab.dataset.tab;
            notifItems.forEach(item => {
                if (filter === 'all') {
                    item.style.display = 'block';
                } else if (filter === 'unread') {
                    item.style.display = item.classList.contains('unread') ? 'block' : 'none';
                } else if (filter === 'alerts') {
                    item.style.display = item.classList.contains('alert-item') ? 'block' : 'none';
                }
            });
        });
    });

    document.querySelectorAll('.mark-read-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('.notif-item');
            if (card) {
                card.classList.remove('unread');
                btn.remove();
            }
        });
    });

    // --- 4. PROFILE DROPDOWN TOGGLE ---
    if (userProfile && profileDropdown) {
        userProfile.addEventListener('click', (e) => {
            e.stopPropagation();
            if (notifDropdown) notifDropdown.classList.remove('show');
            profileDropdown.classList.toggle('show');
        });
    }

    // Close open menus when clicking outside
    document.addEventListener('click', () => {
        if (notifDropdown) notifDropdown.classList.remove('show');
        if (profileDropdown) profileDropdown.classList.remove('show');
    });

    // --- 5. ITEM CATALOG (loaded from the backend) ---
    const IMAGE_BASE = '../../../../';
    function placeholderHtml(it) {
        return it.category === 'Academic'
            ? '<div class="placeholder-graphic"><div class="graphic-block green"></div><div class="graphic-block magenta"></div><div class="graphic-block cyan"></div></div>'
            : '<div style="font-size: 28px;">🎲</div>';
    }
    function itemImageHtml(it) {
        if (!it.image_path) return placeholderHtml(it);
        const fallback = placeholderHtml(it).replace(/"/g, '&quot;');
        return `<img class="item-photo" src="${esc(IMAGE_BASE + it.image_path)}" alt="${esc(it.name)}" loading="lazy"
                     onerror="this.outerHTML='${fallback}'">`;
    }

    const API_URL   = '../../../../backend/3_student/browse.php';
    const LOGIN_URL = '../../login_page/index.html';

    const searchInput  = document.getElementById('searchInput');
    const statusFilter = document.getElementById('statusFilter');
    const categoryBtns = document.querySelectorAll('.category-toggle .toggle-btn');
    const itemsGrid    = document.getElementById('itemsGrid');

    let allItems = [];
    let activeCategory = 'academic';
    let selectedItem = null;

    function esc(value) {
        const d = document.createElement('div');
        d.textContent = value == null ? '' : value;
        return d.innerHTML;
    }
    function catKey(category) { return category === 'Academic' ? 'academic' : 'non-academic'; }
    function yesNo(v) { return (v === 1 || v === '1' || v === true) ? 'Yes' : 'No'; }
    function requiresWaiver(item) {
        return item && (item.requires_waiver == 1 || item.requires_waiver === true || String(item.requires_waiver).toLowerCase() === 'yes');
    }

    async function loadItems() {
        try {
            const res = await fetch(API_URL, { credentials: 'same-origin' });
            if (res.status === 401 || res.status === 403) {
                window.location.replace(LOGIN_URL);
                return;
            }
            const data = await res.json();
            allItems = data.items || [];
        } catch (err) {
            itemsGrid.innerHTML = '<p style="padding:16px;color:#64748b;">Could not load items. Is XAMPP running?</p>';
            return;
        }
        renderItems();
    }

    function renderItems() {
        const query  = searchInput ? searchInput.value.toLowerCase().trim() : '';
        const status = statusFilter ? statusFilter.value : 'all';

        const shown = allItems.filter(it =>
            catKey(it.category) === activeCategory &&
            (it.name.toLowerCase().includes(query) || it.item_code.toLowerCase().includes(query)) &&
            (status === 'all' || it.status === status)
        );

        if (shown.length === 0) {
            itemsGrid.innerHTML = '<p style="padding:16px;color:#64748b;">No items found.</p>';
            return;
        }

        itemsGrid.innerHTML = shown.map(it => {
            const image = itemImageHtml(it);
            const badge = it.status === 'available'
                ? '<span class="status-badge available">Available</span>'
                : '<span class="status-badge borrowed">Borrowed</span>';
            return `
                <div class="item-card" data-category="${catKey(it.category)}" data-status="${esc(it.status)}">
                    <div class="item-image-placeholder">${image}</div>
                    <div class="item-card-body">
                        <div class="card-top-info">
                            <span class="item-name">${esc(it.name)}</span>
                            ${badge}
                        </div>
                        <div class="item-code">${esc(it.item_code)}</div>
                        <button type="button" class="btn-primary view-details-trigger" data-id="${esc(it.id)}">View Details</button>
                    </div>
                </div>`;
        }).join('');

        itemsGrid.querySelectorAll('.view-details-trigger').forEach(btn => {
            btn.addEventListener('click', e => {
                e.preventDefault();
                showDetails(allItems.find(i => String(i.id) === btn.dataset.id));
            });
        });
    }

    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            activeCategory = btn.dataset.category;
            renderItems();
        });
    });
    if (searchInput) searchInput.addEventListener('input', renderItems);
    if (statusFilter) statusFilter.addEventListener('change', renderItems);

    // --- 6. DETAILS VIEW + WAIVER HERO CARD + BORROW REQUEST ---
    const catalogView = document.getElementById('catalogView');
    const detailsView = document.getElementById('detailsView');
    const backToCatalogLink = document.getElementById('backToCatalogLink');
    const backBtn = document.getElementById('backBtn');

    const detailItemName = document.getElementById('detailItemName');
    const detailItemDesc = document.getElementById('detailItemDesc');
    const detailBreadcrumb = document.getElementById('detailBreadcrumb');
    const detailCategory = document.getElementById('detailCategory');
    const detailCode = document.getElementById('detailCode');
    const detailCondition = document.getElementById('detailCondition');
    const detailWaiver = document.getElementById('detailWaiver');
    const detailIdSurrender = document.getElementById('detailIdSurrender');
    const detailStatusContainer = document.getElementById('detailStatusContainer');
    const detailActionBtn = document.getElementById('detailActionBtn');
    const detailImageBox = document.getElementById('detailImageBox');

    // Hero card elements
    const waiverHeroModal = document.getElementById('waiverHeroModal');
    const closeHeroModalBtn = document.getElementById('closeHeroModalBtn');
    const cancelHeroBtn = document.getElementById('cancelHeroBtn');
    const confirmBorrowHeroBtn = document.getElementById('confirmBorrowHeroBtn');
    const doneHeroBtn = document.getElementById('doneHeroBtn');

    const heroCardBadge = document.getElementById('heroCardBadge');
    const heroWaiverTitle = document.getElementById('heroWaiverTitle');
    const heroWaiverSubtitle = document.getElementById('heroWaiverSubtitle');
    const heroFormSection = document.getElementById('heroFormSection');
    const heroResultSection = document.getElementById('heroResultSection');

    const heroItemName = document.getElementById('heroItemName');
    const heroItemCode = document.getElementById('heroItemCode');
    const heroReturnDate = document.getElementById('heroReturnDate');
    const heroWaiverHeading = document.getElementById('heroWaiverHeading');
    const heroWaiverText = document.getElementById('heroWaiverText');
    const heroIdNotice = document.getElementById('heroIdNotice');
    const heroAgreeRow = document.getElementById('heroAgreeRow');
    const heroWaiverCheckbox = document.getElementById('heroWaiverCheckbox');
    const heroErrorMsg = document.getElementById('heroErrorMsg');

    const heroResultIcon = document.getElementById('heroResultIcon');
    const heroResultTitle = document.getElementById('heroResultTitle');
    const heroResultText = document.getElementById('heroResultText');

    // Expected-return-date picker, added next to the Borrow button
    let returnWrap = null;
    let returnDateInput = null;
    if (detailActionBtn) {
        const actions = detailActionBtn.parentElement;
        returnWrap = document.createElement('div');
        returnWrap.style.margin = '12px 0';
        returnWrap.innerHTML =
            '<label for="returnDate" style="display:block;font-size:13px;margin-bottom:4px;">Expected return date</label>' +
            '<input type="date" id="returnDate" style="padding:8px;border:1px solid #cbd5e1;border-radius:6px;">';
        actions.parentElement.insertBefore(returnWrap, actions);
        returnDateInput = returnWrap.querySelector('#returnDate');

        const t = new Date();
        t.setDate(t.getDate() + 1);
        returnDateInput.min = t.getFullYear() + '-' +
            String(t.getMonth() + 1).padStart(2, '0') + '-' +
            String(t.getDate()).padStart(2, '0');
    }

    function setHeroError(message) {
        if (!heroErrorMsg) return;
        if (message) {
            heroErrorMsg.textContent = message;
            heroErrorMsg.style.display = 'block';
        } else {
            heroErrorMsg.textContent = '';
            heroErrorMsg.style.display = 'none';
        }
    }

    function openWaiverHeroCard(item, expectedDate) {
        if (!waiverHeroModal || !item) return;
        const needsWaiver = requiresWaiver(item);
        const needsId = item.requires_id_surrender == 1 || item.requires_id_surrender === true;

        heroFormSection.style.display = 'block';
        heroResultSection.style.display = 'none';
        setHeroError('');

        heroCardBadge.textContent = needsWaiver ? 'Borrower Waiver Required' : 'Borrow Confirmation';
        heroWaiverTitle.textContent = needsWaiver
            ? `Waiver Agreement — ${item.name}`
            : `Confirm Borrow — ${item.name}`;
        heroWaiverSubtitle.textContent = needsWaiver
            ? 'Please review and accept the waiver in this hero card to submit your borrow request.'
            : 'Review your borrowing details below to submit your request.';

        heroItemName.textContent = item.name;
        heroItemCode.textContent = item.item_code;
        heroReturnDate.textContent = expectedDate;

        if (needsWaiver) {
            heroWaiverHeading.textContent = 'Borrower Waiver & Responsibility Terms';
            heroWaiverText.textContent =
                'I will take proper care of this borrowed item and return it on or before the agreed return date. ' +
                'I accept full responsibility for any loss, damage, or late return and agree to follow the SAO borrowing terms.';
            heroAgreeRow.style.display = 'flex';
            heroWaiverCheckbox.checked = false;
            confirmBorrowHeroBtn.textContent = 'Accept Waiver & Submit';
        } else {
            heroWaiverHeading.textContent = 'Borrowing Reminder';
            heroWaiverText.textContent =
                'No separate waiver is required for this item, but you agree to return it in good condition on or before the expected return date.';
            heroAgreeRow.style.display = 'none';
            heroWaiverCheckbox.checked = true;
            confirmBorrowHeroBtn.textContent = 'Confirm & Submit Request';
        }

        heroIdNotice.style.display = needsId ? 'block' : 'none';
        confirmBorrowHeroBtn.disabled = false;
        waiverHeroModal.classList.add('open');
        waiverHeroModal.setAttribute('aria-hidden', 'false');
    }

    function closeWaiverHeroCard(returnToCatalogAfterSuccess = false) {
        if (!waiverHeroModal) return;
        waiverHeroModal.classList.remove('open');
        waiverHeroModal.setAttribute('aria-hidden', 'true');
        setHeroError('');
        if (detailActionBtn && selectedItem && selectedItem.status === 'available') {
            detailActionBtn.disabled = false;
        }
        if (returnToCatalogAfterSuccess) {
            showCatalog();
        }
    }

    function showHeroResult(isSuccess, title, message, shouldReturnToCatalog = false) {
        heroFormSection.style.display = 'none';
        heroResultSection.style.display = 'block';
        heroResultIcon.textContent = isSuccess ? '✓' : '!';
        heroResultIcon.classList.toggle('error', !isSuccess);
        heroResultTitle.textContent = title;
        heroResultText.textContent = message;
        doneHeroBtn.dataset.returnCatalog = shouldReturnToCatalog ? 'true' : 'false';
        doneHeroBtn.textContent = shouldReturnToCatalog ? 'Back to Catalog' : 'Close';
    }

    function showDetails(item) {
        if (!item) return;
        selectedItem = item;

        detailItemName.textContent = item.name;
        detailItemDesc.textContent = item.description || '';
        detailBreadcrumb.textContent = `Home / Items / ${item.name}`;
        detailCategory.textContent = item.category;
        detailCode.textContent = item.item_code;
        detailCondition.textContent = item.item_condition || 'Good';
        detailWaiver.textContent = yesNo(item.requires_waiver);
        detailIdSurrender.textContent = yesNo(item.requires_id_surrender);
        detailImageBox.innerHTML = itemImageHtml(item);

        const available = item.status === 'available';
        detailStatusContainer.innerHTML = available
            ? '<span class="status-badge available">Available</span>'
            : '<span class="status-badge borrowed">Borrowed</span>';
        detailActionBtn.textContent = available ? 'Borrow This Item' : 'Unavailable';
        detailActionBtn.className = available ? 'btn-primary' : 'btn-disabled';
        detailActionBtn.disabled = !available;
        if (returnWrap) returnWrap.style.display = available ? 'block' : 'none';
        if (returnDateInput) returnDateInput.value = '';

        catalogView.style.display = 'none';
        detailsView.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function showCatalog(e) {
        if (e) e.preventDefault();
        detailsView.style.display = 'none';
        catalogView.style.display = 'block';
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (backToCatalogLink) backToCatalogLink.addEventListener('click', showCatalog);
    if (backBtn) backBtn.addEventListener('click', showCatalog);

    if (detailActionBtn) {
        detailActionBtn.addEventListener('click', () => {
            if (!selectedItem || selectedItem.status !== 'available') return;
            if (!returnDateInput.value) {
                openWaiverHeroCard(selectedItem, 'Not selected');
                setHeroError('Please select an expected return date on the item details first.');
                confirmBorrowHeroBtn.disabled = true;
                return;
            }
            openWaiverHeroCard(selectedItem, returnDateInput.value);
        });
    }

    if (closeHeroModalBtn) {
        closeHeroModalBtn.addEventListener('click', () => closeWaiverHeroCard(false));
    }
    if (cancelHeroBtn) {
        cancelHeroBtn.addEventListener('click', () => closeWaiverHeroCard(false));
    }
    if (waiverHeroModal) {
        waiverHeroModal.addEventListener('click', (e) => {
            if (e.target === waiverHeroModal) {
                closeWaiverHeroCard(false);
            }
        });
    }
    if (doneHeroBtn) {
        doneHeroBtn.addEventListener('click', () => {
            const goCatalog = doneHeroBtn.dataset.returnCatalog === 'true';
            closeWaiverHeroCard(goCatalog);
        });
    }

    if (confirmBorrowHeroBtn) {
        confirmBorrowHeroBtn.addEventListener('click', async () => {
            if (!selectedItem || selectedItem.status !== 'available') return;
            if (!returnDateInput || !returnDateInput.value) {
                setHeroError('Please choose an expected return date before submitting.');
                return;
            }

            const needsWaiver = requiresWaiver(selectedItem);
            if (needsWaiver && !heroWaiverCheckbox.checked) {
                setHeroError('Please check the waiver agreement box before submitting your request.');
                return;
            }

            setHeroError('');
            confirmBorrowHeroBtn.disabled = true;
            confirmBorrowHeroBtn.textContent = 'Submitting...';

            try {
                const res = await fetch(API_URL, {
                    method: 'POST',
                    credentials: 'same-origin',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        item_id: selectedItem.id,
                        expected_return_date: returnDateInput.value,
                        waiver_accepted: needsWaiver ? true : false
                    })
                });
                const data = await res.json();
                if (res.ok) {
                    await loadItems();
                    const idNote = data.requires_id_surrender
                        ? ' Remember to bring your school ID—it is held while you borrow this item.'
                        : '';
                    showHeroResult(
                        true,
                        'Borrow Request Submitted',
                        `Your request for ${selectedItem.name} has been submitted for review by a working scholar.${idNote}`,
                        true
                    );
                } else {
                    showHeroResult(
                        false,
                        'Request Not Submitted',
                        data.error || 'Could not submit the borrow request.',
                        false
                    );
                }
            } catch (err) {
                showHeroResult(
                    false,
                    'Connection Error',
                    'Could not reach the server. Please check your connection and try again.',
                    false
                );
            } finally {
                confirmBorrowHeroBtn.disabled = false;
            }
        });
    }

    loadItems();
});