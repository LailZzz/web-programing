import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';

let server, base;
before(async () => {
    await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
    base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));

for (const [path, status, verify] of [
    ['/', 200, x => assert.equal(x.message, 'Acoustic Watch API is running')],
    ['/api/sensors', 200, x => assert.equal(x.length, 5)],
    ['/api/sensors/1', 200, x => assert.equal(x.id, 1)],
    ['/api/sensors/999', 404, x => assert.equal(x.message, 'Sensor not found')],
    ['/api/sensors/active', 200, x => assert.equal(x.length, 4)],
    ['/api/sensors/stats', 200, x => assert.deepEqual(x, {total:5,active:4,inactive:1,averageNoiseLevel:66.4})],
    ['/missing', 404, x => assert.equal(x.message,'Route not found')]
]) {
    test(`GET ${path} → ${status}`, async () => {
        const response = await fetch(base + path);
        assert.equal(response.status, status);
        verify(await response.json());
    });
}
