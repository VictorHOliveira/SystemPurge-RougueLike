import Phaser from 'phaser';

/**
 * Sprites pequenos (tiles, entidades, FX e ícones) ficam num único texture atlas
 * gerado por `npm run atlas` (scripts/build-atlas.mjs). Cada frame do atlas tem o
 * mesmo nome da antiga chave de textura, então o resto do código continua usando
 * chaves como 'tile_wall' ou 'enemy_boss' através destes helpers.
 */
export const ATLAS_KEY = 'atlas';

let atlasFrames = new Set<string>();

/** Chame uma vez depois que o atlas terminou de carregar. */
export function registerAtlas(scene: Phaser.Scene): void {
  if (!scene.textures.exists(ATLAS_KEY)) return;
  atlasFrames = new Set(scene.textures.get(ATLAS_KEY).getFrameNames());
}

export function inAtlas(key: string): boolean {
  return atlasFrames.has(key);
}

/** Converte uma chave lógica em [textura, frame] do Phaser. */
export function texRef(key: string): [string, string | undefined] {
  return atlasFrames.has(key) ? [ATLAS_KEY, key] : [key, undefined];
}

export function hasTex(scene: Phaser.Scene, key: string): boolean {
  return atlasFrames.has(key) || scene.textures.exists(key);
}

export function addImage(scene: Phaser.Scene, x: number, y: number, key: string): Phaser.GameObjects.Image {
  const [tex, frame] = texRef(key);
  return scene.add.image(x, y, tex, frame);
}

export function setTex<T extends Phaser.GameObjects.Components.Texture>(obj: T, key: string): T {
  const [tex, frame] = texRef(key);
  obj.setTexture(tex, frame);
  return obj;
}
