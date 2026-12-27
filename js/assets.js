// Loads the baked models (.bin) and textures (.webp).
import * as T from "../lib/three.module.min.js";
const base = "assets/";
export const prog = { n: 0, t: 1, cb: null };
const tick = () => {
  prog.n++;
  prog.cb && prog.cb(prog.n / prog.t);
};
const PK={"b1_bark.bin":[0,35112],"b1_leaf.bin":[35112,47496],"b2_bark.bin":[82608,36072],"b2_leaf.bin":[118680,48936],"b3_bark.bin":[167616,42056],"b3_leaf.bin":[209672,56716],"bark_c.webp":[266388,8826],"bark_n.webp":[275216,51720],"blos.bin":[326936,612],"bones.bin":[327548,150672],"bones_c.webp":[478220,142924],"bones_n.webp":[621144,97004],"c1_bark.bin":[718148,52780],"c1_leaf.bin":[770928,59060],"c2_bark.bin":[829988,50800],"c2_leaf.bin":[880788,52008],"creep.bin":[932796,432],"cycad.bin":[933228,7460],"fern0.bin":[940688,5956],"fern1.bin":[946644,5356],"fern_lo.bin":[952000,1552],"foliage_c.webp":[953552,565972],"foliage_n.webp":[1519524,368922],"g_ash_c.webp":[1888448,38192],"g_ash_n.webp":[1926640,315046],"g_litter_c.webp":[2241688,130694],"g_litter_n.webp":[2372384,204198],"g_moss_c.webp":[2576584,132474],"g_moss_n.webp":[2709060,287478],"g_mud_c.webp":[2996540,47756],"g_mud_n.webp":[3044296,269300],"g_prairie_c.webp":[3313596,242274],"g_prairie_n.webp":[3555872,148118],"g_sand_c.webp":[3703992,45148],"g_sand_n.webp":[3749140,80352],"hatch.bin":[3829492,628276],"hatch_c.webp":[4457768,360050],"hatch_fur.bin":[4817820,1848324],"hatch_n.webp":[6666144,648728],"height.bin":[7314872,1435434],"herb.bin":[8750308,616],"horse.bin":[8750924,524],"king.bin":[8751448,730580],"king_c.webp":[9482028,381608],"king_n.webp":[9863636,804222],"land.json":[10667860,82],"log.bin":[10667944,171664],"log_c.webp":[10839608,534280],"log_n.webp":[11373888,1218686],"mask.bin":[12592576,1438872],"nest.bin":[14031448,135160],"nest_c.webp":[14166608,208918],"nest_n.webp":[14375528,304240],"p1_bark.bin":[14679768,2304],"p1_leaf.bin":[14682072,5352],"pads.bin":[14687424,336],"reed.bin":[14687760,616],"rock.bin":[14688376,21380],"rock_c.webp":[14709756,7318],"rock_n.webp":[14717076,24408],"sh_bark.bin":[14741484,32604],"sh_leaf.bin":[14774088,35980],"sn_bark.bin":[14810068,8860],"trees.json":[14818928,384],"trees_c.webp":[14819312,1054436],"trees_n.webp":[15873748,1754376],"twig.bin":[17628124,336]},GR={"teen":"v1","sub":"v1b","liz":"v1b","frog":"v1b","mammal":"v1c","turtle":"v1c","lepto":"v2","thes":"v2","edmo":"v2","trike":"v2b","trikej":"v2b","orni":"v3","croc":"v3b","nano":"v3b","anky":"v3b","pachy":"v3b","raptor":"v3c","anzu":"v3d","toro":"hc1","denver":"hc1","sphae":"hc1","pachyj":"hc2","trier":"hc2","pecti":"hc2b","eoneo":"hc3","avis":"hc3","broda":"hc3b","alamo":"w1","dineo":"w1","augus":"w1","carno":"w2","joaq":"w2","titmy":"w2","majun":"w3","masia":"w3","rapet":"w4","rahon":"w4","minqa":"w5","chena":"w5","rajas":"w6","isisa":"w6","magya":"w7","zalmo":"w7","aster":"w7","charo":"w8","oloro":"w8","vega":"w8","qianz":"w9","coryt":"w9","tarbo":"w10","theri":"w10","deino":"w10b","coelo":"o1","dilo":"o1","allo":"o2","brachio":"o2"};let pk;const got=[];
const part=async i=>{for(let k=0;;k++){try{const r=await fetch(base+'pack'+i+'.json');if(!r.ok)throw new Error('pack '+r.status);const rd=r.body.getReader(),td=new TextDecoder(),T0=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;T0.push(td.decode(value,{stream:true}));got[i]=n+=value.length;prog.cb&&prog.cb(got.reduce((a,b)=>a+(b||0),0)/23504630*.92)}const c=atob(T0.join('').slice(1,-1)),u=new Uint8Array(c.length);for(let q=0;q<c.length;q++)u[q]=c.charCodeAt(q);return u}catch(e){if(k>1)throw e;await new Promise(r=>setTimeout(r,800))}}};
const pack=()=>pk??=(async()=>{const a=await Promise.all([0,1,2,3,4,5,6].map(part)),o=new Uint8Array(17628460);let n=0;for(const u of a){o.set(u,n);n+=u.length}return o.buffer})();
const LZ={},lazy=k=>LZ[k]??=(async()=>{const r=await fetch(base+'x_'+k+'.json');if(!r.ok)throw new Error(k+' '+r.status);return r.json()})().catch(e=>{delete LZ[k];throw e}).finally(()=>{const K=Object.keys(LZ);if(K.length>4&&K[0]!=k)setTimeout(()=>delete LZ[K[0]],4e3)});
const get=async(f,as)=>{const e=PK[f];let v;if(e)v=(await pack()).slice(e[0],e[0]+e[1]);else{const sp=f.split('.')[0].split('_')[0],q=(await lazy(GR[sp]||sp))[f];if(!q)throw new Error(f);const c=atob(q),u=new Uint8Array(c.length);for(let i=0;i<c.length;i++)u[i]=c.charCodeAt(i);v=u.buffer}return as=='arrayBuffer'?v:as=='json'?JSON.parse(new TextDecoder().decode(v)):new Blob([v],{type:'image/webp'})};
export const json = (f) => get(f, "json"),
  raw = (f) => get(f, "arrayBuffer");
const TY = { i16: Int16Array, i8: Int8Array, u16: Uint16Array, u8: Uint8Array, u32: Uint32Array };
/** Reads one .bin: [u32 header size][json header][buffers]. */
export async function bin(name) {
  const b = await raw(name + ".bin"),
    hl = new DataView(b).getUint32(0, true),
    m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, hl)).trim()),
    o = 4 + hl,
    g = new T.BufferGeometry(),
    V = (k) => {
      const [t, , p, l] = m.a[k];
      return new TY[t](b, o + p, l);
    };
  const q = V("position"),
    n = q.length / 4,
    P = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = q[i * 4 + k] * m.scale + m.off[k];
  g.setAttribute("position", new T.BufferAttribute(P, 3));
  g.setAttribute("normal", new T.BufferAttribute(V("normal"), 4, true));
  if (m.a.uv) g.setAttribute("uv", new T.BufferAttribute(V("uv"), 2, true));
  if (m.a.color) g.setAttribute("color", new T.BufferAttribute(V("color"), 4, true));
  if (m.a.skinIndex) {
    g.setAttribute("skinIndex", new T.BufferAttribute(V("skinIndex"), 4));
    g.setAttribute("skinWeight", new T.BufferAttribute(V("skinWeight"), 4, true));
  }
  g.setIndex(new T.BufferAttribute(V("index"), 1));
  return { g, m };
}
const img = async (f) =>
  createImageBitmap(await get(f, "blob"), {
    colorSpaceConversion: "none",
    premultiplyAlpha: "none",
    imageOrientation: "flipY",
  });
export async function tex(f, srgb = true, o = {}) {
  const t = new T.Texture(await img(f));
  t.flipY = false;
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.anisotropy = o.an ?? 4;
  if (o.wrap) t.wrapS = t.wrapT = o.wrap;
  t.needsUpdate = true;
  return t;
}
/** Stacks same-size images into one array texture. */
export async function texArray(files, srgb, S = 1024) {
  const D = new Uint8Array(S * S * 4 * files.length),
    c = document.createElement("canvas");
  c.width = c.height = S;
  const x = c.getContext("2d", { willReadFrequently: true });
  let i = 0;
  for (const b of await Promise.all(files.map(img))) {
    x.drawImage(b, 0, 0, S, S);
    D.set(x.getImageData(0, 0, S, S).data, S * S * 4 * i++);
    b.close();
  }
  const t = new T.DataArrayTexture(D, S, S, files.length);
  t.format = T.RGBAFormat;
  t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
