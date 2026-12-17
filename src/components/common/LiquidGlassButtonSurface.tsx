import React, { useEffect, useRef, useState } from 'react';

export type LiquidButtonPhase = 'idle' | 'submitting' | 'success';

interface LiquidGlassButtonSurfaceProps {
  active: boolean;
  phase: LiquidButtonPhase;
  origin: { x: number; y: number };
  triggerId: number;
}

const VERT = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

/**
 * Fragment shader exclusivo para el botón "Iniciar Sesión":
 * - Se activa únicamente al presionar el botón
 * - Expande una onda líquida desde el punto exacto de clic/toque
 * - Reflejos especulares y refracción Apple Liquid Glass durante la verificación
 */
const LIQUID_BTN_FRAG = `
  precision mediump float;
  varying vec2 v_uv;

  uniform vec2 u_resolution;
  uniform float u_age;
  uniform vec2 u_origin;
  uniform float u_phase; // 0 = ripple/idle, 1 = submitting, 2 = success

  float surfaceField(vec2 p, vec2 o, float age, float phase) {
    float d = length(p - o);

    // Onda principal tipo gota líquida expandiéndose desde el punto de toque
    float radius = age * 2.15;
    float crest = exp(-pow((d - radius) / 0.16, 2.0)) * exp(-age * 0.85);
    float trail = sin(d * 22.0 - age * 11.5) * exp(-d * 2.4) * exp(-age * 1.15) * 0.42;

    // Flujo orgánico continuo mientras verifica sesión
    float flow = 0.0;
    if (phase > 0.5) {
      flow += sin(p.x * 4.2 + age * 2.4 + cos(p.y * 5.0 - age * 1.7)) * 0.18;
      flow += cos(p.x * 2.8 - age * 1.9 + p.y * 3.1) * 0.14;
    }
    return crest + trail + flow;
  }

  void main() {
    vec2 uv = v_uv;
    float aspect = max(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 p = vec2(uv.x * aspect, uv.y);
    vec2 o = vec2(u_origin.x * aspect, u_origin.y);

    float eps = 0.018;
    float h0 = surfaceField(p, o, u_age, u_phase);
    float hx = surfaceField(p + vec2(eps, 0.0), o, u_age, u_phase);
    float hy = surfaceField(p + vec2(0.0, eps), o, u_age, u_phase);

    vec2 grad = vec2(hx - h0, hy - h0) / eps;
    vec3 normal = normalize(vec3(-grad.x * 0.34, -grad.y * 0.34, 1.0));

    vec3 lightDir = normalize(vec3(-0.22, 0.58, 0.82));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(lightDir + viewDir);

    float spec = pow(max(dot(normal, halfVec), 0.0), 26.0);
    float rim = smoothstep(0.55, 0.98, uv.y) * 0.25 + smoothstep(0.45, 0.02, uv.y) * 0.12;
    float caustic = clamp(h0 * 0.75, 0.0, 1.0);

    vec3 cyanSpec = vec3(0.42, 0.86, 1.0);
    vec3 whiteGlass = vec3(1.0, 1.0, 1.0);
    vec3 successTint = vec3(0.24, 0.90, 0.52);

    vec3 tint = mix(cyanSpec, successTint, step(1.5, u_phase) * 0.72);
    vec3 col = tint * (caustic * 0.52 + rim) + whiteGlass * (spec * 0.78);

    float fadeIn = smoothstep(0.0, 0.06, u_age);
    float alpha = clamp((caustic * 0.45 + spec * 0.65 + rim * 0.45) * fadeIn, 0.0, 0.82);

    gl_FragColor = vec4(col, alpha);
  }
`;

function buildShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const LiquidGlassButtonSurface: React.FC<LiquidGlassButtonSurfaceProps> = ({
  active,
  phase,
  origin,
  triggerId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [fallback, setFallback] = useState(false);

  const phaseRef = useRef<LiquidButtonPhase>(phase);
  phaseRef.current = phase;
  const originRef = useRef(origin);
  originRef.current = origin;
  const startTimeRef = useRef<number>(0);

  useEffect(() => {
    startTimeRef.current = performance.now();
  }, [triggerId]);

  useEffect(() => {
    if (!active) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) {
      setFallback(true);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    let gl: WebGLRenderingContext | null = null;
    try {
      gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        premultipliedAlpha: false,
        powerPreference: 'low-power',
      });
    } catch {
      gl = null;
    }

    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = buildShader(gl, gl.VERTEX_SHADER, VERT);
    const fs = buildShader(gl, gl.FRAGMENT_SHADER, LIQUID_BTN_FRAG);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setFallback(true);
      return;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, 'a_position');
    const uRes = gl.getUniformLocation(program, 'u_resolution');
    const uAge = gl.getUniformLocation(program, 'u_age');
    const uOrig = gl.getUniformLocation(program, 'u_origin');
    const uPhase = gl.getUniformLocation(program, 'u_phase');

    gl.useProgram(program);
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const syncSize = () => {
      if (!canvas || !gl) return;
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.min(540, Math.round(rect.width * dpr)));
      const h = Math.max(1, Math.min(120, Math.round(rect.height * dpr)));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    syncSize();
    if (!startTimeRef.current) startTimeRef.current = performance.now();

    let rafId = 0;
    const render = (now: number) => {
      if (!gl || document.hidden) {
        rafId = 0;
        return;
      }
      const age = Math.max(0, (now - startTimeRef.current) / 1000);
      const phaseVal =
        phaseRef.current === 'success' ? 2.0 : phaseRef.current === 'submitting' ? 1.0 : 0.0;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uAge, age);
      gl.uniform2f(uOrig, originRef.current.x, 1.0 - originRef.current.y);
      gl.uniform1f(uPhase, phaseVal);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    const onVisibility = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!document.hidden && !rafId) {
        rafId = requestAnimationFrame(render);
      }
    };

    const onLost = (e: Event) => {
      e.preventDefault();
      if (rafId) cancelAnimationFrame(rafId);
      setFallback(true);
    };

    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onLost);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onLost);
      if (buf) gl?.deleteBuffer(buf);
      gl?.deleteProgram(program);
      gl?.deleteShader(vs);
      gl?.deleteShader(fs);
    };
  }, [active]);

  if (!active) return null;

  return (
    <>
      {!fallback ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full rounded-[inherit]"
        />
      ) : (
        <span
          key={triggerId}
          aria-hidden="true"
          style={{ left: `${origin.x * 100}%`, top: `${origin.y * 100}%` }}
          className="liquid-drop-wave"
        />
      )}
      {phase === 'submitting' && (
        <span aria-hidden="true" className="liquid-btn-sheen pointer-events-none" />
      )}
    </>
  );
};
