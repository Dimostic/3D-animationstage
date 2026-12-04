// A small, explicit script notation. User XML is always escaped; only numeric
// silence tags created here can reach the Windows speech engine as markup.
export function parseSpeechPauses(text){
 if(typeof text!=='string'||!text.trim()||text.length>2000)throw Error('Enter up to 2,000 characters of speech.');
 const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;');
 let xml='',clean='',last=0,total=0,count=0;
 for(const m of text.matchAll(/\[pause\b([^\]]*)\]/gi)){
  const value=m[1].trim();if(!/^\d+(?:\.\d+)?$/.test(value)||Number(value)<.1||Number(value)>30)throw Error('Use a pause from 0.1 to 30 seconds, for example [pause 1.5].');
  total+=Number(value);if(++count>30||total>120)throw Error('Use at most 30 pauses totalling 120 seconds.');
  xml+=escape(text.slice(last,m.index))+'<silence msec="'+Math.round(Number(value)*1000)+'"/>';clean+=text.slice(last,m.index)+' ';last=m.index+m[0].length;
 }
 const tail=text.slice(last);if(/\[pause\b/i.test(tail))throw Error('Close each pause marker, for example [pause 1.5].');
 xml+=escape(tail);clean=(clean+tail).replace(/\s+/g,' ').trim();if(!clean)throw Error('Include some spoken words as well as pauses.');
 return {xml,cleanText:clean,pauseSeconds:total,count};
}
