const http = require('http');
const fs = require('fs');
const solc = require('solc');
const ganache = require('ganache');
const { ethers } = require('ethers');
const rpc = ganache.provider({logging:{quiet:true},wallet:{totalAccounts:2}});
const provider = new ethers.BrowserProvider(rpc, undefined, { cacheTimeout: -1 });
let wallets, profile, twitter;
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
const ACTION_NAMES = {
  profile: 'tạo/cập nhật hồ sơ',
  tweet: 'đăng tweet',
  like: 'thích tweet',
  unlike: 'bỏ thích tweet',
  reply: 'trả lời tweet',
  replyNested: 'trả lời phản hồi'
};
function formatShortAddr(addr) {
  return addr ? addr.slice(0,6) + '…' + addr.slice(-4) : '';
}
function parseWalletIndex(val, fallback) {
  if(val===undefined || val===null) return fallback;
  if(val!==0 && val!==1) throw Error('Ví không hợp lệ');
  return val;
}
function extractRevertReason(e) {
  const candidates = [
    e?.reason,
    e?.info?.error?.data?.reason,
    e?.info?.error?.message,
    e?.error?.data?.reason,
    e?.error?.message,
    e?.shortMessage,
    e?.message
  ];
  for(const c of candidates) {
    if(typeof c === 'string' && c.trim() && c !== 'missing revert data') return c.trim();
  }
  const dataObj = e?.info?.error?.data;
  if(dataObj && typeof dataObj === 'object') {
    for(const v of Object.values(dataObj)) {
      if(v && typeof v === 'object' && typeof v.reason === 'string' && v.reason.trim()) return v.reason.trim();
    }
  }
  return String(e?.shortMessage || e?.message || 'Giao dịch thất bại');
}
function formatError(e, reqBody) {
  const raw = extractRevertReason(e);
  const walletIdx = (reqBody?.wallet === 0 || reqBody?.wallet === 1) ? reqBody.wallet : 0;
  const walletName = walletIdx === 0 ? 'Ví A' : 'Ví B';
  const addr = wallets?.[walletIdx]?.address || '';
  const addrPart = addr ? ` (${formatShortAddr(addr)})` : '';
  const actionLabel = ACTION_NAMES[reqBody?.action] || 'thực hiện thao tác này';

  if(raw.includes('USER NOT REGISTERED')) {
    return {
      code: 'USER_NOT_REGISTERED',
      reason: 'USER NOT REGISTERED',
      error: `${walletName}${addrPart} chưa tạo hồ sơ nên không thể ${actionLabel}. Hãy thiết lập hồ sơ (nhập "Tên hiển thị" và lưu) trước khi tiếp tục. (Contract revert: USER NOT REGISTERED)`
    };
  }
  if(raw.includes('Tweet is too long bro!')) {
    return {
      code: 'TWEET_TOO_LONG',
      reason: 'Tweet is too long bro!',
      error: `Nội dung tweet của ${walletName} vượt quá giới hạn độ dài cho phép (tính theo byte UTF-8). Hãy rút gọn nội dung rồi thử lại. (Contract revert: Tweet is too long bro!)`
    };
  }
  if(raw.includes('INVALID REPLY LENGTH')) {
    return {
      code: 'INVALID_REPLY_LENGTH',
      reason: 'INVALID REPLY LENGTH',
      error: `Nội dung phản hồi không hợp lệ: cần từ 1 đến giới hạn byte UTF-8 của tweet. (Contract revert: INVALID REPLY LENGTH)`
    };
  }
  if(raw.includes('ALREADY LIKED')) {
    return {
      code: 'ALREADY_LIKED',
      reason: 'ALREADY LIKED',
      error: `${walletName} đã thích tweet này rồi nên không thể thích thêm lần nữa. (Contract revert: ALREADY LIKED)`
    };
  }
  if(raw.includes('YOU HAVE NOT LIKED')) {
    return {
      code: 'NOT_LIKED',
      reason: 'YOU HAVE NOT LIKED',
      error: `${walletName} chưa thích tweet này nên không thể bỏ thích. (Contract revert: YOU HAVE NOT LIKED)`
    };
  }
  if(raw.includes('TWEET DOES NOT EXIST')) {
    return {
      code: 'TWEET_NOT_FOUND',
      reason: 'TWEET DOES NOT EXIST',
      error: `Không tìm thấy tweet yêu cầu trên blockchain (ID tweet không tồn tại). (Contract revert: TWEET DOES NOT EXIST)`
    };
  }
  if(raw.includes('REPLY DOES NOT EXIST')) {
    return {
      code: 'REPLY_NOT_FOUND',
      reason: 'REPLY DOES NOT EXIST',
      error: `Không tìm thấy phản hồi cha để trả lời (parentId không tồn tại). (Contract revert: REPLY DOES NOT EXIST)`
    };
  }
  return { code: e.code || 'TX_ERROR', reason: raw, error: raw };
}
async function handle(body) {
  const {action,wallet=0}=body;
  if(wallet!==0 && wallet!==1) throw Error('Ví không hợp lệ');
  const c=twitter.connect(wallets[wallet]), p=profile.connect(wallets[wallet]);
  let receipt;
  if(action==='profile') {
    const name=String(body.name||'').trim();
    if(!name) {
      const err=Error('Vui lòng nhập "Tên hiển thị" trước khi tạo hồ sơ (contract yêu cầu tên khác rỗng để xác nhận đã đăng ký).');
      err.code='EMPTY_DISPLAY_NAME';
      throw err;
    }
    receipt=await send(p.setProfile(name,String(body.bio||'').trim()));
  } else if(action==='tweet') {
    receipt=await send(c.createTweet(String(body.content||'')));
  } else if(action==='like' || action==='unlike' || action==='reply' || action==='replyNested') {
    const id=BigInt(body.id);
    const targetWallet=parseWalletIndex(body.targetWallet,1-wallet);
    const author=wallets[targetWallet].address;
    if(action==='like') receipt=await send(c.likeTweet(author,id));
    else if(action==='unlike') receipt=await send(c.unlikeTweet(author,id));
    else if(action==='replyNested') {
      receipt=await send(c.replyToReply(author,id,BigInt(body.parentId),String(body.content||'')));
    } else receipt=await send(c.replyTweet(author,id,String(body.content||'')));
  } else if(action!=='state') throw Error('Thao tác không hợp lệ');
  const walletAddrs=wallets.map(w=>w.address);
  const maxTweetLength=Number(await twitter.MAX_TWEET_LENGTH());
  const blockNumber=receipt?.blockNumber ?? await provider.getBlockNumber();
  const [balancesRaw, profileAddr, twitterAddr] = await Promise.all([
    Promise.all(walletAddrs.map(addr => provider.getBalance(addr))),
    profile.getAddress(),
    twitter.getAddress()
  ]);
  const balances=balancesRaw.map(b => Number(ethers.formatEther(b)).toFixed(4));
  const profiles=[], tweets=[];
  for(const addr of walletAddrs) {
    const pr=await profile.getProfile(addr);
    profiles.push({name:pr.displayName,bio:pr.bio});
    const list=await twitter.getAllTweets(addr);
    tweets.push(await Promise.all(list.map(async t=>{
      const [rawReplies, liked0, liked1] = await Promise.all([
        twitter.getReplies(addr,t.id),
        twitter.hasLiked(addr,t.id,walletAddrs[0]),
        twitter.hasLiked(addr,t.id,walletAddrs[1])
      ]);
      return {
        id:String(t.id),
        content:t.content,
        likes:String(t.likes),
        timestamp:Number(t.timestamp),
        likedBy:[Boolean(liked0),Boolean(liked1)],
        replies:rawReplies.map((r,index)=>({
          author:r.author,
          content:r.content,
          timestamp:Number(r.timestamp),
          index,
          isNested:r.isNested,
          parentId:String(r.parentId)
        }))
      };
    })));
  }
  return {
    version:2,
    maxTweetLength,
    wallets:walletAddrs,
    balances,
    contracts:{profile:profileAddr,twitter:twitterAddr},
    profiles,
    tweets,
    block:receipt?.blockNumber ?? null,
    blockNumber
  };
}
async function start() {
  wallets=[await provider.getSigner(0),await provider.getSigner(1)];
  profile=await deploy('28-Twitter-Interaction-Exercise-User.sol','Profile');
  twitter=await deploy('28-Twitter-Interaction-Exercise-Main.sol','Twitter',await profile.getAddress());
  const server=http.createServer(async(req,res)=>{
    let reqBody=null;
    try {
      if(req.method==='GET' && req.url==='/favicon.ico') {
        res.writeHead(204); return res.end();
      }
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
      reqBody=JSON.parse(raw);
      const result=await handle(reqBody);
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'}); res.end(JSON.stringify(result));
    } catch(e) {
      const formatted=formatError(e,reqBody);
      res.writeHead(400,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify({version:2,...formatted}));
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
