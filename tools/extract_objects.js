const fs=require('fs'),draco=require('draco3d');(async()=>{const b=fs.readFileSync('repo/models/rigid_astronaut.glb'),n=b.readUInt32LE(12),j=JSON.parse(b.slice(20,20+n)),o=28+n;
const D=await draco.createDecoderModule({}),dec=new D.Decoder();
j.images.forEach((im,i)=>{const v=j.bufferViews[im.bufferView];fs.writeFileSync(`ex/img${i}`,b.subarray(o+(v.byteOffset||0),o+(v.byteOffset||0)+v.byteLength))});
j.nodes.forEach((nd,i)=>{if(nd.mesh==null)return;const p=j.meshes[nd.mesh].primitives[0],e=p.extensions.KHR_draco_mesh_compression,bv=j.bufferViews[e.bufferView],buf=b.subarray(o+(bv.byteOffset||0),o+(bv.byteOffset||0)+bv.byteLength);
const db=new D.DecoderBuffer();db.Init(new Int8Array(buf),buf.length);const m=new D.Mesh();if(!dec.DecodeBufferToMesh(db,m).ok())throw i;
const get=(k,c)=>{if(e.attributes[k]==null)return;const a=dec.GetAttributeByUniqueId(m,e.attributes[k]),N=m.num_points()*c,q=D._malloc(N*4);dec.GetAttributeDataArrayForAllPoints(m,a,D.DT_FLOAT32,N*4,q);const r=new Float32Array(D.HEAPF32.buffer,q,N).slice();D._free(q);fs.writeFileSync(`ex/n${i}_${k}.f32`,r)};
get('POSITION',3);get('NORMAL',3);get('TEXCOORD_0',2);const c=m.num_faces()*3,q=D._malloc(c*4);dec.GetTrianglesUInt32Array(m,c*4,q);fs.writeFileSync(`ex/n${i}_I.u32`,new Uint32Array(D.HEAPF32.buffer,q,c).slice());D._free(q);console.log(i,nd.name,m.num_points(),m.num_faces())})})()
