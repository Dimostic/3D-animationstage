// Run npm run test:pose-sequence first; package its actual-app captures.
import fs from 'node:fs';
const dir='assets/studio3d/tutorials/pictures',file=dir+'/manifest.json',manifest=JSON.parse(fs.readFileSync(file,'utf8'));
for(const [id,caption,selector]of [
 ['native3d-pose-sequence','Add saved poses, then adjust Move and Hold times.','[data-pq-add]'],
 ['native3d-pose-sequence-apply','Scroll to Preview sequence, choose the ending, then Apply pose keys.','[data-pq-preview]'],
 ['native3d-pose-sequence-reopen','Choose the latest intact applied sequence and click Edit selected sequence.','[data-pq-edit]'],
 ['native3d-pose-sequence-edit','Reopen an intact take, refine joints and scrub the live stage preview.','[data-pq-monitor]'],
 ['native3d-pose-sequence-strip','Refresh actual stage pictures, choose a card, reorder or add in-betweens.','[data-pq-strip]']
]){const source='tmp/'+id+'.png';if(fs.statSync(source).size<1000)throw Error('Run the pose-sequence browser regression first');fs.copyFileSync(source,dir+'/'+id+'.png');manifest.pictures=manifest.pictures.filter(p=>p.id!==id);manifest.pictures.push({id,file:id+'.png',caption,region:'body',viewport:{width:1500,height:1000},source:'Actual app captured by scripts/smoke/'+(id.endsWith('-strip')?'native3d-pose-sequence-strip.mjs':id.endsWith('-edit')||id.endsWith('-reopen')?'native3d-pose-sequence-edit.mjs':'native3d-pose-sequence.mjs'),targets:[{selector:'#pose-sequence-dialog '+selector,label:caption}]});}
manifest.poseSequenceCapturedAt=new Date().toISOString();fs.writeFileSync(file,JSON.stringify(manifest,null,2)+'\n');console.log('Packaged five actual-app pose-sequence tutorial pictures.');
