import { job } from './sim.js';
self.onmessage = ({ data }) => { try { self.postMessage({ id: data.id, r: job(data) }); } catch (e) { self.postMessage({ id: data.id, err: String(e.message || e) }); } };
self.postMessage({ ready: true });
