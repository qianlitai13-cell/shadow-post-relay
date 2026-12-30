'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8').replace(/\r\n/g,'\n');
const data=JSON.parse(read('inputs/route.json'));
for(const room of data.rooms)room.ledges.forEach(([id,x1,x2],i)=>{if(id!==i||x1>=x2)throw Error('台面编号或区间无效')});
const logic=['const ROUTE='+JSON.stringify(data)+';',...['post','land','rider'].map(f=>read('source/'+f+'.js'))].join('\n');
if(/<\/script/i.test(logic))throw Error('非法脚本分隔符');
const result=read('source/hall.html').replace('/*__CUT__*/',()=>read('source/ticket.css')).replace('/*__PROGRAM__*/',()=>logic);
if(!result.includes(logic)||!result.includes('--teal:'))throw Error('模板不匹配');
if(process.argv.includes('--check')){
 if(read('index.html')!==result)throw Error('成品需要重新构建');
}else fs.writeFileSync(path.join(__dirname,'index.html'),result);
console.log('index.html '+Buffer.byteLength(result));
