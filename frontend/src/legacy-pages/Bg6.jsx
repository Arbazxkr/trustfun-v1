import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars, Sparkles } from '@react-three/drei';
import * as THREE from 'three';
const TrustfunTex = '/Trustfunxyz.PNG';
const birdTex = '/dynamite_bird.PNG';

function BlackHole() {
  const ref = useRef();
  const uniforms = useMemo(() => ({ u_time: { value: 0 } }), []);
  useFrame((_, dt) => {
    uniforms.u_time.value += dt;
    if (ref.current) ref.current.rotation.z += dt * 0.03;
  });
  const vertex = /* glsl */`
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
  `;
  const fragment = /* glsl */`
    varying vec2 vUv; uniform float u_time;
    void main(){
      vec2 uv = vUv - 0.5;
      float r = length(uv);
      float a = atan(uv.y, uv.x);
      // Accretion ring
      float ring = exp(-pow((r-0.28),2.0)/0.002);
      ring *= 0.8 + 0.2*sin(10.0*a + u_time*1.4);
      vec3 ringCol = mix(vec3(0.2,0.9,1.0), vec3(0.8,0.4,1.0), 0.5+0.5*sin(a*2.0));
      // Inner disk
      float inner = smoothstep(0.26, 0.24, r);
      // Outer glow
      float glow = smoothstep(0.35, 0.25, r) * 0.6;
      vec3 col = vec3(0.0);
      col += ringCol*ring*1.4;
      col += vec3(0.1,0.3,0.6)*glow;
      float alpha = smoothstep(0.6,0.35,r);
      // Black core
      if(r<0.18) { col *= 0.0; alpha = 1.0; }
      gl_FragColor = vec4(col, alpha);
    }
 `;
  return (
    <mesh ref={ref} position={[0, 0, -0.6]}>
      <circleGeometry args={[4.6, 128]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} blending={THREE.AdditiveBlending} transparent depthWrite={false} />
    </mesh>
  );
}

function OrbitSprite({ texture, radius = 2.3, speed = 0.25, size = 0.9, phase = 0 }) {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: new THREE.TextureLoader().load(texture),
  }), [texture]);
  const ref = useRef();
  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime() * speed + phase;
    const x = Math.cos(t) * radius;
    const y = Math.sin(t * 0.8) * radius * 0.4;
    if (ref.current) {
      ref.current.position.set(x, y, -1.1);
      ref.current.lookAt(camera.position);
    }
  });
  return (
    <mesh ref={ref}>
      <planeGeometry args={[size, size]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

function Scene() {
  return (
    <>
      <color attach="background" args={[0x000000]} />
      <Stars radius={120} depth={60} count={5000} factor={3.8} saturation={0} fade speed={1} />
      <Sparkles count={100} scale={[16, 10, 16]} size={2} speed={0.25} color={'#86fff8'} />
      <OrbitSprite texture={TrustfunTex} radius={2.4} speed={0.35} size={1.1} />
      <OrbitSprite texture={birdTex} radius={3.1} speed={0.28} size={1.2} phase={1.2} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 4]} intensity={0.8} />
    </>
  );
}

export default function Bg6() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas dpr={[1, 2]} camera={{ position: [0, 0, 5], fov: 55 }}>
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}

