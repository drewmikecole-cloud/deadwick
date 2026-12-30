import * as T from '../vendor/three.module.js';
import { character } from './characters.js';

export function portraits(renderer) {
  const size = 224, cache = new Map();
  const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.SRGBColorSpace, samples: 4 });
  const pixels = new Uint8Array(size * size * 4);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  const image = context.createImageData(size, size);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(23, 1, .05, 12);
  scene.background = new T.Color('#4a4030');
  const luminaire = new T.DirectionalLight('#fff0d8', 1.65);
  luminaire.position.set(-2, 3, 4);
  scene.add(luminaire, new T.HemisphereLight('#dfedf1', '#777b72', 1.8));
  function render(key) {
    const model = character(JSON.parse(key)), previous = renderer.getRenderTarget();
    model.root.rotation.y = -.3;
    camera.position.set(.1, model.eyeY + .01, 1.02);
    camera.lookAt(0, model.eyeY - .03, 0);
    scene.add(model.root);
    try {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, size, size, pixels);
    } finally {
      renderer.setRenderTarget(previous);
      model.dispose();
    }
    const stride = size * 4;
    for (let y = 0; y < size; y++) image.data.set(pixels.subarray(y * stride, (y + 1) * stride), (size - 1 - y) * stride);
    context.putImageData(image, 0, 0);
    return canvas.toDataURL('image/png');
  }
  return (scope) => {
    for (const element of scope.querySelectorAll('[data-portrait]:empty')) {
      const key = element.dataset.portrait;
      if (!cache.has(key)) {
        if (cache.size >= 120) cache.delete(cache.keys().next().value);
        cache.set(key, render(key));
      }
      const picture = document.createElement('img');
      picture.alt = '';
      picture.src = cache.get(key);
      element.append(picture);
    }
  };
}
