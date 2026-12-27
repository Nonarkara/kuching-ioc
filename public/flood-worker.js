// Runs the what-if flood off the main thread and sends back one picture of the water per hour.
const version = new URL(import.meta.url).searchParams.get('v') || '';
const load = name => import(`./${name}.js?v=${encodeURIComponent(version)}`);

onmessage = async ({ data: choice }) => {
  try {
    const [M, { loadGround }] = await Promise.all([load('flood-model'), load('ground')]);
    // Published as a file; the local server answers without the extension (as loadLayer in app.js does).
    const layer = async () => {
      for (const path of [`./api/layers/drainage.json?v=${version}`, './api/layers/drainage']) {
        const r = await fetch(path).catch(() => null);
        if (r?.ok) { const body = await r.json().catch(() => null); if (body?.features?.length) return body; }
      }
      throw Error('No drainage layer');
    };
    const [ground, water] = await Promise.all([loadGround(), layer()]);
    if (!ground) throw Error('No terrain');
    const grid = M.buildGrid(ground.heightAt, water.features);
    const scenario = M.buildScenario(grid, {
      rain: choice.rain, tide: M.sineTide(choice.tideM), riverCms: choice.riverCms,
    });
    const sim = M.createSim(grid, scenario);
    sim.until(scenario.spin);
    // Only the rise above an ordinary morning (ponds, mangrove, river margins) counts as this flood.
    const usual = M.ordinaryWater(grid, sim.h);
    for (let hour = 0; hour <= choice.rain.length; hour++) {
      sim.until(scenario.spin + hour);
      const depth = M.floodFrame(grid, sim.h, usual);
      postMessage({ type: 'frame', hour, depth, nx: grid.nx, ny: grid.ny, area: grid.area }, [depth.buffer]);
    }
    postMessage({ type: 'done' });
  } catch (error) {
    postMessage({ type: 'error', message: String(error?.message || error) });
  }
};
