import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';

let server, base, newId;
const initial = {name:'Сенсор Парк',district:'Галицький',noiseLevel:54,status:'active'};
const updated = {name:'Сенсор Парк Оновлений',district:'Личаківський',noiseLevel:63,status:'inactive'};
before(async () => {
    await new Promise(resolve => { server = app.listen(0, '127.0.0.1', resolve); });
    base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise(resolve => server.close(resolve)));

async function request(method, path, body, status, verify = () => {}) {
    const options = {method};
    if (body !== undefined) {
        options.headers = {'Content-Type':'application/json'};
        options.body = JSON.stringify(body);
    }
    const response = await fetch(base + path, options);
    assert.equal(response.status, status);
    if (status === 204) assert.equal(await response.text(), '');
    else verify(await response.json());
}

test('GET список', () => request('GET','/api/sensors',undefined,200,x=>assert.equal(x.length,5)));
test('GET датчик за ID', () => request('GET','/api/sensors/1',undefined,200,x=>assert.equal(x.id,1)));
test('POST створення', () => request('POST','/api/sensors',initial,201,x=>{newId=x.id;assert.equal(newId,6);assert.equal(x.name,initial.name);}));
test('GET створений', () => request('GET',`/api/sensors/${newId}`,undefined,200,x=>assert.equal(x.noiseLevel,54)));
test('PUT оновлення', () => request('PUT',`/api/sensors/${newId}`,updated,200,x=>assert.deepEqual(x,{id:newId,...updated})));
test('DELETE видалення', () => request('DELETE',`/api/sensors/${newId}`,undefined,204));
test('GET видалений', () => request('GET',`/api/sensors/${newId}`,undefined,404));
test('POST порожня назва', () => request('POST','/api/sensors',{...initial,name:''},400));
test('POST шум як рядок', () => request('POST','/api/sensors',{...initial,noiseLevel:'70'},400));
test('POST шум 150', () => request('POST','/api/sensors',{...initial,noiseLevel:150},400));
test('PUT невідомий статус', () => request('PUT','/api/sensors/1',{...initial,status:'unknown'},400));
test('GET некоректний ID', () => request('GET','/api/sensors/abc',undefined,400));
test('GET невідомий ID', () => request('GET','/api/sensors/999',undefined,404));
test('Фільтр статусу', () => request('GET','/api/sensors?status=active',undefined,200,x=>{assert.equal(x.length,4);assert(x.every(s=>s.status==='active'));}));
test('Фільтр району', () => request('GET','/api/sensors?district='+encodeURIComponent('Сихівський'),undefined,200,x=>assert.equal(x.length,2)));
test('Комбінований фільтр', () => request('GET','/api/sensors?status=active&district='+encodeURIComponent('Сихівський'),undefined,200,x=>assert.equal(x.length,2)));
test('Статистика', () => request('GET','/api/sensors/stats',undefined,200,x=>assert.deepEqual(x,{total:5,active:4,inactive:1,averageNoiseLevel:66.4})));
test('Некоректний JSON', async () => {
    const response = await fetch(base + '/api/sensors',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"bad":'});
    assert.equal(response.status,400);
    assert.equal((await response.json()).message,'Invalid JSON');
});
