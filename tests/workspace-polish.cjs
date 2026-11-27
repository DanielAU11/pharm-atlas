const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow, ipcMain } = require('electron');

app.commandLine.appendSwitch('disable-gpu');
const mobile = process.argv.includes('--mobile');
const pause = delay => new Promise(resolve => setTimeout(resolve, delay));
ipcMain.handle('load-db', () => ({}));
ipcMain.handle('get-data-location', () => ({}));

app.whenReady().then(async () => {
    const win = new BrowserWindow({
        show: false, width: mobile ? 393 : 1280, height: mobile ? 852 : 900,
        webPreferences: {
            contextIsolation: !mobile,
            ...(mobile ? {} : { preload: path.join(__dirname, '../preload.js') })
        }
    });
    await win.loadFile(path.join(__dirname, mobile ? '../www/index.html' : '../index.html'));
    await pause(250);
    const fixture = fs.readFileSync(path.join(__dirname, 'demo-fixture.js'), 'utf8');
    await win.webContents.executeJavaScript(`${fixture}\nwindow.installPharmAtlasDemoFixture()`);
    const run = script => win.webContents.executeJavaScript(script);
    const results = await run(`(async () => {
        const alert = appAlert('1 medication change approved.', 'Medications Scheduled');
        const modal = document.querySelector('#action-modal > .window');
        const alertHeight = modal.getBoundingClientRect().height;
        const cancelHidden = getComputedStyle(document.getElementById('action-modal-cancel')).display === 'none';
        document.getElementById('action-modal-ok').click();
        await alert;
        const confirm = appConfirm('Clear history?', 'Clear Log');
        const confirmHeight = modal.getBoundingClientRect().height;
        document.getElementById('action-modal-cancel').click();
        const confirmCancelled = !await confirm;

        db.inventory.push(...Array.from({ length: 28 }, (_, index) => ({
            ...db.inventory[0], id: 'expired-' + index, name: 'Expired medication ' + index,
            expiry: '2001-01-01', stock: 1
        })));
        renderInventoryStatus();
        let more = document.querySelector('[data-inventory-status-more="inventory-status-expired"]');
        const remaining = more.querySelectorAll('li').length;
        more.querySelector('summary').click();
        renderInventoryStatus();
        more = document.querySelector('[data-inventory-status-more="inventory-status-expired"]');
        const expiredExpanded = more.open;

        const member = db.family[0];
        const start = addDaysKey(localDateKey(), 2);
        const finish = addDaysKey(start, 1);
        const nextDay = addDaysKey(finish, 1);
        const src = { id:'sequence-a', medId: db.inventory[0].id, memberId: member.id, startDate: start,
            endDate: finish, freq:'QD', times:['23:30'], doseQty: 1, linkRules: linkRulesFromTargets(['sequence-b'], 'followed-by', {followDelayMinutes: 90}) };
        const dst = { id:'sequence-b', medId: db.inventory[1].id, memberId: member.id, startDate: start,
            endDate: addDaysKey(start, 2), freq:'BID', times:['08:00', '16:00'], doseQty: 2 };
        const plan = followedByTimingPlan([src,dst], [src.id]);
        const target = plan.changes?.[0]?.after;
        const times = target ? getScheduleInstancesForDate(target, nextDay).map(instance => instance.time) : [];
        const unchanged = dst.startDate === start && dst.times[0] === '08:00';
        const ongoingRejected = !!followedByTimingPlan([{...src, endDate:'Ongoing'}, dst], [src.id]).error;
        db.history.push({scheduleId: dst.id, doseStatus: 'given'});
        const documentedRejected = !!followedByTimingPlan([src,dst], [src.id]).error;
        db.history.pop();
        db.prepackQueues.push({ days: [{ items: [{ scheduleId: dst.id, status: 'correct' }] }] });
        const preparedRejected = !!followedByTimingPlan([src,dst], [src.id]).error;
        db.prepackQueues.pop();
        db.schedules.push(src, target || dst);
        const pdf = chooseMemberSchedulePdfRange(member, start, nextDay);
        const body = document.getElementById('action-modal-body');
        const fields = body.querySelectorAll('input[type="date"]').length;
        const dateCheckboxes = body.querySelectorAll('input[name="reportSectionIds"]').length;
        body.querySelector('input[value="Comments"]').checked = false;
        const through = body.querySelector('[name="through"]');
        through.value = addDaysKey(start, -1);
        document.getElementById('action-modal-ok').click();
        const invalidRange = !!body.querySelector('[data-schedule-pdf-error]').textContent;
        through.value = finish;
        through.dispatchEvent(new Event('change', { bubbles: true }));
        document.getElementById('action-modal-ok').click();
        const report = await pdf;

        renderDashboardRightPanel([{ status: 'overdue', med: {...db.inventory[0], name: 'VeryLongMedication'.repeat(10)}, member,
            instance: { time: '08:00' } }], { overdue: 1 });
        const rail = document.querySelector('#dashboard-right-panel .rail-list-button');
        const railFits = rail.scrollWidth <= rail.clientWidth + 2;
        await openMemberModal(member.id);
        switchMemberProfileTab('main');
        const strip = document.querySelector('.profile-demographics-strip');
        const picker = document.querySelector('.member-calendar-color-picker');
        return { alertHeight, cancelHidden, confirmHeight, confirmCancelled, remaining, expiredExpanded, times, unchanged,
            ongoingRejected, documentedRejected, preparedRejected, dose: target?.doseQty, endDate: target?.endDate,
            expectedEnd: addDaysKey(nextDay, 2), fields, dateCheckboxes, invalidRange,
            reportIncludesFinish: report?.includes('<h2>' + finish + '</h2>'),
            reportExcludesNext: !report?.includes('<h2>' + nextDay + '</h2>'),
            reportExcludesColumn: !report?.includes('<th>Comments</th>'),
            railFits, colorFits: picker.getBoundingClientRect().right <= strip.getBoundingClientRect().right,
            profileFits: strip.scrollWidth <= strip.clientWidth + 2
        };
    })()`);
    console.log(results);
    assert.ok(results.alertHeight < 180 && results.confirmHeight < 180 && results.cancelHidden && results.confirmCancelled);
    assert.equal(results.remaining, 20);
    assert.ok(results.expiredExpanded && results.unchanged && results.documentedRejected && results.preparedRejected && results.ongoingRejected);
    assert.deepEqual(results.times, ['01:00', '09:00']);
    assert.equal(results.dose, 2);
    assert.equal(results.endDate, results.expectedEnd);
    assert.ok(results.fields === 2 && results.dateCheckboxes === 0 && results.invalidRange && results.reportIncludesFinish && results.reportExcludesNext && results.reportExcludesColumn);
    assert.ok(results.railFits && results.colorFits && results.profileFits);
    if (process.argv.includes('--capture')) {
        win.setOpacity(0);
        win.showInactive();
        await pause(220);
        const target = path.join(__dirname, '../.qa', `member-details-${mobile ? 'mobile' : 'desktop'}.png`);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, (await win.webContents.capturePage()).toPNG());
    }
    win.destroy();
    app.exit(0);
}).catch(error => {
    console.error(error);
    app.exit(1);
});
