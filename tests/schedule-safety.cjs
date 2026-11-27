const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const path = require('path');

app.commandLine.appendSwitch('disable-gpu');

app.whenReady().then(async () => {
    const win = new BrowserWindow({ show: false, webPreferences: { contextIsolation: false, nodeIntegration: false } });
    await win.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
    await new Promise(resolve => setTimeout(resolve, 400));
    const result = await win.webContents.executeJavaScript(`(() => {
        const now = new Date(2026, 10, 19, 19, 45, 0, 0);
        const base = { id:'test', memberId:'m', medId:'x', freq:'BID', startDate:'2026-11-17', endDate:'Ongoing', times:['09:00','21:00'] };
        const remaining = normalizeNewScheduleStart(structuredClone(base), 'remaining', now);
        const includeNow = normalizeNewScheduleStart({ ...structuredClone(base), includeTodayTime:'20:15' }, 'include-now', now);
        const tomorrow = normalizeNewScheduleStart(structuredClone(base), 'next-day', now);
        const startPreview = scheduleStartCalendarPreviewHtml({ ...base, startDate:'2026-11-19' }, 'remaining', now);
        const onceHidden = !scheduleStartBehaviorIsRelevant({ ...base, freq:'ONCE' }, now);
        const prnHidden = !scheduleStartBehaviorIsRelevant({ ...base, freq:'PRN', prnScheduleFreq:'BID' }, now);
        const regimenDoseEnd = regimenEndDateForDoseCount({
            id: 'regimen-test',
            name: 'Regimen duration test',
            items: [{ medId:'x', doseQty:1, freq:'BID', times:['09:00','21:00'], startTime:'09:00', cycleStartDay:1 }]
        }, 'm', '2026-11-19', 3);
        const sizes = calculateClinicalBodySizes(70, 'in', 220, 'lb', 'Male');
        const finiteHold = {
            ...structuredClone(base),
            manualHold: { active:true, untilAt:new Date(2026, 10, 19, 20, 0, 0, 0).toISOString() }
        };
        const indefiniteHold = { ...structuredClone(base), manualHold: { active:true, untilAt:'' } };
        const counted = { ...base, startDate:'2026-11-19' };
        const countedError = applyScheduleCourse(counted, 'doses', 3);
        const sameDay = { ...counted };
        applyScheduleCourse(sameDay, 'days', 1);
        const rolling = normalizeNewScheduleStart({ ...base, freq:'QXH', startDate:'2026-11-19', startTime:'20:00', times:['20:00'], intervalHours:7 }, 'remaining', new Date(2026, 10, 19, 23));
        applyScheduleCourse(rolling, 'doses', 2);
        const set = { id:'set', memberId:'m', durationMode:'doses', durationCount:3, startDate:'2026-11-19', endDate:'2026-11-21' };
        const setItems = [{ medId:'x', doseQty:1, freq:'BID', times:['09:00','21:00'] }, { medId:'y', doseQty:1, freq:'QD', times:['08:00'] }];
        const dates = ['2026-11-19','2026-11-20','2026-11-21'];
        const instances = schedule => dates.flatMap(day => getScheduleInstancesForDate(schedule, day).map(row => day + ' ' + row.time));
        const cappedItems = setItems.map((item, index) => orderSetItemToSchedule(set, item, index));
        const originalStart = '2026-12-02';
        const assignedDuration = regimenAssignmentDuration({ ...set, items:setItems }, { startDate:originalStart, durationMode:'doses', durationCount:3 }, 'm', originalStart);
        document.getElementById('sched-freq').value = 'BID';
        renderFrequencyControls('sched');
        document.getElementById('sched-start').value = '2028-06-01';
        const duration = document.getElementById('sched-duration');
        duration.querySelector('[data-duration-mode]').value = 'doses';
        duration.querySelector('[data-duration-count]').value = '1';
        refreshStaticMedicationDuration('sched');
        const form = { computedEnd:duration.dataset.computedEnd, endHidden:duration.querySelector('[data-duration-end]').hidden, output:duration.querySelector('output').textContent };
        document.getElementById('sched-freq').value = 'PRN';
        renderFrequencyControls('sched');
        return {
            remaining,
            includeNow,
            tomorrow,
            startPreview,
            onceHidden,
            prnHidden,
            regimenDoseEnd,
            countedError, counted:instances(counted), sameDay:instances(sameDay), rolling:instances(rolling),
            cappedItems:cappedItems.map(instances), assignedDuration,
            tooShort:regimenEndDateForDoseCount({ ...set, items:[{ ...setItems[0], cycleDurationDays:1 }] }, 'm', set.startDate, 3),
            prnError:scheduleCourse({ ...base, freq:'PRN' }, 'doses', 2).error,
            form, prnDoseDisabled:duration.querySelector('option[value="doses"]').disabled,
            sizes,
            finiteHoldBeforeEnd: medicationReminderIsHeld(finiteHold, new Date(2026, 10, 19, 19, 59, 0, 0)),
            finiteHoldAfterEnd: medicationReminderIsHeld(finiteHold, new Date(2026, 10, 19, 20, 1, 0, 0)),
            indefiniteHoldActive: medicationReminderIsHeld(indefiniteHold, new Date(2027, 0, 1, 0, 0, 0, 0)),
            remainingInstances: getBaseScheduleInstancesForDate(remaining, '2026-11-19').map(item => item.time)
        };
    })()`);
    console.log(JSON.stringify(result, null, 2));
    assert.equal(result.countedError, undefined);
    assert.deepEqual(result.counted, ['2026-11-19 09:00', '2026-11-19 21:00', '2026-11-20 09:00']);
    assert.deepEqual(result.sameDay, ['2026-11-19 09:00', '2026-11-19 21:00']);
    assert.deepEqual(result.rolling, ['2026-11-20 03:00', '2026-11-20 10:00']);
    assert.deepEqual(result.cappedItems, [result.counted, ['2026-11-19 08:00', '2026-11-20 08:00', '2026-11-21 08:00']]);
    assert.equal(result.assignedDuration.endDate, '2026-12-04');
    assert.equal(result.tooShort, '');
    assert.match(result.prnError, /as-needed/i);
    assert.equal(result.form.computedEnd, '2028-06-01');
    assert.equal(result.form.endHidden, true);
    assert.match(result.form.output, /Final scheduled dose/);
    assert.equal(result.prnDoseDisabled, true);
    const failed = result.remaining.startDate !== '2026-11-19'
        || JSON.stringify(result.remaining.firstDayTimes) !== JSON.stringify(['21:00'])
        || JSON.stringify(result.remainingInstances) !== JSON.stringify(['21:00'])
        || result.includeNow.includeTodayTime !== '20:15'
        || result.includeNow.firstDayTimes[0] !== '20:15'
        || result.includeNow.firstDayTimes.length !== 2
        || result.includeNow.firstDayTimes[1] !== '21:00'
        || result.tomorrow.startDate !== '2026-11-20'
        || !result.startPreview.includes('21:00')
        || !result.onceHidden
        || !result.prnHidden
        || result.regimenDoseEnd !== '2026-11-20'
        || !result.finiteHoldBeforeEnd
        || result.finiteHoldAfterEnd
        || !result.indefiniteHoldActive
        || !result.sizes.ibw || !result.sizes.adjustedWeight || !result.sizes.bsa;
    win.destroy();
    if (failed) process.exitCode = 1;
    app.quit();
}).catch(error => {
    console.error(error);
    process.exitCode = 1;
    app.quit();
});
