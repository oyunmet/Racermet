// Araç GLB yolları. public/models/cars/ altına koy.
// Yoksa carModel.js prosedürel modele düşer.
export const CAR_MODELS = {
 tulpar: "/models/cars/tulpar.glb",
 kayra: "/models/cars/kayra.glb",
 bozkurt: "/models/cars/bozkurt.glb",
 sultan: "/models/cars/sultan.glb",
 efsane: "/models/cars/efsane.glb",
 tulparx: "/models/cars/tulparx.glb",
};
// Çevre GLB yolları. public/models/env/ altına koy.
export const ENV_MODELS = {
 buildings: [
 "/models/env/building_a.glb",
 "/models/env/building_b.glb",
 "/models/env/building_c.glb",
 ],
 trees: ["/models/env/tree_a.glb", "/models/env/tree_b.glb"],
 peds: ["/models/env/ped_a.glb", "/models/env/ped_b.glb"],
};
// Draco decoder (CDN). İnternet yoksa /draco/ altına yerel kopya koy.
export const DRACO_DECODER = "https://www.gstatic.com/draco/versioned/decoders/1.5.6/";