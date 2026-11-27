const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { app, BrowserWindow, ipcMain } = require('electron');
const desktop = process.argv.includes('--desktop');
if (desktop) {
    ipcMain.handle('load-db', () => ({}));
    ipcMain.handle('get-data-location', () => ({}));
}

app.commandLine.appendSwitch('disable-gpu');

app.whenReady().then(async () => {
    const win = new BrowserWindow({
        show: false, width: desktop ? 1280 : 393, height: desktop ? 900 : 852,
        webPreferences: {
            contextIsolation: desktop, backgroundThrottling: false,
            ...(desktop ? { preload: path.join(__dirname, '..', 'preload.js') } : {})
        }
    });
    await win.loadFile(path.join(__dirname, '..', desktop ? 'index.html' : 'www/index.html'));
    await new Promise(resolve => setTimeout(resolve, 300));
    const result = await win.webContents.executeJavaScript(`(async () => {
        const med = { id: 'acet', name: 'Tylenol', strength: 500, units: 'mg', administrationUnit: 'tablet', formulation: 'Tablets', stock: 10 };
        const liquid = { id: 'liquid', name: 'Acetaminophen liquid', isLiquid: true, strength: 32, strengthAmount: 160, perAmount: 5, perUnit: 'mL', units: 'mg/mL', administrationUnit: 'mL' };
        const combo = { id: 'combo', name: 'Test combination', isCombination: true, administrationUnit: 'tablet',
            components: [{ name: 'Acetaminophen', strength: 325, unit: 'mg' }, { name: 'Another ingredient', strength: 10, unit: 'mg' }] };
        const lowerLimit = { id: 'lower', name: 'Other product', strength: 10, units: 'mg', administrationUnit: 'tablet', maxDose24h: { amount: 30, unit: 'mg', scope: 'product' } };
        const candidate = { id: 'prn', memberId: 'person', medId: med.id, doseQty: 2, freq: 'PRN', startDate: '2026-11-20', endDate: 'Ongoing' };
        const interval = { id: 'night', memberId: 'person', medId: combo.id, freq: 'QXH', doseQty: 1, intervalHours: 7, startDate: '2026-11-25', endDate: 'Ongoing', startTime: '20:00', times: ['20:00'] };
        const actual = { actualDate: '2026-11-26', actualTime: '08:00', doseStatus: 'given' };
        const history = (id, med, timestamp, quantity, status = 'given', memberId = 'person') =>
            ({ id, medId: med.id, medName: med.name, timestamp, doseStatus: status, memberId, scheduledDate: timestamp.slice(0, 10), stockDelta: quantity });
        db.family = [{ id: 'person', dob: '1980-01-01' }];
        db.inventory = [med, liquid, combo, lowerLimit];
        db.schedules = [candidate, interval];
        db.history = [
            history('combo1', combo, '2026-11-25 19:00', 8),
            history('liquid1', liquid, '2026-11-26 08:30', 15),
            history('excluded', med, '2026-11-25 08:00', 50),
            history('not-given', med, '2026-11-26 07:00', 50, 'wasted'),
            history('different-member', med, '2026-11-26 07:00', 50, 'given', 'other'),
            history('custom', lowerLimit, '2026-11-26 07:00', 2)
        ];
        const exposure = medicationDoseLimitInfo(med, 'person', actual, 2, { asNeeded: true });
        const custom = medicationDoseLimitInfo(lowerLimit, 'person', actual, 2);
        const scheduleOverlap = scheduleSafetyWarnings(candidate).some(text => text.includes(combo.name) && text.includes('as-needed'));
        const times = scheduledDosesForCalendarDate('2026-11-26', 'person').filter(item => item.id === interval.id).map(item => item.specificTime);
        const qtyBefore = med.stock;
        const countBefore = db.history.length;
        const savedFirst = administerScheduleRecord(candidate, { ...actual });
        await new Promise(resolve => setTimeout(resolve, 40));
        const warning = document.getElementById('action-modal-body').textContent;
        document.getElementById('action-modal-ok').click();
        await new Promise(resolve => setTimeout(resolve, 30));
        const reasonRequired = document.querySelector('[data-max-dose-error]').textContent.includes('reason');
        document.getElementById('action-modal-cancel').click();
        const cancelled = !await savedFirst && med.stock === qtyBefore && db.history.length === countBefore;
        const savedSecond = administerScheduleRecord(candidate, { ...actual });
        await new Promise(resolve => setTimeout(resolve, 40));
        document.querySelector('[name="maxDoseReason"]').value = 'Verified the historical record';
        document.getElementById('action-modal-ok').click();
        const saved = await savedSecond;
        const record = db.history[0];
        const name = document.getElementById('med-name');
        name.value = 'Tylenol';
        name.dispatchEvent(new Event('input', { bubbles: true }));
        const defaultLimit = document.getElementById('med-max-dose').value;
        db.schedules.push({ ...candidate, id: 'liquid-schedule', medId: liquid.id, doseQty: 5 });
        openOrderModifier('liquid-schedule');
        const desired = document.getElementById('mod-liquid-dose');
        const existingLiquidDose = desired.value;
        desired.value = '320';
        desired.dispatchEvent(new Event('input', { bubbles: true }));
        const updatedVolume = document.getElementById('mod-dose-qty').value;
        desired.value = '';
        desired.dispatchEvent(new Event('input', { bubbles: true }));
        const clearedVolume = document.getElementById('mod-dose-qty').value;
        document.querySelector('#order-modifier-modal button[aria-label="Close"]').click();
        openMedProfile(med.id);
        const existingDefault = document.getElementById('modal-max-dose').value;
        const modal = document.getElementById('modal-max-dose').closest('.window');
        return {
            exposure, custom, times, cancelled, reasonRequired, saved, scheduleOverlap,
            warningShowsCombination: warning.includes('Test combination'),
            stock: med.stock, recordedExposure: record.doseExposure.amount, override: record.maxDoseOverrideReason,
            defaultLimit, existingDefault, existingLiquidDose, updatedVolume, clearedVolume,
            unknownComboAmount: medicationDoseExposure({ ...combo, name: 'Tylenol combination', components: [] }, 1).amount,
            differentMemberTotal: medicationDoseLimitInfo(med, 'other', actual, 1).total,
            modalFits: modal.getBoundingClientRect().right <= innerWidth,
            mobile: document.documentElement.classList.contains('mobile-runtime'),
            fixedIntervalOption: document.querySelector('#sched-freq option[value="QXH"]').textContent
        };
    })()`);
    console.log(JSON.stringify(result, null, 2));
    assert.equal(result.exposure.total, 4080);
    assert.equal(result.exposure.configuredLimit, 4000);
    assert.equal(result.exposure.exceeded, true);
    assert.equal(result.custom.total, 40);
    assert.equal(result.custom.exceeded, true);
    assert.deepEqual(result.times, ['03:00', '10:00', '17:00']);
    assert.ok(result.cancelled && result.reasonRequired && result.warningShowsCombination && result.saved);
    assert.ok(result.scheduleOverlap);
    assert.equal(result.stock, 8);
    assert.equal(result.recordedExposure, 1000);
    assert.equal(result.override, 'Verified the historical record');
    assert.equal(result.defaultLimit, '4000');
    assert.equal(result.existingDefault, '4000');
    assert.equal(result.existingLiquidDose, '160');
    assert.equal(result.updatedVolume, '10');
    assert.equal(result.clearedVolume, '');
    assert.equal(result.unknownComboAmount, null);
    assert.equal(result.differentMemberTotal, 25500);
    assert.ok(result.modalFits);
    assert.equal(result.mobile, !desktop);
    assert.match(result.fixedIntervalOption, /scheduled/);
    if (process.argv.includes('--capture')) {
        const target = path.join(__dirname, '..', '.qa', `maximum-dose-profile-${desktop ? 'desktop' : 'mobile'}.png`);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        win.setOpacity(0);
        win.showInactive();
        await new Promise(resolve => setTimeout(resolve, 160));
        fs.writeFileSync(target, (await win.webContents.capturePage()).toPNG());
    }
    win.destroy();
    app.exit(0);
}).catch(error => {
    console.error(error);
    app.exit(1);
});
