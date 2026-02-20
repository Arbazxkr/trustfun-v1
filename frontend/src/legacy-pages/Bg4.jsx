import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import { Sparkles } from '@react-three/drei';
import * as THREE from 'three';
const planetImg = '/solplanet.PNG';

// --- Helpers ---------------------------------------------------------------
// Simple 3D ellipse curve for orbit arcs
class Ellipse3D extends THREE.Curve {
  constructor(radiusX, radiusY) {
    super();
    this.radiusX = radiusX;
    this.radiusY = radiusY;
  }
  getPoint(t) {
    const angle = t * Math.PI * 2.0;
    const x = this.radiusX * Math.cos(angle);
    const y = this.radiusY * Math.sin(angle);
    return new THREE.Vector3(x, y, 0);
  }
}

// Neon portal shader (additive glow, rotating/pulsing rings)
function Portal() {
  const meshRef = useRef();
  const materialRef = useRef();

  const uniforms = useMemo(
    () => ({
      u_time: { value: 0 },
      u_intensity: { value: 1.0 },
    }),
    []
  );

  const fragment = /* glsl */ `
    uniform float u_time;
    uniform float u_intensity;
    varying vec2 vUv;

    vec3 palette(float t) {
      vec3 deepBlue = vec3(0.05, 0.13, 0.43);
      vec3 cyan     = vec3(0.26, 0.91, 0.96);
      vec3 violet   = vec3(0.49, 0.36, 1.00);
      vec3 mid = mix(deepBlue, cyan, smoothstep(0.0, 0.6, t));
      return mix(mid, violet, smoothstep(0.6, 1.0, t));
    }

    void main() {
      vec2 uv = vUv - 0.5;
      float r = length(uv);
      float a = atan(uv.y, uv.x);

      // Very subtle swirl to add life
      a += u_time * 0.15 + r * 0.6;

      // Tight ring mask: no wide halo
      float ringRadius = 0.33;         // where the ring lives
      float band = 0.025;              // ring thickness
      float ringMask = 1.0 - smoothstep(band, band + 0.01, abs(r - ringRadius));

      // Gentle modulation on the ring
      float mod = 0.8 + 0.2 * sin(8.0 * a + u_time * 0.6);

      // Color across radius just for hue
      float t = clamp((r - 0.1) / 0.5, 0.0, 1.0);
      vec3 col = palette(t);

      // Final color strictly within ring
      vec3 color = col * ringMask * mod * 1.6 * u_intensity;
      float alpha = ringMask; // no contribution outside ring
      gl_FragColor = vec4(color, alpha);
    }
  `;

  const vertex = /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  useFrame((_, dt) => {
    uniforms.u_time.value += dt;
    if (meshRef.current) {
      meshRef.current.rotation.z += dt * 0.08; // slower spin
    }
  });

  return (
    <mesh ref={meshRef} position={[0, 0, -0.5]}>
      <circleGeometry args={[4.2, 128]} />
      <shaderMaterial
        ref={materialRef}
        args={[{ uniforms, fragmentShader: fragment, vertexShader: vertex }]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

// Bright pulsing core glow (matches the intense white core in the reference)
function CoreGlow() {
  const meshRef = useRef();
  const uniforms = useMemo(
    () => ({ u_time: { value: 0 } }),
    []
  );
  const vertex = /* glsl */ `
    varying vec2 vUv;
    void main(){
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
    }
  `;
  const fragment = /* glsl */ `
    uniform float u_time;
    varying vec2 vUv;
    void main(){
      vec2 uv = vUv - 0.5;
      float r = length(uv) * 2.2;
      float pulse = 0.6 + 0.4 * sin(u_time * 1.4);
      // intense white core + soft cyan/violet halo
      vec3 core = vec3(1.0) * exp(-6.0 * r * r) * 2.5;
      vec3 halo = mix(vec3(0.26,0.91,0.96), vec3(0.73,0.54,1.0), smoothstep(0.2, 0.9, r));
      float h = exp(-2.2 * r) * (0.8 + 0.2 * pulse);
      vec3 color = core + halo * h;
      float alpha = smoothstep(1.1, 0.0, r);
      gl_FragColor = vec4(color, alpha);
    }
  `;
  useFrame((_, dt) => {
    uniforms.u_time.value += dt;
    if (meshRef.current) {
      meshRef.current.rotation.z += dt * 0.02;
    }
  });
  return (
    <mesh ref={meshRef} position={[0, 0, 0.1]}>
      <planeGeometry args={[2.0, 2.0, 1, 1]} />
      <shaderMaterial
        args={[{ uniforms, fragmentShader: fragment, vertexShader: vertex }]}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

// Orbit ribbons (from BG9)
function OrbitRibbon({ radius = 2.2, hue = 0.55, speed = 0.8, phase = 0 }) {
  const ref = useRef();
  const mat = useMemo(() => new THREE.LineBasicMaterial({ color: new THREE.Color().setHSL(hue, 1, 0.6), transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }), [hue]);
  const points = useMemo(() => {
    const pts = [];
    for (let i = 0; i <= 360; i++) {
      const a = (i / 180) * Math.PI + phase;
      const x = Math.cos(a) * radius;
      const y = Math.sin(a * 1.0) * radius * 0.35;
      pts.push(new THREE.Vector3(x, y, -1.4));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, [radius, phase]);
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.z += dt * speed * 0.1; });
  return <line ref={ref} geometry={points} material={mat} />;
}

// Radial streaks around the ring, subtly pulsing
function RadialStreaks({ count = 28, inner = 1.2, outer = 2.6 }) {
  const linesRef = useRef();
  const phasesRef = useRef(new Float32Array(count));
  const speedsRef = useRef(new Float32Array(count));

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 2 * 3);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2.0;
      const r0 = inner + Math.random() * (outer - inner - 0.8);
      const len = 0.5 + Math.random() * 0.9;
      const r1 = r0 + len;
      const x0 = Math.cos(angle) * r0;
      const y0 = Math.sin(angle) * r0;
      const x1 = Math.cos(angle) * r1;
      const y1 = Math.sin(angle) * r1;
      const i6 = i * 6;
      positions[i6 + 0] = x0; positions[i6 + 1] = y0; positions[i6 + 2] = -0.1;
      positions[i6 + 3] = x1; positions[i6 + 4] = y1; positions[i6 + 5] = -0.1;
      phasesRef.current[i] = Math.random() * Math.PI * 2.0;
      speedsRef.current[i] = 0.6 + Math.random() * 0.8;
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [count, inner, outer]);

  const material = useMemo(() => new THREE.LineBasicMaterial({
    color: new THREE.Color('#7fb1ff'),
    transparent: true,
    opacity: 0.35,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }), []);

  useFrame(() => {
    const t = performance.now() * 0.001;
    // global flicker
    material.opacity = 0.25 + 0.15 * Math.sin(t * 1.4);
    // slight breathing by wiggling end points lengths
    const pos = geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      const i6 = i * 6;
      const x0 = pos.array[i6 + 0];
      const y0 = pos.array[i6 + 1];
      const angle = Math.atan2(y0, x0);
      const baseR0 = Math.hypot(x0, y0);
      const len = 0.5 + 0.9 * (0.5 + 0.5 * Math.sin(t * speedsRef.current[i] + phasesRef.current[i]));
      const r1 = baseR0 + len;
      pos.array[i6 + 3] = Math.cos(angle) * r1;
      pos.array[i6 + 4] = Math.sin(angle) * r1;
    }
    pos.needsUpdate = true;
  });

  return <lineSegments ref={linesRef} geometry={geometry} material={material} />;
}

// Center planet using the provided PNG
function Planet() {
  // Next.js static image imports may return an object with a `src` field
  const planetUrl = typeof planetImg === 'string' ? planetImg : (planetImg && planetImg.src ? planetImg.src : '/Trustfun.PNG');
  const texture = useLoader(THREE.TextureLoader, planetUrl);
  const meshRef = useRef();
  useFrame((_, dt) => {
    if (meshRef.current) {
      meshRef.current.rotation.z += dt * 0.12; // slightly faster spin
    }
  });
  return (
    <mesh ref={meshRef} position={[0, 0, -0.35]}> {/* match Vite depth layering */}
      <planeGeometry args={[1.5, 1.5]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

// Lightweight particle field flying into the portal
function FlyingParticles({ count = 900 }) {
  const pointsRef = useRef();
  const velocities = useRef();

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const vels = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      // Distribute roughly in a ring
      const angle = Math.random() * Math.PI * 2.0;
      const radius = 3.0 + Math.random() * 4.5;
      positions[i3 + 0] = Math.cos(angle) * radius;
      positions[i3 + 1] = Math.sin(angle) * radius;
      positions[i3 + 2] = -6.0 - Math.random() * 6.0; // far back
      vels[i] = 1.0 + Math.random() * 2.0; // slower speed toward portal
    }
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    velocities.current = vels;
    return g;
  }, [count]);

  const material = useMemo(() => new THREE.PointsMaterial({
    color: new THREE.Color('#6fe8ff'),
    size: 0.04,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  }), []);

  useFrame((_, dt) => {
    const pos = pointsRef.current.geometry.attributes.position;
    const arr = pos.array;
    const vels = velocities.current;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      // Spiral toward the center
      const x = arr[i3 + 0];
      const y = arr[i3 + 1];
      const radius = Math.sqrt(x * x + y * y);
      const theta = Math.atan2(y, x) + dt * (0.6 + radius * 0.12);
      const r2 = radius - dt * 0.28; // slower inward drift
      arr[i3 + 0] = Math.cos(theta) * r2;
      arr[i3 + 1] = Math.sin(theta) * r2;
      arr[i3 + 2] += vels[i] * dt; // move toward camera (increase z)
      if (arr[i3 + 2] > 2.0 || r2 < 0.2) {
        // respawn far back
        const ang = Math.random() * Math.PI * 2.0;
        const rad = 3.0 + Math.random() * 4.5;
        arr[i3 + 0] = Math.cos(ang) * rad;
        arr[i3 + 1] = Math.sin(ang) * rad;
        arr[i3 + 2] = -10.0 - Math.random() * 10.0;
      }
    }
    pos.needsUpdate = true;
  });

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}

function Scene() {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return (
    <>
      <color attach="background" args={[0x000000]} />
      <ambientLight intensity={0.4} />
      <Planet />
      {/* Orbit ribbons from BG9 */}
      <OrbitRibbon radius={1.5} hue={0.65} speed={1.2} phase={1.1} />
      {!isMobile && (
        <>
          <OrbitRibbon radius={2.1} hue={0.55} speed={0.9} />
          <OrbitRibbon radius={2.6} hue={0.8} speed={-0.7} phase={0.6} />
        </>
      )}
      <Sparkles count={140} scale={[16, 12, 16]} size={2} speed={0.3} color={'#86fff8'} />
    </>
  );
}

export default function Bg4() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 6], fov: 55 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}

