// rumah.js — rumah dua lantai gaya miniatur. Pakai: scene.add(buatRumah(THREE))
export function buatRumah(THREE) {
  const rumah = new THREE.Group();
  let s = 7;                                   // acak tetap: hasil selalu sama
  const acak = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const mat = (color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
  const M = {
    dinding: mat('#f3f0e9'), genteng: mat('#ffffff', 0.7), atap: mat('#b9503c'),
    lis: mat('#cf6b52'), kayu: mat('#c9a577'), kayuTua: mat('#a98255'),
    kaca: mat('#4c565c', 0.15), putih: mat('#eeeae0'), batu: mat('#cfccc4'),
    tanah: mat('#8b7355'), rumput: mat('#7fae45'), daun: mat('#ffffff')
  };
  const pasang = (mesh, x, y, z, induk = rumah) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = mesh.receiveShadow = true;
    induk.add(mesh);
    return mesh;
  };
  const kotak = (w, h, d, m, x, y, z, induk) =>
    pasang(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, induk);

  // Prisma segi banyak (dinding + pelana)
  const prisma = (titik, tebal, m) => {
    const bentuk = new THREE.Shape(titik.map(p => new THREE.Vector2(...p)));
    const g = new THREE.ExtrudeGeometry(bentuk, { depth: tebal, bevelEnabled: false });
    g.translate(0, 0, -tebal / 2);
    return new THREE.Mesh(g, m);
  };

  // Bidang atap miring dari (z0,y0) atas ke (z1,y1) bawah, lengkap genteng
  function bidangAtap(lebar, z0, y0, z1, y1, induk) {
    const panjang = Math.hypot(z1 - z0, y0 - y1);
    const g = new THREE.Group();
    g.position.set(0, (y0 + y1) / 2, (z0 + z1) / 2);
    g.rotation.x = Math.atan2(y0 - y1, z1 - z0);
    induk.add(g);
    kotak(lebar, 0.1, panjang, M.atap, 0, 0, 0, g);
    const kolom = Math.round(lebar / 0.18), baris = Math.round(panjang / 0.24);
    const lw = lebar / kolom, pb = panjang / baris;
    const geo = new THREE.CylinderGeometry(lw * 0.48, lw * 0.52, pb * 1.08, 8, 1, false, Math.PI / 2, Math.PI);
    geo.rotateX(Math.PI / 2);
    geo.scale(1, 0.55, 1);
    const inst = new THREE.InstancedMesh(geo, M.genteng, kolom * baris);
    const o = new THREE.Object3D(), c = new THREE.Color();
    let i = 0;
    for (let b = 0; b < baris; b++) for (let k = 0; k < kolom; k++, i++) {
      o.position.set(-lebar / 2 + lw * (k + 0.5), 0.06, -panjang / 2 + pb * (b + 0.5));
      o.rotation.x = -0.07;
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
      inst.setColorAt(i, c.set('#d9705a').offsetHSL(0, 0, (acak() - 0.5) * 0.08));
    }
    inst.castShadow = inst.receiveShadow = true;
    g.add(inst);
  }

  // Jendela menghadap +z
  function jendela(w, h, x, y, z, putarY = 0, daunJendela = false, induk = rumah) {
    const g = new THREE.Group();
    pasang(g, x, y, z, induk);
    g.rotation.y = putarY;
    kotak(w + 0.16, h + 0.16, 0.08, M.kayu, 0, 0, 0, g);
    kotak(w, h, 0.04, M.kaca, 0, 0, 0.04, g);
    for (const dx of [-w / 2, 0, w / 2]) kotak(0.05, h, 0.05, M.putih, dx, 0, 0.07, g);
    for (const dy of [-h / 2, h / 6, h / 2]) kotak(w, 0.05, 0.05, M.putih, 0, dy, 0.07, g);
    kotak(w + 0.28, 0.08, 0.18, M.kayu, 0, -h / 2 - 0.1, 0.06, g);
    if (daunJendela) for (const sisi of [-1, 1])
      kotak(0.22, h + 0.08, 0.06, M.kayuTua, sisi * (w / 2 + 0.21), 0, 0.02, g);
  }

  // === Halaman ===
  kotak(7.6, 0.25, 7.2, M.tanah, 0.2, -0.27, 0.4);
  kotak(7.6, 0.14, 7.2, M.rumput, 0.2, -0.075, 0.4);
  const rumputGeo = new THREE.ConeGeometry(0.025, 0.1, 3);
  const rumput = new THREE.InstancedMesh(rumputGeo, M.rumput, 2500);
  const o = new THREE.Object3D();
  for (let i = 0; i < 2500; i++) {
    o.position.set(0.2 + (acak() - 0.5) * 7.5, 0.04, 0.4 + (acak() - 0.5) * 7.1);
    o.updateMatrix();
    rumput.setMatrixAt(i, o.matrix);
  }
  rumput.receiveShadow = true;
  rumah.add(rumput);

  // === Badan rumah: lebar 4.4, dalam 4, tinggi 3.5, atap 2.3 ===
  const W = 4.4, D = 4, H = 3.5, R = 2.3;
  const badan = prisma([[-D/2, 0], [D/2, 0], [D/2, H], [0, H+R], [-D/2, H]], W, M.dinding);
  badan.rotation.y = Math.PI / 2;
  pasang(badan, 0, 0, 0);

  // === Atap utama ===
  const zTepi = D/2 + 0.35, yTepi = H + R - R * zTepi / (D/2);
  for (const putar of [0, Math.PI]) {
    const sisi = new THREE.Group();
    sisi.rotation.y = putar;
    rumah.add(sisi);
    bidangAtap(W + 0.5, 0, H + R + 0.08, zTepi, yTepi + 0.08, sisi);
    for (const x of [-W/2 - 0.27, W/2 + 0.27]) {
      const lis = kotak(0.12, 0.2, Math.hypot(zTepi, H + R - yTepi), M.lis,
        x, (H + R + yTepi) / 2 + 0.06, zTepi / 2, sisi);
      lis.rotation.x = Math.atan2(H + R - yTepi, zTepi);
    }
  }
  kotak(W + 0.6, 0.14, 0.22, M.lis, 0, H + R + 0.14, 0);

  // Cerobong dan pipa
  kotak(0.5, 0.85, 0.5, M.lis, 1.55, 5.95, 0);
  kotak(0.72, 0.14, 0.72, M.atap, 1.55, 6.44, 0);
  kotak(0.34, 0.18, 0.34, M.kayuTua, 1.55, 6.6, 0);
  kotak(0.54, 0.1, 0.54, M.lis, 1.55, 6.74, 0);
  kotak(0.18, 0.6, 0.18, M.putih, -1.6, 5.85, -0.1);

  // === Jendela loteng (dormer) ===
  const dx = -0.4;
  pasang(prisma([[-0.55, 3.9], [0.55, 3.9], [0.55, 4.9], [0, 5.35], [-0.55, 4.9]], 0.9, M.kayu), dx, 0, 0.95);
  jendela(0.5, 0.55, dx, 4.6, 1.44);
  for (const arah of [1, -1]) {
    const g = new THREE.Group();
    g.position.set(dx, 0, 0.95);
    g.rotation.y = arah * Math.PI / 2;
    rumah.add(g);
    bidangAtap(1.25, 0, 5.45, 0.78, 4.82, g);
  }

  // === Jendela samping (sisi pelana) ===
  const kanan = W/2 + 0.04, hadapKanan = Math.PI / 2;
  for (const z of [0.85, -0.85]) for (const y of [1.05, 2.65])
    jendela(0.65, 0.85, kanan, y, z, hadapKanan);
  jendela(0.45, 0.65, kanan, 4.2, 0, hadapKanan);

  // === Jendela depan lantai atas ===
  const depan = D/2 + 0.04;
  jendela(0.6, 0.85, 0.7, 2.65, depan, 0, true);
  kotak(1.15, 1.15, 0.3, M.kayu, -1.25, 2.65, D/2 + 0.15);
  kotak(0.95, 0.95, 0.04, M.putih, -1.25, 2.65, D/2 + 0.31);
  for (let i = -3; i <= 3; i++) kotak(0.03, 0.95, 0.03, M.kayuTua, -1.25 + i * 0.13, 2.65, D/2 + 0.35);
  for (const y of [2.45, 2.85]) kotak(0.95, 0.04, 0.03, M.kayuTua, -1.25, y, D/2 + 0.36);
  kotak(1.3, 0.12, 0.45, M.kayuTua, -1.25, 3.28, D/2 + 0.2);

  // === Teras ===
  kotak(4.3, 0.16, 1.45, M.batu, -0.35, 0.08, D/2 + 0.7);
  const teras = new THREE.Group();
  teras.position.x = -0.35;
  rumah.add(teras);
  bidangAtap(4.4, D/2, 2.05, D/2 + 1.55, 1.55, teras);
  kotak(4.3, 0.14, 0.12, M.kayu, -0.35, 1.45, D/2 + 1.3);
  for (const x of [-2.35, -0.65, 0.55, 1.65]) {
    kotak(0.13, 1.35, 0.13, M.kayu, x, 0.8, D/2 + 1.3);
    kotak(0.22, 0.12, 0.22, M.kayuTua, x, 0.2, D/2 + 1.3);
  }
  // Pintu
  kotak(0.85, 1.5, 0.08, M.kayuTua, 1.1, 0.9, depan);
  for (const x of [0.92, 1.28]) for (const y of [0.55, 1.2]) kotak(0.26, 0.5, 0.04, M.kayu, x, y, depan + 0.05);
  // Jendela etalase dan bangku
  jendela(1.1, 0.65, -0.85, 1.05, depan);
  kotak(1.5, 0.08, 0.4, M.kayu, -0.85, 0.48, D/2 + 0.45);
  for (const x of [-1.5, -0.2]) kotak(0.1, 0.3, 0.32, M.kayuTua, x, 0.3, D/2 + 0.45);

  // Jalan setapak
  for (let i = 0; i < 3; i++) kotak(1, 0.05, 0.36, M.batu, 0.6, 0.02, 3.53 + i * 0.4);

  // === Tanaman ===
  const daunGeo = new THREE.IcosahedronGeometry(1, 0);
  function rimbun(x, y, z, r, jumlah, warna) {
    const inst = new THREE.InstancedMesh(daunGeo, M.daun, jumlah);
    const c = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < jumlah; i++) {
      v.set(acak() - 0.5, acak() - 0.5, acak() - 0.5).normalize().multiplyScalar(r * (0.55 + acak() * 0.45));
      o.position.set(x + v.x, y + v.y, z + v.z);
      o.rotation.set(acak() * 3, acak() * 3, 0);
      o.scale.setScalar(r * 0.16);
      o.updateMatrix();
      inst.setMatrixAt(i, o.matrix);
      inst.setColorAt(i, c.set(warna).offsetHSL(0, 0, (acak() - 0.5) * 0.12));
    }
    inst.castShadow = inst.receiveShadow = true;
    rumah.add(inst);
  }
  // Pohon
  pasang(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 1.5, 8), M.tanah), 3.25, 0.75, -1.4);
  rimbun(3.25, 2.0, -1.4, 0.95, 550, '#77a83d');
  rimbun(3.25, 2.75, -1.4, 0.65, 300, '#86b648');
  // Semak bulat
  rimbun(2.75, 0.3, 1.9, 0.36, 180, '#8db33f');
  rimbun(2.8, 0.28, 0.2, 0.3, 140, '#86ad3c');
  // Semak rendah
  for (const [x, z, r] of [[2.0, 2.6, .34], [2.3, 2.95, .28], [1.75, 3.0, .22], [-2.9, 2.6, .3], [2.9, -0.5, .3]])
    rimbun(x, r * 0.55, z, r, 90, '#4f7f3a');

  return rumah;
}
