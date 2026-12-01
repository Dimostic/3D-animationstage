const video=document.querySelector('video'),current=document.querySelector('#lesson-current'),transcript=document.querySelector('#lesson-transcript'),list=document.querySelector('#lesson-chapters');let chapters=[],selected=-1,lastTime=0;
function at(time){return Math.max(0,chapters.findLastIndex(c=>time>=c.start));}
function display(i){if(!chapters[i])return;selected=i;current.textContent=`Step ${i+1} of ${chapters.length}: ${chapters[i].title}`;transcript.textContent=chapters[i].text;list.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-current',j===i?'step':'false'));}
function seek(i){i=Math.max(0,Math.min(chapters.length-1,i));if(!chapters[i])return;video.pause();video.currentTime=chapters[i].start;lastTime=video.currentTime;display(i);}
document.querySelector('#chapter-replay').onclick=()=>{seek(selected);video.play().catch(()=>{});};
document.querySelector('#chapter-previous').onclick=()=>seek(selected-1);
document.querySelector('#chapter-next').onclick=()=>seek(selected+1);
document.querySelector('#lesson-speed').onchange=e=>video.playbackRate=Number(e.target.value);
video.addEventListener('timeupdate',()=>{if(!chapters.length)return;const i=at(video.currentTime);if(i!==selected){if(!video.seeking&&!video.paused&&document.querySelector('#pause-after-chapter').checked&&i>selected&&video.currentTime-lastTime<1){video.pause();video.currentTime=chapters[i].start;}display(i);}lastTime=video.currentTime;});
fetch('camera-video/chapters.json').then(r=>{if(!r.ok)throw Error('Chapter list unavailable');return r.json();}).then(data=>{chapters=data.chapters;chapters.forEach((c,i)=>{const b=document.createElement('button');b.type='button';b.textContent=`${i+1}. ${c.title}`;b.onclick=()=>seek(i);list.append(b);});display(0);}).catch(e=>current.textContent=e.message+'. You can still use the video controls.');

document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause();});
