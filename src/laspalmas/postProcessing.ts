import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

const NFSMW_GRADE_SHADER = {
  uniforms: {
    tDiffuse: { value: null },
    uSpeedFactor: { value: 0.0 },
    uSpeedbreaker: { value: 0.0 },
    uMwGrade: { value: 1.0 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uSpeedFactor;
    uniform float uSpeedbreaker;
    uniform float uMwGrade;
    varying vec2 vUv;

    void main() {
      vec2 toCenter = vUv - vec2(0.5);
      float dist = length(toCenter);
      vec2 dir = dist > 0.0001 ? toCenter / dist : vec2(0.0);

      // Speed-reactive radial blur & edge chromatic split (classic NFSMW 2005 high-speed sense)
      float blurAmp = uSpeedFactor * 0.015 * smoothstep(0.18, 0.72, dist);
      vec3 col = vec3(0.0);
      if (blurAmp > 0.0003) {
        vec2 chroma = dir * blurAmp * 0.65;
        for (int i = 0; i < 6; i++) {
          float fi = float(i) / 5.0;
          vec2 offset = toCenter * (fi * blurAmp * 2.2);
          col.r += texture2D(tDiffuse, vUv - offset + chroma).r;
          col.g += texture2D(tDiffuse, vUv - offset).g;
          col.b += texture2D(tDiffuse, vUv - offset - chroma).b;
        }
        col /= 6.0;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      // Signature Most Wanted 2005 warm amber-gold highlights & slate shadows (calibrated without clipping whites)
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 mwShadow = vec3(0.92, 0.96, 1.03);
      vec3 mwHighlight = vec3(1.06, 0.99, 0.85);
      vec3 graded = col * mix(mwShadow, mwHighlight, smoothstep(0.08, 0.88, luma));
      graded = mix(vec3(luma), graded, 1.10);
      col = mix(col, graded, uMwGrade);

      // Speedbreaker (bullet-time) desaturated cyan/amber edge surge
      if (uSpeedbreaker > 0.01) {
        vec3 sbTint = mix(vec3(luma), col, 0.55) * vec3(0.86, 1.05, 1.16);
        col = mix(col, sbTint, uSpeedbreaker * 0.68);
        float sbEdge = smoothstep(0.32, 0.78, dist) * uSpeedbreaker;
        col += vec3(0.12, 0.34, 0.48) * sbEdge * 0.35;
      }

      // Subtle cinematic vignette (stronger at top speed)
      float vig = smoothstep(0.85, 0.32 - uSpeedFactor * 0.08, dist);
      col *= mix(1.0, 0.75 + 0.25 * vig, 0.50 + uSpeedFactor * 0.35);

      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }
  `,
};

export interface PostPipeline {
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  mwPass: ShaderPass;
  setSize: (w: number, h: number) => void;
  update: (params: {
    speedKmh: number;
    speedbreakerActive: boolean;
    nosActive: boolean;
    isMwAtmosphere: boolean;
  }) => void;
  dispose: () => void;
}

export function createNfsmwPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
): PostPipeline {
  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    0.22, // controlled strength
    0.42, // tight radius
    1.12, // threshold > 1.0 so only true HDR emissives bloom
  );
  composer.addPass(bloomPass);

  const mwPass = new ShaderPass(NFSMW_GRADE_SHADER);
  composer.addPass(mwPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  let sbSmooth = 0;

  return {
    composer,
    bloomPass,
    mwPass,
    setSize: (w: number, h: number) => {
      composer.setSize(w, h);
      bloomPass.resolution.set(w, h);
    },
    update: ({ speedKmh, speedbreakerActive, nosActive, isMwAtmosphere }) => {
      const speedNorm = THREE.MathUtils.clamp((speedKmh - 105) / 145, 0, 1);
      const targetSb = speedbreakerActive ? 1 : 0;
      sbSmooth += (targetSb - sbSmooth) * 0.18;

      mwPass.uniforms.uSpeedFactor.value = nosActive ? Math.max(0.65, speedNorm) : speedNorm;
      mwPass.uniforms.uSpeedbreaker.value = sbSmooth;
      mwPass.uniforms.uMwGrade.value = isMwAtmosphere ? 1.0 : 0.15;

      bloomPass.strength = isMwAtmosphere
        ? 0.22 + sbSmooth * 0.14 + (nosActive ? 0.10 : 0)
        : 0.34 + sbSmooth * 0.16;
      bloomPass.threshold = isMwAtmosphere ? 1.12 : 0.96;
    },
    dispose: () => {
      bloomPass.dispose();
      mwPass.dispose();
      outputPass.dispose();
      composer.dispose();
    },
  };
}
