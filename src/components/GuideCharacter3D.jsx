import React, { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, useGLTF } from '@react-three/drei';
import { SkeletonUtils } from 'three-stdlib';

export const MODEL_URLS = {
  girl: '/models/girl_guide.glb',
  boy: '/models/boy_guide.glb',
};

const DRACO_PATH = '/draco/';

// Preload both Draco-compressed models from local offline assets
useGLTF.preload(MODEL_URLS.girl, DRACO_PATH);
useGLTF.preload(MODEL_URLS.boy, DRACO_PATH);

const ONE_SHOT_ANIMS = new Set(['Wave', 'Jump', 'Appear', 'Disappear', 'Celebrate']);

/**
 * Reusable 3D Character mesh + NLA Animation & Morph Target Lip-Sync controller.
 * Uses SkeletonUtils.clone so multiple canvases (Welcome Hero + Floating Overlay)
 * can mount the same .glb simultaneously without stealing scene nodes.
 */
export function GuideCharacterModel({
  character = 'girl',
  animation = 'Idle',
  animationNonce = 0,
  followUpAnimation = 'Idle',
  isSpeaking = false,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  onAnimationFinished,
}) {
  const url = MODEL_URLS[character] || MODEL_URLS.girl;
  const gltf = useGLTF(url, DRACO_PATH);

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
      }
    });
    return clone;
  }, [gltf.scene]);

  const groupRef = useRef();
  const mixerRef = useRef(null);
  const actionsRef = useRef({});
  const activeActionRef = useRef(null);
  const morphMeshesRef = useRef([]);
  const blinkStateRef = useRef({ nextBlinkAt: 2.4, blinkStart: -1 });
  const followUpRef = useRef(followUpAnimation);
  const onFinishedRef = useRef(onAnimationFinished);

  followUpRef.current = followUpAnimation;
  onFinishedRef.current = onAnimationFinished;

  // Collect all skinned meshes that expose morph targets (MouthOpen, MouthWide, Blink)
  useEffect(() => {
    const meshes = [];
    clonedScene.traverse((obj) => {
      if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
        meshes.push(obj);
      }
    });
    morphMeshesRef.current = meshes;
  }, [clonedScene]);

  // Build AnimationMixer & actions map once per cloned scene
  useEffect(() => {
    const mixer = new THREE.AnimationMixer(clonedScene);
    mixerRef.current = mixer;
    const actions = {};
    for (const clip of gltf.animations || []) {
      actions[clip.name] = mixer.clipAction(clip);
    }
    actionsRef.current = actions;

    const handleFinished = (event) => {
      const finishedName = event.action?.getClip()?.name;
      if (onFinishedRef.current) {
        onFinishedRef.current(finishedName);
      }
      // Stay hidden after Disappear; otherwise crossfade into followUpAnimation
      if (finishedName && finishedName !== 'Disappear' && ONE_SHOT_ANIMS.has(finishedName)) {
        const nextName = followUpRef.current || 'Idle';
        const nextAction = actionsRef.current[nextName] || actionsRef.current.Idle;
        if (nextAction && nextAction !== event.action) {
          nextAction.reset();
          nextAction.setLoop(THREE.LoopRepeat, Infinity);
          nextAction.fadeIn(0.24).play();
          event.action.fadeOut(0.24);
          activeActionRef.current = nextAction;
        }
      }
    };

    mixer.addEventListener('finished', handleFinished);
    return () => {
      mixer.removeEventListener('finished', handleFinished);
      mixer.stopAllAction();
      mixer.uncacheRoot(clonedScene);
      mixerRef.current = null;
      actionsRef.current = {};
      activeActionRef.current = null;
    };
  }, [clonedScene, gltf.animations]);

  // Trigger requested animation cleanly with smooth crossfade
  useEffect(() => {
    const actions = actionsRef.current;
    const targetAction = actions[animation] || actions.Idle;
    if (!targetAction) return;

    const prevAction = activeActionRef.current;
    const isOneShot = ONE_SHOT_ANIMS.has(animation);

    targetAction.reset();
    if (isOneShot) {
      targetAction.setLoop(THREE.LoopOnce, 1);
      targetAction.clampWhenFinished = animation === 'Disappear';
    } else {
      targetAction.setLoop(THREE.LoopRepeat, Infinity);
      targetAction.clampWhenFinished = false;
    }

    if (prevAction && prevAction !== targetAction) {
      prevAction.fadeOut(0.2);
      targetAction.fadeIn(0.2).play();
    } else {
      targetAction.play();
    }

    activeActionRef.current = targetAction;
  }, [animation, animationNonce]);

  // Advance mixer + animate natural Blink + audio-synced MouthOpen / MouthWide shape keys
  useFrame((state, delta) => {
    const clampedDelta = Math.min(delta, 0.06);
    if (mixerRef.current) {
      mixerRef.current.update(clampedDelta);
    }

    const t = state.clock.elapsedTime;
    const meshes = morphMeshesRef.current;
    if (!meshes.length) return;

    // Natural blink every ~2.8–5.2 seconds
    const bs = blinkStateRef.current;
    let blinkWeight = 0;
    if (t >= bs.nextBlinkAt && bs.blinkStart < 0) {
      bs.blinkStart = t;
    }
    if (bs.blinkStart >= 0) {
      const elapsed = t - bs.blinkStart;
      if (elapsed < 0.08) {
        blinkWeight = elapsed / 0.08;
      } else if (elapsed < 0.18) {
        blinkWeight = 1 - (elapsed - 0.08) / 0.1;
      } else {
        bs.blinkStart = -1;
        bs.nextBlinkAt = t + 2.8 + Math.random() * 2.4;
        blinkWeight = 0;
      }
    }

    // Smooth speech lip-sync modulation when talking
    const mouthTargetOpen = isSpeaking
      ? Math.max(
          0.08,
          Math.min(
            0.92,
            0.42 +
              Math.sin(t * 15.5) * 0.28 +
              Math.sin(t * 24.3) * 0.18 +
              Math.cos(t * 9.1) * 0.12
          )
        )
      : 0;

    const mouthTargetWide = isSpeaking
      ? Math.max(0.05, Math.min(0.75, 0.3 + Math.sin(t * 11.2 + 1.1) * 0.24))
      : animation === 'Celebrate' || animation === 'Wave'
        ? 0.26
        : 0.05;

    for (const mesh of meshes) {
      const dict = mesh.morphTargetDictionary;
      const infl = mesh.morphTargetInfluences;

      if (dict.Blink !== undefined) {
        infl[dict.Blink] = THREE.MathUtils.lerp(infl[dict.Blink] || 0, blinkWeight, 0.45);
      }
      if (dict.MouthOpen !== undefined) {
        infl[dict.MouthOpen] = THREE.MathUtils.lerp(
          infl[dict.MouthOpen] || 0,
          mouthTargetOpen,
          isSpeaking ? 0.38 : 0.2
        );
      }
      if (dict.MouthWide !== undefined) {
        infl[dict.MouthWide] = THREE.MathUtils.lerp(
          infl[dict.MouthWide] || 0,
          mouthTargetWide,
          0.25
        );
      }
    }
  });

  return (
    <group ref={groupRef} position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <primitive object={clonedScene} />
    </group>
  );
}

/**
 * Offline studio lighting rig (zero CDN HDRI fetch) tailored for warm Nepali civic-tech visuals.
 */
export function CivicStudioLighting() {
  return (
    <>
      <hemisphereLight intensity={1.25} color="#fffaf0" groundColor="#c7d2fe" />
      <directionalLight position={[2.2, 3.4, 2.8]} intensity={1.75} color="#fff8eb" />
      <directionalLight position={[-2.5, 2.0, 1.8]} intensity={0.75} color="#dbeafe" />
      <directionalLight position={[0.2, 2.2, -2.5]} intensity={0.65} color="#fde68a" />
      <ContactShadows
        position={[0, 0.004, 0]}
        opacity={0.32}
        scale={2.2}
        blur={2.4}
        far={1.2}
        color="#0F2B5B"
      />
    </>
  );
}

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="flex h-full w-full items-center justify-center rounded-2xl bg-nepal-blueSoft/60 text-xs font-semibold text-nepal-blue">
            3D Guide Ready
          </div>
        )
      );
    }
    return this.props.children;
  }
}

/**
 * Standalone Canvas wrapper for a single character (used by the Floating Guide Overlay)
 */
export function GuideCharacterCanvas({
  character = 'girl',
  animation = 'Idle',
  animationNonce = 0,
  followUpAnimation = 'Idle',
  isSpeaking = false,
  rotationY = 0,
  className = '',
  cameraPosition = [0, 0.56, 1.72],
  onAnimationFinished,
}) {
  return (
    <WebGLErrorBoundary>
      <div className={`relative w-full h-full ${className}`}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: cameraPosition, fov: 35, near: 0.1, far: 25 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          style={{ background: 'transparent', pointerEvents: 'none' }}
          onCreated={({ camera }) => {
            camera.lookAt(0, 0.52, 0);
          }}
        >
          <CivicStudioLighting />
          <Suspense fallback={null}>
            <GuideCharacterModel
              character={character}
              animation={animation}
              animationNonce={animationNonce}
              followUpAnimation={followUpAnimation}
              isSpeaking={isSpeaking}
              rotationY={rotationY}
              onAnimationFinished={onAnimationFinished}
            />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}

/**
 * Dual-character Canvas for the Welcome Language-Picker Hero (Maya & Aarav side-by-side)
 */
export function DualGuideHeroCanvas({
  girlAnimation = 'Wave',
  boyAnimation = 'Wave',
  animationNonce = 0,
  isSpeaking = false,
  className = '',
}) {
  return (
    <WebGLErrorBoundary>
      <div className={`relative w-full h-full ${className}`}>
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0.58, 2.25], fov: 34, near: 0.1, far: 25 }}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
          style={{ background: 'transparent' }}
          onCreated={({ camera }) => {
            camera.lookAt(0, 0.5, 0);
          }}
        >
          <CivicStudioLighting />
          <Suspense fallback={null}>
            <GuideCharacterModel
              character="girl"
              animation={girlAnimation}
              animationNonce={animationNonce}
              followUpAnimation="Idle"
              isSpeaking={isSpeaking}
              position={[-0.44, 0, 0]}
              rotationY={0.22}
              scale={1.02}
            />
            <GuideCharacterModel
              character="boy"
              animation={boyAnimation}
              animationNonce={animationNonce}
              followUpAnimation="Idle"
              isSpeaking={isSpeaking}
              position={[0.44, 0, 0]}
              rotationY={-0.22}
              scale={1.02}
            />
          </Suspense>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}

export default GuideCharacterCanvas;
