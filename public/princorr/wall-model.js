// Generate a glTF in metres from the currently selected print, backing and optional frame.
function buildPrintModel(texture,s,f,m){
const bytes=[],views=[],accessors=[],meshes=[],nodes=[]
function data(a,type,componentType,count,bounds={}){
const ix=views.length
views.push({buffer:0,byteOffset:bytes.length,byteLength:a.byteLength})
bytes.push(...new Uint8Array(a.buffer));while(bytes.length%4)bytes.push(0)
accessors.push({bufferView:ix,componentType,count,type,...bounds});return ix
}
function box(x,y,z,width,height,depth,mat,art=false){
const a=width/2,b=height/2,c=depth/2
const faces=[
[[-a,-b,c],[a,-b,c],[a,b,c],[-a,b,c],[0,0,1]],
[[a,-b,-c],[-a,-b,-c],[-a,b,-c],[a,b,-c],[0,0,-1]],
[[a,-b,c],[a,-b,-c],[a,b,-c],[a,b,c],[1,0,0]],
[[-a,-b,-c],[-a,-b,c],[-a,b,c],[-a,b,-c],[-1,0,0]],
[[-a,b,c],[a,b,c],[a,b,-c],[-a,b,-c],[0,1,0]],
[[-a,-b,-c],[a,-b,-c],[a,-b,c],[-a,-b,c],[0,-1,0]]]
const primitives=[]
for(const [j,face] of faces.entries()){
const normal=face.pop(),p=face.flat()
const attributes={POSITION:data(new Float32Array(p),'VEC3',5126,4,{min:[0,1,2].map(k=>Math.min(...face.map(v=>v[k]))),max:[0,1,2].map(k=>Math.max(...face.map(v=>v[k])))}),NORMAL:data(new Float32Array(Array(4).fill(normal).flat()),'VEC3',5126,4)}
if(art&&j===0)attributes.TEXCOORD_0=data(new Float32Array([0,1,1,1,1,0,0,0]),'VEC2',5126,4)
primitives.push({attributes,indices:data(new Uint16Array([0,1,2,0,2,3]),'SCALAR',5123,6),material:art&&j===0?0:mat})
}
nodes.push({mesh:meshes.length,translation:[x,y,z]});meshes.push({primitives})
}
const w=[9,12,18][s]*.0254,h=w*4/3,d=[.005,.003,.001,.005][m],r=.012
box(0,0,0,w,h,d,1,true)
if(f)for(const sign of [-1,1]){
box(0,sign*(h+r)/2,0,w+2*r,r,.018,2)
box(sign*(w+r)/2,0,0,r,h,.018,2)
}
const flat=color=>({pbrMetallicRoughness:{baseColorFactor:[...color,1],metallicFactor:0,roughnessFactor:.7}})
const model={asset:{version:'2.0'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,meshes,buffers:[{uri:'data:application/octet-stream;base64,'+btoa(String.fromCharCode(...bytes)),byteLength:bytes.length}],bufferViews:views,accessors,images:[{uri:texture}],textures:[{source:0}],materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:[.38,.5,.93,.8][m]}},flat([.22,.21,.2]),flat([[0,0,0],[.018,.015,.013],[.53,.25,.09],[1,.97,.92]][f])]}
return URL.createObjectURL(new Blob([JSON.stringify(model)],{type:'model/gltf+json'}))
}
