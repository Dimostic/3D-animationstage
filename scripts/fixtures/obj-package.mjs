import {gltfPackageFixture} from './gltf-package.mjs';
export function objPackageFixture(){
 const obj='# Original example: one textured quad\nmtllib materials/paint.mtl\no Painted panel\nv -1 0 0\nv 1 0 0\nv 1 0 2\nv -1 0 2\nvt 0 0\nvt 1 0\nvt 1 1\nvt 0 1\nvn 0 -1 0\nusemtl Painted wood\nf 1/1/1 2/2/1 3/3/1 4/4/1\n',mtl='newmtl Painted wood\nKd 0.8 0.6 0.4\nKe 0 0 0\nNs 100\nd 0.8\nmap_Kd -s 1 1 1 -o 0 0 0 "../textures/Panel color.png"\nKa 0.1 0.1 0.1\n';
 return {model:'prop/panel.obj',obj,mtl,files:new Map([['prop/panel.obj',Buffer.from(obj)],['prop/materials/paint.mtl',Buffer.from(mtl)],['prop/textures/Panel color.png',gltfPackageFixture().files.get('bundle/textures/Tiny color.png')]])};
}
