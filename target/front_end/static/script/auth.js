// Shared by every portal page (admin / working scholar / student).
// Pages live in  target/front_end/templates/<role>/  so these paths are relative to that folder.
(function () {
    var API_BASE   = '../../../../backend/api';
    var LOGIN_PAGE = '../../login_page/index.html';

    // ---------------------------------------------------------------- page guard
    // Only runs on portal pages (templates/<role>/...). Asks the server who is logged in:
    //   not logged in -> login page,  wrong role -> that role's own dashboard.
    // The page stays hidden until the server answers, so nothing flashes on screen.
    var match = window.location.pathname.match(/\/templates\/([^\/]+)\//);
    var pageRole = match ? match[1] : null;

    function reveal() { document.documentElement.style.visibility = ''; }

    // ---------------------------------------------------------------- tester direct links
    // A test-case link like  .../templates/student/student_account_setting.html?tester=04
    // opens that page straight away, logged in as that tester's account for this page's role
    // (student -> StuT04, working_scholar -> SchT04, admin -> AdT04). Needs 'tester_links' => true
    // in backend/config.php; when it is off, the link just behaves like a normal page (asks for login).
    var TESTER_PREFIX = { student: 'StuT', working_scholar: 'SchT', admin: 'AdT' };
    var testerNum = (function () {
        var t = new URLSearchParams(window.location.search).get('tester');
        return (t && /^\d{1,2}$/.test(t)) ? ('0' + t).slice(-2) : null;
    })();

    async function testerLogin() {
        try {
            var res = await fetch(API_BASE + '/tester_login.php', {
                method: 'POST',
                credentials: 'same-origin',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tester: testerNum, role: pageRole })
            });
            return res.ok;
        } catch (err) {
            return false;
        }
    }

    async function guardTesterPage(res) {
        var wanted = TESTER_PREFIX[pageRole] + testerNum;
        var me = res.ok ? await res.json() : null;
        if (me && me.identifier_id === wanted) {   // already the right tester
            reveal();
            return;
        }
        var flag = 'testerLogin:' + wanted;
        var tried = false;
        try { tried = sessionStorage.getItem(flag) === '1'; } catch (e) {}
        if (!tried && await testerLogin()) {
            try { sessionStorage.setItem(flag, '1'); } catch (e) {}
            // Reload so the page's own scripts load their data with the new session.
            window.location.reload();
            return;
        }
        try { sessionStorage.removeItem(flag); } catch (e) {}
        window.location.replace(LOGIN_PAGE);
    }

    async function guardPage() {
        if (!pageRole) return;
        document.documentElement.style.visibility = 'hidden';
        try {
            var res = await fetch(API_BASE + '/profile.php', { credentials: 'same-origin' });
            if (testerNum && TESTER_PREFIX[pageRole]) {
                await guardTesterPage(res);
                return;
            }
            if (res.status === 401) {
                window.location.replace(LOGIN_PAGE);
                return;
            }
            if (res.ok) {
                var me = await res.json();
                if (me.role && me.role !== pageRole) {
                    window.location.replace('../' + me.role + '/' + me.role + '_dashboard.html');
                    return;
                }
            }
        } catch (err) {
            // Server unreachable: show the page, its own scripts will report the problem.
        }
        reveal();
    }

    guardPage();
    // Back/forward cache: re-check when a page is restored (e.g. Back after logout).
    window.addEventListener('pageshow', function (e) {
        if (e.persisted) guardPage();
    });

    // ---------------------------------------------------------------- logout
    // Does this element look like a logout button or link?
    function isLogout(el) {
        var label = (el.textContent || '').trim();
        return /logout/i.test(el.className || '') ||
               /logout/i.test(el.id || '') ||
               (label.length < 25 && /logout$/i.test(label));
    }

    async function doLogout() {
        try {
            await fetch(API_BASE + '/logout.php', {
                method: 'POST',
                credentials: 'same-origin'
            });
        } catch (err) {
            // even if the server can't be reached, still leave the page
        }
        window.location.replace(LOGIN_PAGE);
    }

    // Capture phase, so this runs before any href="#" or old link on the element.
    document.addEventListener('click', function (e) {
        var el = e.target.closest('a, button');
        if (el && isLogout(el)) {
            e.preventDefault();
            e.stopPropagation();
            doLogout();
        }
    }, true);
})();