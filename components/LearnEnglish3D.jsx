"use client"
import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function LearnEnglish3D() {
  const mountRef = useRef(null);

  useEffect(() => {
    // Scene setup
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a1a);

    // Camera setup
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    camera.position.z = 8;
    camera.position.y = 2;

    // Renderer setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    mountRef.current.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(5, 10, 5);
    directionalLight.castShadow = true;
    scene.add(directionalLight);

    const pointLight1 = new THREE.PointLight(0x00ffff, 2, 100);
    pointLight1.position.set(5, 5, 5);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0xff00ff, 2, 100);
    pointLight2.position.set(-5, 5, 5);
    scene.add(pointLight2);

    // Create ground/platform
    const groundGeometry = new THREE.CircleGeometry(10, 64);
    const groundMaterial = new THREE.MeshPhongMaterial({
      color: 0x1a1a3e,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Create 3D text cubes
    const createTextMesh = (text, color) => {
      const geometry = new THREE.BoxGeometry(0.8, 0.8, 0.8);
      const material = new THREE.MeshPhongMaterial({
        color: color,
        emissive: color,
        emissiveIntensity: 0.4,
        shininess: 100,
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      return mesh;
    };

    const letterMeshes = [];
    const colors = [0xff0080, 0x00ff80, 0x0080ff, 0xffff00, 0xff00ff];
    
    for (let i = 0; i < 5; i++) {
      const letter = createTextMesh('', colors[i]);
      letter.position.set((i - 2) * 1.5, 2, 0);
      letterMeshes.push(letter);
      scene.add(letter);
    }

    // Create particles
    const createParticles = (count, size, color, range) => {
      const particlesGeometry = new THREE.BufferGeometry();
      const posArray = new Float32Array(count * 3);

      for (let i = 0; i < count * 3; i++) {
        posArray[i] = (Math.random() - 0.5) * range;
      }

      particlesGeometry.setAttribute('position', new THREE.BufferAttribute(posArray, 3));
      const particlesMaterial = new THREE.PointsMaterial({
        size: size,
        color: color,
        transparent: true,
        opacity: 0.6,
        blending: THREE.AdditiveBlending,
      });

      return new THREE.Points(particlesGeometry, particlesMaterial);
    };

    const particles1 = createParticles(300, 0.05, 0x00ffff, 15);
    const particles2 = createParticles(200, 0.08, 0xff00ff, 12);
    
    scene.add(particles1, particles2);

    // Animation
    let time = 0;
    const animate = () => {
      requestAnimationFrame(animate);
      time += 0.01;

      // Animate letters
      letterMeshes.forEach((letter, index) => {
        letter.rotation.x = time * 0.5 + index * 0.5;
        letter.rotation.y = time * 0.7 + index * 0.3;
        letter.position.y = 2 + Math.sin(time * 2 + index) * 0.3;
      });

      // Animate particles
      particles1.rotation.y = time * 0.05;
      particles2.rotation.y = -time * 0.08;

      // Camera orbit
      camera.position.x = Math.sin(time * 0.2) * 8;
      camera.position.z = Math.cos(time * 0.2) * 8;
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
    };

    animate();

    // Handle window resize
    const handleResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    // Cleanup
    return () => {
      window.removeEventListener('resize', handleResize);
      mountRef.current?.removeChild(renderer.domElement);
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-black overflow-hidden">
      {/* 3D Canvas */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Animated gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 via-transparent to-cyan-500/10 pointer-events-none animate-pulse" />

      {/* Navigation Bar */}
      <div className="absolute top-0 left-0 right-0 p-6 pointer-events-auto z-10">
        <div className="flex justify-between items-center backdrop-blur-xl bg-white/5 rounded-3xl p-6 border border-white/10 shadow-2xl">
          <div>
            <h1 className="text-5xl font-black bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-2 drop-shadow-2xl">
              ✨ Learn English 3D
            </h1>
            <p className="text-cyan-300 text-sm font-semibold tracking-wider">
              🎭 Interactive 3D Animation Experience
            </p>
          </div>
          <a
            href="/dashboard"
            className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-2xl text-white font-bold hover:from-cyan-400 hover:to-blue-400 transition transform hover:scale-105 shadow-lg shadow-cyan-500/50"
          >
            🎯 Dashboard
          </a>
        </div>
      </div>

      {/* Decorative floating elements */}
      <div className="absolute top-20 left-10 w-20 h-20 bg-cyan-500/20 rounded-full blur-3xl animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-40 right-20 w-32 h-32 bg-purple-500/20 rounded-full blur-3xl animate-pulse pointer-events-none"></div>
      <div className="absolute top-1/3 right-10 w-24 h-24 bg-pink-500/20 rounded-full blur-3xl animate-pulse pointer-events-none"></div>
    </div>
  );
}