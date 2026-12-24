import assert from 'node:assert/strict';
import {createLessonSourceCache} from '../../js/native3d/lesson-sources.mjs';
let reads=0,fail=true;const cache=createLessonSourceCache({limit:20,load:async(url,kind)=>{reads++;if(url==='retry'&&fail){fail=false;throw Error('Disconnected');}return String(url)+kind;}});
assert.deepEqual(await Promise.all([cache('a'),cache('a')]),['atext','atext']);assert.equal(reads,1,'Concurrent exports share a single source request');await cache('a');assert.equal(reads,1);
await assert.rejects(cache('retry'));assert.equal(await cache('retry'),'retrytext','Failed fetch can be retried');
const before=reads;await cache('long-source');await cache('a');assert.ok(reads>before,'Large sources are not retained beyond the memory budget');
let versions=0;const versioned=createLessonSourceCache({load:async()=>String(++versions)});assert.equal(await versioned('/player.js?v=1'),'1');assert.equal(await versioned('/player.js?v=2'),'2');assert.equal(await versioned('/player.js?v=1'),'1');
console.log('PASS lesson sources: concurrent deduplication, versioned URLs, retry after failure and bounded cache eviction');
