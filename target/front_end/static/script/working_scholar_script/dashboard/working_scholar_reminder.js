// Overdue Alerts "Send Reminder" button & handler for Working Scholar dashboard
(function () {
    var REMINDER_API = '../../../../backend/api/send_reminder.php';
    var alertsContainer = document.querySelector('.alerts-list');
    if (!alertsContainer) return;

    function isEmptyAlert(item) {
        var heading = item.querySelector('strong');
        return !heading || heading.textContent.trim().toUpperCase() === 'NONE';
    }

    function ensureReminderButton(item) {
        if (isEmptyAlert(item)) return;
        if (item.querySelector('.send-reminder-btn')) return;

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'send-reminder-btn';
        btn.textContent = 'Send Reminder';
        btn.style.cssText = [
            'background-color:#dc2626',
            'color:#ffffff',
            'border:none',
            'border-radius:999px',
            'padding:6px 14px',
            'font-size:12px',
            'font-weight:600',
            'cursor:pointer',
            'margin-left:auto',
            'flex-shrink:0'
        ].join(';');

        item.style.display = 'flex';
        item.style.alignItems = 'center';
        item.style.justifyContent = 'space-between';
        item.style.gap = '12px';

        var strongText = item.querySelector('strong') ? item.querySelector('strong').textContent.trim() : '';
        var subText = item.querySelector('.alert-sub') ? item.querySelector('.alert-sub').textContent.trim() : '';
        btn.dataset.alertLabel = strongText;
        btn.dataset.alertDetail = subText;

        item.appendChild(btn);
    }

    function syncButtons() {
        alertsContainer.querySelectorAll('.alert-item').forEach(ensureReminderButton);
    }

    alertsContainer.addEventListener('click', async function (e) {
        var btn = e.target.closest('.send-reminder-btn');
        if (!btn || btn.disabled) return;

        var originalText = btn.textContent;
        btn.disabled = true;
        btn.textContent = 'Sending...';

        var payload = {
            alert: btn.dataset.alertLabel || '',
            detail: btn.dataset.alertDetail || ''
        };

        try {
            var res = await fetch(REMINDER_API, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error('Request failed');

            btn.textContent = 'Sent';
            btn.style.backgroundColor = '#16a34a';
        } catch (err) {
            btn.disabled = false;
            btn.textContent = originalText;
            btn.title = 'Reminder endpoint unavailable; check backend/api/send_reminder.php';
        }
    });

    syncButtons();

    var observer = new MutationObserver(syncButtons);
    observer.observe(alertsContainer, { childList: true, subtree: true });
})();