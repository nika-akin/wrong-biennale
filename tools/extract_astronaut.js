/* node extract_astronaut.js models/rigid_astronaut.glb models/astronaut   (needs: npm i draco3d) */
const fs=require('fs'),draco=require('draco3d'),out_=process.argv[3];(async()=>{
const b=fs.readFileSync(process.argv[2]),n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n)),o=20+n+8;
const D=await draco.createDecoderModule({}),dec=new D.Decoder();
const F={5126:[D.DT_FLOAT32,Float32Array,'HEAPF32'],5121:[D.DT_UINT8,Uint8Array,'HEAPU8'],5123:[D.DT_UINT16,Uint16Array,'HEAPU16']};
const node=j.nodes.findIndex(x=>x.skin!=null),nd=j.nodes[node],out={V:[],J:[],W:[],I:[],M:[]};let base=0;
for(const p of j.meshes[nd.mesh].primitives){const e=p.extensions.KHR_draco_mesh_compression,bv=j.bufferViews[e.bufferView],buf=b.subarray(o+(bv.byteOffset||0),o+(bv.byteOffset||0)+bv.byteLength);
 const db=new D.DecoderBuffer();db.Init(new Int8Array(buf),buf.length);const m=new D.Mesh();const st=dec.DecodeBufferToMesh(db,m);if(!st.ok())throw st.error_msg();
 const get=(k,c,ct)=>{const[t,A,H]=F[ct],a=dec.GetAttributeByUniqueId(m,e.attributes[k]),N=m.num_points()*c,by=N*A.BYTES_PER_ELEMENT,q=D._malloc(by);dec.GetAttributeDataArrayForAllPoints(m,a,t,by,q);const r=new A(D[H].buffer,q,N).slice();D._free(q);return r};
 const ac=k=>j.accessors[p.attributes[k]].componentType;out.V.push(get('POSITION',3,5126));out.J.push(get('JOINTS_0',4,ac('JOINTS_0')));out.W.push(get('WEIGHTS_0',4,ac('WEIGHTS_0')));
 const c=m.num_faces()*3,q=D._malloc(c*4);dec.GetTrianglesUInt32Array(m,c*4,q);out.I.push(Uint32Array.from(new Uint32Array(D.HEAPF32.buffer,q,c),v=>v+base));D._free(q);console.log('part',j.materials[p.material]?.name,'points',m.num_points(),'faces',m.num_faces());base+=m.num_points()}
const sk=j.skins[nd.skin],ib=j.accessors[sk.inverseBindMatrices],bv=j.bufferViews[ib.bufferView];const IB=new Float32Array(b.buffer.slice(b.byteOffset+o+(bv.byteOffset||0)+(ib.byteOffset||0),b.byteOffset+o+(bv.byteOffset||0)+(ib.byteOffset||0)+ib.count*64));
const cat=(A,T)=>{const r=new T(A.reduce((s,a)=>s+a.length,0));let k=0;for(const a of A){r.set(a,k);k+=a.length}return r};
fs.writeFileSync(out_+'/a_v.bin',cat(out.V,Float32Array));fs.writeFileSync(out_+'/a_j.bin',cat(out.J,Uint16Array));fs.writeFileSync(out_+'/a_w.bin',cat(out.W,Float32Array));fs.writeFileSync(out_+'/a_i.bin',cat(out.I,Uint32Array));fs.writeFileSync(out_+'/a_ib.bin',IB);
const par={};j.nodes.forEach((x,i)=>(x.children||[]).forEach(c=>par[c]=i));fs.writeFileSync(out_+'/a.json',JSON.stringify({node,joints:sk.joints,nodes:j.nodes.map((x,i)=>({n:x.name,p:par[i]??-1,t:x.translation,r:x.rotation,s:x.scale}))}));
})().catch(e=>{console.error(e);process.exit(1)});
