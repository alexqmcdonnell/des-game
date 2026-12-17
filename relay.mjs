// Encrypted room rendezvous on a public, non-retained MQTT topic.
// Pairwise ephemeral keys keep each guest's hand off the shared room key.
const cryptoAPI=crypto.subtle
const enc=new TextEncoder(),dec=new TextDecoder()
const random=n=>crypto.getRandomValues(new Uint8Array(n))
const hex=a=>Array.from(new Uint8Array(a),n=>n.toString(16).padStart(2,'0')).join('')
const curve={name:'ECDH',namedCurve:'P-256'}
const cipher={name:'AES-GCM',length:256}
class Events{
 listeners={}
 on(type,fn){this.listeners[type]=fn}
 emit(type,data){this.listeners[type]?.(data)}
}
export class Relay extends Events{
 peers=new Map()
 id=hex(random(9))
 outgoing=Promise.resolve()
 incoming=Promise.resolve()
 constructor(room,guest){
  super()
  this.guest=guest
  this.init(room).catch(()=>this.emit('error',{}))
 }
 async init(room){
  const digest=s=>cryptoAPI.digest('SHA-256',enc.encode(s))
  this.topic='des-game/v2/'+hex(await digest('topic'+room))
  this.key=await cryptoAPI.importKey('raw',await digest('secret'+room),cipher,false,['encrypt','decrypt'])
  this.keys=await cryptoAPI.generateKey(curve,true,['deriveKey'])
  this.pub=await cryptoAPI.exportKey('jwk',this.keys.publicKey)
  if(this.done)return
  const client=this.client=new Paho.Client('wss://broker.hivemq.com:8884/mqtt',this.id)
  const fail=()=>{if(!this.done)this.emit('error',{})}
  client.onConnectionLost=fail
  client.onMessageArrived=msg=>{
   const packet=msg.payloadBytes
   if(packet.length>131072)return
   this.incoming=this.incoming.then(()=>this.read(packet)).catch(()=>{}) // Ignore unrelated or invalid packets.
  }
  client.connect({useSSL:true,onFailure:fail,onSuccess:()=>{
   if(this.done){client.disconnect();return}
   client.subscribe(this.topic,{qos:1,onFailure:fail,onSuccess:()=>{
    this.emit('open')
    this.heartbeat=setInterval(()=>{
     for(const c of this.peers.values()){
      if(Date.now()-c.last>45000)c.close()
      else if(c.key)c.send(null)
     }
    },10000)
   }})
  }})
 }
 publish(data){
  const iv=random(12)
  this.outgoing=this.outgoing.then(async()=>{
   const payload=await cryptoAPI.encrypt({name:'AES-GCM',iv},this.key,enc.encode(JSON.stringify({...data,from:this.id})))
   if(!this.client.isConnected())return
   const packet=new Uint8Array(payload.byteLength+12)
   packet.set(iv);packet.set(new Uint8Array(payload),12)
   this.client.send(this.topic,packet,1,false)
  }).catch(()=>this.emit('error',{}))
 }
 connect(){
  this.pending=this.channel()
  this.publish({hello:this.pub})
  return this.pending
 }
 channel(){
  const c=new Events()
  c.last=Date.now()
  c.out=Promise.resolve()
  c.seq=0;c.seen=0
  c.send=value=>{
   const seq=++c.seq,iv=random(12)
   c.out=c.out.then(async()=>{
    const body=await cryptoAPI.encrypt({name:'AES-GCM',iv},c.key,enc.encode(JSON.stringify({seq,value})))
    this.publish({to:c.id,iv:[...iv],body:btoa(String.fromCharCode(...new Uint8Array(body)))})
   }).catch(()=>c.close())
  }
  c.close=()=>{
   if(!this.peers.delete(c.id))return
   c.emit('close')
  }
  return c
 }
 async read(packet){
  const content=await cryptoAPI.decrypt({name:'AES-GCM',iv:packet.slice(0,12)},this.key,packet.slice(12))
  const {from,to,hello,accept,iv,body,bye}=JSON.parse(dec.decode(content))
  if(from===this.id||this.done||to&&to!==this.id)return
  if(this.peers.has(from)){
   const c=this.peers.get(from)
   if(bye){c.close();return}
   if(!body)return
   const bytes=Uint8Array.from(atob(body),v=>v.charCodeAt(0))
   const json=await cryptoAPI.decrypt({name:'AES-GCM',iv:new Uint8Array(iv)},c.key,bytes)
   const {seq,value}=JSON.parse(dec.decode(json))
   if(seq<=c.seen)return
   c.seen=seq;c.last=Date.now()
   if(value!==null)c.emit('data',value)
  }else if(!this.guest&&hello||this.guest&&accept&&this.pending){
   const pub=await cryptoAPI.importKey('jwk',hello||accept,curve,false,[])
   const c=this.guest?this.pending:this.channel()
   c.key=await cryptoAPI.deriveKey({name:'ECDH',public:pub},this.keys.privateKey,cipher,false,['encrypt','decrypt'])
   c.id=from
   this.peers.set(from,c)
   this.pending=null
   if(!this.guest){
    this.publish({to:from,accept:this.pub})
    this.emit('connection',c)
    c.emit('open')
   }
  }
 }
 destroy(){
  this.done=true
  clearInterval(this.heartbeat)
  if(!this.client?.isConnected())return
  this.publish({bye:true})
  this.outgoing.then(()=>{if(this.client.isConnected())this.client.disconnect()})
 }
}
