const http = require('http');
const fs = require('fs');
const solc = require('solc');
const ganache = require('ganache');
const { ethers } = require('ethers');
const rpc = ganache.provider({logging:{quiet:true},wallet:{totalAccounts:2}});
const provider = new ethers.BrowserProvider(rpc);
let wallets, calculator, profile, twitter;
function compile(file, name) {
  const input = {language:'Solidity',sources:{[file]:{content:fs.readFileSync('Exercises/'+file,'utf8')}},
    settings:{outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
  const out = JSON.parse(solc.compile(JSON.stringify(input),{import:p=>{
    try {return {contents:fs.readFileSync(require.resolve(p),'utf8')};}
    catch {return {error:'Import not found: '+p};}
  }}));
  const errors=(out.errors||[]).filter(e=>e.severity==='error');
  if(errors.length) throw Error(errors.map(e=>e.formattedMessage).join('\n'));
  return out.contracts[file][name];
}
async function deploy(file,name,...args) {
  const a=compile(file,name);
  const c=await new ethers.ContractFactory(a.abi,'0x'+a.evm.bytecode.object,wallets[0]).deploy(...args);
  await c.waitForDeployment(); return c;
}
async function send(p) {return await (await p).wait();}
async function handle(body) {
  const {action,wallet=0}=body;
  if(wallet!==0 && wallet!==1) throw Error('Ví không hợp lệ');
  const c=twitter.connect(wallets[wallet]), p=profile.connect(wallets[wallet]);
  let receipt;
  if(action==='calc') {
    if(!['add','subtract','multiply'].includes(body.operation)) throw Error('Phép toán không hợp lệ');
    if(!/^\d+$/.test(String(body.amount))) throw Error('Nhập số nguyên không âm');
    receipt=await send(calculator[body.operation](BigInt(body.amount)));
  } else if(action==='profile') {
    receipt=await send(p.setProfile(String(body.name||''),String(body.bio||'')));
  } else if(action==='tweet') {
    receipt=await send(c.createTweet(String(body.content||'')));
  } else if(action==='like' || action==='unlike' || action==='reply' || action==='replyNested') {
    const id=BigInt(body.id), author=wallets[1-wallet].address;
    if(action==='like') receipt=await send(c.likeTweet(author,id));
    else if(action==='unlike') receipt=await send(c.unlikeTweet(author,id));
    else if(action==='replyNested') {
      if(body.targetWallet!==0 && body.targetWallet!==1) throw Error('Ví đích không hợp lệ');
      receipt=await send(c.replyToReply(wallets[body.targetWallet].address,id,BigInt(body.parentId),String(body.content||'')));
    } else receipt=await send(c.replyTweet(author,id,String(body.content||'')));
  } else if(action!=='state') throw Error('Thao tác không hợp lệ');
  const profiles=[], tweets=[];
  for(const w of wallets) {
    const pr=await profile.getProfile(w.address);
    profiles.push({name:pr.displayName,bio:pr.bio});
    const list=await twitter.getAllTweets(w.address);
    tweets.push(await Promise.all(list.map(async t=>({
      id:String(t.id),content:t.content,likes:String(t.likes),
      replies:(await twitter.getReplies(w.address,t.id)).map((r,index)=>({author:r.author,content:r.content,index,isNested:r.isNested,parentId:String(r.parentId)}))
    }))));
  }
  return {version:2,result:String(await calculator.get()),wallets:wallets.map(w=>w.address),profiles,tweets,block:receipt?.blockNumber ?? null};
}
async function start() {
  wallets=[await provider.getSigner(0),await provider.getSigner(1)];
  calculator=await deploy('4-Calculator-Exercise.sol','Calculator');
  profile=await deploy('28-Twitter-Interaction-Exercise-User.sol','Profile');
  twitter=await deploy('28-Twitter-Interaction-Exercise-Main.sol','Twitter',await profile.getAddress());
  const server=http.createServer(async(req,res)=>{
    try {
      if(req.method==='GET' && req.url==='/') {
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});
        return res.end(fs.readFileSync('demo.html'));
      }
      if(req.method!=='POST' || req.url!=='/api' || req.headers['content-type']!=='application/json') {
        res.writeHead(404); return res.end();
      }
      if(req.headers.origin && req.headers.origin !== 'http://127.0.0.1:3000') {
        res.writeHead(403); return res.end();
      }
      let raw=''; for await(const chunk of req) {raw+=chunk; if(raw.length>16000) throw Error('Dữ liệu quá lớn');}
      const result=await handle(JSON.parse(raw));
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(result));
    } catch(e) {
      res.writeHead(400,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify({version:2,error:e.reason || e.shortMessage || e.message}));
    }
  });
  server.listen(3000,'127.0.0.1',()=>{
    const url='http://127.0.0.1:3000';
    console.log('Mở '+url+' để demo. Ctrl+C để dừng.');
    if(process.argv.includes('--open') && process.platform==='win32') {
      require('child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',url],err=>{
        if(err) console.error('Không mở được trình duyệt. Hãy mở '+url);
      });
    }
  });
  server.on('error',e=>{console.error(e.message);rpc.disconnect();process.exitCode=1;});
}
start().catch(e=>{console.error(e);rpc.disconnect();process.exitCode=1;});

