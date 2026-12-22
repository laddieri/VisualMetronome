import { test, expect, openApp, setControl } from './fixtures.mjs';

// Both conductors follow the beat while playing and settle when stopped.
for (const type of ['conductor', 'conductor3d']) {
  test(`${type}: the baton hand conducts, then comes to rest`, async ({ page, errors }) => {
    await openApp(page);
    await setControl(page, 'animal-selector', type);

    // Vertical travel of the baton hand over `ms`, as a fraction of the figure.
    const travel = (ms) => page.evaluate(async ([type, ms]) => {
      const { state } = await import('/js/modules/state.js');
      const ys = [];
      const end = performance.now() + ms;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        ys.push(type === 'conductor'
          ? state.animal2.y / 480
          : window.__vmConductor3D.handR.y / 2);
      }
      if (!ys.every(Number.isFinite)) throw new Error('hand position is not a number');
      return Math.max(...ys) - Math.min(...ys);
    }, [type, ms]);

    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.Tone.Transport.state === 'started');
    await page.waitForTimeout(1000);
    expect(await travel(3000)).toBeGreaterThan(0.1);

    await page.keyboard.press('Space');
    await page.waitForFunction(() => window.Tone.Transport.state !== 'started');
    await page.waitForTimeout(1500);
    expect(await travel(500)).toBeLessThan(0.01);
    expect(errors).toEqual([]);
  });
}

test('conductor3d: the left hand conducts too, clear of the baton hand', async ({ page, errors }) => {
  await openApp(page);
  await setControl(page, 'animal-selector', 'conductor3d');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => window.Tone.Transport.state === 'started');
  await page.waitForTimeout(1000);
  const { travel, gap } = await page.evaluate(async () => {
    const c = window.__vmConductor3D;
    const ys = [];
    let gap = Infinity;
    const end = performance.now() + 3000;
    while (performance.now() < end) {
      await new Promise(requestAnimationFrame);
      ys.push(c.handL.y);
      gap = Math.min(gap, c.handL.distanceTo(c.handR));
    }
    return { travel: Math.max(...ys) - Math.min(...ys), gap };
  });
  expect(travel).toBeGreaterThan(0.1);
  expect(gap).toBeGreaterThan(0.18); // hands never crowd each other
  expect(errors).toEqual([]);
});
