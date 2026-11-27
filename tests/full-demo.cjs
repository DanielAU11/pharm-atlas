const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const valueAfter = name => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : '';
};
const device = valueAfter('--device') || 'desktop';
const captureDir = valueAfter('--capture-dir');
const deviceConfig = device === 'iphone'
    ? { width: 393, height: 852, scale: 3 }
    : (device === 'ipad' ? { width: 1032, height: 1376, scale: 2 } : { width: 1280, height: 900, scale: 1 });

app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('force-device-scale-factor', '1');

async function capture(win, name) {
    if (!captureDir) return null;
    if (!win.isVisible()) {
        win.setOpacity(0);
        win.showInactive();
    }
    win.webContents.invalidate();
    await new Promise(resolve => setTimeout(resolve, 260));
    const captured = await win.webContents.capturePage();
    const image = deviceConfig.scale === 1 ? captured : captured.resize({
        width: deviceConfig.width * deviceConfig.scale,
        height: deviceConfig.height * deviceConfig.scale,
        quality: 'best'
    });
    fs.mkdirSync(captureDir, { recursive: true });
    const output = path.join(captureDir, `${device}-${name}.png`);
    fs.writeFileSync(output, image.toPNG());
    return { output, size: image.getSize() };
}

app.whenReady().then(async () => {
    const errors = [];
    const win = new BrowserWindow({
        show: false,
        frame: false,
        width: deviceConfig.width,
        height: deviceConfig.height,
        enableLargerThanScreen: true,
        webPreferences: { contextIsolation: false, nodeIntegration: false, backgroundThrottling: false }
    });
    win.webContents.on('console-message', details => {
        const text = String(details.message || '');
        const level = typeof details.level === 'number' ? details.level : ({ error: 3, warning: 2 }[details.level] || 0);
        if (level >= 2 && !text.includes('Electron Security Warning') && !text.includes('using deprecated parameters for the initialization function')) errors.push(text);
    });
    await win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
    await new Promise(resolve => setTimeout(resolve, 450));
    const fixtureSource = fs.readFileSync(path.join(__dirname, 'demo-fixture.js'), 'utf8');
    await win.webContents.executeJavaScript(`${fixtureSource}\nwindow.installPharmAtlasDemoFixture()`);

    const logic = await win.webContents.executeJavaScript(`(async () => {
        const qod = db.schedules.find(item => item.id === 'sched-qod');
        const originalDates = [];
        for (let offset = 0; offset < 12; offset += 1) {
            const date = addDaysKey(qod.startDate, offset);
            getScheduleInstancesForDate(qod, date).forEach(instance => originalDates.push(instance));
        }
        const selected = originalDates[1];
        const movedDate = addDaysKey(selected.date, 1);
        upsertFutureDoseShift(qod, selected.date, selected.time, movedDate, '11:30', 'Demo future retime');
        const afterDates = [];
        for (let offset = 0; offset < 14; offset += 1) {
            const date = addDaysKey(qod.startDate, offset);
            getScheduleInstancesForDate(qod, date).forEach(instance => afterDates.push(instance));
        }
        const pastPreserved = afterDates.some(instance => instance.date === originalDates[0].date && instance.time === originalDates[0].time);
        const qodFutureMoved = afterDates.some(instance => instance.date === movedDate && instance.time === '11:30') &&
            afterDates.some(instance => instance.date === addDaysKey(movedDate, 2) && instance.time === '11:30');

        pendingScheduleOrders = [];
        const primary = scheduleDraftFromExisting(db.schedules.find(item => item.id === 'sched-lisinopril'), 'modify');
        primary.times = ['09:15']; primary.startTime = '09:15'; pendingScheduleOrders.push(primary);
        const linkedDrafts = stageLinkedTimingDrafts(primary);

        const followedRules = linkRulesFromTargets(['sched-qod'], 'followed-by', { followDelayMinutes: 120 });
        const followedByLogic = {
            ruleStored: followedRules.length === 1 && followedRules[0].direction === 'before' && followedRules[0].followDelayMinutes === 120,
            selfCycleBlocked: followedByWouldCreateCycle('sched-qod', 'sched-qod'),
            criticalStatus: monitoringParameterNumericStatus({ targetLow: 2, targetHigh: 4, criticalLow: 1, criticalHigh: 5 }, 6).code === 'critical',
            targetStatus: monitoringParameterNumericStatus({ targetLow: 2, targetHigh: 4, criticalLow: 1, criticalHigh: 5 }, 3).code === 'in-target'
        };
        const nicknameLogic = {
            selected: memberLabelName({ firstName: 'Legal', lastName: 'Name', nickname: 'Sunny', useNicknameOnLabels: true }) === 'Sunny',
            optional: memberLabelName({ firstName: 'Legal', lastName: 'Name', nickname: 'Sunny', useNicknameOnLabels: false }) === 'Legal Name'
        };
        const liquidMedication = {
            isLiquid: true,
            isCombination: false,
            strengthAmount: 250,
            activeUnit: 'mg',
            perAmount: 5,
            perUnit: 'mL',
            administrationUnit: 'mL',
            units: 'mg/mL'
        };
        const liquidDoseLogic = {
            volume: liquidVolumeForDose(liquidMedication, 500),
            reverseDose: liquidDoseForVolume(liquidMedication, 10)
        };
        const finiteHoldSchedule = {
            id: 'finite-hold-test',
            memberId: 'demo-member',
            manualHold: {
                active: true,
                untilAt: new Date('2026-11-21T12:00:00').toISOString()
            }
        };
        const finiteHoldPrepackLogic = {
            beforeEndBlocked: !scheduleInstanceCanBePrepacked(finiteHoldSchedule, { date: '2026-11-21', time: '11:59' }),
            afterEndAllowed: scheduleInstanceCanBePrepacked(finiteHoldSchedule, { date: '2026-11-21', time: '12:01' })
        };
        const oneTimeSchedule = {
            id: 'one-time-documentation-test',
            memberId: 'demo-member',
            medId: db.inventory[0].id,
            freq: 'ONCE',
            isOneTime: true,
            doseQty: 1,
            startDate: '2026-11-21',
            endDate: '2026-11-21',
            specificTime: '23:59'
        };
        const oneTimeDocumented = await administerScheduleRecord(oneTimeSchedule, {
            doseStatus: 'missed',
            scheduledDate: '2026-11-21',
            scheduledTime: '23:59',
            actualDate: '2026-11-21',
            actualTime: '23:59',
            doseNote: 'Regression test'
        }, 'Regression test', { adjustPattern: false });
        const oneTimeLogic = {
            documented: oneTimeDocumented,
            completed: oneTimeSchedule.status === 'completed'
        };
        db.history = db.history.filter(entry => entry.scheduleId !== oneTimeSchedule.id);
        const linkDialogPromise = chooseLinkedMedications('Link Orders Demo', scheduleLinkChoices('demo-member', 'sched-lisinopril'), [], {
            mode: 'followed-by',
            followDelayMinutes: 90,
            currentLabel: scheduleMedicationLabel(db.schedules.find(item => item.id === 'sched-lisinopril'))
        });
        await new Promise(resolve => setTimeout(resolve, 30));
        const linkDialog = document.querySelector('#action-modal-body .link-orders-dialog');
        const linkDialogUi = {
            rendered: !!linkDialog,
            relationshipButtons: linkDialog?.querySelectorAll('input[name="linkMode"]').length || 0,
            searchInput: !!linkDialog?.querySelector('input[name="linkSearch"]'),
            actualButtons: linkDialog?.querySelectorAll('button').length || 0,
            overflow: linkDialog ? Math.max(0, linkDialog.scrollWidth - linkDialog.clientWidth) : 999
        };
        document.getElementById('action-modal-ok')?.click();
        await new Promise(resolve => setTimeout(resolve, 20));
        linkDialogUi.validationStayedOpen = document.getElementById('action-modal')?.style.display === 'flex';
        linkDialogUi.validationMessage = (linkDialog?.querySelector('[data-link-order-error]')?.textContent || '').trim().length > 0;
        document.getElementById('action-modal-cancel')?.click();
        await linkDialogPromise;

        const tabs = ['dashboard','schedules','prepackage','order-sets','vitals','inventory','recipes','family','drug-info','help'];
        const panels = {};
        tabs.forEach(tab => {
            switchTab(tab);
            const panel = document.getElementById('panel-' + tab);
            panels[tab] = !!panel && panel.textContent.trim().length > 0;
        });
        switchTab('dashboard');
        const inlineCalls = new Set();
        document.querySelectorAll('[onclick]').forEach(element => {
            const source = element.getAttribute('onclick') || '';
            for (const match of source.matchAll(/(?<![\\w.])([A-Za-z_$][\\w$]*)\\s*\\(/g)) {
                if (!['if','for','while','switch'].includes(match[1])) inlineCalls.add(match[1]);
            }
        });
        const unresolvedButtons = [...inlineCalls].filter(name => typeof window[name] !== 'function');
        const returnTestDay = db.prepackQueues[0]?.days?.[0];
        const returnTestItem = returnTestDay?.items?.find(item => item.scheduleId !== 'sched-lisinopril');
        if (returnTestItem) {
            returnTestItem.status = 'correct';
            returnTestItem.inventoryDeducted = true;
            returnTestItem.stockDelta = prepackItemDoseQty(db.prepackQueues[0], returnTestItem);
        }
        const saved = await window.api.save(db);
        const loaded = await window.api.load();
        const qr = medicationQrDataUrl('PA-DEMO-QR-CHECK');
        const scheduleCountBeforeCheckboxAudit = db.schedules.length;
        const checkboxTemplate = db.schedules.find(item => item.id === 'sched-lisinopril') || db.schedules[0];
        for (let index = 0; index < 16; index += 1) {
            db.schedules.push({
                ...JSON.parse(JSON.stringify(checkboxTemplate)),
                id: 'checkbox-layout-audit-' + index,
                orderSetId: '',
                orderSetName: '',
                startDate: qod.startDate,
                endDate: addDaysKey(qod.startDate, 30)
            });
        }
        const checkboxPickerPromise = chooseDateRangeLabelSchedules(
            checkboxTemplate.memberId,
            qod.startDate,
            addDaysKey(qod.startDate, 14)
        );
        await new Promise(resolve => setTimeout(resolve, 30));
        const checkboxList = document.querySelector('#action-modal-body .label-selection-list');
        const checkboxInputs = [...(checkboxList?.querySelectorAll('input[type="checkbox"]') || [])];
        const visibleFixedCheckboxes = checkboxInputs.filter(input => {
            const style = getComputedStyle(input);
            return Number(style.opacity || 0) > 0.01 && style.visibility !== 'hidden' && style.position === 'fixed';
        });
        const checkboxLayout = {
            rendered: checkboxInputs.length >= 16,
            scrollable: !!checkboxList && checkboxList.scrollHeight > checkboxList.clientHeight,
            visibleFixedCount: visibleFixedCheckboxes.length,
            contained: getComputedStyle(checkboxList).contain.includes('paint')
        };
        document.getElementById('action-modal-cancel')?.click();
        await checkboxPickerPromise;
        db.schedules.splice(scheduleCountBeforeCheckboxAudit);
        const originalCapacitor = window.Capacitor;
        const originalAppAlert = window.appAlert;
        let lazyScannerRegistrations = 0;
        let scannerOptions = null;
        let medicationScannerOptions = null;
        window.Capacitor = {
            getPlatform: () => 'ios',
            registerPlugin: name => {
                if (name === 'CapacitorBarcodeScanner') lazyScannerRegistrations += 1;
                return { scanBarcode: async options => {
                    scannerOptions = options;
                    if (options.hint === 17) {
                        medicationScannerOptions = options;
                        return { ScanResult: 'PA-MEDICATION-CODE' };
                    }
                    return { ScanResult: '' };
                } };
            }
        };
        window.PharmAtlasNativePlugins = {};
        window.appAlert = async () => true;
        await window.scanMobileDesktopQr();
        const pairingScannerOptions = scannerOptions;
        const medicationScanInput = document.createElement('input');
        medicationScanInput.id = 'demo-medication-scan';
        document.body.appendChild(medicationScanInput);
        let medicationScanSubmitted = false;
        window.demoMedicationScanSubmit = async () => { medicationScanSubmitted = true; };
        await window.scanMedicationCodeWithCamera('demo-medication-scan', 'demoMedicationScanSubmit');
        const medicationScannerLogic = {
            allFormats: medicationScannerOptions?.hint === 17,
            cameraDirection: medicationScannerOptions?.cameraDirection === 1,
            applied: medicationScanInput.value === 'PA-MEDICATION-CODE',
            submitted: medicationScanSubmitted
        };
        medicationScanInput.remove();
        delete window.demoMedicationScanSubmit;
        window.Capacitor = originalCapacitor;
        window.appAlert = originalAppAlert;
        const lazyNativeScanner = lazyScannerRegistrations === 1;
        const nativeScannerOptionsComplete = pairingScannerOptions?.scanButton === false
            && pairingScannerOptions?.scanText === ' '
            && pairingScannerOptions?.hint === 0
            && pairingScannerOptions?.cameraDirection === 1;
        return {
            qodOriginalDates: originalDates.slice(0, 4).map(item => item.date + ' ' + item.time),
            qodAfterDates: afterDates.slice(0, 5).map(item => item.date + ' ' + item.time),
            pastPreserved, qodFutureMoved,
            linkedDraftCount: linkedDrafts.length,
            linkedTimeAligned: linkedDrafts.every(item => item.times[0] === '09:15'),
            followedByLogic,
            nicknameLogic,
            liquidDoseLogic,
            finiteHoldPrepackLogic,
            oneTimeLogic,
            linkDialogUi,
            panels,
            unresolvedButtons,
            inventoryRows: document.querySelectorAll('#inventory-table-body tr').length,
            scheduleRows: db.schedules.length,
            prepackReturnable: returnablePrepackItems().length,
            barcodeRendered: typeof qr === 'string' && qr.startsWith('data:image/'),
            persistence: saved === true && loaded.family?.[0]?.id === 'demo-member',
            checkboxLayout,
            mobileRuntime: document.documentElement.classList.contains('mobile-runtime'),
            mobileCompanionPanel: !!document.getElementById('mobile-companion-panel'),
            lazyNativeScanner,
            nativeScannerOptionsComplete,
            medicationScannerLogic,
            mobilePairingControls: {
                scannerFunction: typeof window.scanMobileDesktopQr === 'function',
                textFunction: typeof window.pairMobileWithDesktop === 'function',
                scannerButton: !!document.querySelector('#mobile-companion-panel button[onclick="scanMobileDesktopQr()"]'),
                textButton: !!document.querySelector('#mobile-companion-panel button[onclick="pairMobileWithDesktop()"]'),
                textInput: !!document.getElementById('mobile-pairing-code')
            },
            simplifiedMobileNavigation: document.getElementById('tab-prepackage')?.hidden === true && document.getElementById('tab-recipes')?.hidden === true,
            mobileUiState: {
                classes: document.documentElement.className,
                title: document.querySelector('.app-window > .title-bar .title-bar-text')?.textContent,
                companionDisplay: getComputedStyle(document.getElementById('mobile-companion-panel')).display,
                desktopSyncDisplay: getComputedStyle(document.getElementById('desktop-device-sync-button')).display
            },
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            renderErrors: [...document.querySelectorAll('.render-error')].map(item => item.textContent.trim())
        };
    })()`);

    const screenshots = [];
    if (captureDir) {
        if (fs.existsSync(captureDir)) fs.rmSync(captureDir, { recursive: true, force: true });
        const states = [
            ['dashboard', `switchTab('dashboard'); window.scrollTo(0,0);`],
            ['schedule', `switchTab('schedules'); window.scrollTo(0,0);`],
            ['monitoring', `switchTab('vitals'); window.scrollTo(0,0);`],
            ['inventory', `switchTab('inventory'); window.scrollTo(0,0);`],
            ['members', `switchTab('family'); window.scrollTo(0,0);`]
        ];
        for (const [name, command] of states) {
            await win.webContents.executeJavaScript(command);
            screenshots.push(await capture(win, name));
        }
        await win.webContents.executeJavaScript(`void chooseLinkedMedications('Link Orders', scheduleLinkChoices('demo-member', 'sched-lisinopril'), [], { mode:'followed-by', followDelayMinutes:90, currentLabel:scheduleMedicationLabel(db.schedules.find(item => item.id === 'sched-lisinopril')) }); true;`);
        screenshots.push(await capture(win, 'link-orders'));
        await win.webContents.executeJavaScript(`document.getElementById('action-modal-cancel')?.click(); true;`);
        await win.webContents.executeJavaScript(`void openMonitoringParameterTypeManager(); setTimeout(() => addMonitoringParameterTypeManagerRow(), 20); true;`);
        await new Promise(resolve => setTimeout(resolve, 80));
        screenshots.push(await capture(win, 'monitoring-types'));
        await win.webContents.executeJavaScript(`document.getElementById('action-modal-cancel')?.click(); true;`);
    }

    const failed = !logic.pastPreserved || !logic.qodFutureMoved || !logic.linkedTimeAligned ||
        Object.values(logic.followedByLogic || {}).some(value => !value) || !logic.linkDialogUi?.rendered ||
        Object.values(logic.nicknameLogic || {}).some(value => !value) || logic.liquidDoseLogic?.volume !== 10 || logic.liquidDoseLogic?.reverseDose !== 500 ||
        Object.values(logic.finiteHoldPrepackLogic || {}).some(value => !value) || Object.values(logic.oneTimeLogic || {}).some(value => !value) ||
        logic.linkDialogUi.relationshipButtons !== 3 || !logic.linkDialogUi.searchInput || logic.linkDialogUi.actualButtons < 2 || logic.linkDialogUi.overflow > 0 ||
        !logic.linkDialogUi.validationStayedOpen || !logic.linkDialogUi.validationMessage ||
        Object.values(logic.panels).some(value => !value) || logic.unresolvedButtons.length > 0 ||
        logic.inventoryRows < 5 || logic.scheduleRows < 6 || logic.prepackReturnable < 1 ||
        !logic.barcodeRendered || !logic.persistence || !logic.mobileCompanionPanel || !logic.lazyNativeScanner || !logic.nativeScannerOptionsComplete ||
        Object.values(logic.medicationScannerLogic || {}).some(value => !value) ||
        Object.values(logic.mobilePairingControls || {}).some(value => !value) || !logic.simplifiedMobileNavigation ||
        !logic.checkboxLayout?.rendered || !logic.checkboxLayout?.scrollable || !logic.checkboxLayout?.contained || logic.checkboxLayout?.visibleFixedCount > 0 ||
        logic.overflow > 0 || logic.renderErrors.length > 0 || errors.length > 0;
    process.stdout.write(JSON.stringify({ device, logic, screenshots, consoleErrors: errors }, null, 2));
    win.destroy();
    app.exit(failed ? 1 : 0);
}).catch(error => {
    console.error(error);
    app.exit(1);
});
